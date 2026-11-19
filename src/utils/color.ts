export interface AccentThemePreset {
  id: string;
  name: string;
  hex: string;
  description: string;
}

export const PRESET_ACCENT_THEMES: AccentThemePreset[] = [
  {
    id: 'webtoon-emerald',
    name: 'Webtoon Emerald',
    hex: '#008744',
    description: 'Signature comic studio green',
  },
  {
    id: 'manga-crimson',
    name: 'Manga Crimson',
    hex: '#DC2626',
    description: 'High-energy action red',
  },
  {
    id: 'indigo',
    name: 'Midnight Indigo',
    hex: '#4F46E5',
    description: 'Deep editorial contrast',
  },
  {
    id: 'teal',
    name: 'Ocean Teal',
    hex: '#0F766E',
    description: 'Balanced studio teal',
  },
  {
    id: 'amber',
    name: 'Solar Amber',
    hex: '#B45309',
    description: 'Warm spotlight gold',
  },
  {
    id: 'obsidian',
    name: 'Ink Charcoal',
    hex: '#1E293B',
    description: 'Monochrome print ink',
  },
];

export function isValidHexColor(value: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim());
}

export function normalizeHexColor(value: string): string | null {
  const trimmed = value.trim();
  if (!isValidHexColor(trimmed)) return null;
  if (trimmed.length === 4) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return trimmed.toUpperCase();
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = normalizeHexColor(hex) ?? '#2563EB';
  const clean = normalized.slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
}

export function darkenHex(hex: string, factor = 0.14): string {
  const { r, g, b } = hexToRgb(hex);
  const mult = Math.max(0, Math.min(1, 1 - factor));
  const dr = Math.round(r * mult);
  const dg = Math.round(g * mult);
  const db = Math.round(b * mult);
  return `#${[dr, dg, db].map((n) => n.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

function linearizeChannel(channel255: number): number {
  const c = channel255 / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b)
  );
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function getAccessibleForeground(bgHex: string): '#FFFFFF' | '#0F172A' {
  const whiteContrast = getContrastRatio(bgHex, '#FFFFFF');
  const darkSlateContrast = getContrastRatio(bgHex, '#0F172A');
  return whiteContrast >= darkSlateContrast ? '#FFFFFF' : '#0F172A';
}

export function applyAccentVariables(
  accentHex: string,
  target: HTMLElement | null = typeof document !== 'undefined'
    ? document.documentElement
    : null
): void {
  const normalized = normalizeHexColor(accentHex) ?? '#2563EB';
  if (!target) return;
  target.style.setProperty('--accent', normalized);
  target.style.setProperty('--accent-hover', darkenHex(normalized, 0.14));
  target.style.setProperty('--accent-soft', hexToRgba(normalized, 0.12));
  target.style.setProperty('--accent-border', hexToRgba(normalized, 0.28));
  target.style.setProperty('--accent-fg', getAccessibleForeground(normalized));
}
