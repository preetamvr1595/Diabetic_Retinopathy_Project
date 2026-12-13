import os


def _read_int_file(path):
    """Read a positive integer limit from a cgroup file if available."""
    try:
        with open(path, "r", encoding="utf-8") as f:
            raw = f.read().strip()
        if not raw or raw == "max":
            return None
        val = int(raw)
        # Ignore kernel sentinel values representing unlimited memory
        if val <= 0 or val >= (1 << 50):
            return None
        return val
    except Exception:
        return None


def get_container_memory_limit_mb():
    """Return the Linux container cgroup or host memory limit in MB, or None if unknown."""
    for cgroup_path in (
        "/sys/fs/cgroup/memory.max",
        "/sys/fs/cgroup/memory/memory.limit_in_bytes",
    ):
        limit_bytes = _read_int_file(cgroup_path)
        if limit_bytes is not None:
            return limit_bytes / (1024 * 1024)

    try:
        with open("/proc/meminfo", "r", encoding="utf-8") as f:
            for line in f:
                if line.startswith("MemTotal:"):
                    kb = int(line.split()[1])
                    return kb / 1024.0
    except Exception:
        pass

    return None


def is_low_ram_environment():
    """Detect constrained cloud containers (e.g., Render 512MB) or explicit LOW_RAM_MODE."""
    override = os.environ.get("LOW_RAM_MODE", "").strip().lower()
    if override in ("true", "1", "yes", "on"):
        return True
    if override in ("false", "0", "no", "off"):
        return False

    limit_mb = get_container_memory_limit_mb()
    if limit_mb is not None and limit_mb <= 1536.0:
        return True

    # Cloud PaaS hosts such as Render Free/Starter typically default to 512MB-1GB RAM
    if os.environ.get("RENDER") or os.environ.get("RENDER_SERVICE_ID"):
        return limit_mb is None or limit_mb <= 1536.0

    return False


def configure_tf_env():
    """Set TensorFlow and allocator environment flags before importing tensorflow."""
    os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")
    if is_low_ram_environment():
        os.environ.setdefault("TF_ENABLE_ONEDNN_OPTS", "0")
        os.environ.setdefault("OMP_NUM_THREADS", "1")
        os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
        os.environ.setdefault("TF_NUM_INTRAOP_THREADS", "1")
        os.environ.setdefault("TF_NUM_INTEROP_THREADS", "1")
        os.environ.setdefault("MALLOC_ARENA_MAX", "2")


def configure_tf_runtime(tf_module):
    """Apply conservative thread limits on an imported TensorFlow module in low-RAM hosts."""
    if not is_low_ram_environment():
        return
    try:
        tf_module.config.threading.set_intra_op_parallelism_threads(1)
        tf_module.config.threading.set_inter_op_parallelism_threads(1)
    except RuntimeError:
        pass
