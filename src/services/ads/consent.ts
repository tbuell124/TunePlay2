import {
  ConsentDebugSettings,
  ConsentInfo,
  ConsentRequestOptions,
  ConsentStatus,
  DebugGeography,
  requestConsentInfoUpdate,
  loadAndShowConsentFormIfRequired
} from 'react-native-google-mobile-ads';

export type ConsentResult = {
  status: ConsentStatus;
  canServeAds: boolean;
};

const buildDebugSettings = (): ConsentDebugSettings | undefined => {
  if (!__DEV__) {
    return undefined;
  }

  return {
    debugGeography: DebugGeography.EEA,
    testDeviceIdentifiers: ['TEST-DEVICE']
  } satisfies ConsentDebugSettings;
};

export const requestUserMessagingConsent = async (): Promise<ConsentResult> => {
  const requestOptions: ConsentRequestOptions = {
    tagForUnderAgeOfConsent: false,
    tagForChildDirectedTreatment: false,
    debugSettings: buildDebugSettings()
  };

  const consentInfo: ConsentInfo = await requestConsentInfoUpdate(requestOptions);

  if (consentInfo.isConsentFormAvailable) {
    try {
      await loadAndShowConsentFormIfRequired();
    } catch (error) {
      console.warn('[ads] Unable to display consent form', error);
    }
  }

  const status = consentInfo.status;
  return {
    status,
    canServeAds: status === ConsentStatus.OBTAINED || status === ConsentStatus.NOT_REQUIRED
  };
};
