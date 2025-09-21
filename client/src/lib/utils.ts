import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Color calculation utilities for tuning feedback
export interface TuningColor {
  rgb: string;
  hsl: string;
  opacity: number;
}

/**
 * Calculate color based on cents offset from perfect pitch
 * @param centsOffset - Offset in cents from perfect pitch
 * @param maxCents - Maximum cents considered "maximum out of tune" (default: 25)
 * @returns TuningColor object with RGB, HSL, and opacity values
 */
export function calculateTuningColor(centsOffset: number, maxCents: number = 25): TuningColor {
  // Clamp the cents offset to the max range
  const clampedCents = Math.max(-maxCents, Math.min(maxCents, Math.abs(centsOffset)));
  
  // Calculate interpolation factor (0 = perfect, 1 = max out of tune)
  const factor = clampedCents / maxCents;
  
  // Use HSL for smoother color transitions
  // Perfect tune: Green (H=120, S=76%, L=50%)
  // Out of tune: Red (H=0, S=100%, L=50%)
  const hue = 120 * (1 - factor); // 120 (green) to 0 (red)
  const saturation = 76 + (24 * factor); // 76% to 100%
  const lightness = 50; // Keep lightness constant
  
  // Convert to RGB for compatibility
  const [r, g, b] = hslToRgb(hue / 360, saturation / 100, lightness / 100);
  
  return {
    rgb: `${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}`,
    hsl: `${Math.round(hue)}, ${Math.round(saturation)}%, ${lightness}%`,
    opacity: 0.7 + (0.3 * (1 - factor)) // More opaque when in tune
  };
}

/**
 * Convert HSL to RGB
 */
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  let r, g, b;

  if (s === 0) {
    r = g = b = l; // achromatic
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }

  return [r * 255, g * 255, b * 255];
}

/**
 * Generate CSS custom properties for dynamic tuning colors
 */
export function generateTuningColorProperties(centsOffset: number, confidence: number): React.CSSProperties {
  const color = calculateTuningColor(centsOffset);
  const intensity = Math.min(1, confidence * 2); // Scale confidence to 0-1
  
  return {
    '--tuning-color-rgb': color.rgb,
    '--tuning-color-hsl': color.hsl,
    '--tuning-opacity': (color.opacity * intensity).toString(),
    '--tuning-glow-intensity': intensity.toString(),
    '--tuning-cents': Math.abs(centsOffset).toString(),
  } as React.CSSProperties;
}
