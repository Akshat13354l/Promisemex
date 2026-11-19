export type ThemeMode = 'light' | 'dark' | 'system';

export interface NotificationSettings {
  chatReplies: boolean;
  weeklyDigest: boolean;
  productUpdates: boolean;
  soundEffects: boolean;
}

export interface PrivacySettings {
  saveChatHistory: boolean;
  allowUsageTelemetry: boolean;
}

export interface UserPreferences {
  themeMode: ThemeMode;
  accentColor: string;
  brandNameOverride?: string;
  notifications: NotificationSettings;
  privacy: PrivacySettings;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}
