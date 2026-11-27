import React from 'react';
import { motion } from 'framer-motion';

export function Loader() {
    return (
        <div className="flex flex-col items-center justify-center p-12 text-center">
            <div className="relative w-24 h-24 mb-8">
                <motion.div
                    className="absolute inset-0 border-4 border-medical-200 rounded-full"
                />
                <motion.div
                    className="absolute inset-0 border-4 border-medical-600 rounded-full border-t-transparent"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                    <svg className="w-8 h-8 text-medical-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                    </svg>
                </div>
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Analyzing Medical Data</h3>
            <p className="text-slate-500 max-w-md">
                Our AI is reviewing symptoms, medications, and labs to generate a comprehensive clinical summary...
            </p>
        </div>
    );
}
