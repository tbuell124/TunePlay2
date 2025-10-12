import { useCallback, useMemo, useRef, useState } from 'react';
import { NativeFrame } from '../services/audio/native';
import { useNativeAudioEngine } from './useNativeAudioEngine';
import { lighten, mixColors, negativeColor, palette, clamp, HexColor } from '../theme';
import { extractNoteParts, midiToNoteName } from '../utilities/music';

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
  levelDb: number;
  isLocked: boolean;
  lockHoldMillis: number;
};

const SILENCE_THRESHOLD_DB = -60;
const HYSTERESIS_CENTS = 2.5;
const MAX_RECENT_FRAMES = 9;
const MICRO_RANGE = 50;
const LOCK_BAND_CENTS = 3;
const NEAR_BAND_CENTS = 10;
const FAR_BAND_CENTS = 30;

const INITIAL_STATE: TunerVisualState = {
  noteName: '--',
  noteParts: { letter: '–', accidental: '', octave: '' },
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
  sliderLabels: { previous: '--', current: '--', next: '--' },
  levelDb: -120,
  isLocked: false,
  lockHoldMillis: 0
};

type ConfidenceBand = 'locked' | 'near' | 'far';

type LockTracking = {
  startedAt: number | null;
  holdMillis: number;
};

export function useTunerState(enabled = true) {
  const [state, setState] = useState<TunerVisualState>(INITIAL_STATE);
  const historyRef = useRef<NativeFrame[]>([]);
  const bandRef = useRef<ConfidenceBand>('far');
  const bandStreakRef = useRef(0);
  const lockRef = useRef<LockTracking>({ startedAt: null, holdMillis: 0 });

  const colourForBand = useMemo(
    () =>
      ({
        locked: palette.locked,
        near: palette.near,
        far: palette.far
      }) satisfies Record<ConfidenceBand, HexColor>,
    []
  );

  const handleFrames = useCallback(
    (frames: NativeFrame[]) => {
      if (frames.length === 0) {
        return;
      }
      const history = historyRef.current;
      // Reuse the existing history buffer instead of allocating each frame batch.
      for (let index = 0; index < frames.length; index += 1) {
        history.push(frames[index]);
      }
      if (history.length > MAX_RECENT_FRAMES) {
        history.splice(0, history.length - MAX_RECENT_FRAMES);
      }
      const latest = history[history.length - 1];

      setState((previous) => {
        const rmsDb = 20 * Math.log10(Math.max(latest.rms, 1e-7));
        const silent = rmsDb < SILENCE_THRESHOLD_DB || latest.confidence < 0.2;

        // Collect the most recent confident cents values without allocating intermediate arrays.
        const centsWindow: number[] = [];
        for (let index = history.length - 1; index >= 0 && centsWindow.length < 5; index -= 1) {
          const frame = history[index];
          if (frame.confidence >= 0.2) {
            centsWindow.push(frame.cents);
          }
        }
        const smoothedCents = centsWindow.length ? median(centsWindow) : previous.cents;

        const clampedCents = clamp(smoothedCents, -MICRO_RANGE, MICRO_RANGE);
        const microNormalized = clamp(clampedCents / MICRO_RANGE, -1, 1);

        const macroProgress = computeMacroProgress(latest.midiNote);
        const sliderLabels = computeSliderLabels(latest.midiNote);

        const absCents = Math.abs(clampedCents);
        const band = resolveBand(absCents);
        if (band === bandRef.current) {
          bandStreakRef.current = Math.min(bandStreakRef.current + 1, 6);
        } else if (
          bandStreakRef.current >= 2 ||
          Math.abs(previous.cents - clampedCents) > HYSTERESIS_CENTS
        ) {
          bandRef.current = band;
          bandStreakRef.current = 0;
        }

        const particleColor = blendTowards(
          previous.particleColor,
          colourForBand[bandRef.current],
          0.18
        );
        const accentColor = mixColors(particleColor, lighten(particleColor, 0.25), 0.4);
        const negativeText = negativeColor(particleColor);

        const energy = clamp((rmsDb - SILENCE_THRESHOLD_DB) / 36, 0, 1);

        const now = Date.now();
        const confidentLock = !silent && latest.confidence >= 0.75 && absCents <= LOCK_BAND_CENTS;
        if (confidentLock) {
          if (lockRef.current.startedAt === null) {
            lockRef.current.startedAt = now;
            lockRef.current.holdMillis = 0;
          } else {
            lockRef.current.holdMillis = now - lockRef.current.startedAt;
          }
        } else {
          lockRef.current.startedAt = null;
          lockRef.current.holdMillis = 0;
        }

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
          sliderLabels,
          levelDb: rmsDb,
          isLocked: confidentLock,
          lockHoldMillis: lockRef.current.holdMillis
        } satisfies TunerVisualState;
      });
    },
    [colourForBand]
  );

  useNativeAudioEngine(handleFrames, enabled);

  return state;
}

function resolveBand(absCents: number): ConfidenceBand {
  if (absCents <= NEAR_BAND_CENTS) {
    return 'locked';
  }
  if (absCents <= FAR_BAND_CENTS) {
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
