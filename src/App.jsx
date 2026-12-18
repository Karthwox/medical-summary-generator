import React, { useRef, useState } from 'react';
import { InputForm } from './components/InputForm';
import { SummaryReport } from './components/SummaryReport';
import { Loader } from './components/Loader';
import { ThemeToggle } from './components/ThemeToggle';
import { generateSummary } from './services/ai';
import { createDraft } from './services/draft';

function App() {
  const [view, setView] = useState('input'); // input, loading, report
  const [reportData, setReportData] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [formData, setFormData] = useState(createDraft);
  const [errorMessage, setErrorMessage] = useState('');
  const requestPending = useRef(false);

  // Initialize theme on mount to prevent flash
  React.useEffect(() => {
    if (localStorage.getItem('theme') === 'dark' ||
      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const handleCustomSubmit = async (data) => {
    if (requestPending.current) return;
    requestPending.current = true;
    setErrorMessage('');
    setIsGenerating(true);
    setView('loading');

    try {
      // Call AI Service
      const result = await generateSummary(data);
      setReportData(result);
      setView('report');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not generate the summary. Please try again.');
      setView('input');
    } finally {
      requestPending.current = false;
      setIsGenerating(false);
    }
  };
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col transition-colors duration-300">
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 shadow-sm transition-colors duration-300">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-medical-600 rounded-md flex items-center justify-center text-white font-bold shadow-sm">
              Rx
            </div>
            <h1 className="text-xl font-semibold text-slate-800 dark:text-white">Medical Summary Generator</h1>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto px-4 py-8 w-full">
        <div className="mb-6">
          {/* Progress Tracker could go here */}
        </div>

        {view === 'input' && (
          <>
            {errorMessage && (
              <div role="alert" className="mx-auto mb-6 max-w-3xl rounded-lg border border-red-300 bg-red-50 p-4 text-red-900">
                <p className="font-semibold">Could not generate your summary</p>
                <p>{errorMessage}</p>
                <p className="mt-2 text-sm">Your entries and uploaded reports are still here. Correct the problem and try again.</p>
              </div>
            )}
            <InputForm formData={formData} setFormData={setFormData} onSubmit={handleCustomSubmit} isGenerating={isGenerating} />
          </>
        )}

        {view === 'loading' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 min-h-[400px] flex items-center justify-center">
            <Loader />
          </div>
        )}

        {view === 'report' && reportData && (
          <SummaryReport data={reportData} onReset={() => setView('input')} />
        )}
      </main>
    </div>
  );
}

export default App;
