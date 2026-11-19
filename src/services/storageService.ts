import { UserPreferences } from '../types';
import { BRAND_CONFIG } from '../config/brand';

const GUEST_PREFS_KEY = 'promiseme_guest_prefs_v2';

export const DEFAULT_PREFERENCES: UserPreferences = {
  themeMode: 'system',
  accentColor: BRAND_CONFIG.defaultAccentHex,
  brandNameOverride: '',
  notifications: {
    chatReplies: true,
    weeklyDigest: false,
    productUpdates: true,
    soundEffects: false,
  },
  privacy: {
    saveChatHistory: true,
    allowUsageTelemetry: false,
  },
};

export function getGuestPreferences(): UserPreferences {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return DEFAULT_PREFERENCES;
    }
    const raw = window.localStorage.getItem(GUEST_PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const stored = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...stored,
      notifications: {
        ...DEFAULT_PREFERENCES.notifications,
        ...(stored.notifications ?? {}),
      },
      privacy: {
        ...DEFAULT_PREFERENCES.privacy,
        ...(stored.privacy ?? {}),
      },
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function saveGuestPreferences(prefs: UserPreferences): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(GUEST_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota issues silently
  }
}
