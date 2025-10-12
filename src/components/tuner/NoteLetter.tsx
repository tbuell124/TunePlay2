import React, { useMemo } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Canvas, Circle, Group, Skia, Text as SkiaText } from '@shopify/react-native-skia';
import { HexColor, lighten } from '../../theme';
import { extractNoteParts } from '../../utilities/music';
import ProgressRing from './ProgressRing';

type NoteLetterProps = {
  noteParts: ReturnType<typeof extractNoteParts>;
  colour: HexColor;
  ringColour: HexColor;
  negativeText: HexColor;
  cents: number;
  isSilent: boolean;
  energy: number;
  locked: boolean;
  lockHoldMillis: number;
  onLockAchieved: () => void;
  style?: StyleProp<ViewStyle>;
};

const CANVAS_WIDTH = 260;
const CANVAS_HEIGHT = 240;
const RING_SIZE = 200;

const NoteLetter: React.FC<NoteLetterProps> = ({
  noteParts,
  colour,
  ringColour,
  negativeText,
  cents,
  isSilent,
  energy,
  locked,
  lockHoldMillis,
  onLockAchieved,
  style
}) => {
  const { t } = useTranslation();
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

  const centsMagnitude = Math.abs(cents);
  const formattedCents = useMemo(() => {
    if (!Number.isFinite(centsMagnitude)) {
      return '0.0';
    }
    try {
      const formatter = new Intl.NumberFormat(undefined, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1
      });
      return formatter.format(centsMagnitude);
    } catch {
      // Hermes without Intl fallback – fall back to a fixed decimal string.
      return centsMagnitude.toFixed(1);
    }
  }, [centsMagnitude]);

  const accessibleNote = useMemo(() => {
    if (!headline) {
      return '';
    }
    const components = [headline];
    if (accident) {
      if (accident === '♯') {
        components.push(t('tuner.accessibility.accidentalSharp'));
      } else if (accident === '♭' || accident === 'b') {
        components.push(t('tuner.accessibility.accidentalFlat'));
      }
    }
    if (octave) {
      components.push(octave);
    }
    return components.join(' ');
  }, [accident, headline, octave, t]);

  const accessibilityLabel = useMemo(() => {
    if (isSilent) {
      return t('tuner.accessibility.listening');
    }
    if (!accessibleNote) {
      return t('tuner.accessibility.noteUnknown');
    }
    if (locked || centsMagnitude < 0.5) {
      return t('tuner.accessibility.locked', { note: accessibleNote });
    }
    if (cents >= 0.5) {
      return t('tuner.accessibility.sharp', { note: accessibleNote, cents: formattedCents });
    }
    if (cents <= -0.5) {
      return t('tuner.accessibility.flat', { note: accessibleNote, cents: formattedCents });
    }
    return t('tuner.accessibility.noteUnknown');
  }, [accessibleNote, cents, centsMagnitude, formattedCents, isSilent, locked, t]);

  const glow = Math.max(energy, isSilent ? 0.25 : 0.0);
  const ringStroke = 12 + glow * 6;
  const ringOffsetX = CANVAS_WIDTH / 2 - RING_SIZE / 2;
  const ringOffsetY = CANVAS_HEIGHT / 2 - 12 - RING_SIZE / 2;

  return (
    <View
      style={[styles.wrapper, style]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={t('tuner.accessibility.hint')}
      importantForAccessibility="yes"
    >
      <ProgressRing
        cents={cents}
        locked={locked}
        holdMillis={lockHoldMillis}
        accentColour={colour}
        trackColour={ringColour}
        strokeWidth={ringStroke}
        size={RING_SIZE}
        style={[styles.progressRing, { left: ringOffsetX, top: ringOffsetY }]}
        onLockAchieved={onLockAchieved}
      />
      <Canvas style={styles.canvas}>
        <Group>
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
    </View>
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
  wrapper: {
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center'
  },
  canvas: {
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT
  },
  progressRing: {
    position: 'absolute'
  }
});

export default NoteLetter;
