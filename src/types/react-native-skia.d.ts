import type { ComponentType } from 'react';
import type { SkPath } from '@shopify/react-native-skia';

declare module '@shopify/react-native-skia' {
  export interface PathProps {
    /**
     * Skia path instance to be rendered.
     */
    path: SkPath;
    /**
     * Color applied to the path. Accepts any Skia-compatible color string.
     */
    color?: string;
    /**
     * Rendering style for the path.
     */
    style?: 'stroke' | 'fill' | 'stroke-and-fill';
    /**
     * Stroke width used when style includes a stroke component.
     */
    strokeWidth?: number;
    /**
     * Stroke cap shape used at the ends of open paths.
     */
    strokeCap?: 'butt' | 'round' | 'square';
    /**
     * Optional opacity multiplier applied to the rendered path.
     */
    opacity?: number;
  }

  export const Path: ComponentType<PathProps>;
}
