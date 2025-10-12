import React, { useEffect, useMemo, useRef } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Canvas, Circle, Path, Skia } from '@shopify/react-native-skia';
import { HexColor, clamp, lighten, mixColors } from '../../theme';

export type ProgressRingProps = {
  cents: number;
  locked: boolean;
  holdMillis: number;
  accentColour: HexColor;
  trackColour: HexColor;
  size?: number;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
  onLockAchieved?: () => void;
};

const LOCK_FILL_HOLD_MS = 500;
const MAX_VISUAL_CENTS = 35;

const ProgressRing: React.FC<ProgressRingProps> = ({
  cents,
  locked,
  holdMillis,
  accentColour,
  trackColour,
  size = 220,
  strokeWidth = 18,
  style,
  onLockAchieved
}) => {
  const triggeredRef = useRef(false);
  const fullyLocked = locked && holdMillis >= LOCK_FILL_HOLD_MS;

  const targetProgress = useMemo(() => {
    if (fullyLocked) {
      return 1;
    }
    const magnitude = Number.isFinite(cents) ? Math.abs(cents) : MAX_VISUAL_CENTS;
    const clamped = clamp(magnitude, 0, MAX_VISUAL_CENTS);
    const closeness = 1 - clamped / MAX_VISUAL_CENTS;
    return clamp(closeness, 0, 1);
  }, [cents, fullyLocked]);

  useEffect(() => {
    if (fullyLocked && !triggeredRef.current) {
      triggeredRef.current = true;
      onLockAchieved?.();
    } else if (!locked) {
      triggeredRef.current = false;
    }
  }, [fullyLocked, locked, onLockAchieved]);

  const progress = clamp(targetProgress, 0, 1);
  const trackRect = useMemo(() => {
    const offset = strokeWidth / 2;
    return Skia.XYWHRect(offset, offset, size - strokeWidth, size - strokeWidth);
  }, [size, strokeWidth]);

  const trackPath = useMemo(() => {
    const path = Skia.Path.Make();
    path.addArc(trackRect, 0, 360);
    return path;
  }, [trackRect]);

  const progressPath = useMemo(() => {
    const path = Skia.Path.Make();
    path.addArc(trackRect, -90, 360 * progress);
    return path;
  }, [progress, trackRect]);

  const fillOpacity = fullyLocked ? 0.25 + progress * 0.6 : progress * 0.2;
  const haloColor = mixColors(accentColour, lighten(accentColour, 0.3), 0.55);

  return (
    <View style={[styles.container, { width: size, height: size }, style]} pointerEvents="none">
      <Canvas style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={(size - strokeWidth) / 2}
          color={haloColor}
          opacity={fillOpacity}
        />
        <Path
          path={trackPath}
          color={trackColour}
          style="stroke"
          strokeWidth={strokeWidth}
          strokeCap="round"
          opacity={0.3}
        />
        <Path
          path={progressPath}
          color={accentColour}
          style="stroke"
          strokeWidth={strokeWidth}
          strokeCap="round"
        />
      </Canvas>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center'
  }
});

export default ProgressRing;
