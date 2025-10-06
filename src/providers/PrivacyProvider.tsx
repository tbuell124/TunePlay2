import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ConsentStatus } from 'react-native-google-mobile-ads';
import {
  defaultPrivacyPreferences,
  loadPrivacyPreferences,
  persistPrivacyPreferences,
  type PrivacyPreferences,
  type PrivacyRuntimeState
} from '../services/privacy';

export type PrivacyContextValue = {
  state: PrivacyRuntimeState;
  setAnalyticsOptIn: (value: boolean) => Promise<void>;
  setCrashlyticsOptIn: (value: boolean) => Promise<void>;
  setAdsPersonalizationOptIn: (value: boolean) => Promise<void>;
  recordConsentStatus: (status: ConsentStatus) => Promise<void>;
};

const PrivacyContext = createContext<PrivacyContextValue | undefined>(undefined);

const applyPreferencePatch = (
  preferences: PrivacyPreferences,
  patch: Partial<PrivacyPreferences>
): PrivacyPreferences => ({
  ...preferences,
  ...patch
});

export const PrivacyProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [state, setState] = useState<PrivacyRuntimeState>({
    status: 'loading',
    preferences: defaultPrivacyPreferences
  });

  useEffect(() => {
    let isMounted = true;

    loadPrivacyPreferences()
      .then((preferences) => {
        if (isMounted) {
          setState({
            status: 'ready',
            preferences
          });
        }
      })
      .catch((error) => {
        console.warn('[privacy] Unable to read stored preferences', error);
        if (isMounted) {
          setState({
            status: 'ready',
            preferences: defaultPrivacyPreferences
          });
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const commitPreferences = useCallback(async (nextPreferences: PrivacyPreferences) => {
    setState({
      status: 'ready',
      preferences: nextPreferences
    });
    await persistPrivacyPreferences(nextPreferences);
  }, []);

  const setAnalyticsOptIn = useCallback(
    async (value: boolean) => {
      const nextPreferences = applyPreferencePatch(state.preferences, { analyticsOptIn: value });
      await commitPreferences(nextPreferences);
    },
    [commitPreferences, state.preferences]
  );

  const setCrashlyticsOptIn = useCallback(
    async (value: boolean) => {
      const nextPreferences = applyPreferencePatch(state.preferences, { crashlyticsOptIn: value });
      await commitPreferences(nextPreferences);
    },
    [commitPreferences, state.preferences]
  );

  const setAdsPersonalizationOptIn = useCallback(
    async (value: boolean) => {
      const nextPreferences = applyPreferencePatch(state.preferences, {
        adsPersonalizationOptIn: value
      });
      await commitPreferences(nextPreferences);
    },
    [commitPreferences, state.preferences]
  );

  const recordConsentStatus = useCallback(
    async (status: ConsentStatus) => {
      const nextPreferences = applyPreferencePatch(state.preferences, {
        lastConsentStatus: status,
        lastConsentUpdate: new Date().toISOString()
      });
      await commitPreferences(nextPreferences);
    },
    [commitPreferences, state.preferences]
  );

  const value = useMemo<PrivacyContextValue>(
    () => ({
      state,
      setAnalyticsOptIn,
      setCrashlyticsOptIn,
      setAdsPersonalizationOptIn,
      recordConsentStatus
    }),
    [recordConsentStatus, setAdsPersonalizationOptIn, setAnalyticsOptIn, setCrashlyticsOptIn, state]
  );

  return <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>;
};

export const usePrivacyContext = (): PrivacyContextValue => {
  const context = useContext(PrivacyContext);
  if (!context) {
    throw new Error('usePrivacyContext must be used within a PrivacyProvider');
  }

  return context;
};
