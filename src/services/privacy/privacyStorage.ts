import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  PRIVACY_STORAGE_KEY,
  defaultPrivacyPreferences,
  type PrivacyPreferences
} from './types';

/**
 * Loads stored privacy preferences from AsyncStorage. Returns the defaults when none exist
 * or when the stored payload cannot be parsed.
 */
export const loadPrivacyPreferences = async (): Promise<PrivacyPreferences> => {
  try {
    const raw = await AsyncStorage.getItem(PRIVACY_STORAGE_KEY);
    if (!raw) {
      return defaultPrivacyPreferences;
    }

    const parsed = JSON.parse(raw) as PrivacyPreferences;
    return {
      ...defaultPrivacyPreferences,
      ...parsed
    };
  } catch (error) {
    console.warn('[privacy] Failed to load preferences, falling back to defaults', error);
    return defaultPrivacyPreferences;
  }
};

/**
 * Persists the provided privacy preferences to AsyncStorage. Errors are intentionally surfaced
 * as warnings so that telemetry never blocks the core tuning experience.
 */
export const persistPrivacyPreferences = async (preferences: PrivacyPreferences): Promise<void> => {
  try {
    await AsyncStorage.setItem(PRIVACY_STORAGE_KEY, JSON.stringify(preferences));
  } catch (error) {
    console.warn('[privacy] Failed to persist preferences', error);
  }
};
