import mobileAds, { MaxAdContentRating } from 'react-native-google-mobile-ads';
import { requestUserMessagingConsent } from './consent';
import type { ConsentResult } from './consent';

export const configureMobileAds = async (): Promise<void> => {
  await mobileAds().setRequestConfiguration({
    maxAdContentRating: MaxAdContentRating.PG,
    tagForChildDirectedTreatment: false,
    tagForUnderAgeOfConsent: false,
    testDeviceIdentifiers: __DEV__ ? ['TEST-DEVICE'] : []
  });
};

export const initialiseMobileAds = async (): Promise<ConsentResult> => {
  const consent = await requestUserMessagingConsent();
  await configureMobileAds();
  await mobileAds().initialize();
  return consent;
};

export { AdMobTestIds } from './ids';
export type { ConsentResult } from './consent';
