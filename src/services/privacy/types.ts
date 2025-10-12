import type { ConsentStatus } from 'react-native-google-mobile-ads';

/**
 * The persisted set of privacy choices recorded locally on device.
 */
export type PrivacyPreferences = {
  /** Whether the user has opted in to analytics data collection. */
  analyticsOptIn: boolean;
  /** Whether the user has opted in to Crashlytics crash reporting. */
  crashlyticsOptIn: boolean;
  /** Whether personalised ads may be shown. */
  adsPersonalizationOptIn: boolean;
  /** The last User Messaging Platform consent status delivered by Google. */
  lastConsentStatus: ConsentStatus | 'UNKNOWN';
  /** ISO timestamp of the last consent update. */
  lastConsentUpdate: string | null;
};

/**
 * The runtime status of the privacy system.
 */
export type PrivacyRuntimeState = {
  status: 'loading' | 'ready';
  preferences: PrivacyPreferences;
};

export type PrivacyUpdate = Partial<
  Omit<PrivacyPreferences, 'lastConsentStatus' | 'lastConsentUpdate'>
>;

export const PRIVACY_STORAGE_KEY = '@tuneplay/privacy/v1';

export const defaultPrivacyPreferences: PrivacyPreferences = {
  analyticsOptIn: false,
  crashlyticsOptIn: false,
  adsPersonalizationOptIn: false,
  lastConsentStatus: 'UNKNOWN',
  lastConsentUpdate: null
};
