import React, { useRef } from 'react';
import { motion as Motion } from 'framer-motion';
import { Share2, Download, Printer, CheckCircle, AlertTriangle, AlertCircle, Calendar } from 'lucide-react';
import { Button } from './ui/Button';
import html2pdf from 'html2pdf.js';
import DOMPurify from 'dompurify';
import { InputCoverageNotice } from './InputCoverageNotice';

// The AI's HTML is untrusted (uploaded documents can try to inject markup),
// so only basic formatting tags survive, with no attributes at all.
const cleanHtml = (html) => DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['p', 'b', 'strong', 'i', 'em', 'ul', 'ol', 'li', 'br'],
    ALLOWED_ATTR: []
});

// Abnormal results stand out in amber, critical ones in red, normal ones in
// green. Anything else (e.g. a medicine's type) gets a neutral badge.
const statusStyle = (status = '') => {
    const s = status.toLowerCase();
    if (/critical|very high|very low|urgent/.test(s)) return 'bg-red-100 text-red-800';
    if (/high|low|elevated|raised|abnormal|reduced/.test(s)) return 'bg-amber-100 text-amber-800';
    if (/normal|within|healthy/.test(s)) return 'bg-green-100 text-green-800';
    return 'bg-slate-100 text-slate-700';
};

export function SummaryReport({ data, onReset }) {
    const reportRef = useRef();

    const handleDownload = () => {
        const element = reportRef.current;
        const opt = {
            margin: 0.5,
            filename: `Medical_Summary_${(data.patient.name || 'Patient').replace(/[^A-Za-z0-9]+/g, '_').slice(0, 60)}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
        };
        html2pdf().set(opt).from(element).save();
    };

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { duration: 0.5 } }
    };

    return (
        <Motion.div
            className="space-y-6"
            initial="hidden"
            animate="visible"
            variants={containerVariants}
        >
            <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-slate-200 print:hidden">
                <Button variant="ghost" onClick={onReset}>← Back to Form</Button>
                <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => window.print()} className="hidden md:inline-flex gap-2">
                        <Printer className="w-4 h-4" /> Print
                    </Button>
                    <Button onClick={handleDownload} className="gap-2">
                        <Download className="w-4 h-4" /> Download PDF
                    </Button>
                </div>
            </div>

            <div ref={reportRef} className="bg-white p-8 md:p-12 rounded-xl shadow-lg border border-slate-100 min-h-[800px] print:shadow-none print:border-none">
                {/* Header */}
                <header className="border-b-4 border-medical-600 pb-6 mb-8">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 bg-medical-50 text-medical-600 flex items-center justify-center rounded-lg shadow-sm">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                            </svg>
                        </div>
                        <h1 className="text-3xl font-bold text-slate-900">{data.title || "Your Medical Summary"}</h1>
                    </div>
                    <p className="text-xl text-slate-600 font-medium">Your records, explained in plain language</p>
                </header>

                <InputCoverageNotice notices={data.inputNotices} />

                {/* Patient Info Block */}
                <div className="bg-medical-50 rounded-lg p-6 mb-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-medical-600 mb-1">Patient Name</p>
                        <p className="text-lg font-bold text-slate-900">{data.patient.name}</p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-medical-600 mb-1">Age / Sex</p>
                        <p className="text-lg font-bold text-slate-900">{data.patient.age} / {data.patient.gender}</p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-medical-600 mb-1">Date</p>
                        <p className="text-lg font-bold text-slate-900">{new Date().toLocaleDateString()}</p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-medical-600 mb-1">Generated By</p>
                        <p className="text-lg font-bold text-slate-900">AI Assistant</p>
                    </div>
                </div>

                {/* One Line Summary */}
                <section className="mb-10 p-6 border-l-4 border-medical-500 bg-white shadow-sm rounded-r-lg">
                    <h3 className="text-lg font-bold text-medical-700 mb-2 flex items-center gap-2">
                        <Share2 className="w-5 h-5" /> In short
                    </h3>
                    <p className="text-slate-800 text-lg leading-relaxed italic">
                        "{data.oneLineSummary}"
                    </p>
                </section>

                {/* Sections Loop */}
                <div className="space-y-10">
                    {data.sections.map((section, idx) => (
                        <section key={idx}>
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-1.5 h-8 bg-medical-600 rounded-full" />
                                <h2 className="text-2xl font-bold text-medical-700">{idx + 1}. {section.title}</h2>
                            </div>

                            {/* Free Text Content */}
                            {section.content && (
                                <div className="report-prose max-w-none mb-6 text-slate-700" dangerouslySetInnerHTML={{ __html: cleanHtml(section.content) }} />
                            )}

                            {/* Structured Items (Medications, Lab Results, etc.) */}
                            {section.items && (
                                <div className="grid gap-4">
                                    {section.items.map((item, itemIdx) => (
                                        <div key={itemIdx} className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                                            <div className="flex justify-between items-start mb-2">
                                                <h4 className="font-bold text-slate-900 text-lg">{item.name}</h4>
                                                {item.status && (
                                                    <span className={`px-2 py-1 rounded-md text-xs font-bold uppercase tracking-wide ${statusStyle(item.status)}`}>
                                                        {item.status}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="grid md:grid-cols-2 gap-4 text-sm">
                                                {item.details.map((detail, dIdx) => (
                                                    <div key={dIdx}>
                                                        <span className="font-semibold text-slate-600">{detail.label}: </span>
                                                        <span className="text-slate-900">{detail.value}</span>
                                                    </div>
                                                ))}
                                            </div>
                                            {item.rationale && (
                                                <div className="mt-3 pt-3 border-t border-slate-200">
                                                    <span className="block text-xs font-bold uppercase tracking-wide text-medical-700 mb-1">What this means</span>
                                                    <span className="text-slate-700">{item.rationale}</span>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    ))}
                </div>

                {/* Red Flags */}
                <section className="mt-12 bg-red-50 border border-red-100 rounded-xl p-8">
                    <h3 className="text-xl font-bold text-red-700 mb-4 flex items-center gap-2">
                        <AlertTriangle className="w-6 h-6" /> When to get help
                    </h3>
                    <p className="text-red-900 mb-4 font-medium">Contact a doctor promptly if any of these happen:</p>
                    <ul className="space-y-2">
                        {data.redFlags.map((flag, idx) => (
                            <li key={idx} className="flex items-start gap-3">
                                <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                                <span className="text-red-800">{flag}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* Footer */}
                <footer className="mt-16 pt-8 border-t border-slate-200 text-center text-slate-400 text-sm">
                    This summary explains your records in plain language. It is not medical advice and does not replace your doctor.
                </footer>
            </div>
        </Motion.div>
    );
}
