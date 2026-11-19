import { useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ThemeProvider } from './context/ThemeContext';
import { ManhwaProvider, useManhwa } from './context/ManhwaContext';
import { Navbar } from './components/promiseme/Navbar';
import { OriginalsView } from './components/promiseme/OriginalsView';
import { ManhwaReaderView } from './components/promiseme/ManhwaReaderView';
import { UploadManhwaView } from './components/promiseme/UploadManhwaView';
import { CharactersSectionView } from './components/promiseme/CharactersSectionView';
import { VoicesSectionView } from './components/promiseme/VoicesSectionView';
import { RedditCommunityView } from './components/promiseme/RedditCommunityView';
import { AskAiView } from './components/promiseme/AskAiView';
import { AboutView } from './components/promiseme/AboutView';
import { ThemeStudioModal } from './components/promiseme/ThemeStudioModal';

function ManhwaToastList() {
  const { toasts, dismissToast } = useManhwa();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-lg dark:border-slate-800 dark:bg-slate-900"
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 accent-text" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
          ) : (
            <Info className="h-5 w-5 shrink-0 accent-text" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {toast.title}
            </p>
            {toast.message && (
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {toast.message}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label={`Dismiss ${toast.title}`}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

function PromiseMeShell() {
  const { activeSection, setActiveSection } = useManhwa();
  const [themeStudioOpen, setThemeStudioOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900 dark:bg-[#0B0D10] dark:text-slate-100">
      <Navbar onOpenThemeStudio={() => setThemeStudioOpen(true)} />

      <main className="flex-1">
        {activeSection === 'originals' && <OriginalsView />}
        {activeSection === 'reader' && <ManhwaReaderView />}
        {activeSection === 'upload' && <UploadManhwaView />}
        {activeSection === 'characters' && <CharactersSectionView />}
        {activeSection === 'voices' && <VoicesSectionView />}
        {activeSection === 'community' && <RedditCommunityView />}
        {activeSection === 'ask-ai' && <AskAiView />}
        {activeSection === 'about' && <AboutView />}
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-8 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="font-display text-base font-extrabold text-slate-900 dark:text-white">
              promiseme.com
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              High-graphics Manhwa, PDF Chapters, Characters, Voices & Verification-Free Community.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <button type="button" onClick={() => setActiveSection('originals')}>
              Originals
            </button>
            <button type="button" onClick={() => setActiveSection('upload')}>
              Upload Manhwa
            </button>
            <button type="button" onClick={() => setActiveSection('characters')}>
              Characters
            </button>
            <button type="button" onClick={() => setActiveSection('voices')}>
              Voices
            </button>
            <button type="button" onClick={() => setActiveSection('community')}>
              Community
            </button>
            <button type="button" onClick={() => setActiveSection('ask-ai')}>
              Ask AI
            </button>
            <button type="button" onClick={() => setActiveSection('about')}>
              About
            </button>
          </div>
        </div>
      </footer>

      <ThemeStudioModal
        open={themeStudioOpen}
        onClose={() => setThemeStudioOpen(false)}
      />
      <ManhwaToastList />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ManhwaProvider>
        <PromiseMeShell />
      </ManhwaProvider>
    </ThemeProvider>
  );
}
