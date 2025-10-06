import {useEffect, useRef} from 'react';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';

export type HapticsInput = {
  enabled: boolean;
  cents: number;
  confidence: number;
  isSilent: boolean;
  levelDb: number;
  lockHoldMillis: number;
};

const LOCK_THRESHOLD_CENTS = 3;
const NEAR_THRESHOLD_CENTS = 10;
const APPROACH_THRESHOLD_CENTS = 30;
const LOCK_CONFIDENCE = 0.75;
const NEAR_CONFIDENCE = 0.6;
const APPROACH_CONFIDENCE = 0.5;
const MIN_LEVEL_DB = -60;
const APPROACH_INTERVAL_MS = 600;
const NEAR_INTERVAL_MS = 420;
const DOUBLE_TICK_GAP_MS = 140;
const SUSTAINED_LOCK_MS = 400;

const HAPTIC_OPTIONS = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false
} as const;

export function useHaptics({
  enabled,
  cents,
  confidence,
  isSilent,
  levelDb,
  lockHoldMillis
}: HapticsInput) {
  const lastApproachTrigger = useRef(0);
  const lastNearTrigger = useRef(0);
  const lockCelebrated = useRef(false);
  const doubleTickTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (doubleTickTimeout.current) {
        clearTimeout(doubleTickTimeout.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      lockCelebrated.current = false;
      return;
    }

    if (isSilent || levelDb < MIN_LEVEL_DB) {
      lockCelebrated.current = false;
      return;
    }

    const absoluteCents = Math.abs(cents);
    const now = Date.now();

    if (absoluteCents <= LOCK_THRESHOLD_CENTS && confidence >= LOCK_CONFIDENCE) {
      if (!lockCelebrated.current && lockHoldMillis >= SUSTAINED_LOCK_MS) {
        ReactNativeHapticFeedback.trigger('impactMedium', HAPTIC_OPTIONS);
        doubleTickTimeout.current = setTimeout(() => {
          ReactNativeHapticFeedback.trigger('impactLight', HAPTIC_OPTIONS);
        }, DOUBLE_TICK_GAP_MS);
        lockCelebrated.current = true;
      }
      return;
    }

    lockCelebrated.current = false;

    if (absoluteCents <= NEAR_THRESHOLD_CENTS && confidence >= NEAR_CONFIDENCE) {
      if (now - lastNearTrigger.current >= NEAR_INTERVAL_MS) {
        ReactNativeHapticFeedback.trigger('notificationWarning', HAPTIC_OPTIONS);
        lastNearTrigger.current = now;
      }
      return;
    }

    if (absoluteCents <= APPROACH_THRESHOLD_CENTS && confidence >= APPROACH_CONFIDENCE) {
      if (now - lastApproachTrigger.current >= APPROACH_INTERVAL_MS) {
        ReactNativeHapticFeedback.trigger('impactLight', HAPTIC_OPTIONS);
        lastApproachTrigger.current = now;
      }
    }
  }, [enabled, cents, confidence, isSilent, levelDb, lockHoldMillis]);
}
