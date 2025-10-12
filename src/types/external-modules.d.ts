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
  export function useDrawCallback(
    callback: (...args: any[]) => void,
    deps?: ReadonlyArray<unknown>
  ): any;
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

declare module 'react-i18next' {
  export type TFunction = (key: string, options?: Record<string, unknown>) => string;
  export type UseTranslationResponse = {
    t: TFunction;
    i18n: {
      changeLanguage: (lng: string) => Promise<void>;
      language: string;
    };
  };
  export function useTranslation(): UseTranslationResponse;
  export const initReactI18next: unknown;
  export const Trans: any;
  export const I18nextProvider: any;
}

declare module '@react-native-async-storage/async-storage' {
  const AsyncStorage: {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
  };
  export default AsyncStorage;
}

declare module 'react-native-haptic-feedback' {
  const ReactNativeHapticFeedback: {
    trigger: (type: string, options?: Record<string, unknown>) => void;
  };
  export default ReactNativeHapticFeedback;
}

declare module 'react-native-permissions' {
  export type Permission = string;
  export type PermissionStatus = 'unavailable' | 'denied' | 'blocked' | 'granted' | 'limited';
  export const PERMISSIONS: {
    IOS: Record<string, Permission>;
    ANDROID: Record<string, Permission>;
  };
  export const RESULTS: {
    UNAVAILABLE: PermissionStatus;
    DENIED: PermissionStatus;
    BLOCKED: PermissionStatus;
    GRANTED: PermissionStatus;
    LIMITED: PermissionStatus;
  };
  export function check(permission: Permission): Promise<PermissionStatus>;
  export function request(permission: Permission): Promise<PermissionStatus>;
  export function openSettings(): Promise<void>;
}

declare module 'i18next' {
  export type InitOptions = Record<string, unknown> & {
    resources?: Record<string, unknown>;
  };
  export interface I18n {
    use(plugin: unknown): I18n;
    init(options: InitOptions): Promise<I18n>;
    t: (key: string, options?: Record<string, unknown>) => string;
  }
  const i18n: I18n;
  export default i18n;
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

declare module 'react-native-markdown-display' {
  import * as React from 'react';
  const Markdown: React.ComponentType<any>;
  export default Markdown;
}

declare const __DEV__: boolean;
