export const PDF_LIMITS = {
    files: 5,
    fileBytes: 5 * 1024 * 1024,
    pages: 30,
    textChars: 40000,
    ocrPixels: 4_000_000,
    ocrDimension: 4096,
};

const readable = (value) => /[\p{L}\p{N}]/u.test(value);
const enoughEmbeddedText = (value) => value.replace(/[^\p{L}\p{N}]/gu, '').length >= 20;

export function ocrScale(width, height, limits = PDF_LIMITS) {
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
        throw new Error('The PDF page has invalid dimensions.');
    }
    return Math.min(2, Math.sqrt(limits.ocrPixels / (width * height)), limits.ocrDimension / width, limits.ocrDimension / height);
}

// Supply browser adapters separately so extraction policies can be tested
// without starting a real PDF renderer or OCR worker.
export async function extractPdf(file, { loadPdf, recognizePage, onProgress = () => {}, limits = PDF_LIMITS }) {
    if (file.size > limits.fileBytes) throw new Error(`${file.name} must be 5 MB or smaller.`);
    const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
    if (String.fromCharCode(...head) !== '%PDF-') throw new Error(`${file.name} is not a valid PDF.`);

    let pdf;
    try {
        pdf = await loadPdf(await file.arrayBuffer());
        const pageLimit = Math.min(pdf.numPages, limits.pages);
        const extraction = { totalPages: pdf.numPages, pagesRead: 0, textTruncated: false, ocrPages: [], unreadPages: [] };
        let content = '';
        let hasReadableContent = false;
        for (let number = 1; number <= pageLimit && content.length < limits.textChars; number++) {
            onProgress({ stage: 'text', page: number, totalPages: pageLimit });
            const page = await pdf.getPage(number);
            try {
                const result = await page.getTextContent();
                let words = result.items.map((item) => item.str || '').join(' ').trim();
                if (!enoughEmbeddedText(words) && recognizePage) {
                    onProgress({ stage: 'ocr', page: number, totalPages: pageLimit });
                    const recognized = (await recognizePage(page, { page: number, totalPages: pageLimit })).trim();
                    if (readable(recognized)) {
                        // OCR can miss a short existing text layer (for example,
                        // a result or page label). Preserve that source text too.
                        words = readable(words) && !recognized.includes(words)
                            ? `[Embedded PDF text]\n${words}\n[OCR text]\n${recognized}`
                            : recognized;
                        extraction.ocrPages.push(number);
                    }
                }
                extraction.pagesRead = number;
                if (!readable(words)) {
                    extraction.unreadPages.push(number);
                    continue;
                }
                const pageText = `\n--- Page ${number} ---\n${words}`;
                const remaining = limits.textChars - content.length;
                content += pageText.slice(0, remaining);
                hasReadableContent = true;
                if (pageText.length > remaining) extraction.textTruncated = true;
            } finally {
                page.cleanup?.();
            }
        }
        if (!hasReadableContent) {
            throw new Error(recognizePage
                ? `No readable text was found in ${file.name}, including with OCR. Try a clearer scan or enter the details manually.`
                : `No readable text was found in ${file.name}. Enable OCR for scanned pages or enter the details manually.`);
        }
        return { type: 'text', name: file.name.slice(0, 120), content, extraction };
    } finally {
        await pdf?.destroy?.();
    }
}
