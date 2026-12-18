import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { extractPdf, ocrScale } from './pdfExtraction';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

async function within(promise, milliseconds, message, onTimeout = () => {}) {
    let timer;
    try {
        return await Promise.race([
            promise,
            new Promise((_, reject) => {
                timer = setTimeout(() => {
                    onTimeout();
                    reject(new Error(message));
                }, milliseconds);
            }),
        ]);
    } finally {
        clearTimeout(timer);
    }
}

export async function readPdf(file, { enableOcr = true, onProgress = () => {} } = {}) {
    let worker;
    let workerPromise;
    let closed = false;
    const deadline = Date.now() + 120_000;
    let currentPage;

    const loadPdf = async (data) => {
        const task = pdfjsLib.getDocument({ data, isEvalSupported: false });
        try {
            return await within(task.promise, 30_000, `Reading ${file.name} took too long. Try a smaller PDF.`, () => { void task.destroy(); });
        } catch (error) {
            await task.destroy();
            throw error;
        }
    };
    const getWorker = async () => {
        if (!workerPromise) {
            const { createWorker } = await import('tesseract.js');
            const assets = new URL(`${import.meta.env.BASE_URL}ocr/`, window.location.href).href;
            workerPromise = createWorker('eng', 1, {
                workerPath: `${assets}worker.min.js`, corePath: assets, langPath: assets,
                workerBlobURL: false, cacheMethod: 'none',
                logger: ({ status, progress }) => {
                    if (!closed && currentPage) onProgress({ ...currentPage, stage: 'ocr', status, progress });
                },
                errorHandler: () => {},
            });
            // Release a worker even if initialization completes after a timeout.
            workerPromise.then((created) => {
                if (closed) void created.terminate();
                else worker = created;
            }, () => {});
        }
        return workerPromise;
    };
    const recognizePage = async (page, pageInfo) => {
        currentPage = pageInfo;
        const remaining = () => Math.max(1, Math.min(45_000, deadline - Date.now()));
        if (Date.now() >= deadline) throw new Error(`OCR for ${file.name} reached its time limit. Try fewer pages.`);
        const reader = await within(getWorker(), remaining(), `Could not prepare OCR for ${file.name}. Try again.`);
        const unscaled = page.getViewport({ scale: 1 });
        const scale = ocrScale(unscaled.width, unscaled.height);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        try {
            const render = page.render({ canvasContext: canvas.getContext('2d'), viewport, background: 'rgb(255,255,255)' });
            await within(render.promise, remaining(), `Rendering ${file.name} took too long.`, () => render.cancel());
            const result = await within(reader.recognize(canvas), remaining(), `OCR for ${file.name} took too long. Try a clearer or smaller scan.`);
            return result.data.text || '';
        } finally {
            canvas.width = 0;
            canvas.height = 0;
        }
    };
    try {
        return await extractPdf(file, { loadPdf, recognizePage: enableOcr ? recognizePage : undefined, onProgress });
    } finally {
        closed = true;
        if (worker) await worker.terminate();
    }
}
