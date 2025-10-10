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

type PreferenceReducerResult = {
  next: PrivacyPreferences;
  changed: boolean;
};

const applyPreferencePatch = (
  preferences: PrivacyPreferences,
  patch: Partial<PrivacyPreferences>
): PreferenceReducerResult => {
  let changed = false;
  let working: PrivacyPreferences | undefined;

  const apply = <K extends keyof PrivacyPreferences>(key: K, value: PrivacyPreferences[K] | undefined) => {
    if (value === undefined) {
      return;
    }
    const current = (working ?? preferences)[key];
    if (current === value) {
      return;
    }
    if (!working) {
      working = { ...preferences };
    }
    working[key] = value;
    changed = true;
  };

  apply('analyticsOptIn', patch.analyticsOptIn);
  apply('crashlyticsOptIn', patch.crashlyticsOptIn);
  apply('adsPersonalizationOptIn', patch.adsPersonalizationOptIn);
  apply('lastConsentStatus', patch.lastConsentStatus);
  apply('lastConsentUpdate', patch.lastConsentUpdate);

  return {
    next: working ?? preferences,
    changed
  };
};

export const PrivacyProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [state, setState] = useState<PrivacyRuntimeState>({
    status: 'loading',
    preferences: defaultPrivacyPreferences
  });

  useEffect(() => {
    let isMounted = true;

    loadPrivacyPreferences()
      .then((preferences) => {
        if (!isMounted) {
          return;
        }
        setState((prev) => {
          if (prev.status === 'ready') {
            return prev;
          }
          return {
            status: 'ready',
            preferences
          };
        });
      })
      .catch((error) => {
        console.warn('[privacy] Unable to read stored preferences', error);
        if (!isMounted) {
          return;
        }
        setState((prev) => {
          if (prev.status === 'ready') {
            return prev;
          }
          return {
            status: 'ready',
            preferences: defaultPrivacyPreferences
          };
        });
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const commitPreferences = useCallback(
    async (
      updater: (current: PrivacyPreferences) => PreferenceReducerResult
    ) => {
      let nextPreferences: PrivacyPreferences | null = null;
      let shouldPersist = false;

      setState((prev) => {
        const result = updater(prev.preferences);
        nextPreferences = result.next;
        shouldPersist = result.changed;

        if (!result.changed && prev.status === 'ready') {
          return prev;
        }

        return {
          status: 'ready',
          preferences: result.next
        };
      });

      if (shouldPersist && nextPreferences) {
        try {
          await persistPrivacyPreferences(nextPreferences);
        } catch (error) {
          console.warn('[privacy] Unable to persist preferences', error);
        }
      }
    },
    []
  );

  const setAnalyticsOptIn = useCallback(
    async (value: boolean) => {
      await commitPreferences((current) =>
        applyPreferencePatch(current, { analyticsOptIn: value })
      );
    },
    [commitPreferences]
  );

  const setCrashlyticsOptIn = useCallback(
    async (value: boolean) => {
      await commitPreferences((current) =>
        applyPreferencePatch(current, { crashlyticsOptIn: value })
      );
    },
    [commitPreferences]
  );

  const setAdsPersonalizationOptIn = useCallback(
    async (value: boolean) => {
      await commitPreferences((current) =>
        applyPreferencePatch(current, {
          adsPersonalizationOptIn: value
        })
      );
    },
    [commitPreferences]
  );

  const recordConsentStatus = useCallback(
    async (status: ConsentStatus) => {
      await commitPreferences((current) =>
        applyPreferencePatch(current, {
          lastConsentStatus: status,
          lastConsentUpdate: new Date().toISOString()
        })
      );
    },
    [commitPreferences]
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
