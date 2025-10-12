import { useEffect, useRef } from 'react';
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
const APPROACH_MIN_INTERVAL_MS = 320;
const APPROACH_MAX_INTERVAL_MS = 640;
const NEAR_INTERVAL_MS = 420;
const NEAR_BUZZ_GAP_MS = 110;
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
  const nearBuzzTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (doubleTickTimeout.current) {
        clearTimeout(doubleTickTimeout.current);
      }
      if (nearBuzzTimeout.current) {
        clearTimeout(nearBuzzTimeout.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      lockCelebrated.current = false;
      if (doubleTickTimeout.current) {
        clearTimeout(doubleTickTimeout.current);
        doubleTickTimeout.current = null;
      }
      if (nearBuzzTimeout.current) {
        clearTimeout(nearBuzzTimeout.current);
        nearBuzzTimeout.current = null;
      }
      return;
    }

    if (isSilent || levelDb < MIN_LEVEL_DB) {
      lockCelebrated.current = false;
      if (doubleTickTimeout.current) {
        clearTimeout(doubleTickTimeout.current);
        doubleTickTimeout.current = null;
      }
      if (nearBuzzTimeout.current) {
        clearTimeout(nearBuzzTimeout.current);
        nearBuzzTimeout.current = null;
      }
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
      if (nearBuzzTimeout.current) {
        clearTimeout(nearBuzzTimeout.current);
        nearBuzzTimeout.current = null;
      }
      return;
    }

    lockCelebrated.current = false;

    if (absoluteCents <= NEAR_THRESHOLD_CENTS && confidence >= NEAR_CONFIDENCE) {
      if (now - lastNearTrigger.current >= NEAR_INTERVAL_MS) {
        ReactNativeHapticFeedback.trigger('notificationWarning', HAPTIC_OPTIONS);
        if (nearBuzzTimeout.current) {
          clearTimeout(nearBuzzTimeout.current);
        }
        nearBuzzTimeout.current = setTimeout(() => {
          ReactNativeHapticFeedback.trigger('impactLight', HAPTIC_OPTIONS);
          nearBuzzTimeout.current = null;
        }, NEAR_BUZZ_GAP_MS);
        lastNearTrigger.current = now;
      }
      return;
    }

    if (nearBuzzTimeout.current) {
      clearTimeout(nearBuzzTimeout.current);
      nearBuzzTimeout.current = null;
    }

    if (absoluteCents <= APPROACH_THRESHOLD_CENTS && confidence >= APPROACH_CONFIDENCE) {
      const approachRatio = Math.min(
        1,
        Math.max(
          0,
          (APPROACH_THRESHOLD_CENTS - absoluteCents) /
            (APPROACH_THRESHOLD_CENTS - NEAR_THRESHOLD_CENTS)
        )
      );
      const intervalRange = APPROACH_MAX_INTERVAL_MS - APPROACH_MIN_INTERVAL_MS;
      const dynamicInterval = APPROACH_MAX_INTERVAL_MS - intervalRange * approachRatio;

      if (now - lastApproachTrigger.current >= dynamicInterval) {
        ReactNativeHapticFeedback.trigger('impactLight', HAPTIC_OPTIONS);
        lastApproachTrigger.current = now;
      }
    }
  }, [enabled, cents, confidence, isSilent, levelDb, lockHoldMillis]);
}
