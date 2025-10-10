import * as React from 'react';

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

  export type AdRequestOptions = {
    requestNonPersonalizedAdsOnly?: boolean;
  };

  export const BannerAdSize: {
    ADAPTIVE_BANNER: string;
    ANCHORED_ADAPTIVE_BANNER: string;
    BANNER: string;
    FULL_BANNER: string;
    LARGE_BANNER: string;
    MEDIUM_RECTANGLE: string;
    SMART_BANNER: string;
    WIDE_SKYSCRAPER: string;
  };

  export type BannerAdProps = {
    unitId: string;
    size: string;
    requestOptions?: AdRequestOptions;
  };

  export const BannerAd: React.ComponentType<BannerAdProps>;

  export enum AdEventType {
    LOADED = 'loaded',
    ERROR = 'error',
    OPENED = 'opened',
    CLOSED = 'closed'
  }

  export type InterstitialAdEventHandler = () => void;

  export class InterstitialAd {
    static createForAdRequest(adUnitId: string, options?: AdRequestOptions): InterstitialAd;
    addAdEventListener(event: AdEventType, listener: InterstitialAdEventHandler): () => void;
    load(): void;
    show(): Promise<void>;
    setImmersiveMode?(immersive: boolean): void;
  }

  export const TestIds: Record<string, string> & {
    APP_OPEN: string;
    BANNER: string;
    INTERSTITIAL: string;
    REWARDED: string;
    REWARDED_INTERSTITIAL: string;
  };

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
