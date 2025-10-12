/**
 * Central colour tokens for the tuner experience. These values map directly to the functional
 * specification bands (far, near, locked) so audio and visual affordances remain consistent.
 */
export const palette = {
  background: '#04060F',
  overlay: '#060917',
  sliderRail: '#0D1426',
  sliderTrack: '#101A30',
  quietText: '#7F8FA8',
  locked: '#34C759',
  near: '#FF9500',
  far: '#FF3B30',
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
 * Interpolates two colours in HSL space for smoother gradients that align with human perception.
 */
export function mixColors(a: HexColor, b: HexColor, t: number): HexColor {
  const ratio = clamp(t, 0, 1);
  const aHsl = rgbToHsl(hexToRgb(a));
  const bHsl = rgbToHsl(hexToRgb(b));

  // Ensure hue interpolation chooses the shortest arc on the colour wheel.
  let hueDelta = bHsl.h - aHsl.h;
  if (hueDelta > 180) {
    hueDelta -= 360;
  } else if (hueDelta < -180) {
    hueDelta += 360;
  }

  const mixed = {
    h: (aHsl.h + hueDelta * ratio + 360) % 360,
    s: aHsl.s + (bHsl.s - aHsl.s) * ratio,
    l: aHsl.l + (bHsl.l - aHsl.l) * ratio
  };

  return rgbToHex(hslToRgb(mixed));
}

/**
 * Inverts a colour to create high-contrast text/indicator tones that stand out against the dynamic
 * particle field backdrop.
 */
export function negativeColor(hex: HexColor): HexColor {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex({ r: 255 - r, g: 255 - g, b: 255 - b });
}

/**
 * Lightens a colour by shifting the luminance channel in HSL space.
 */
export function lighten(hex: HexColor, amount: number): HexColor {
  const hsl = rgbToHsl(hexToRgb(hex));
  const delta = clamp(amount, 0, 1);
  return rgbToHex(hslToRgb({ ...hsl, l: clamp(hsl.l + (1 - hsl.l) * delta, 0, 1) }));
}

/**
 * Darkens a colour by decreasing the luminance channel in HSL space.
 */
export function darken(hex: HexColor, amount: number): HexColor {
  const hsl = rgbToHsl(hexToRgb(hex));
  const delta = clamp(amount, 0, 1);
  return rgbToHex(hslToRgb({ ...hsl, l: clamp(hsl.l * (1 - delta), 0, 1) }));
}

type Rgb = { r: number; g: number; b: number };

type Hsl = { h: number; s: number; l: number };

function hexToRgb(hex: HexColor): Rgb {
  const parsed = hex.replace('#', '');
  const bigint = parseInt(parsed, 16);
  return {
    r: (bigint >> 16) & 255,
    g: (bigint >> 8) & 255,
    b: bigint & 255
  };
}

function rgbToHex({ r, g, b }: Rgb): HexColor {
  const componentToHex = (value: number) =>
    clamp(Math.round(value), 0, 255).toString(16).padStart(2, '0');
  return `#${componentToHex(r)}${componentToHex(g)}${componentToHex(b)}` as HexColor;
}

function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;
  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rNorm:
        h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0);
        break;
      case gNorm:
        h = (bNorm - rNorm) / d + 2;
        break;
      default:
        h = (rNorm - gNorm) / d + 4;
        break;
    }
    h *= 60;
  }

  return { h, s, l };
}

function hslToRgb({ h, s, l }: Hsl): Rgb {
  const hue = clamp(h, 0, 360) / 360;
  const sat = clamp(s, 0, 1);
  const light = clamp(l, 0, 1);

  if (sat === 0) {
    const value = light * 255;
    return { r: value, g: value, b: value };
  }

  const hueToRgb = (p: number, q: number, t: number) => {
    let temp = t;
    if (temp < 0) temp += 1;
    if (temp > 1) temp -= 1;
    if (temp < 1 / 6) return p + (q - p) * 6 * temp;
    if (temp < 1 / 2) return q;
    if (temp < 2 / 3) return p + (q - p) * (2 / 3 - temp) * 6;
    return p;
  };

  const q = light < 0.5 ? light * (1 + sat) : light + sat - light * sat;
  const p = 2 * light - q;

  const r = hueToRgb(p, q, hue + 1 / 3) * 255;
  const g = hueToRgb(p, q, hue) * 255;
  const b = hueToRgb(p, q, hue - 1 / 3) * 255;

  return { r, g, b };
}
