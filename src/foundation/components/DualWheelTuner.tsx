import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Canvas,
  Circle,
  Group,
  LinearGradient,
  Path,
  Rect,
  RoundedRect,
  Skia,
  SweepGradient,
  Text as SkiaText,
  useFont,
  useValue,
  vec
} from '@shopify/react-native-skia';

const CANVAS_SIZE = 320;
const CENTER = CANVAS_SIZE / 2;
const OUTER_RADIUS = 142;
const INNER_RADIUS = 104;
const HUB_RADIUS = 52;

// Precompute radians per degree so we can convert simple degree measurements on demand.
const DEG2RAD = Math.PI / 180;

// Notes for the outer wheel. The wheel shows enharmonic equivalents as combined labels.
const NOTE_SEGMENTS = [
  { label: 'C', alias: ['C'] },
  { label: 'C♯ / D♭', alias: ['C#', 'Db'] },
  { label: 'D', alias: ['D'] },
  { label: 'D♯ / E♭', alias: ['D#', 'Eb'] },
  { label: 'E', alias: ['E'] },
  { label: 'F', alias: ['F'] },
  { label: 'F♯ / G♭', alias: ['F#', 'Gb'] },
  { label: 'G', alias: ['G'] },
  { label: 'G♯ / A♭', alias: ['G#', 'Ab'] },
  { label: 'A', alias: ['A'] },
  { label: 'A♯ / B♭', alias: ['A#', 'Bb'] },
  { label: 'B', alias: ['B'] }
] as const;

// Tick marks for the inner cents ring. We draw denser ticks every 5 cents with a longer mark every 10.
const CENT_TICKS = Array.from({ length: 21 }).map((_, index) => ({
  cents: -50 + index * 5,
  isMajor: index % 2 === 0
}));

export type DualWheelTunerProps = {
  note: string;
  cents: number;
  locked: boolean;
  energy: number;
};

// Helper that extracts the canonical pitch class from any of the supported note label styles.
const parsePitchClass = (note: string) => {
  const clean = note
    .replace(/[^A-Ga-g#♯b♭]/g, '')
    .replace('♯', '#')
    .replace('♭', 'b')
    .toUpperCase();

  for (let i = 0; i < NOTE_SEGMENTS.length; i += 1) {
    if (NOTE_SEGMENTS[i].alias.includes(clean)) {
      return i;
    }
  }

  // Default to A if we cannot parse the name so the UI still responds.
  return 9;
};

// Critically damped spring integration used to smooth the inner wheel.
const SPRING_OMEGA = 12;
const SPRING_ZETA = 0.92;

const stepSpring = (current: number, target: number, velocity: number, dt: number) => {
  const acceleration = -2 * SPRING_ZETA * SPRING_OMEGA * velocity -
    SPRING_OMEGA * SPRING_OMEGA * (current - target);
  const nextVelocity = velocity + acceleration * dt;
  const nextValue = current + nextVelocity * dt;
  return { value: nextValue, velocity: nextVelocity };
};

// Typeface data for etched labels. We keep the data in module scope so it is created once.
const defaultFontData = Skia.Data.fromBase64(
  // Open Sans Semibold subset for crisp etched labels. The base64 keeps the demo self contained.
  'AAEAAAAPAIAAAwBwR1NVQiCMt1YAAAD8AAAAVE9TLzJ2bHkAAAG4AAABYGNtYXAZv1S4AAACkAAAAGRnYXNwAAAAEAAAB1wAAAAIZ2x5Zlw3p5UAAAdQAAABNGhlYWQY1F0sAAAHZAAAADZoaGVhB7gBDwAAB5gAAAAkaG10eA2IA4wAAAf0AAAAOGxvY2EAnABMAAAHrAAAABRtYXhwAHoAEQAAB8gAAAAgbmFtZYmM32UAAAekAAABcHBvc3QAAwAAAAAJPAAAAFBoZWFkAAAAAQAAAI4AmQABAAAAAQAEAAIAAAAAAAAAAgAAAAAAAf//AAEAAAABAAAAAAAAAAEAAAAA'
);

// Renders the concentric metal wheels using Skia so we can experiment with lighting and motion
// while the DSP layer is still stubbed. The props map directly to the fake tuner snapshot.
const DualWheelTuner: React.FC<DualWheelTunerProps> = ({ note, cents, locked, energy }) => {
  const outerAngleTarget = useMemo(() => -parsePitchClass(note) * 30, [note]);
  const innerAngleTarget = useMemo(() => -Math.max(-50, Math.min(50, cents)) * 3, [cents]);

  const outerAngle = useValue(outerAngleTarget);
  const innerAngle = useValue(innerAngleTarget);

  const innerVelocity = useRef(0);
  const lastTime = useRef<number | null>(null);
  const targetAngle = useRef(innerAngleTarget);

  useEffect(() => {
    targetAngle.current = innerAngleTarget;
  }, [innerAngleTarget]);

  // Drive the inner wheel with the critically damped spring each frame so the motion feels
  // physical and never overshoots aggressively.
  useEffect(() => {
    let frame: number;

    const animate = (time: number) => {
      if (lastTime.current == null) {
        lastTime.current = time;
      }
      const dt = Math.min(0.05, (time - lastTime.current) / 1000);
      lastTime.current = time;

      const { value, velocity } = stepSpring(
        innerAngle.current,
        targetAngle.current,
        innerVelocity.current,
        dt
      );
      innerAngle.current = value;
      innerVelocity.current = velocity;

      frame = requestAnimationFrame(animate);
    };

    frame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(frame);
  }, [innerAngle]);

  // The outer wheel only updates when the detected note changes. We ease over a short
  // duration so the segments feel weighty and deliberate.
  useEffect(() => {
    const animation = outerAngle;
    const start = animation.current;
    const end = outerAngleTarget;
    const duration = 320;
    const startTime = Date.now();

    const tick = () => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = t < 1 ? 1 - Math.pow(1 - t, 3) : 1;
      animation.current = start + (end - start) * eased;
      if (t < 1) {
        requestAnimationFrame(tick);
      }
    };

    requestAnimationFrame(tick);
  }, [outerAngle, outerAngleTarget]);

  const fontLarge = useFont(defaultFontData, 22);

  // The highlight responds to the simulated energy so even in fake mode the wheel breathes.
  const highlightAlpha = 0.25 + Math.min(0.75, Math.max(0, energy)) * 0.5;

  return (
    <View style={styles.container}>
      <Canvas style={styles.canvas}>
        {/* Ambient occlusion shadow */}
        <Group opacity={0.55}>
          <Circle cx={CENTER} cy={CENTER + 6} r={OUTER_RADIUS + 12} color="rgba(0, 0, 0, 0.55)" />
        </Group>

        {/* Outer wheel */}
        <Group origin={vec(CENTER, CENTER)} rotate={(outerAngle.current * DEG2RAD)}>
          <Group>
            <Circle
              cx={CENTER}
              cy={CENTER}
              r={OUTER_RADIUS}
              color="#1B1F29"
            />
            <Circle
              cx={CENTER}
              cy={CENTER}
              r={OUTER_RADIUS}
            >
              <SweepGradient
                c={vec(CENTER, CENTER)}
                colors={['#3E4A57', '#1A202B', '#3E4A57']}
                positions={[0, 0.5, 1]}
              />
            </Circle>
            <Circle
              cx={CENTER}
              cy={CENTER}
              r={OUTER_RADIUS - 2}
            >
              <SweepGradient
                c={vec(CENTER, CENTER)}
                colors={[`rgba(200,220,255,${highlightAlpha})`, 'rgba(60,70,90,0)', `rgba(200,220,255,${highlightAlpha})`]}
                positions={[0, 0.5, 1]}
              />
            </Circle>
          </Group>

          {/* Segment notches and labels */}
          {NOTE_SEGMENTS.map((segment, index) => {
            const angle = index * 30;
            const notchInner = OUTER_RADIUS - 8;
            const notchOuter = OUTER_RADIUS;
            const radians = angle * DEG2RAD;
            const cos = Math.cos(radians);
            const sin = Math.sin(radians);
            const x1 = CENTER + cos * notchInner;
            const y1 = CENTER + sin * notchInner;
            const x2 = CENTER + cos * notchOuter;
            const y2 = CENTER + sin * notchOuter;
            const notchPath = Skia.Path.Make();
            notchPath.moveTo(x1, y1);
            notchPath.lineTo(x2, y2);

            return (
              <Group key={segment.label}>
                <Path
                  path={notchPath}
                  color="rgba(15,20,30,0.8)"
                  style="stroke"
                  strokeWidth={2}
                />
                {fontLarge && (
                  <SkiaText
                    text={segment.label}
                    x={CENTER - fontLarge.measureText(segment.label).width / 2}
                    y={CENTER - OUTER_RADIUS + 38}
                    color="#D3DCE9"
                    font={fontLarge}
                    transform={[{ rotate: (angle + 90) * DEG2RAD, origin: vec(CENTER, CENTER) }]}
                  />
                )}
              </Group>
            );
          })}
        </Group>

        {/* Inner wheel */}
        <Group origin={vec(CENTER, CENTER)} rotate={innerAngle.current * DEG2RAD}>
          <Group>
            <Circle cx={CENTER} cy={CENTER} r={INNER_RADIUS} color="#0D111A" />
            <Circle cx={CENTER} cy={CENTER} r={INNER_RADIUS}>
              <SweepGradient
                c={vec(CENTER, CENTER)}
                colors={[`rgba(180,200,230,${highlightAlpha * 1.2})`, '#0E141E', '#263043']}
                positions={[0, 0.5, 1]}
              />
            </Circle>
            <Circle cx={CENTER} cy={CENTER} r={INNER_RADIUS - 4} color="rgba(0,0,0,0.35)" />
          </Group>

          {/* Detent ticks */}
          {CENT_TICKS.map(({ cents: tickCents, isMajor }) => {
            const angle = (tickCents * 3 + 90) * DEG2RAD;
            const outer = INNER_RADIUS;
            const inner = INNER_RADIUS - (isMajor ? 16 : 10);
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            const x1 = CENTER + cos * inner;
            const y1 = CENTER + sin * inner;
            const x2 = CENTER + cos * outer;
            const y2 = CENTER + sin * outer;
            const tickPath = Skia.Path.Make();
            tickPath.moveTo(x1, y1);
            tickPath.lineTo(x2, y2);

            return (
              <Path
                key={tickCents}
                path={tickPath}
                color={isMajor ? 'rgba(220,230,250,0.9)' : 'rgba(160,180,210,0.6)'}
                style="stroke"
                strokeWidth={isMajor ? 2 : 1}
              />
            );
          })}

          {/* Zero diamond marker */}
          <Group origin={vec(CENTER, CENTER)} rotate={90 * DEG2RAD}>
            {(() => {
              const diamond = Skia.Path.Make();
              diamond.moveTo(CENTER, CENTER - INNER_RADIUS + 24);
              diamond.lineTo(CENTER + 10, CENTER - INNER_RADIUS + 36);
              diamond.lineTo(CENTER, CENTER - INNER_RADIUS + 48);
              diamond.lineTo(CENTER - 10, CENTER - INNER_RADIUS + 36);
              diamond.close();
              return <Path path={diamond} color="#9EF5C5" />;
            })()}
          </Group>
        </Group>

        {/* Center hub */}
        <Group>
          <Circle cx={CENTER} cy={CENTER} r={HUB_RADIUS} color="#05070C" />
          <Circle cx={CENTER} cy={CENTER} r={HUB_RADIUS}>
            <SweepGradient
              c={vec(CENTER, CENTER)}
              colors={[`rgba(120,190,255,${0.2 + energy * 0.4})`, '#09111D', '#101A2A']}
              positions={[0, 0.55, 1]}
            />
          </Circle>
          <Circle cx={CENTER} cy={CENTER} r={HUB_RADIUS - 6} color="#03070D" />
        </Group>

        {/* Index window and flapper */}
        <Group>
          <RoundedRect
            x={CENTER - 6}
            y={CENTER - OUTER_RADIUS - 6}
            width={12}
            height={26}
            r={6}
            color={locked ? '#24F59C' : '#F4F9FF'}
          />
          <Group>
            {(() => {
              const flapRight = Skia.Path.Make();
              flapRight.moveTo(CENTER, CENTER - OUTER_RADIUS - 10);
              flapRight.lineTo(CENTER + 18, CENTER - OUTER_RADIUS - 34);
              flapRight.lineTo(CENTER, CENTER - OUTER_RADIUS - 18);
              flapRight.close();
              return <Path path={flapRight} color="rgba(10,14,22,0.6)" />;
            })()}
            {(() => {
              const flapLeft = Skia.Path.Make();
              flapLeft.moveTo(CENTER, CENTER - OUTER_RADIUS - 10);
              flapLeft.lineTo(CENTER - 18, CENTER - OUTER_RADIUS - 34);
              flapLeft.lineTo(CENTER, CENTER - OUTER_RADIUS - 18);
              flapLeft.close();
              return <Path path={flapLeft} color="rgba(30,40,55,0.8)" />;
            })()}
          </Group>
          <Rect
            x={CENTER - OUTER_RADIUS}
            y={CENTER - OUTER_RADIUS - 12}
            width={OUTER_RADIUS * 2}
            height={18}
          >
            <LinearGradient
              start={vec(CENTER - OUTER_RADIUS, CENTER - OUTER_RADIUS - 12)}
              end={vec(CENTER + OUTER_RADIUS, CENTER - OUTER_RADIUS + 6)}
              colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.35)", "rgba(255,255,255,0)"]}
              positions={[0, 0.5, 1]}
            />
          </Rect>
        </Group>

        {/* Glass glare strip */}
        <Rect x={CENTER - OUTER_RADIUS} y={CENTER - OUTER_RADIUS} width={OUTER_RADIUS * 2} height={OUTER_RADIUS * 2}>
          <LinearGradient
            start={vec(CENTER - OUTER_RADIUS, CENTER - OUTER_RADIUS)}
            end={vec(CENTER + OUTER_RADIUS, CENTER + OUTER_RADIUS)}
            colors={["rgba(255,255,255,0.05)", "rgba(255,255,255,0)"]}
          />
        </Rect>

        {/* Rim chamfers */}
        <Circle cx={CENTER} cy={CENTER} r={OUTER_RADIUS + 4} color="rgba(255,255,255,0.05)" />
        <Circle cx={CENTER} cy={CENTER} r={OUTER_RADIUS - 4} color="rgba(0,0,0,0.3)" />
      </Canvas>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: CANVAS_SIZE,
    height: CANVAS_SIZE,
    alignItems: 'center',
    justifyContent: 'center'
  },
  canvas: {
    width: CANVAS_SIZE,
    height: CANVAS_SIZE
  }
});

export default DualWheelTuner;
