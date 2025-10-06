declare module '@shopify/react-native-skia' {
  export const Canvas: any;
  export const Circle: any;
  export const Group: any;
  export const Rect: any;
  export const RoundedRect: any;
  export const Line: any;
  export const Text: any;
  export const Skia: any;
  export const TileMode: any;
  export const vec: any;
  export function useDrawCallback(callback: (...args: any[]) => void, deps?: ReadonlyArray<unknown>): any;
}

declare module 'react-native-svg' {
  import * as React from 'react';
  export const Svg: React.ComponentType<any>;
  export const Defs: React.ComponentType<any>;
  export const LinearGradient: React.ComponentType<any>;
  export const RadialGradient: React.ComponentType<any>;
  export const Stop: React.ComponentType<any>;
  export const Circle: React.ComponentType<any>;
  export const Path: React.ComponentType<any>;
  export const G: React.ComponentType<any>;
  export const ClipPath: React.ComponentType<any>;
  export const Rect: React.ComponentType<any>;
  export default Svg;
}

declare module '@react-native-async-storage/async-storage' {
  const AsyncStorage: {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
  };
  export default AsyncStorage;
}

declare module '@react-native-firebase/analytics' {
  const analytics: any;
  export default analytics;
}

declare module '@react-native-firebase/app' {
  export type FirebaseApp = unknown;
  export type FirebaseOptions = Record<string, unknown>;
  const app: any;
  export function initializeApp(options: FirebaseOptions): Promise<FirebaseApp>;
  export default app;
}

declare module '@react-native-firebase/crashlytics' {
  const crashlytics: any;
  export default crashlytics;
}

declare module 'react-native-google-mobile-ads' {
  export const MobileAds: {initialize: () => Promise<void>};
  export const AdsConsent: any;
  export const BannerAd: any;
  export const TestIds: Record<string, string>;
  export type MaxAdContentRating = string;
}

declare const __DEV__: boolean;
