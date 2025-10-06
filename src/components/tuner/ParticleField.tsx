import React, {useMemo, useRef} from 'react';
import {StyleProp, StyleSheet, ViewStyle} from 'react-native';
import {
  Canvas,
  Skia,
  TileMode,
  useDrawCallback,
  vec
} from '@shopify/react-native-skia';
import {HexColor, clamp, darken, lighten, mixColors} from '../../theme';

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  drift: number;
  size: number;
};

type ParticleFieldProps = {
  colour: HexColor;
  energy: number;
  cents: number;
  locked: boolean;
  isSilent: boolean;
  lockHoldMillis: number;
  style?: StyleProp<ViewStyle>;
};

const PARTICLE_COUNT = 2200;
const CRYSTALLISE_MIN_HOLD_MS = 400;
const CRYSTALLISE_DURATION_MS = 520;

function createParticle(): Particle {
  return {
    x: Math.random(),
    y: Math.random(),
    vx: 0,
    vy: 0,
    drift: Math.random() * Math.PI * 2,
    size: 0.5 + Math.random() * 1.6
  };
}

type LockVisualState = {
  lastLockTimestamp: number | null;
  crystallising: boolean;
  crystalliseStart: number;
};

const ParticleField: React.FC<ParticleFieldProps> = ({
  colour,
  energy,
  cents,
  locked,
  isSilent,
  lockHoldMillis,
  style
}) => {
  const particlesRef = useRef<Particle[]>([]);
  if (particlesRef.current.length === 0) {
    particlesRef.current = new Array(PARTICLE_COUNT).fill(0).map(() => createParticle());
  }

  const paints = useMemo(() => {
    const foreground = Skia.Paint();
    foreground.setAntiAlias(true);
    const background = Skia.Paint();
    background.setAntiAlias(true);
    return {foreground, background};
  }, []);

  const lockVisualRef = useRef<LockVisualState>({
    lastLockTimestamp: null,
    crystallising: false,
    crystalliseStart: 0
  });

  const draw = useDrawCallback(
    (canvas: any, info: any) => {
      const {width, height} = info.size;
      const delta = Math.min(info.deltaMs / 1000, 0.032);
      const offset = clamp(cents / 50, -1, 1);
      const shimmer = 0.015 + energy * 0.03;
      const driftForce = 0.06 + energy * 0.14;

      const inner = mixColors(darken(colour, 0.32), colour, 0.5);
      const outer = darken(colour, 0.55);
      const highlight = lighten(colour, 0.25);

      const shader = Skia.Shader.MakeRadialGradient(
        vec(width / 2, height / 2),
        Math.max(width, height) * 0.9,
        [Skia.Color(outer), Skia.Color(inner), Skia.Color(highlight)],
        [0, 0.55, 1],
        TileMode.Clamp
      );
      paints.background.setShader(shader);
      canvas.drawRect(Skia.XYWHRect(0, 0, width, height), paints.background);

      const particleColor = lighten(colour, 0.35);
      paints.foreground.setColor(Skia.Color(particleColor));

      const state = lockVisualRef.current;
      if (locked && !isSilent) {
        if (state.lastLockTimestamp === null) {
          state.lastLockTimestamp = info.timestamp;
        } else if (!state.crystallising && lockHoldMillis >= CRYSTALLISE_MIN_HOLD_MS) {
          state.crystallising = true;
          state.crystalliseStart = info.timestamp;
        }
      } else {
        state.lastLockTimestamp = null;
        state.crystallising = false;
      }

      let crystalliseProgress = 0;
      if (state.crystallising) {
        crystalliseProgress = clamp((info.timestamp - state.crystalliseStart) / CRYSTALLISE_DURATION_MS, 0, 1);
        if (crystalliseProgress >= 1) {
          state.crystallising = false;
          state.lastLockTimestamp = info.timestamp;
        }
      }

      const cohesionStrength = state.crystallising ? 0.55 * (1 - crystalliseProgress) + 0.2 : 0.2 * energy;
      const radiusBoost = state.crystallising ? 1.4 - 0.6 * crystalliseProgress : 1 + energy * 0.6;
      const driftAttenuation = state.crystallising ? 0.4 : 1;

      particlesRef.current.forEach(particle => {
        const direction = offset * 0.35;
        particle.vx += (direction - particle.vx) * 0.5 * delta;
        particle.vy += (-0.02 - particle.vy) * 0.25 * delta;

        if (state.crystallising) {
          const targetX = 0.5;
          const targetY = 0.45;
          const dx = targetX - particle.x;
          const dy = targetY - particle.y;
          particle.vx += dx * cohesionStrength * delta;
          particle.vy += dy * cohesionStrength * delta;
        }

        const sinDrift = Math.sin(info.timestamp / 600 + particle.drift) * shimmer * driftAttenuation;
        const cosDrift = Math.cos(info.timestamp / 900 + particle.drift) * shimmer * driftAttenuation;

        particle.x += (particle.vx + sinDrift) * driftForce * delta;
        particle.y += (particle.vy + cosDrift) * driftForce * delta;

        if (particle.x < -0.1) {
          particle.x += 1.2;
        } else if (particle.x > 1.1) {
          particle.x -= 1.2;
        }
        if (particle.y < -0.1) {
          particle.y += 1.2;
        } else if (particle.y > 1.1) {
          particle.y -= 1.2;
        }

        const radius = (particle.size + energy * 1.2) * radiusBoost;
        canvas.drawCircle(particle.x * width, particle.y * height, radius, paints.foreground);
      });
    },
    [cents, colour, energy, isSilent, lockHoldMillis, locked, paints]
  );

  return <Canvas style={[styles.canvas, style]} onDraw={draw} />;
};

const styles = StyleSheet.create({
  canvas: {
    flex: 1
  }
});

export default ParticleField;
