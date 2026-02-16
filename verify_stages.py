import numpy as np
import sys
import os

# Add backend to path
sys.path.append(os.path.join(os.getcwd(), 'backend'))

try:
    from classification import classify_image_heuristic
    
    print("Testing Heuristic DR Stage Detection...")
    
    # Test cases: (std_val, expected_label)
    # 0-24 -> No_DR
    # 25-34 -> Mild_DR
    # 35-44 -> Moderate_DR
    # 45-54 -> Severe_DR
    # 55+ -> Severe_DR or Proliferative_DR
    
    test_cases = [
        (20, "No_DR"),
        (30, "Mild_DR"),
        (40, "Moderate_DR"),
        (50, "Severe_DR"),
        (60, "Proliferative_DR (High Mean)"),
        (60, "Severe_DR (Low Mean)")
    ]
    
    for std_val, desc in test_cases:
        # Create dummy image with specific std
        img = np.zeros((100, 100), dtype=np.uint8)
        
        if "High Mean" in desc:
            img.fill(160) # Mean 160
            # Add noise to get std ~60
            noise = np.random.normal(0, 60, (100, 100))
            img = np.clip(img + noise, 0, 255).astype(np.uint8)
        elif "Low Mean" in desc:
            img.fill(100) # Mean 100
            noise = np.random.normal(0, 60, (100, 100))
            img = np.clip(img + noise, 0, 255).astype(np.uint8)
        else:
            img.fill(128)
            noise = np.random.normal(0, std_val, (100, 100))
            img = np.clip(img + noise, 0, 255).astype(np.uint8)
            
        label, conf = classify_image_heuristic(img)
        actual_std = np.std(img)
        actual_mean = np.mean(img)
        print(f"Test {desc}: Calculated Std: {actual_std:.2f}, Mean: {actual_mean:.2f} -> Result: {label} ({conf})")

except Exception as e:
    print(f"Error: {e}")
