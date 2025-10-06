export interface PitchResult {
  frequency: number;
  confidence: number;
  harmonicStrength?: number;
  cepstralConfidence?: number;
  phaseRefined?: boolean;
}

interface YinCandidate {
  frequency: number;
  clarity: number;
  period: number;
  harmonicStrength: number;
}

interface MpmCandidate {
  frequency: number;
  clarity: number;
}

interface DetectionWorkspace {
  buffer: Float32Array;
  difference: Float32Array;
  cumulative: Float32Array;
  autocorrelation: Float32Array;
  nsdf: Float32Array;
  fftReal: Float32Array;
  fftImag: Float32Array;
  magnitude: Float32Array;
  cepstrum: Float32Array;
}

const MIN_FREQUENCY = 40; // Low E string ≈ 41.2 Hz
const MAX_FREQUENCY = 1600; // Plenty for harmonics & high strings
const YIN_THRESHOLD = 0.12; // Suggested by aubio / TarsosDSP implementations
const NOISE_FLOOR = 1e-4; // Reject frames below this RMS

const workspaceCache: Map<number, DetectionWorkspace> = new Map();

let lastFrequency = 0;
let lastTimestamp = 0;

/**
 * Obtain or create a detection workspace whose arrays are large enough for the
 * supplied buffer length. Inspired by AudioKit's reuse of working buffers to
 * avoid allocating on the audio thread.
 */
function getWorkspace(length: number): DetectionWorkspace {
  const capacity = nextPowerOfTwo(length);
  const cached = workspaceCache.get(capacity);

  if (cached) {
    return cached;
  }

  const workspace: DetectionWorkspace = {
    buffer: new Float32Array(capacity),
    difference: new Float32Array(capacity),
    cumulative: new Float32Array(capacity),
    autocorrelation: new Float32Array(capacity),
    nsdf: new Float32Array(capacity),
    fftReal: new Float32Array(capacity),
    fftImag: new Float32Array(capacity),
    magnitude: new Float32Array(capacity / 2),
    cepstrum: new Float32Array(capacity)
  };

  workspaceCache.set(capacity, workspace);
  return workspace;
}

function nextPowerOfTwo(value: number): number {
  return Math.pow(2, Math.ceil(Math.log2(Math.max(32, value))));
}

/**
 * Remove DC offset, apply a gentle high-pass, and Hann window the signal. This
 * mirrors the preprocessing performed by AudioKit's `AKFrequencyTracker` and
 * aubio's `yin` implementation.
 */
function preprocessSignal(
  input: Float32Array,
  sampleRate: number,
  workspace: DetectionWorkspace
): { buffer: Float32Array; rms: number } {
  const length = input.length;
  const buffer = workspace.buffer.subarray(0, length);

  // Remove DC offset
  let sum = 0;
  for (let i = 0; i < length; i++) {
    sum += input[i];
  }
  const mean = sum / length;

  // One-pole high pass at 20 Hz, same coefficients used by The Amazing Audio Engine
  const rc = 1 / (2 * Math.PI * 20);
  const dt = 1 / sampleRate;
  const alpha = rc / (rc + dt);
  let previousFiltered = 0;
  let previousInput = 0;

  let rmsAccumulator = 0;

  for (let i = 0; i < length; i++) {
    const centered = input[i] - mean;
    const filtered = alpha * (previousFiltered + centered - previousInput);
    previousFiltered = filtered;
    previousInput = centered;

    // Hann window to reduce spectral leakage before FFT / autocorrelation
    const window = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (length - 1)));
    const windowed = filtered * window;

    buffer[i] = windowed;
    rmsAccumulator += windowed * windowed;
  }

  const rms = Math.sqrt(rmsAccumulator / length);
  return { buffer, rms };
}

/**
 * Canonical YIN implementation based on aubio/TarsosDSP with small ergonomic
 * tweaks for guitar ranges.
 */
function runYin(
  buffer: Float32Array,
  sampleRate: number,
  workspace: DetectionWorkspace
): YinCandidate | null {
  const length = buffer.length;
  const minPeriod = Math.floor(sampleRate / MAX_FREQUENCY);
  const maxPeriod = Math.min(Math.floor(sampleRate / MIN_FREQUENCY), length - 2);
  const difference = workspace.difference;
  const cumulative = workspace.cumulative;

  difference[0] = 0;
  cumulative[0] = 1;

  let runningSum = 0;
  let bestPeriod = -1;
  let bestValue = Number.POSITIVE_INFINITY;
  let thresholdPeriod = -1;

  for (let tau = 1; tau <= maxPeriod; tau++) {
    let squaredDiff = 0;

    for (let i = 0; i < length - tau; i++) {
      const delta = buffer[i] - buffer[i + tau];
      squaredDiff += delta * delta;
    }

    difference[tau] = squaredDiff;
    runningSum += squaredDiff;

    if (tau < minPeriod) {
      cumulative[tau] = 1;
      continue;
    }

    const cmndf = runningSum > 0 ? (difference[tau] * tau) / runningSum : 1;
    cumulative[tau] = cmndf;

    if (cmndf < bestValue) {
      bestValue = cmndf;
      bestPeriod = tau;
    }

    if (cmndf < YIN_THRESHOLD) {
      // Follow YIN convention: continue until local minimum to avoid early exit
      while (tau + 1 <= maxPeriod && cumulative[tau + 1] <= cmndf) {
        tau++;
      }
      thresholdPeriod = tau;
      break;
    }
  }

  const chosenPeriod = thresholdPeriod >= 0 ? thresholdPeriod : bestPeriod;

  if (chosenPeriod < 0) {
    return null;
  }

  const refinedPeriod = refinePeriod(cumulative, chosenPeriod);
  const frequency = sampleRate / refinedPeriod;
  const clarity = 1 - clamp(cumulative[Math.round(chosenPeriod)] || bestValue, 0, 1);
  const harmonicStrength = estimateHarmonicStrength(buffer, Math.round(refinedPeriod), workspace);

  return {
    frequency,
    clarity,
    period: refinedPeriod,
    harmonicStrength
  };
}

function refinePeriod(values: Float32Array, index: number): number {
  if (index <= 0 || index >= values.length - 1) {
    return index;
  }

  const prev = values[index - 1];
  const center = values[index];
  const next = values[index + 1];
  const denominator = prev - 2 * center + next;

  if (Math.abs(denominator) < 1e-9) {
    return index;
  }

  const offset = (prev - next) / (2 * denominator);
  return index + offset;
}

function estimateHarmonicStrength(
  buffer: Float32Array,
  period: number,
  workspace: DetectionWorkspace
): number {
  const autocorr = workspace.autocorrelation;
  const length = buffer.length - period;

  let r0 = 0;
  let rTau = 0;

  for (let i = 0; i < length; i++) {
    const sample = buffer[i];
    const delayed = buffer[i + period];
    r0 += sample * sample;
    rTau += sample * delayed;
  }

  autocorr[period] = rTau;
  return r0 === 0 ? 0 : clamp(rTau / r0, 0, 1);
}

/**
 * McLeod Pitch Method fallback as implemented by TarsosDSP. The NSDF-based
 * clarity measure tends to be more forgiving on noisy plucks.
 */
function runMpm(
  buffer: Float32Array,
  sampleRate: number,
  workspace: DetectionWorkspace
): MpmCandidate | null {
  const length = buffer.length;
  const minPeriod = Math.floor(sampleRate / MAX_FREQUENCY);
  const maxPeriod = Math.min(Math.floor(sampleRate / MIN_FREQUENCY), length - 2);
  const nsdf = workspace.nsdf;

  for (let tau = 0; tau <= maxPeriod; tau++) {
    let numerator = 0;
    let denominator = 0;

    for (let i = 0; i < length - tau; i++) {
      const x = buffer[i];
      const y = buffer[i + tau];
      numerator += x * y * 2;
      denominator += x * x + y * y;
    }

    nsdf[tau] = denominator === 0 ? 0 : numerator / denominator;
  }

  let bestPeriod = -1;
  let bestValue = -1;

  for (let tau = minPeriod; tau <= maxPeriod; tau++) {
    const value = nsdf[tau];
    if (value > bestValue) {
      bestValue = value;
      bestPeriod = tau;
    }
  }

  if (bestPeriod < 0 || bestValue <= 0) {
    return null;
  }

  const refinedPeriod = refinePeriod(nsdf, bestPeriod);
  const frequency = sampleRate / refinedPeriod;
  return {
    frequency,
    clarity: clamp(bestValue, 0, 1)
  };
}

/**
 * Real cepstrum gate inspired by aubio and AudioKit: ensure the fundamental
 * peak dominates the octave-down candidate.
 */
function evaluateCepstrum(
  buffer: Float32Array,
  sampleRate: number,
  workspace: DetectionWorkspace,
  candidateFrequency: number
): number {
  const length = buffer.length;
  const half = Math.floor(length / 2);
  const { fftReal, fftImag, magnitude, cepstrum } = workspace;

  for (let k = 0; k < half; k++) {
    let real = 0;
    let imag = 0;

    for (let n = 0; n < length; n++) {
      const angle = (-2 * Math.PI * k * n) / length;
      const sample = buffer[n];
      real += sample * Math.cos(angle);
      imag += sample * Math.sin(angle);
    }

    fftReal[k] = real;
    fftImag[k] = imag;
    magnitude[k] = Math.log(Math.sqrt(real * real + imag * imag) + 1e-12);
  }

  for (let n = 0; n < length; n++) {
    let sum = 0;
    for (let k = 0; k < half; k++) {
      const angle = (2 * Math.PI * k * n) / length;
      sum += magnitude[k] * Math.cos(angle);
    }
    cepstrum[n] = sum / length;
  }

  const quefrency = Math.round(sampleRate / candidateFrequency);
  const fundamental = sampleCepstralPeak(cepstrum, quefrency, 3);
  const octave = sampleCepstralPeak(cepstrum, quefrency * 2, 3);

  if (!isFinite(fundamental) || fundamental <= 0) {
    return 0;
  }

  if (octave <= 0) {
    return 1;
  }

  const ratio = clamp((fundamental - octave) / fundamental, 0, 1);
  return ratio;
}

function sampleCepstralPeak(data: Float32Array, center: number, window: number): number {
  if (center <= 0 || center >= data.length) {
    return 0;
  }

  const start = Math.max(1, center - window);
  const end = Math.min(data.length - 1, center + window);
  let maxValue = -Infinity;

  for (let i = start; i <= end; i++) {
    if (data[i] > maxValue) {
      maxValue = data[i];
    }
  }

  return maxValue;
}

function combineConfidence(
  yinClarity: number,
  mpmClarity: number | null,
  cepstralConfidence: number,
  harmonicStrength: number
): number {
  const yinWeight = 0.55;
  const mpmWeight = 0.2;
  const cepstralWeight = 0.15;
  const harmonicWeight = 0.1;

  const combined =
    yinClarity * yinWeight +
    (mpmClarity ?? yinClarity) * mpmWeight +
    cepstralConfidence * cepstralWeight +
    harmonicStrength * harmonicWeight;

  return clamp(combined, 0, 1);
}

function smoothFrequency(frequency: number, confidence: number): number {
  const now = performanceNow();
  const deltaMs = lastTimestamp === 0 ? 0 : now - lastTimestamp;
  lastTimestamp = now;

  if (confidence < 0.35 || frequency <= 0) {
    lastFrequency = 0;
    return 0;
  }

  const alpha = confidence > 0.7 ? 0.55 : 0.35;
  const timeScale = clamp(deltaMs / 50, 0, 1);
  const smoothing = alpha * timeScale;

  if (lastFrequency === 0) {
    lastFrequency = frequency;
    return frequency;
  }

  lastFrequency = lastFrequency + smoothing * (frequency - lastFrequency);
  return lastFrequency;
}

function performanceNow(): number {
  if (typeof performance !== "undefined" && performance.now) {
    return performance.now();
  }
  return Date.now();
}

function clampFrequency(frequency: number): number {
  if (!isFinite(frequency)) {
    return 0;
  }
  return clamp(frequency, 0, MAX_FREQUENCY * 1.5);
}

/**
 * Public API – execute the end-to-end detection pipeline using YIN + MPM
 * fallback + cepstral gating + lightweight smoothing. All algorithms are
 * implemented in-house while following open source references for accuracy.
 */
export function detectPitchWithTracking(
  audioBuffer: Float32Array,
  sampleRate: number
): PitchResult {
  if (audioBuffer.length === 0) {
    return { frequency: 0, confidence: 0 };
  }

  const workspace = getWorkspace(audioBuffer.length);
  const { buffer, rms } = preprocessSignal(audioBuffer, sampleRate, workspace);

  if (rms < NOISE_FLOOR) {
    return { frequency: 0, confidence: 0 };
  }

  const yinCandidate = runYin(buffer, sampleRate, workspace);

  if (!yinCandidate) {
    return { frequency: 0, confidence: 0 };
  }

  let chosenFrequency = yinCandidate.frequency;
  let yinClarity = yinCandidate.clarity;
  let harmonicStrength = yinCandidate.harmonicStrength;
  let mpmClarity: number | null = null;

  if (yinClarity < 0.55) {
    const mpmCandidate = runMpm(buffer, sampleRate, workspace);
    if (mpmCandidate && mpmCandidate.clarity > yinClarity) {
      chosenFrequency = mpmCandidate.frequency;
      yinClarity = (yinClarity + mpmCandidate.clarity) / 2;
      mpmClarity = mpmCandidate.clarity;
    }
  }

  chosenFrequency = clampFrequency(chosenFrequency);

  const cepstralConfidence = evaluateCepstrum(buffer, sampleRate, workspace, chosenFrequency);
  const combinedConfidence = combineConfidence(
    yinClarity,
    mpmClarity,
    cepstralConfidence,
    harmonicStrength
  );

  const smoothedFrequency = smoothFrequency(chosenFrequency, combinedConfidence);

  if (smoothedFrequency === 0) {
    return {
      frequency: 0,
      confidence: combinedConfidence,
      harmonicStrength,
      cepstralConfidence,
      phaseRefined: false
    };
  }

  return {
    frequency: smoothedFrequency,
    confidence: combinedConfidence,
    harmonicStrength,
    cepstralConfidence,
    phaseRefined: false
  };
}

export function resetHypothesisTracker(): void {
  lastFrequency = 0;
  lastTimestamp = 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

