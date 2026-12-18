import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRequestContext, LIMITS } from '../src/services/requestContext.js';

const attachment = (name, content, extraction) => ({ name, content, extraction, type: 'text' });

test('normal input remains unchanged without omission notices', () => {
    const result = buildRequestContext({ symptoms: 'Tired', attachments: [attachment('report.pdf', 'Result 12.4')] });
    assert.equal(result.fields.symptoms, 'Tired');
    assert.equal(result.documents, '-- FILE: report.pdf --\nResult 12.4');
    assert.deepEqual(result.notices, []);
});

test('combined document budget includes file headers and identifies partial and omitted files', () => {
    const firstPrefix = '-- FILE: first.pdf --\n';
    const result = buildRequestContext({ attachments: [attachment('first.pdf', 'abcdefghij'), attachment('second.pdf', 'not sent')] }, { ...LIMITS, attachmentChars: firstPrefix.length + 4 });
    assert.equal(result.documents, firstPrefix + 'abcd');
    assert.match(result.notices[0], /first.pdf.*first 4 of 10/);
    assert.match(result.notices[1], /second.pdf.*none of its extracted text/);
    assert.equal(result.documents.length, firstPrefix.length + 4);
});

test('extraction cutoffs and request cutoffs remain distinct', () => {
    const result = buildRequestContext({ attachments: [attachment('long.pdf', 'x'.repeat(100), {
        pagesRead: 2, totalPages: 8, textTruncated: true, unreadPages: [], ocrPages: [2],
    })] }, { ...LIMITS, attachmentChars: 50 });
    assert.ok(result.notices.some((note) => /processed 2 of 8 pages/.test(note)));
    assert.ok(result.notices.some((note) => /extraction stopped within page 2 at 100/.test(note)));
    assert.ok(result.notices.some((note) => /OCR was used on pages 2/.test(note)));
    assert.ok(result.notices.some((note) => /model input includes only/.test(note)));
    assert.equal(result.documents.length, 50);
});

test('shortened typed fields are identified and agree with actual request text', () => {
    const result = buildRequestContext({ history: 'a'.repeat(4100), patientName: 'b'.repeat(125) });
    assert.equal(result.fields.history.length, 4000);
    assert.equal(result.fields.patientName.length, 120);
    assert.match(result.notices.join('\n'), /History and notes: only the first 4,000 of 4,100/);
    assert.match(result.notices.join('\n'), /Patient name: only the first 120 of 125/);
});

test('unreadable pages are disclosed separately from pages not processed', () => {
    const result = buildRequestContext({ attachments: [attachment('mixed.pdf', 'read text', { pagesRead: 3, totalPages: 3, unreadPages: [2], ocrPages: [] })] });
    assert.match(result.notices[0], /no readable text was found on pages 2/);
    assert.equal(result.notices.length, 1);
});

test('a budget too small for a file header sends none of that file', () => {
    const result = buildRequestContext({ attachments: [attachment('long-name.pdf', 'text')] }, { ...LIMITS, attachmentChars: 4 });
    assert.equal(result.documents, '');
    assert.match(result.notices[0], /none of its extracted text/);
});
