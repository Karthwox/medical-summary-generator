export const LIMITS = {
    fieldChars: 4000,
    attachmentChars: 40000,
    outputTokens: 4096,
};

const text = (value) => String(value ?? '');
const count = (value) => value.toLocaleString('en-US');

// Build the actual request input and its coverage notes together so the UI
// describes precisely the same truncation that the service applies.
export function buildRequestContext(formData, limits = LIMITS) {
    const notices = [];
    const fields = {};
    const fieldSpecs = [
        ['patientName', 'Patient name', 120],
        ['age', 'Age', 10],
        ['gender', 'Gender', 30],
        ['symptoms', 'Symptoms and timeline', limits.fieldChars],
        ['medications', 'Medications', limits.fieldChars],
        ['labResults', 'Lab results', limits.fieldChars],
        ['history', 'History and notes', limits.fieldChars],
    ];

    for (const [key, label, max] of fieldSpecs) {
        const value = text(formData[key]);
        fields[key] = value.slice(0, max);
        if (value.length > max) {
            notices.push(`${label}: only the first ${count(max)} of ${count(value.length)} characters are included in the model input.`);
        }
    }

    let documents = '';
    for (const file of (formData.attachments || []).filter((item) => item.type === 'text')) {
        const name = text(file.name).slice(0, 120);
        const content = text(file.content);
        const extraction = file.extraction;

        if (extraction) {
            if (extraction.pagesRead < extraction.totalPages) {
                notices.push(`${name}: processed ${extraction.pagesRead} of ${extraction.totalPages} pages. Later pages were not read.`);
            }
            if (extraction.textTruncated) {
                notices.push(`${name}: extraction stopped within page ${extraction.pagesRead} at ${count(content.length)} retained characters. The rest of that page was omitted.`);
            }
            if (extraction.unreadPages?.length) {
                notices.push(`${name}: no readable text was found on pages ${extraction.unreadPages.join(', ')}. Those pages contribute no text to the summary.`);
            }
            if (extraction.ocrPages?.length) {
                notices.push(`${name}: OCR was used on pages ${extraction.ocrPages.join(', ')}. Check recognized names and numbers against the original report.`);
            }
        }

        const prefix = `${documents ? '\n\n' : ''}-- FILE: ${name} --\n`;
        const available = Math.max(0, limits.attachmentChars - documents.length - prefix.length);
        const included = Math.min(content.length, available);
        if (included > 0) documents += prefix + content.slice(0, included);
        if (included < content.length) {
            notices.push(included === 0
                ? `${name}: none of its extracted text is included in the model input because the combined report limit was reached.`
                : `${name}: the model input includes only the first ${count(included)} of ${count(content.length)} retained characters. The remaining text was omitted by the combined report limit.`);
        }
    }

    return { fields, documents, notices };
}
