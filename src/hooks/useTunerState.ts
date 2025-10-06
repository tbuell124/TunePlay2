import {useCallback, useMemo, useRef, useState} from 'react';
import {NativeFrame} from '../services/audio/native';
import {useNativeAudioEngine} from './useNativeAudioEngine';
import {lighten, mixColors, negativeColor, palette, clamp, HexColor} from '../theme';
import {extractNoteParts, midiToNoteName} from '../utilities/music';

export type SliderLabels = {
  previous: string;
  current: string;
  next: string;
};

export type TunerVisualState = {
  noteName: string;
  noteParts: ReturnType<typeof extractNoteParts>;
  cents: number;
  microNormalized: number;
  macroProgress: number;
  confidence: number;
  isSilent: boolean;
  particleColor: HexColor;
  accentColor: HexColor;
  ringColor: HexColor;
  negativeText: HexColor;
  energy: number;
  sliderLabels: SliderLabels;
};

const SILENCE_THRESHOLD_DB = -60;
const HYSTERESIS_CENTS = 2.5;
const MAX_RECENT_FRAMES = 9;
const MICRO_RANGE = 50;

const INITIAL_STATE: TunerVisualState = {
  noteName: '--',
  noteParts: {letter: '–', accidental: '', octave: ''},
  cents: 0,
  microNormalized: 0,
  macroProgress: 0.5,
  confidence: 0,
  isSilent: true,
  particleColor: palette.far,
  accentColor: lighten(palette.far, 0.35),
  ringColor: palette.ring,
  negativeText: negativeColor(palette.far),
  energy: 0,
  sliderLabels: {previous: '--', current: '--', next: '--'}
};

type ConfidenceBand = 'locked' | 'near' | 'far';

export function useTunerState(enabled = true) {
  const [state, setState] = useState<TunerVisualState>(INITIAL_STATE);
  const historyRef = useRef<NativeFrame[]>([]);
  const bandRef = useRef<ConfidenceBand>('far');
  const bandStreakRef = useRef(0);

  const colourForBand = useMemo(
    () =>
      ({
        locked: palette.locked,
        near: palette.near,
        far: palette.far
      } satisfies Record<ConfidenceBand, HexColor>),
    []
  );

  const handleFrames = useCallback(
    (frames: NativeFrame[]) => {
      if (frames.length === 0) {
        return;
      }
      historyRef.current = [...historyRef.current, ...frames].slice(-MAX_RECENT_FRAMES);
      const latest = frames[frames.length - 1];

      setState(previous => {
        const rmsDb = 20 * Math.log10(Math.max(latest.rms, 1e-7));
        const silent = rmsDb < SILENCE_THRESHOLD_DB || latest.confidence < 0.2;

        const relevantFrames = historyRef.current.filter(frame => frame.confidence >= 0.2);
        const centsWindow = relevantFrames.slice(-5).map(frame => frame.cents);
        const smoothedCents = centsWindow.length ? median(centsWindow) : previous.cents;

        const clampedCents = clamp(smoothedCents, -MICRO_RANGE, MICRO_RANGE);
        const microNormalized = clamp(clampedCents / MICRO_RANGE, -1, 1);

        const macroProgress = computeMacroProgress(latest.midiNote);
        const sliderLabels = computeSliderLabels(latest.midiNote);

        const band = resolveBand(Math.abs(clampedCents));
        if (band === bandRef.current) {
          bandStreakRef.current = Math.min(bandStreakRef.current + 1, 6);
        } else if (bandStreakRef.current >= 2 || Math.abs(previous.cents - clampedCents) > HYSTERESIS_CENTS) {
          bandRef.current = band;
          bandStreakRef.current = 0;
        }

        const particleColor = blendTowards(previous.particleColor, colourForBand[bandRef.current], 0.18);
        const accentColor = lighten(particleColor, 0.3);
        const negativeText = negativeColor(particleColor);

        const energy = clamp((rmsDb - SILENCE_THRESHOLD_DB) / 36, 0, 1);

        const noteName = silent ? '--' : latest.noteName;
        const noteParts = extractNoteParts(noteName === '--' ? '–' : noteName);

        return {
          noteName,
          noteParts,
          cents: clampedCents,
          microNormalized,
          macroProgress,
          confidence: latest.confidence,
          isSilent: silent,
          particleColor,
          accentColor,
          ringColor: palette.ring,
          negativeText,
          energy,
          sliderLabels
        } satisfies TunerVisualState;
      });
    },
    [colourForBand]
  );

  useNativeAudioEngine(handleFrames, enabled);

  return state;
}

function resolveBand(absCents: number): ConfidenceBand {
  if (absCents <= 10) {
    return 'locked';
  }
  if (absCents <= 30) {
    return 'near';
  }
  return 'far';
}

function blendTowards(current: HexColor, next: HexColor, ratio: number) {
  if (current === next) {
    return current;
  }
  return mixColors(current, next, ratio);
}

function computeMacroProgress(midiNote: number) {
  const fractional = midiNote - Math.floor(midiNote);
  return clamp(fractional, 0, 1);
}

function computeSliderLabels(midiNote: number): SliderLabels {
  const centre = Math.round(midiNote);
  return {
    previous: midiToNoteName(centre - 1),
    current: midiToNoteName(centre),
    next: midiToNoteName(centre + 1)
  };
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[middle - 1] + sorted[middle]) / 2;
  }
  return sorted[middle];
}
