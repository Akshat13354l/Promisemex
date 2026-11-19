import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { ThemeMode, UserPreferences } from '../types';
import { BRAND_CONFIG } from '../config/brand';
import { applyAccentVariables, normalizeHexColor } from '../utils/color';
import {
  DEFAULT_PREFERENCES,
  getGuestPreferences,
  saveGuestPreferences,
} from '../services/storageService';

interface ThemeContextValue {
  themeMode: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  accentColor: string;
  previewAccentColor: string;
  brandName: string;
  setThemeMode: (mode: ThemeMode) => void;
  setPreviewAccentColor: (hex: string) => void;
  applyAccentColor: (hex: string) => void;
  resetAccentColor: () => void;
  setBrandNameOverride: (name: string) => void;
  syncFromUserPreferences: (prefs: UserPreferences) => void;
  registerPreferenceSaver: (saver: (prefs: UserPreferences) => void) => void;
  currentPreferences: UserPreferences;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function resolveSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<UserPreferences>(() => getGuestPreferences());
  const [previewAccentColor, setPreviewAccentColorState] = useState<string>(
    () => getGuestPreferences().accentColor
  );
  const [systemDark, setSystemDark] = useState<boolean>(resolveSystemDark);
  const [userSaver, setUserSaver] = useState<
    ((next: UserPreferences) => void) | null
  >(null);

  const resolvedTheme: 'light' | 'dark' =
    prefs.themeMode === 'system'
      ? systemDark
        ? 'dark'
        : 'light'
      : prefs.themeMode;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  useEffect(() => {
    applyAccentVariables(prefs.accentColor);
  }, [prefs.accentColor]);

  const persistPrefs = useCallback(
    (next: UserPreferences) => {
      setPrefs(next);
      saveGuestPreferences(next);
      if (userSaver) {
        userSaver(next);
      }
    },
    [userSaver]
  );

  const setThemeMode = useCallback(
    (mode: ThemeMode) => {
      persistPrefs({ ...prefs, themeMode: mode });
    },
    [prefs, persistPrefs]
  );

  const setPreviewAccentColor = useCallback((hex: string) => {
    const normalized = normalizeHexColor(hex);
    if (normalized) {
      setPreviewAccentColorState(normalized);
    }
  }, []);

  const applyAccentColor = useCallback(
    (hex: string) => {
      const normalized =
        normalizeHexColor(hex) ?? BRAND_CONFIG.defaultAccentHex;
      setPreviewAccentColorState(normalized);
      persistPrefs({ ...prefs, accentColor: normalized });
    },
    [prefs, persistPrefs]
  );

  const resetAccentColor = useCallback(() => {
    const def = BRAND_CONFIG.defaultAccentHex;
    setPreviewAccentColorState(def);
    persistPrefs({ ...prefs, accentColor: def });
  }, [prefs, persistPrefs]);

  const setBrandNameOverride = useCallback(
    (name: string) => {
      persistPrefs({ ...prefs, brandNameOverride: name.trim() });
    },
    [prefs, persistPrefs]
  );

  const syncFromUserPreferences = useCallback((userPrefs: UserPreferences) => {
    const merged: UserPreferences = {
      ...DEFAULT_PREFERENCES,
      ...userPrefs,
      notifications: {
        ...DEFAULT_PREFERENCES.notifications,
        ...(userPrefs.notifications ?? {}),
      },
      privacy: {
        ...DEFAULT_PREFERENCES.privacy,
        ...(userPrefs.privacy ?? {}),
      },
    };
    setPrefs(merged);
    setPreviewAccentColorState(merged.accentColor);
    saveGuestPreferences(merged);
  }, []);

  const registerPreferenceSaver = useCallback(
    (saver: (next: UserPreferences) => void) => {
      setUserSaver(() => saver);
    },
    []
  );

  const brandName = prefs.brandNameOverride?.trim() || BRAND_CONFIG.name;

  return (
    <ThemeContext.Provider
      value={{
        themeMode: prefs.themeMode,
        resolvedTheme,
        accentColor: prefs.accentColor,
        previewAccentColor,
        brandName,
        setThemeMode,
        setPreviewAccentColor,
        applyAccentColor,
        resetAccentColor,
        setBrandNameOverride,
        syncFromUserPreferences,
        registerPreferenceSaver,
        currentPreferences: prefs,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
