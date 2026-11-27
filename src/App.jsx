import React, { useState } from 'react';
import { InputForm } from './components/InputForm';
import { SummaryReport } from './components/SummaryReport';
import { Loader } from './components/Loader';
import { ThemeToggle } from './components/ThemeToggle';
import { generateSummary } from './services/ai';

function App() {
  const [view, setView] = useState('input'); // input, loading, report
  const [reportData, setReportData] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);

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
    setIsGenerating(true);
    setView('loading');

    try {
      // Call AI Service
      const result = await generateSummary(data);
      setReportData(result);
      setView('report');
    } catch (error) {
      console.error(error);
      alert(`Failed to generate summary: ${error.message}\n\nPlease check your API key and try again.`);
      setView('input');
    } finally {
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
          <InputForm onSubmit={handleCustomSubmit} isGenerating={isGenerating} />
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
