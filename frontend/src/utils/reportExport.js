import api from '../api/axiosConfig';

function triggerBlobDownload(blobData, fallbackFilename, contentDisposition = '') {
    let filename = fallbackFilename;
    const match = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/.exec(contentDisposition || '');
    if (match && match[1]) {
        filename = match[1].replace(/['"]/g, '').trim();
    }
    const url = window.URL.createObjectURL(blobData);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
}

/**
 * Download an official formal clinical report (PDF or Word .docx) generated on the backend.
 */
export async function downloadOfficialReport({
    format = 'pdf',
    reportType = 'doctor',
    analysisData = {},
    imageId = null,
    user = null,
    notes = ''
}) {
    const res = await api.post(
        '/api/report/export',
        {
            format,
            report_type: reportType,
            image_id: imageId,
            user,
            notes,
            ...analysisData
        },
        { responseType: 'blob' }
    );
    const code = analysisData?.savedCase?.case_code || 'RetinaCore_Report';
    triggerBlobDownload(
        res.data,
        `RetinaCore_${code}_${reportType}.${format}`,
        res.headers?.['content-disposition']
    );
}

/**
 * Download an official PDF or Word (.docx) report for a persisted PatientCase record.
 */
export async function downloadSavedCaseReport({
    caseId,
    caseCode = 'Case',
    format = 'pdf',
    reportType = 'doctor'
}) {
    const res = await api.get(`/api/cases/${caseId}/report`, {
        params: { format, report_type: reportType },
        responseType: 'blob'
    });
    triggerBlobDownload(
        res.data,
        `RetinaCore_${caseCode}_${reportType}.${format}`,
        res.headers?.['content-disposition']
    );
}
