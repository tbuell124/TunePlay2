import React, {useMemo} from 'react';
import {StyleProp, StyleSheet, ViewStyle} from 'react-native';
import {
  Canvas,
  Circle,
  Group,
  Skia,
  Text as SkiaText
} from '@shopify/react-native-skia';
import {HexColor, lighten} from '../../theme';
import {extractNoteParts} from '../../utilities/music';

type NoteLetterProps = {
  noteParts: ReturnType<typeof extractNoteParts>;
  colour: HexColor;
  ringColour: HexColor;
  negativeText: HexColor;
  cents: number;
  isSilent: boolean;
  energy: number;
  style?: StyleProp<ViewStyle>;
};

const CANVAS_WIDTH = 260;
const CANVAS_HEIGHT = 240;

const NoteLetter: React.FC<NoteLetterProps> = ({
  noteParts,
  colour,
  ringColour,
  negativeText,
  cents,
  isSilent,
  energy,
  style
}) => {
  const typeface = useMemo(() => Skia.Typeface.MakeDefault(), []);
  const letterFont = useMemo(() => Skia.Font(typeface, 156), [typeface]);
  const accidentalFont = useMemo(() => Skia.Font(typeface, 60), [typeface]);
  const octaveFont = useMemo(() => Skia.Font(typeface, 54), [typeface]);
  const captionFont = useMemo(() => Skia.Font(typeface, 34), [typeface]);

  const headline = noteParts.letter;
  const accident = noteParts.accidental.replace('#', '♯');
  const octave = noteParts.octave;
  const displayLetter = headline || '–';

  const centsLabel = isSilent ? 'LISTENING…' : `${cents >= 0 ? '+' : ''}${cents.toFixed(1)}¢`;

  const glow = Math.max(energy, isSilent ? 0.25 : 0.0);
  const ringStroke = 2 + glow * 2.6;

  return (
    <Canvas style={[styles.canvas, style]}>
      <Group>
        <Circle
          cx={CANVAS_WIDTH / 2}
          cy={CANVAS_HEIGHT / 2 - 12}
          r={92 + glow * 8}
          color={ringColour}
          style="stroke"
          strokeWidth={ringStroke}
          opacity={0.55}
        />
        <Circle
          cx={CANVAS_WIDTH / 2}
          cy={CANVAS_HEIGHT / 2 - 12}
          r={64 + glow * 6}
          color={lighten(colour, 0.15)}
          opacity={0.08 + glow * 0.12}
        />
        {letterFont && (
          <SkiaText
            text={displayLetter}
            x={computeCenteredX(letterFont, displayLetter, 0)}
            y={140}
            color={negativeText}
            font={letterFont}
          />
        )}
        {accident ? (
          <SkiaText
            text={accident}
            x={computeAccidentalX(letterFont, accidentalFont, displayLetter)}
            y={110}
            color={negativeText}
            font={accidentalFont}
          />
        ) : null}
        {octave ? (
          <SkiaText
            text={octave}
            x={computeOctaveX(letterFont, accidentalFont, octaveFont, displayLetter, accident)}
            y={150}
            color={lighten(negativeText, 0.2)}
            font={octaveFont}
          />
        ) : null}
        {captionFont && (
          <SkiaText
            text={centsLabel}
            x={computeCaptionX(captionFont, centsLabel)}
            y={220}
            color={lighten(negativeText, 0.25)}
            font={captionFont}
          />
        )}
      </Group>
    </Canvas>
  );
};

function computeCenteredX(font: any, text: string, offset: number) {
  const metrics = font.measureText(text);
  return (CANVAS_WIDTH - metrics.width) / 2 + offset;
}

function computeAccidentalX(letterFont: any, accidentalFont: any, letter: string) {
  const base = computeCenteredX(letterFont, letter, 0);
  const letterWidth = letterFont.measureText(letter).width;
  return base + letterWidth + 6;
}

function computeOctaveX(
  letterFont: any,
  accidentalFont: any,
  octaveFont: any,
  letter: string,
  accidental: string
) {
  const base = computeCenteredX(letterFont, letter, 0);
  const letterWidth = letterFont.measureText(letter).width;
  const accidentalWidth = accidental ? accidentalFont.measureText(accidental).width + 4 : 0;
  return base + letterWidth + accidentalWidth;
}

function computeCaptionX(font: any, text: string) {
  const metrics = font.measureText(text);
  return (CANVAS_WIDTH - metrics.width) / 2;
}

const styles = StyleSheet.create({
  canvas: {
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT
  }
});

export default NoteLetter;
