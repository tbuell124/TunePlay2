import React, { useMemo } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import {
  Canvas,
  Circle,
  Rect,
  RoundedRect,
  Skia,
  Text as SkiaText
} from '@shopify/react-native-skia';
import { HexColor, clamp, darken, lighten } from '../../theme';
import { SliderLabels } from '../../hooks/useTunerState';

const DEFAULT_WIDTH = 340;
const HEIGHT = 92;
const TRACK_HEIGHT = 20;
const BASE_PADDING = 32;

type MacroSliderProps = {
  progress: number;
  labels: SliderLabels;
  accent: HexColor;
  textColour: HexColor;
  width?: number;
  style?: StyleProp<ViewStyle>;
};

const MacroSlider: React.FC<MacroSliderProps> = ({
  progress,
  labels,
  accent,
  textColour,
  width,
  style
}) => {
  const clampedProgress = clamp(progress, 0, 1);
  const availableWidth = Math.max(280, Math.min(width ?? DEFAULT_WIDTH, DEFAULT_WIDTH));
  const padding = Math.min(BASE_PADDING, availableWidth * 0.2);
  const trackWidth = Math.max(availableWidth - padding * 2, 120);
  const indicatorX = padding + clampedProgress * trackWidth;
  const frameWidth = availableWidth - 24;
  const frameX = (availableWidth - frameWidth) / 2;

  const typeface = useMemo(() => Skia.Typeface.MakeDefault(), []);
  const labelFont = useMemo(() => Skia.Font(typeface, 20), [typeface]);
  const currentFont = useMemo(() => Skia.Font(typeface, 26), [typeface]);

  const gradientLight = lighten(accent, 0.25);
  const gradientDark = darken(accent, 0.4);

  return (
    <Canvas style={[{ width: availableWidth, height: HEIGHT }, style]}>
      <RoundedRect
        x={frameX}
        y={18}
        width={frameWidth}
        height={HEIGHT - 36}
        r={18}
        color="#0B111F"
        opacity={0.75}
      />
      <RoundedRect
        x={padding}
        y={HEIGHT / 2 - TRACK_HEIGHT / 2}
        width={trackWidth}
        height={TRACK_HEIGHT}
        r={TRACK_HEIGHT / 2}
        color="#10192C"
        opacity={0.8}
      />
      <Rect
        x={padding}
        y={HEIGHT / 2 - TRACK_HEIGHT / 2}
        width={Math.max(clampedProgress * trackWidth, TRACK_HEIGHT)}
        height={TRACK_HEIGHT}
        color={gradientLight}
        opacity={0.85}
      />
      <Circle cx={indicatorX} cy={HEIGHT / 2} r={18} color={gradientDark} opacity={0.9} />
      <Circle cx={indicatorX} cy={HEIGHT / 2} r={10} color={gradientLight} opacity={0.95} />

      <SkiaText
        text={labels.previous}
        x={padding}
        y={HEIGHT - 30}
        color={textColour}
        font={labelFont}
      />
      <SkiaText
        text={labels.current}
        x={computeCenterX(currentFont, labels.current, availableWidth)}
        y={HEIGHT - 24}
        color={lighten(textColour, 0.2)}
        font={currentFont}
      />
      <SkiaText
        text={labels.next}
        x={availableWidth - padding - labelFont.measureText(labels.next).width}
        y={HEIGHT - 30}
        color={textColour}
        font={labelFont}
      />
    </Canvas>
  );
};

function computeCenterX(font: any, text: string, width: number) {
  const metrics = font.measureText(text);
  return (width - metrics.width) / 2;
}

export default MacroSlider;
