import { useState } from 'react';
import { Menu, Moon, Palette, Search, Sun, Upload, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useManhwa } from '../../context/ManhwaContext';
import { PlatformSection } from '../../types/manhwa';
import { GlobalSearch } from './GlobalSearch';

interface NavbarProps {
  onOpenThemeStudio: () => void;
}

const NAV_LINKS: { id: PlatformSection; label: string }[] = [
  { id: 'originals', label: 'Originals' },
  { id: 'characters', label: 'Characters' },
  { id: 'voices', label: 'Voices' },
  { id: 'community', label: 'Community' },
  { id: 'ask-ai', label: 'Ask AI' },
  { id: 'about', label: 'About' },
];

export function Navbar({ onOpenThemeStudio }: NavbarProps) {
  const { resolvedTheme, setThemeMode } = useTheme();
  const { activeSection, setActiveSection } = useManhwa();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0B0D10]/95">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-3 sm:px-6">
        {/* Zone 1: promiseme.com Wordmark */}
        <button
          type="button"
          onClick={() => setActiveSection('originals')}
          className="inline-flex items-center gap-2.5 text-left shrink-0 whitespace-nowrap"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg accent-bg font-display text-sm font-extrabold"
          >
            P
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
            promiseme.com
          </span>
        </button>

        {/* Zone 2: Single-line Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 text-sm font-semibold md:flex"
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              activeSection === item.id ||
              (item.id === 'originals' && activeSection === 'reader');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                  isActive
                    ? 'accent-text border-[var(--accent)]'
                    : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Global search (inline on wide screens) */}
        <div className="hidden min-w-0 max-w-xs flex-1 xl:block">
          <GlobalSearch enableShortcut />
        </div>

        {/* Zone 3: Theme/Color controls & Primary Upload CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((v) => !v);
              setMobileOpen(false);
            }}
            aria-label={searchOpen ? 'Close search' : 'Open search'}
            aria-expanded={searchOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 xl:hidden"
          >
            {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() =>
              setThemeMode(resolvedTheme === 'dark' ? 'light' : 'dark')
            }
            aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenThemeStudio}
            aria-label="Customize website colors"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Palette className="h-3.5 w-3.5 accent-text" />
            <span className="hidden sm:inline">Colors</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('upload')}
            className="hidden items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold accent-bg transition-colors whitespace-nowrap shrink-0 sm:inline-flex"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileOpen((v) => !v);
              setSearchOpen(false);
            }}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#0B0D10] sm:px-6 xl:hidden">
          <div className="mx-auto max-w-7xl">
            <GlobalSearch autoFocus onDone={() => setSearchOpen(false)} />
          </div>
        </div>
      )}

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#0B0D10] md:hidden">
          <div className="flex flex-col gap-1.5">
            {NAV_LINKS.map((item) => {
              const isActive =
                activeSection === item.id ||
                (item.id === 'originals' && activeSection === 'reader');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.id);
                    setMobileOpen(false);
                  }}
                  className={`rounded-xl px-3 py-2 text-left text-sm font-semibold ${
                    isActive
                      ? 'accent-soft-bg'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setActiveSection('upload');
                setMobileOpen(false);
              }}
              className="mt-1 rounded-xl px-3 py-2 text-left text-sm font-bold accent-bg"
            >
              Upload Manhwa
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
