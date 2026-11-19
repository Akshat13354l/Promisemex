import { useEffect, useState } from 'react';
import { Check, Monitor, Moon, RotateCcw, Sun, X } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { useTheme } from '../../context/ThemeContext';
import { useManhwa } from '../../context/ManhwaContext';
import { ThemeMode } from '../../types';
import {
  getAccessibleForeground,
  getContrastRatio,
  isValidHexColor,
  normalizeHexColor,
  PRESET_ACCENT_THEMES,
} from '../../utils/color';

interface ThemeStudioModalProps {
  open: boolean;
  onClose: () => void;
}

export function ThemeStudioModal({ open, onClose }: ThemeStudioModalProps) {
  const {
    themeMode,
    accentColor,
    previewAccentColor,
    setThemeMode,
    setPreviewAccentColor,
    applyAccentColor,
    resetAccentColor,
  } = useTheme();
  const { addToast } = useManhwa();

  const [hexInput, setHexInput] = useState(previewAccentColor);
  const [hexError, setHexError] = useState<string | null>(null);

  useEffect(() => {
    setHexInput(previewAccentColor);
  }, [previewAccentColor, open]);

  if (!open) return null;

  function handleHexChange(raw: string) {
    setHexInput(raw);
    const trimmed = raw.trim();
    const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
    if (isValidHexColor(withHash)) {
      setHexError(null);
      const norm = normalizeHexColor(withHash);
      if (norm) setPreviewAccentColor(norm);
    } else {
      setHexError('Use a valid HEX color like #008744 or #DC2626.');
    }
  }

  const fg = getAccessibleForeground(previewAccentColor);
  const contrast = getContrastRatio(previewAccentColor, fg);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-studio-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close color studio"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="h-5 w-5" />
        </button>

        <h2
          id="theme-studio-title"
          className="font-display text-xl font-bold text-slate-900 dark:text-white"
        >
          Theme & Color Studio
        </h2>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          Switch between Light, Dark, or System mode and customize promiseme.com accent colors live.
        </p>

        {/* Mode Switcher */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {(
            [
              { id: 'light', label: 'Light', icon: <Sun className="h-4 w-4" /> },
              { id: 'dark', label: 'Dark', icon: <Moon className="h-4 w-4" /> },
              { id: 'system', label: 'System', icon: <Monitor className="h-4 w-4" /> },
            ] as { id: ThemeMode; label: string; icon: React.ReactNode }[]
          ).map((m) => {
            const active = themeMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => setThemeMode(m.id)}
                className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'accent-border accent-soft-bg'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {m.icon}
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Presets */}
        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Curated Webtoon & Manga Themes
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PRESET_ACCENT_THEMES.map((preset) => {
              const selected =
                previewAccentColor.toUpperCase() === preset.hex.toUpperCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setHexError(null);
                    setPreviewAccentColor(preset.hex);
                  }}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${
                    selected
                      ? 'border-slate-900 bg-slate-50 dark:border-white dark:bg-slate-800'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded-sm"
                    style={{ backgroundColor: preset.hex }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {preset.name}
                    </p>
                    <p className="font-mono text-[10px] text-slate-500">
                      {preset.hex}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Picker & HEX Input + Live Preview */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <div className="flex items-end gap-3">
              <div>
                <label
                  htmlFor="modal-color-picker"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Picker
                </label>
                <input
                  id="modal-color-picker"
                  type="color"
                  value={previewAccentColor}
                  onChange={(e) => {
                    setHexError(null);
                    setPreviewAccentColor(e.target.value);
                  }}
                  className="h-10 w-14 cursor-pointer rounded-xl border border-slate-300 p-1 dark:border-slate-700"
                />
              </div>
              <div className="flex-1">
                <label
                  htmlFor="modal-hex-input"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Custom HEX
                </label>
                <input
                  id="modal-hex-input"
                  type="text"
                  value={hexInput}
                  onChange={(e) => handleHexChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>
            {hexError && <p className="text-xs text-rose-600">{hexError}</p>}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Live Preview</span>
              <span className="font-mono tabular-nums">
                {contrast}:1 {contrast >= 4.5 ? 'AA Pass' : 'Adjusted'}
              </span>
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              <span
                className="rounded-lg px-3 py-1.5 text-xs font-bold"
                style={{ backgroundColor: previewAccentColor, color: fg }}
              >
                Read Episode
              </span>
              <span
                className="text-xs font-semibold"
                style={{ color: previewAccentColor }}
              >
                Active Link
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <span className="text-xs text-slate-500">
            Saved: <strong className="font-mono">{accentColor}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                resetAccentColor();
                addToast({
                  type: 'info',
                  title: `Reset to ${BRAND_CONFIG.defaultAccentHex}`,
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              disabled={Boolean(hexError)}
              onClick={() => {
                applyAccentColor(previewAccentColor);
                addToast({
                  type: 'success',
                  title: `Applied accent ${previewAccentColor}`,
                });
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold accent-bg disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Apply Color</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
