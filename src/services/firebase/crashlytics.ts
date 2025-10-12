import crashlytics from '@react-native-firebase/crashlytics';
import { ensureFirebaseApp } from './app';

export const setCrashlyticsCollection = async (enabled: boolean): Promise<void> => {
  const firebaseApp = ensureFirebaseApp();
  if (!firebaseApp) {
    return;
  }

  await crashlytics().setCrashlyticsCollectionEnabled(enabled);
  if (!enabled) {
    await crashlytics().deleteUnsentReports();
  }
};

export const recordNonFatal = async (
  message: string,
  extras?: Record<string, unknown>
): Promise<void> => {
  const firebaseApp = ensureFirebaseApp();
  if (!firebaseApp) {
    return;
  }

  await crashlytics().log(message);
  if (extras) {
    Object.entries(extras).forEach(([key, value]) => {
      crashlytics().setAttribute(key, String(value));
    });
  }
};
