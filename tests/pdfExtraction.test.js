import test from 'node:test';
import assert from 'node:assert/strict';
import { File } from 'node:buffer';
import { extractPdf, ocrScale, PDF_LIMITS } from '../src/services/pdfExtraction.js';

const file = () => new File(['%PDF-test fixture'], 'report.pdf', { type: 'application/pdf' });
function documentWith(pages) {
    const state = { requested: [], cleaned: [], destroyed: false };
    return { state, pdf: {
        numPages: pages.length,
        getPage: async (number) => {
            state.requested.push(number);
            return { number, getTextContent: async () => ({ items: [{ str: pages[number - 1] }] }), cleanup: () => state.cleaned.push(number) };
        },
        destroy: async () => { state.destroyed = true; },
    } };
}

test('embedded text does not start OCR', async () => {
    const { pdf, state } = documentWith(['A report with enough embedded text to read directly.']);
    const result = await extractPdf(file(), { loadPdf: async () => pdf, recognizePage: () => assert.fail('OCR should not run') });
    assert.match(result.content, /embedded text/);
    assert.deepEqual(result.extraction.ocrPages, []);
    assert.equal(state.destroyed, true);
});

test('mixed PDFs use OCR only on pages missing useful embedded text', async () => {
    const { pdf, state } = documentWith(['A report with enough embedded text to read directly.', '']);
    const calls = [];
    const result = await extractPdf(file(), { loadPdf: async () => pdf, recognizePage: async (page) => { calls.push(page.number); return 'Hemoglobin 12.4 g/dL'; } });
    assert.deepEqual(calls, [2]);
    assert.deepEqual(result.extraction.ocrPages, [2]);
    assert.match(result.content, /Hemoglobin 12.4/);
    assert.deepEqual(state.cleaned, [1, 2]);
    assert.equal(state.destroyed, true);
});

test('empty extraction without OCR produces a useful failure', async () => {
    const { pdf, state } = documentWith(['']);
    await assert.rejects(extractPdf(file(), { loadPdf: async () => pdf }), /Enable OCR/);
    assert.equal(state.destroyed, true);
});

test('OCR supplements a thin text layer without discarding embedded values', async () => {
    const { pdf } = documentWith(['Value: 12.4']);
    const result = await extractPdf(file(), { loadPdf: async () => pdf, recognizePage: async () => 'Other text read from the image.' });
    assert.match(result.content, /Value: 12\.4/);
    assert.match(result.content, /Other text read from the image/);
    assert.deepEqual(result.extraction.ocrPages, [1]);
});

test('empty OCR results are rejected instead of attaching an empty report', async () => {
    const { pdf } = documentWith(['']);
    await assert.rejects(extractPdf(file(), { loadPdf: async () => pdf, recognizePage: async () => '  ' }), /including with OCR/);
});

test('unreadable pages in a mixed document are recorded', async () => {
    const { pdf } = documentWith(['A report with enough embedded text to read directly.', '']);
    const result = await extractPdf(file(), { loadPdf: async () => pdf });
    assert.deepEqual(result.extraction.unreadPages, [2]);
});

test('page limit prevents extraction and OCR beyond the budget', async () => {
    const { pdf, state } = documentWith(['', '', '']);
    const result = await extractPdf(file(), { loadPdf: async () => pdf, recognizePage: async () => 'Scanned report text', limits: { ...PDF_LIMITS, pages: 2 } });
    assert.deepEqual(state.requested, [1, 2]);
    assert.equal(result.extraction.pagesRead, 2);
    assert.equal(result.extraction.totalPages, 3);
});

test('character limit stops later pages and records a within-page cutoff', async () => {
    const { pdf, state } = documentWith(['a'.repeat(500), 'Never read']);
    const result = await extractPdf(file(), { loadPdf: async () => pdf, limits: { ...PDF_LIMITS, textChars: 100 } });
    assert.equal(result.content.length, 100);
    assert.equal(result.extraction.textTruncated, true);
    assert.deepEqual(state.requested, [1]);
});

test('resources are released after OCR fails', async () => {
    const { pdf, state } = documentWith(['']);
    await assert.rejects(extractPdf(file(), { loadPdf: async () => pdf, recognizePage: async () => { throw new Error('OCR unavailable'); } }), /OCR unavailable/);
    assert.deepEqual(state.cleaned, [1]);
    assert.equal(state.destroyed, true);
});

test('invalid file signatures are rejected before PDF parsing', async () => {
    await assert.rejects(extractPdf(new File(['not a PDF'], 'fake.pdf'), { loadPdf: () => assert.fail('Should not parse') }), /not a valid PDF/);
});

test('oversized files are rejected before PDF parsing', async () => {
    await assert.rejects(extractPdf(file(), { limits: { ...PDF_LIMITS, fileBytes: 4 }, loadPdf: () => assert.fail('Should not parse') }), /smaller/);
});

test('OCR rendering respects pixel and dimension budgets even for huge pages', () => {
    for (const [width, height] of [[100000, 100000], [1, 10000000], [612, 792]]) {
        const scale = ocrScale(width, height);
        assert.ok(width * height * scale * scale <= PDF_LIMITS.ocrPixels + 1);
        assert.ok(width * scale <= PDF_LIMITS.ocrDimension);
        assert.ok(height * scale <= PDF_LIMITS.ocrDimension);
    }
    assert.throws(() => ocrScale(0, 10), /invalid dimensions/);
});
