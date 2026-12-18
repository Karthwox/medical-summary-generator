import React, { useRef, useState } from 'react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { TextArea } from './ui/TextArea';
import { FileUpload } from './FileUpload';
import { InputCoverageNotice } from './InputCoverageNotice';
import { buildRequestContext } from '../services/requestContext';
import { FileText, Activity, Pill, Beaker, AlertCircle, Sparkles, UploadCloud } from 'lucide-react';
import { motion as Motion } from 'framer-motion';

export function InputForm({ formData, setFormData, onSubmit, isGenerating }) {
    const [isReadingFiles, setIsReadingFiles] = useState(false);
    const readingFiles = useRef(false);
    const { notices } = buildRequestContext(formData);

    const handleProcessingChange = (processing) => {
        readingFiles.current = processing;
        setIsReadingFiles(processing);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleFilesAdded = (files) => {
        setFormData(prev => ({
            ...prev,
            attachments: [...prev.attachments, ...files]
        }));
    };

    const handleFileRemoved = (id) => {
        setFormData(prev => ({
            ...prev,
            attachments: prev.attachments.filter((file) => file.id !== id)
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (readingFiles.current || isGenerating) return;
        onSubmit(formData);
    };

    const containerVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.5, staggerChildren: 0.1 } }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 10 },
        visible: { opacity: 1, y: 0 }
    };

    return (
        <Motion.form
            onSubmit={handleSubmit}
            className="max-w-3xl mx-auto space-y-6"
            initial="hidden"
            animate="visible"
            variants={containerVariants}
        >
            <div className="text-center mb-8">
                <Motion.div
                    className="inline-flex items-center justify-center p-3 bg-medical-50 text-medical-600 rounded-full mb-4 shadow-sm dark:bg-medical-900/30 dark:text-medical-400"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15 }}
                >
                    <Sparkles className="w-6 h-6" />
                </Motion.div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Create Medical Summary</h2>
                <p className="text-slate-500 dark:text-slate-400">
                    Enter patient details or upload reports. Our AI will generate a professional summary.
                </p>
            </div>

            <Motion.div variants={itemVariants} className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2 mb-4 text-medical-900 dark:text-medical-100 font-medium border-b border-slate-100 dark:border-slate-700 pb-2">
                    <FileText className="w-5 h-5 text-medical-500" />
                    <h3>Patient Demographics</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Input
                        label="Patient Name"
                        name="patientName"
                        maxLength={120}
                        value={formData.patientName}
                        onChange={handleChange}
                        placeholder="e.g. Priya Nair"
                        required
                        className="dark:bg-slate-700 dark:border-slate-600 dark:text-white dark:placeholder-slate-400"
                    />
                    <Input
                        label="Age"
                        name="age"
                        type="number"
                        min={0}
                        max={130}
                        value={formData.age}
                        onChange={handleChange}
                        placeholder="e.g. 34"
                        required
                        className="dark:bg-slate-700 dark:border-slate-600 dark:text-white dark:placeholder-slate-400"
                    />
                    <div className="w-full">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Gender</label>
                        <select
                            name="gender"
                            value={formData.gender}
                            onChange={handleChange}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-medical-500 focus:outline-none focus:ring-1 focus:ring-medical-500 transition-colors shadow-sm"
                        >
                            <option>Male</option>
                            <option>Female</option>
                            <option>Other</option>
                        </select>
                    </div>
                </div>
            </Motion.div>

            <Motion.div variants={itemVariants} className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2 mb-4 text-medical-900 dark:text-medical-100 font-medium border-b border-slate-100 dark:border-slate-700 pb-2">
                    <UploadCloud className="w-5 h-5 text-medical-500" />
                    <h3>Upload Reports (PDF)</h3>
                </div>
                <FileUpload files={formData.attachments} onAdd={handleFilesAdded} onRemove={handleFileRemoved} onProcessingChange={handleProcessingChange} />
            </Motion.div>

            <Motion.div variants={itemVariants} className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2 mb-4 text-medical-900 dark:text-medical-100 font-medium border-b border-slate-100 dark:border-slate-700 pb-2">
                    <Activity className="w-5 h-5 text-medical-500" />
                    <h3>Presenting Symptoms & History</h3>
                </div>
                <TextArea
                    label="Symptoms & Timeline"
                    name="symptoms"
                        maxLength={4000}
                    value={formData.symptoms}
                    onChange={handleChange}
                    placeholder="- Tired for about 6 weeks&#10;- Out of breath on stairs"
                    className="min-h-[120px] dark:bg-slate-700 dark:border-slate-600 dark:text-white dark:placeholder-slate-400"
                    required
                />
            </Motion.div>

            <Motion.div variants={itemVariants} className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2 mb-4 text-medical-900 dark:text-medical-100 font-medium border-b border-slate-100 dark:border-slate-700 pb-2">
                    <Pill className="w-5 h-5 text-medical-500" />
                    <h3>Medications Prescribed</h3>
                </div>
                <TextArea
                    label="Medications (Name, Dosage, Duration)"
                    name="medications"
                        maxLength={4000}
                    value={formData.medications}
                    onChange={handleChange}
                    placeholder="- Ferrous sulfate 325 mg, once a day&#10;- Vitamin C 500 mg, with the iron tablet"
                    className="min-h-[100px] dark:bg-slate-700 dark:border-slate-600 dark:text-white dark:placeholder-slate-400"
                    required
                />
            </Motion.div>

            <Motion.div variants={itemVariants} className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2 mb-4 text-medical-900 dark:text-medical-100 font-medium border-b border-slate-100 dark:border-slate-700 pb-2">
                    <Beaker className="w-5 h-5 text-medical-500" />
                    <h3>Lab Investigations (Optional)</h3>
                </div>
                <TextArea
                    label="Relevant Lab Results"
                    name="labResults"
                        maxLength={4000}
                    value={formData.labResults}
                    onChange={handleChange}
                    placeholder="Haemoglobin: 9.8 g/dL&#10;Ferritin: 8 ng/mL&#10;MCV: 72 fL"
                    className="min-h-[80px] dark:bg-slate-700 dark:border-slate-600 dark:text-white dark:placeholder-slate-400"
                />
            </Motion.div>

            <Motion.div variants={itemVariants} className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2 mb-4 text-medical-900 dark:text-medical-100 font-medium border-b border-slate-100 dark:border-slate-700 pb-2">
                    <AlertCircle className="w-5 h-5 text-medical-500" />
                    <h3>Additional Notes / API Key</h3>
                </div>
                <Input
                    label='Groq API key (kept in memory for this visit). Type "mock" for a demo.'
                    name="apiKey"
                    value={formData.apiKey}
                    onChange={handleChange}
                    placeholder="gsk_..."
                    type="password"
                    autoComplete="off"
                    maxLength={200}
                    className="dark:bg-slate-700 dark:border-slate-600 dark:text-white dark:placeholder-slate-400"
                />
            </Motion.div>

            <InputCoverageNotice notices={notices} />

            <Motion.div variants={itemVariants} className="flex justify-center pt-4">
                <Button
                    type="submit"
                    size="lg"
                    className="w-full md:w-auto min-w-[200px]"
                    disabled={isGenerating || isReadingFiles}
                >
                    {isGenerating ? (
                        <span className="flex items-center gap-2">
                            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Generating Summary...
                        </span>
                    ) : (
                        <span className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4" />
                            {isReadingFiles ? 'Reading Reports...' : 'Generate Report'}
                        </span>
                    )}
                </Button>
            </Motion.div>
        </Motion.form>
    );
}
