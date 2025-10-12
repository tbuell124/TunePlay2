import * as React from 'react';

declare module 'react-native' {
  export type StyleProp<T> = T | T[] | null | undefined;
  export type ViewStyle = Record<string, unknown>;
  export type TextStyle = Record<string, unknown>;

  export const StyleSheet: {
    create<T extends Record<string, ViewStyle | TextStyle>>(styles: T): T;
    absoluteFill: ViewStyle;
    absoluteFillObject: ViewStyle;
    hairlineWidth: number;
  };

  export const SafeAreaView: React.ComponentType<any>;
  export const StatusBar: React.ComponentType<any>;
  export const View: React.ComponentType<any>;
  export const Text: React.ComponentType<any>;
  export const Pressable: React.ComponentType<any>;
  export const Switch: React.ComponentType<any>;
  export const ActivityIndicator: React.ComponentType<any>;
  export const Modal: React.ComponentType<any>;
  export const ScrollView: React.ComponentType<any>;
  export const NativeModules: Record<string, any>;
  export const Platform: {
    OS: string;
    select<T>(spec: Record<string, T>): T | undefined;
  };
  export const Linking: {
    openURL(url: string): Promise<void>;
    openSettings(): Promise<void>;
  };

  export function useWindowDimensions(): {
    width: number;
    height: number;
    scale: number;
    fontScale: number;
  };

  export const AppState: {
    currentState: string;
    addEventListener(type: string, listener: (state: string) => void): { remove: () => void };
  };
}
