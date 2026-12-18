import { useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, FileText, X, AlertCircle, Loader2 } from 'lucide-react';
import { readPdf } from '../services/readPdf';
import { PDF_LIMITS } from '../services/pdfExtraction';

export function FileUpload({ files, onAdd, onRemove, onProcessingChange }) {
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState('');
    const [progress, setProgress] = useState(null);
    const [enableOcr, setEnableOcr] = useState(true);
    const processing = useRef(false);

    const onDrop = async (acceptedFiles, rejections) => {
        if (processing.current) return;
        const errors = rejections.map(({ file, errors: reasons }) => reasons.some((reason) => reason.code === 'file-too-large')
            ? `${file.name}: each file must be 5 MB or smaller.`
            : `${file.name}: only PDF files are supported.`);
        setError(errors.join(' '));
        if (acceptedFiles.length === 0) return;
        if (files.length + acceptedFiles.length > PDF_LIMITS.files) {
            setError(`You can upload up to ${PDF_LIMITS.files} files. Remove a report before adding more.`);
            return;
        }
        processing.current = true;
        setIsProcessing(true);
        onProcessingChange(true);
        try {
            // Sequential reading bounds the number of canvases and OCR workers.
            for (const file of acceptedFiles) {
                setProgress({ name: file.name, stage: 'text' });
                try {
                    const result = await readPdf(file, {
                        enableOcr,
                        onProgress: (value) => setProgress({ name: file.name, ...value }),
                    });
                    onAdd([{ ...result, id: crypto.randomUUID() }]);
                } catch (failure) {
                    errors.push(failure instanceof Error ? failure.message : `Could not read ${file.name}.`);
                }
            }
            setError(errors.join(' '));
        } finally {
            processing.current = false;
            setIsProcessing(false);
            setProgress(null);
            onProcessingChange(false);
        }
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop, accept: { 'application/pdf': ['.pdf'] },
        maxSize: PDF_LIMITS.fileBytes, maxFiles: PDF_LIMITS.files, disabled: isProcessing,
    });

    return (
        <div className="w-full">
            <div {...getRootProps()} className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${isProcessing ? 'cursor-wait' : 'cursor-pointer'} ${isDragActive ? 'border-medical-500 bg-medical-50' : 'border-slate-300 bg-slate-50 hover:border-medical-400 dark:border-slate-600 dark:bg-slate-800'}`}>
                <input {...getInputProps({ 'aria-label': 'Upload PDF reports' })} />
                <div className="flex flex-col items-center gap-2 text-slate-500 dark:text-slate-400">
                    {isProcessing ? <Loader2 className="h-8 w-8 animate-spin" /> : <UploadCloud className="h-8 w-8" />}
                    <p className="text-sm font-medium">{isProcessing ? 'Reading your reports...' : isDragActive ? 'Drop files here...' : 'Click or drag to upload medical reports'}</p>
                    <p className="text-xs">PDF only, up to 5 files of 5 MB each. Files are read on your device.</p>
                </div>
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <input type="checkbox" checked={enableOcr} disabled={isProcessing} onChange={(event) => setEnableOcr(event.target.checked)} />
                Use English OCR for scanned pages on this device
            </label>
            {progress && (
                <p role="status" aria-live="polite" className="mt-3 text-sm text-medical-700 dark:text-medical-300">
                    {progress.name}: {progress.stage === 'ocr' ? 'Reading scanned text' : 'Reading PDF text'}
                    {progress.page ? ` — page ${progress.page} of ${progress.totalPages}` : ''}
                    {progress.stage === 'ocr' && progress.status === 'recognizing text' ? ` (${Math.round((progress.progress || 0) * 100)}%)` : ''}
                </p>
            )}
            {error && <div role="alert" className="mt-3 flex items-start gap-2 text-sm text-red-600"><AlertCircle className="h-5 w-5 shrink-0" /><p>{error}</p></div>}
            {files.length > 0 && (
                <ul className="mt-4 space-y-2" aria-label="Selected reports">
                    {files.map((file) => (
                        <li key={file.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-600 dark:bg-slate-700">
                            <div className="min-w-0">
                                <span className="flex items-center gap-2 text-sm dark:text-slate-200"><FileText className="h-4 w-4 shrink-0 text-medical-500" /><span className="truncate">{file.name}</span></span>
                                {file.extraction && <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">Processed {file.extraction.pagesRead} of {file.extraction.totalPages} pages · {file.content.length.toLocaleString()} text characters retained</p>}
                            </div>
                            <button type="button" disabled={isProcessing} aria-label={`Remove ${file.name}`} onClick={() => onRemove(file.id)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-red-500 disabled:opacity-40 dark:hover:bg-slate-600"><X className="h-4 w-4" /></button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
