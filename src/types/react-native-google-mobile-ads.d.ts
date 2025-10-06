declare module 'react-native-google-mobile-ads' {
  export enum MaxAdContentRating {
    G = 'G',
    PG = 'PG',
    T = 'T',
    MA = 'MA'
  }

  export enum ConsentStatus {
    UNKNOWN = 0,
    NOT_REQUIRED = 1,
    OBTAINED = 2,
    REQUIRED = 3
  }

  export enum DebugGeography {
    DISABLED = 0,
    EEA = 1,
    NOT_EEA = 2
  }

  export type ConsentDebugSettings = {
    debugGeography?: DebugGeography;
    testDeviceIdentifiers?: string[];
  };

  export type ConsentRequestOptions = {
    tagForUnderAgeOfConsent?: boolean;
    tagForChildDirectedTreatment?: boolean;
    debugSettings?: ConsentDebugSettings;
  };

  export type ConsentInfo = {
    status: ConsentStatus;
    isConsentFormAvailable: boolean;
  };

  export function requestConsentInfoUpdate(options: ConsentRequestOptions): Promise<ConsentInfo>;

  export function loadAndShowConsentFormIfRequired(): Promise<void>;

  export type MobileAds = {
    setRequestConfiguration(config: {
      maxAdContentRating?: MaxAdContentRating;
      tagForChildDirectedTreatment?: boolean;
      tagForUnderAgeOfConsent?: boolean;
      testDeviceIdentifiers?: string[];
    }): Promise<void>;
    initialize(): Promise<void>;
  };

  export default function mobileAds(): MobileAds;
}
