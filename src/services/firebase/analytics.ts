import analytics from '@react-native-firebase/analytics';
import { ensureFirebaseApp } from './app';

/**
 * Enables or disables analytics collection based on user consent.
 */
export const setAnalyticsCollection = async (enabled: boolean): Promise<void> => {
  const firebaseApp = ensureFirebaseApp();
  if (!firebaseApp) {
    return;
  }

  await analytics().setAnalyticsCollectionEnabled(enabled);
};

export const logBootstrapEvent = async (): Promise<void> => {
  const firebaseApp = ensureFirebaseApp();
  if (!firebaseApp) {
    return;
  }

  await analytics().logEvent('app_bootstrap');
};
