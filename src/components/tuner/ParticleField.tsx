import React, { useEffect, useMemo, useRef } from 'react';
import { StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { Canvas, Skia, TileMode, useDrawCallback, vec } from '@shopify/react-native-skia';
import { HexColor, clamp, darken, lighten, mixColors } from '../../theme';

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
  confettiKey?: number;
  style?: StyleProp<ViewStyle>;
};

const PARTICLE_COUNT = 2200;
const CRYSTALLISE_MIN_HOLD_MS = 400;
const CRYSTALLISE_DURATION_MS = 520;
const CONFETTI_LIFETIME_MS = 1400;
const CONFETTI_BURST_COUNT = 120;

type ConfettiParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  life: number;
  spin: number;
  spinVelocity: number;
  color: ReturnType<typeof Skia.Color>;
};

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
  confettiKey = 0,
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
    return { foreground, background };
  }, []);

  const pendingBurstsRef = useRef(0);
  const confettiRef = useRef<ConfettiParticle[]>([]);

  useEffect(() => {
    if (confettiKey === 0) {
      return;
    }
    pendingBurstsRef.current += 1;
  }, [confettiKey]);

  const lockVisualRef = useRef<LockVisualState>({
    lastLockTimestamp: null,
    crystallising: false,
    crystalliseStart: 0
  });

  const draw = useDrawCallback(
    (canvas: any, info: any) => {
      const { width, height } = info.size;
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

      if (pendingBurstsRef.current > 0) {
        const confettiColours = [
          lighten(colour, 0.2),
          lighten(colour, 0.45),
          mixColors(colour, '#FFFFFF', 0.4),
          '#F3F8FF',
          '#FFDF99'
        ];
        spawnConfetti(confettiRef.current, width, height, confettiColours);
        pendingBurstsRef.current -= 1;
      }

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
        crystalliseProgress = clamp(
          (info.timestamp - state.crystalliseStart) / CRYSTALLISE_DURATION_MS,
          0,
          1
        );
        if (crystalliseProgress >= 1) {
          state.crystallising = false;
          state.lastLockTimestamp = info.timestamp;
        }
      }

      const cohesionStrength = state.crystallising
        ? 0.55 * (1 - crystalliseProgress) + 0.2
        : 0.2 * energy;
      const radiusBoost = state.crystallising ? 1.4 - 0.6 * crystalliseProgress : 1 + energy * 0.6;
      const driftAttenuation = state.crystallising ? 0.4 : 1;

      particlesRef.current.forEach((particle) => {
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

        const sinDrift =
          Math.sin(info.timestamp / 600 + particle.drift) * shimmer * driftAttenuation;
        const cosDrift =
          Math.cos(info.timestamp / 900 + particle.drift) * shimmer * driftAttenuation;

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

      if (confettiRef.current.length) {
        drawConfetti(canvas, confettiRef.current, info.deltaMs, width, height);
      }
    },
    [cents, colour, energy, isSilent, lockHoldMillis, locked, paints]
  );

  return <Canvas style={[styles.canvas, style]} onDraw={draw} />;
};

function spawnConfetti(
  bucket: ConfettiParticle[],
  width: number,
  height: number,
  colours: (HexColor | string)[]
) {
  const originX = width / 2;
  const originY = height / 2 - height * 0.12;
  for (let index = 0; index < CONFETTI_BURST_COUNT; index += 1) {
    const theta = Math.random() * Math.PI * 2;
    const speed = 120 + Math.random() * 160;
    const vx = Math.cos(theta) * speed;
    const vy = Math.sin(theta) * speed - 220;
    const size = 6 + Math.random() * 8;
    const colour = colours[index % colours.length];
    bucket.push({
      x: originX,
      y: originY,
      vx,
      vy,
      size,
      age: 0,
      life: CONFETTI_LIFETIME_MS + Math.random() * 400,
      spin: Math.random() * Math.PI * 2,
      spinVelocity: (Math.random() - 0.5) * 6,
      color: Skia.Color(colour)
    });
  }
}

function drawConfetti(
  canvas: any,
  particles: ConfettiParticle[],
  deltaMs: number,
  width: number,
  height: number
) {
  const delta = Math.min(deltaMs / 1000, 0.032);
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  for (let index = particles.length - 1; index >= 0; index -= 1) {
    const particle = particles[index];
    particle.age += deltaMs;
    if (particle.age >= particle.life) {
      particles.splice(index, 1);
      continue;
    }
    particle.vy += 600 * delta;
    particle.vx *= 0.985;
    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;
    particle.spin += particle.spinVelocity * delta;
    const opacity = clamp(1 - particle.age / particle.life, 0, 1);

    if (
      particle.x < -width * 0.25 ||
      particle.x > width * 1.25 ||
      particle.y < -height * 0.25 ||
      particle.y > height * 1.25
    ) {
      particles.splice(index, 1);
      continue;
    }

    canvas.save();
    canvas.translate(particle.x, particle.y);
    canvas.rotate(particle.spin);
    paint.setColor(particle.color);
    paint.setAlphaf(opacity);
    canvas.drawRect(
      Skia.XYWHRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * 0.6),
      paint
    );
    canvas.restore();
  }
}

const styles = StyleSheet.create({
  canvas: {
    flex: 1
  }
});

export default ParticleField;
