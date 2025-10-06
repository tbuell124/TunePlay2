import app, { FirebaseApp, type FirebaseOptions } from '@react-native-firebase/app';

type EnsureFirebaseAppResult = FirebaseApp | null;

let cachedApp: EnsureFirebaseAppResult;

/**
 * Ensures that a Firebase app instance is available. The native configuration files supplied by
 * Google (google-services.json / GoogleService-Info.plist) are expected to be present at runtime.
 * When these files are missing the function resolves to null instead of throwing so that the
 * tuner remains operational without analytics.
 */
export const ensureFirebaseApp = (options?: FirebaseOptions): EnsureFirebaseAppResult => {
  if (cachedApp) {
    return cachedApp;
  }

  try {
    if (app.apps.length === 0) {
      cachedApp = options ? app.initializeApp(options) : app.initializeApp();
    } else {
      cachedApp = app.app();
    }
  } catch (error) {
    console.warn('[firebase] Unable to initialise app; analytics will remain disabled', error);
    cachedApp = null;
  }

  return cachedApp;
};

export const getFirebaseApp = (): EnsureFirebaseAppResult => {
  if (cachedApp) {
    return cachedApp;
  }

  try {
    cachedApp = app.app();
  } catch (error) {
    console.warn('[firebase] Firebase app not ready yet', error);
    cachedApp = null;
  }

  return cachedApp;
};
