import { test, expect } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { textPdf, scannedPdf } from './pdfFixtures.mjs';

async function fillForm(page, key = 'gsk_test_only') {
    await page.locator('[name="patientName"]').fill('Test Patient');
    await page.locator('[name="age"]').fill('34');
    await page.locator('[name="symptoms"]').fill('Test symptoms');
    await page.locator('[name="medications"]').fill('Test medicine');
    await page.locator('[name="apiKey"]').fill(key);
}

async function upload(page, buffer, name = 'report.pdf') {
    await page.getByLabel('Upload PDF reports').setInputFiles({ name, mimeType: 'application/pdf', buffer });
}

async function scanFixture(page) {
    const encoded = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 1000;
        canvas.height = 300;
        const context = canvas.getContext('2d');
        context.fillStyle = 'white';
        context.fillRect(0, 0, 1000, 300);
        context.fillStyle = 'black';
        context.font = '40px Arial';
        context.fillText('TEST MEDICAL REPORT', 40, 80);
        context.fillText('Hemoglobin: 12.4 g/dL', 40, 160);
        return canvas.toDataURL('image/jpeg', 0.95).split(',')[1];
    });
    return scannedPdf(Buffer.from(encoded, 'base64'));
}

const summary = { title: 'Your Medical Summary', oneLineSummary: 'Synthetic test summary.', sections: [{ title: 'What happened', content: '<p>Test report.</p>' }], redFlags: [] };
const success = { choices: [{ message: { content: JSON.stringify(summary) } }] };

test('failed generation, retry, and Back to Form preserve fields and attachments', async ({ page }) => {
    let attempts = 0;
    await page.route('https://api.groq.com/**', (route) => {
        attempts++;
        return attempts === 1
            ? route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ error: { message: 'Invalid API key' } }) })
            : route.fulfill({ contentType: 'application/json', body: JSON.stringify(success) });
    });
    await page.goto('/');
    await fillForm(page);
    await upload(page, textPdf());
    await expect(page.getByRole('button', { name: 'Generate Report' })).toBeEnabled();
    await page.getByRole('button', { name: 'Generate Report' }).click();
    await expect(page.getByRole('alert')).toContainText('Groq rejected the API key');
    await expect(page.locator('[name="patientName"]')).toHaveValue('Test Patient');
    await expect(page.locator('[name="symptoms"]')).toHaveValue('Test symptoms');
    await expect(page.locator('[name="apiKey"]')).toHaveValue('gsk_test_only');
    await expect(page.getByRole('list', { name: 'Selected reports' })).toContainText('report.pdf');
    await page.locator('[name="apiKey"]').fill('gsk_replacement_test');
    await page.getByRole('button', { name: 'Generate Report' }).click();
    await expect(page.getByRole('heading', { name: 'Your Medical Summary', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Back to Form' }).click();
    await expect(page.locator('[name="medications"]')).toHaveValue('Test medicine');
    await expect(page.getByRole('list', { name: 'Selected reports' })).toContainText('report.pdf');
    await page.getByRole('button', { name: 'Remove report.pdf' }).click();
    await expect(page.getByRole('list', { name: 'Selected reports' })).toHaveCount(0);
});

test('scanned PDFs use real local OCR and block generation until reading finishes', async ({ page }) => {
    const externalRequests = [];
    const pageErrors = [];
    let prompt = '';
    page.on('request', (request) => { if (!request.url().startsWith('http://127.0.0.1:4173')) externalRequests.push(request.url()); });
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.goto('/');
    await fillForm(page);
    await upload(page, await scanFixture(page), 'scan.pdf');
    await expect(page.getByRole('button', { name: /Reading Reports/ })).toBeDisabled();
    await expect(page.getByRole('list', { name: 'Selected reports' })).toContainText('scan.pdf', { timeout: 60_000 });
    await expect(page.getByText(/OCR was used on pages 1/)).toBeVisible();
    expect(externalRequests).toEqual([]);
    expect(pageErrors).toEqual([]);
    await page.route('https://api.groq.com/**', (route) => {
        prompt = route.request().postDataJSON().messages[0].content;
        return route.fulfill({ contentType: 'application/json', body: JSON.stringify(success) });
    });
    await page.getByRole('button', { name: 'Generate Report' }).click();
    await expect(page.getByRole('heading', { name: 'Your Medical Summary', exact: true })).toBeVisible();
    expect(prompt).toMatch(/Hemoglobin/i);
    expect(prompt).toContain('12.4');
    await expect(page.getByText(/OCR was used on pages 1/)).toBeVisible();
});

test('scanned PDFs with OCR disabled produce an explicit empty-extraction error', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('checkbox').uncheck();
    await upload(page, await scanFixture(page), 'scan.pdf');
    await expect(page.getByRole('alert')).toContainText('Enable OCR');
    await expect(page.getByRole('list', { name: 'Selected reports' })).toHaveCount(0);
});

test('page omissions remain visible before generation and in the finished report', async ({ page }) => {
    await page.goto('/');
    await fillForm(page, 'mock');
    await upload(page, textPdf(31), 'long.pdf');
    await expect(page.getByText(/long.pdf: processed 30 of 31 pages/)).toBeVisible();
    await page.getByRole('button', { name: 'Generate Report' }).click();
    await expect(page.getByRole('button', { name: 'Back to Form' })).toBeVisible();
    await expect(page.getByText(/long.pdf: processed 30 of 31 pages/)).toBeVisible();
});
