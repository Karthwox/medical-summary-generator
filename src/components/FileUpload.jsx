import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, FileText, X, AlertCircle, Loader2 } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
// Bundle the PDF worker with the app instead of loading code from a CDN.
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MAX_FILES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;   // 5 MB per file
const MAX_PAGES = 30;                      // per PDF
const MAX_TEXT_CHARS = 40000;              // per PDF

// Check the file's real type from its first bytes, not its name or the
// browser's guess: a PDF always starts with "%PDF-".
const isRealPdf = async (file) => {
    const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
    return String.fromCharCode(...head) === '%PDF-';
};

// Controlled by the parent form: `files` is the single source of truth, so a
// removed file is really removed and never sent to the AI.
export function FileUpload({ files, onAdd, onRemove }) {
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState(null);

    const processFile = async (file) => {
        if (!(await isRealPdf(file))) {
            throw new Error(`${file.name} is not a valid PDF.`);
        }
        try {
            const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
            const pages = Math.min(pdf.numPages, MAX_PAGES);
            let fullText = '';
            for (let i = 1; i <= pages && fullText.length < MAX_TEXT_CHARS; i++) {
                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();
                fullText += `\n--- Page ${i} ---\n${textContent.items.map(item => item.str).join(' ')}`;
            }
            if (pdf.numPages > MAX_PAGES) fullText += `\n[Only the first ${MAX_PAGES} pages were read.]`;
            return { type: 'text', content: fullText.slice(0, MAX_TEXT_CHARS), name: file.name.slice(0, 120) };
        } catch {
            throw new Error(`Could not read ${file.name}.`);
        }
    };

    const onDrop = useCallback(async (acceptedFiles, rejections) => {
        setError(null);
        if (rejections.length > 0) {
            setError(rejections[0].errors[0]?.code === 'file-too-large'
                ? 'Each file must be 5 MB or smaller.'
                : 'Only PDF files are supported.');
        }
        if (acceptedFiles.length === 0) return;
        if (files.length + acceptedFiles.length > MAX_FILES) {
            setError(`You can upload up to ${MAX_FILES} files.`);
            return;
        }

        setIsProcessing(true);
        try {
            const processed = await Promise.all(acceptedFiles.map(processFile));
            onAdd(processed);
        } catch (err) {
            setError(err.message || 'Failed to process files.');
        } finally {
            setIsProcessing(false);
        }
    }, [files.length, onAdd]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'application/pdf': ['.pdf'] },
        maxSize: MAX_FILE_BYTES,
        maxFiles: MAX_FILES
    });

    return (
        <div className="w-full">
            <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer
          ${isDragActive ? 'border-medical-500 bg-medical-50' : 'border-slate-300 hover:border-medical-400 bg-slate-50 dark:bg-slate-800 dark:border-slate-600'}
        `}
            >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
                    {isProcessing ? (
                        <Loader2 className="w-8 h-8 animate-spin text-medical-500" />
                    ) : (
                        <UploadCloud className="w-8 h-8" />
                    )}
                    <p className="text-sm font-medium">
                        {isDragActive ? "Drop files here..." : "Click or drag to upload medical reports"}
                    </p>
                    <p className="text-xs text-slate-400">PDF only, up to 5 files of 5 MB each. Files are read in your browser.</p>
                </div>
            </div>

            {error && (
                <div className="mt-2 flex items-center gap-2 text-red-500 text-sm">
                    <AlertCircle className="w-4 h-4" /> {error}
                </div>
            )}

            {files.length > 0 && (
                <div className="mt-4 space-y-2">
                    {files.map((file, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 bg-white dark:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-600 shadow-sm">
                            <div className="flex items-center gap-2 overflow-hidden">
                                <FileText className="w-4 h-4 text-medical-500 shrink-0" />
                                <span className="text-sm truncate dark:text-slate-200">{file.name}</span>
                                <span className="text-xs text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded uppercase">
                                    {file.type}
                                </span>
                            </div>
                            <button
                                type="button"
                                aria-label={`Remove ${file.name}`}
                                onClick={() => onRemove(idx)}
                                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-600 rounded text-slate-400 dark:text-slate-300 transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
