import React, { useMemo } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import {
  Canvas,
  Circle,
  Line,
  RoundedRect,
  Skia,
  Text as SkiaText
} from '@shopify/react-native-skia';
import { HexColor, clamp, lighten } from '../../theme';

const DEFAULT_WIDTH = 340;
const HEIGHT = 118;
const TRACK_HEIGHT = 18;
const BASE_PADDING = 24;

const TICK_VALUES = Array.from({ length: 21 }, (_, index) => index * 5 - 50);

type MicroSliderProps = {
  value: number;
  accent: HexColor;
  textColour: HexColor;
  width?: number;
  style?: StyleProp<ViewStyle>;
};

const MicroSlider: React.FC<MicroSliderProps> = ({ value, accent, textColour, width, style }) => {
  const clampedValue = clamp(value, -1, 1);
  const availableWidth = Math.max(280, Math.min(width ?? DEFAULT_WIDTH, DEFAULT_WIDTH));
  const padding = Math.min(BASE_PADDING, availableWidth * 0.18);
  const trackWidth = Math.max(availableWidth - padding * 2, 120);
  const position = padding + ((clampedValue + 1) / 2) * trackWidth;

  const typeface = useMemo(() => Skia.Typeface.MakeDefault(), []);
  const labelFont = useMemo(() => Skia.Font(typeface, 18), [typeface]);

  return (
    <Canvas style={[{ width: availableWidth, height: HEIGHT }, style]}>
      <RoundedRect
        x={16}
        y={20}
        width={availableWidth - 32}
        height={HEIGHT - 40}
        r={18}
        color="#080E1C"
        opacity={0.85}
      />
      <RoundedRect
        x={padding}
        y={HEIGHT / 2 - TRACK_HEIGHT / 2}
        width={trackWidth}
        height={TRACK_HEIGHT}
        r={TRACK_HEIGHT / 2}
        color="#10182A"
        opacity={0.9}
      />

      {TICK_VALUES.map((tick) => {
        const x = padding + ((tick + 50) / 100) * trackWidth;
        const major = tick % 25 === 0;
        const medium = tick % 10 === 0;
        const tickHeight = major ? 28 : medium ? 20 : 14;
        return (
          <Line
            key={`tick-${tick}`}
            p1={{ x, y: HEIGHT / 2 - tickHeight / 2 }}
            p2={{ x, y: HEIGHT / 2 + tickHeight / 2 }}
            color={tick === 0 ? accent : lighten(textColour, 0.15)}
            strokeWidth={tick === 0 ? 2.4 : 1.2}
            opacity={tick === 0 ? 0.9 : 0.55}
          />
        );
      })}

      <Circle cx={position} cy={HEIGHT / 2} r={16} color={accent} opacity={0.95} />
      <Circle cx={position} cy={HEIGHT / 2} r={8.6} color={lighten(accent, 0.35)} opacity={0.9} />

      <SkiaText
        text="-50¢"
        x={padding - labelFont.measureText('-50¢').width / 2}
        y={HEIGHT - 26}
        color={lighten(textColour, 0.2)}
        font={labelFont}
      />
      <SkiaText
        text="0¢"
        x={(availableWidth - labelFont.measureText('0¢').width) / 2}
        y={HEIGHT - 26}
        color={accent}
        font={labelFont}
      />
      <SkiaText
        text="+50¢"
        x={availableWidth - padding - labelFont.measureText('+50¢').width / 2}
        y={HEIGHT - 26}
        color={lighten(textColour, 0.2)}
        font={labelFont}
      />
    </Canvas>
  );
};

export default MicroSlider;
