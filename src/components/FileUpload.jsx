import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, FileText, X, AlertCircle, Loader2 } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';

// Set worker source for PDF.js
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export function FileUpload({ onFilesProcessed }) {
    const [files, setFiles] = useState([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState(null);

    const processFile = async (file) => {
        if (file.type === 'application/pdf') {
            // Extract text from PDF
            try {
                const arrayBuffer = await file.arrayBuffer();
                const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
                let fullText = '';

                for (let i = 1; i <= pdf.numPages; i++) {
                    const page = await pdf.getPage(i);
                    const textContent = await page.getTextContent();
                    const pageText = textContent.items.map(item => item.str).join(' ');
                    fullText += `\n--- Page ${i} ---\n${pageText}`;
                }
                return { type: 'text', content: fullText, name: file.name };
            } catch (e) {
                console.error("PDF Error", e);
                throw new Error(`Failed to read PDF: ${file.name}`);
            }
        } else if (file.type.startsWith('image/')) {
            // Convert image to base64
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve({ type: 'image', content: reader.result, name: file.name });
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
        }
        return null;
    };

    const onDrop = useCallback(async (acceptedFiles) => {
        setIsProcessing(true);
        setError(null);

        try {
            const processed = await Promise.all(acceptedFiles.map(processFile));
            // Add valid files to state
            const validFiles = processed.filter(f => f !== null);

            setFiles(prev => [...prev, ...validFiles]);
            onFilesProcessed(validFiles); // Pass up to parent form
        } catch (err) {
            setError(err.message || "Failed to process files");
        } finally {
            setIsProcessing(false);
        }
    }, [onFilesProcessed]);

    const removeFile = (index) => {
        setFiles(prev => {
            const newFiles = [...prev];
            newFiles.splice(index, 1);
            return newFiles;
        });
        // Note: We might need a cleanup callback if we want to fully sync remove logic with parent
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'application/pdf': ['.pdf'],
            'image/*': ['.png', '.jpg', '.jpeg', '.webp']
        },
        maxSize: 5 * 1024 * 1024 // 5MB limit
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
                    <p className="text-xs text-slate-400">PDF, JPG, PNG (Max 5MB)</p>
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
                                onClick={() => removeFile(idx)}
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
