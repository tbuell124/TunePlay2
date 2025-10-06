/**
 * Central colour tokens for the tuner experience. These are lightweight utilities that can be shared
 * across the Skia-rendered components to guarantee consistent theming while remaining adaptable to
 * future light/dark mode additions.
 */
export const palette = {
  background: '#04060F',
  overlay: '#060917',
  sliderRail: '#0D1426',
  sliderTrack: '#101A30',
  quietText: '#7F8FA8',
  locked: '#4CFFB3',
  near: '#FFC857',
  far: '#FF4D6D',
  ring: '#A6FFF5'
} as const;

export type HexColor = `#${string}`;

/**
 * Simple clamp helper for numeric ranges.
 */
export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Linearly mixes two colours by interpolating their RGB channels. The implementation operates on
 * hexadecimal strings to remain dependency-free.
 */
export function mixColors(a: HexColor, b: HexColor, t: number): HexColor {
  const ratio = clamp(t, 0, 1);
  const aRgb = hexToRgb(a);
  const bRgb = hexToRgb(b);
  const mix = {
    r: Math.round(aRgb.r + (bRgb.r - aRgb.r) * ratio),
    g: Math.round(aRgb.g + (bRgb.g - aRgb.g) * ratio),
    b: Math.round(aRgb.b + (bRgb.b - aRgb.b) * ratio)
  };
  return rgbToHex(mix.r, mix.g, mix.b);
}

/**
 * Inverts a colour to create high-contrast text/indicator tones that stand out against the dynamic
 * particle field backdrop.
 */
export function negativeColor(hex: HexColor): HexColor {
  const {r, g, b} = hexToRgb(hex);
  return rgbToHex(255 - r, 255 - g, 255 - b);
}

/**
 * Brightens a colour by moving each channel toward white.
 */
export function lighten(hex: HexColor, amount: number): HexColor {
  const {r, g, b} = hexToRgb(hex);
  const t = clamp(amount, 0, 1);
  return rgbToHex(
    Math.round(r + (255 - r) * t),
    Math.round(g + (255 - g) * t),
    Math.round(b + (255 - b) * t)
  );
}

/**
 * Darkens a colour by scaling each channel toward black.
 */
export function darken(hex: HexColor, amount: number): HexColor {
  const {r, g, b} = hexToRgb(hex);
  const t = clamp(amount, 0, 1);
  return rgbToHex(
    Math.round(r * (1 - t)),
    Math.round(g * (1 - t)),
    Math.round(b * (1 - t))
  );
}

function hexToRgb(hex: HexColor) {
  const parsed = hex.replace('#', '');
  const bigint = parseInt(parsed, 16);
  return {
    r: (bigint >> 16) & 255,
    g: (bigint >> 8) & 255,
    b: bigint & 255
  };
}

function rgbToHex(r: number, g: number, b: number): HexColor {
  const componentToHex = (value: number) => value.toString(16).padStart(2, '0');
  return `#${componentToHex(r)}${componentToHex(g)}${componentToHex(b)}` as HexColor;
}
