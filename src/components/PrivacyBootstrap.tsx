import React, { useEffect, useRef } from 'react';
import { usePrivacy } from '../hooks/usePrivacy';
import { initialiseMobileAds } from '../services/ads';
import {
  logBootstrapEvent,
  setAnalyticsCollection,
  setCrashlyticsCollection
} from '../services/firebase';

const PrivacyBootstrap: React.FC = () => {
  const { state, recordConsentStatus, setAdsPersonalizationOptIn } = usePrivacy();
  const syncInFlight = useRef(false);
  const adsInitialised = useRef(false);

  useEffect(() => {
    if (state.status !== 'ready') {
      return;
    }

    if (syncInFlight.current) {
      return;
    }

    syncInFlight.current = true;

    Promise.all([
      setAnalyticsCollection(state.preferences.analyticsOptIn).then(() => {
        if (state.preferences.analyticsOptIn) {
          return logBootstrapEvent();
        }
        return undefined;
      }),
      setCrashlyticsCollection(state.preferences.crashlyticsOptIn)
    ])
      .catch((error) => {
        console.warn('[privacy] Failed to synchronise Firebase toggles', error);
      })
      .finally(() => {
        syncInFlight.current = false;
      });
  }, [state]);

  useEffect(() => {
    if (state.status !== 'ready' || adsInitialised.current) {
      return;
    }

    adsInitialised.current = true;

    initialiseMobileAds()
      .then(({ status, canServeAds }) =>
        Promise.all([recordConsentStatus(status), setAdsPersonalizationOptIn(canServeAds)])
      )
      .catch((error) => {
        console.warn('[ads] Unable to initialise mobile ads', error);
      });
  }, [recordConsentStatus, setAdsPersonalizationOptIn, state]);

  return null;
};

export default PrivacyBootstrap;
