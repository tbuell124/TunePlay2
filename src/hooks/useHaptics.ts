import {useEffect, useRef} from 'react';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';

export type HapticsInput = {
  enabled: boolean;
  cents: number;
  confidence: number;
  isSilent: boolean;
};

const LOCK_THRESHOLD_CENTS = 6;
const CONFIDENCE_THRESHOLD = 0.75;
const MIN_INTERVAL_MS = 220;

const HAPTIC_OPTIONS = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false
} as const;

export function useHaptics({enabled, cents, confidence, isSilent}: HapticsInput) {
  const lastBand = useRef<'idle' | 'near' | 'locked'>('idle');
  const lastTriggerTimestamp = useRef(0);

  useEffect(() => {
    if (!enabled) {
      lastBand.current = 'idle';
      return;
    }

    if (isSilent || confidence < CONFIDENCE_THRESHOLD) {
      lastBand.current = 'idle';
      return;
    }

    const absoluteCents = Math.abs(cents);
    const now = Date.now();

    if (absoluteCents <= LOCK_THRESHOLD_CENTS) {
      if (lastBand.current !== 'locked' && now - lastTriggerTimestamp.current > MIN_INTERVAL_MS) {
        ReactNativeHapticFeedback.trigger('impactMedium', HAPTIC_OPTIONS);
        lastTriggerTimestamp.current = now;
      }
      lastBand.current = 'locked';
      return;
    }

    lastBand.current = absoluteCents <= 20 ? 'near' : 'idle';
  }, [enabled, cents, confidence, isSilent]);
}
