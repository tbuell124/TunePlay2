export interface PitchResult {
  frequency: number;
  confidence: number;
}

/**
 * Enhanced pitch detection algorithm with fundamental frequency emphasis
 * Uses YIN-style autocorrelation with harmonic suppression for musical notes
 */
export function detectPitch(audioBuffer: Float32Array, sampleRate: number): PitchResult {
  const bufferSize = audioBuffer.length;
  
  // Apply high-pass filter to remove low-frequency noise
  const filteredBuffer = highPassFilter(audioBuffer, 20, sampleRate);
  
  // Calculate YIN-style difference function (better than basic autocorrelation)
  const difference = new Float32Array(bufferSize / 2);
  
  // Calculate squared difference function
  for (let tau = 1; tau < bufferSize / 2; tau++) {
    let sum = 0;
    for (let i = 0; i < bufferSize / 2; i++) {
      const delta = filteredBuffer[i] - filteredBuffer[i + tau];
      sum += delta * delta;
    }
    difference[tau] = sum;
  }
  
  // Calculate cumulative mean normalized difference function (CMNDF)
  const cmndf = new Float32Array(bufferSize / 2);
  cmndf[0] = 1;
  
  for (let tau = 1; tau < bufferSize / 2; tau++) {
    let sum = 0;
    for (let j = 1; j <= tau; j++) {
      sum += difference[j];
    }
    cmndf[tau] = difference[tau] / (sum / tau);
  }
  
  // Find fundamental frequency - optimized range for guitar/bass tuning
  const minPeriod = Math.floor(sampleRate / 800);  // ~800Hz max (covers guitar harmonics)
  const maxPeriod = Math.floor(sampleRate / 40);   // ~40Hz min (covers bass notes)
  
  let bestPeriod = 0;
  let bestValue = 1.0;
  const threshold = 0.15; // YIN threshold for fundamental detection
  
  // Find the first period that drops below threshold (indicates fundamental)
  for (let period = minPeriod; period < Math.min(maxPeriod, bufferSize / 2); period++) {
    if (cmndf[period] < threshold && cmndf[period] < bestValue) {
      // Check if this is a local minimum
      if ((period === minPeriod || cmndf[period] < cmndf[period - 1]) &&
          (period >= bufferSize / 2 - 1 || cmndf[period] < cmndf[period + 1])) {
        bestValue = cmndf[period];
        bestPeriod = period;
      }
    }
  }
  
  // If no fundamental found below threshold, use the global minimum
  if (bestPeriod === 0) {
    for (let period = minPeriod; period < Math.min(maxPeriod, bufferSize / 2); period++) {
      if (cmndf[period] < bestValue) {
        bestValue = cmndf[period];
        bestPeriod = period;
      }
    }
  }
  
  // Calculate confidence (inverted CMNDF value)
  const confidence = Math.max(0, 1 - bestValue);
  
  // Apply noise gate with improved threshold
  if (confidence < 0.3 || bestPeriod === 0) {
    return { frequency: 0, confidence: 0 };
  }
  
  // Enhanced parabolic interpolation for more accurate frequency
  const frequency = enhancedParabolicInterpolation(cmndf, bestPeriod, sampleRate);
  
  return {
    frequency: frequency > 0 ? frequency : 0,
    confidence: Math.max(0, Math.min(1, confidence))
  };
}

/**
 * Enhanced parabolic interpolation for YIN algorithm
 */
function enhancedParabolicInterpolation(cmndf: Float32Array, peakIndex: number, sampleRate: number): number {
  if (peakIndex === 0 || peakIndex >= cmndf.length - 1) {
    return sampleRate / peakIndex;
  }
  
  const y1 = cmndf[peakIndex - 1];
  const y2 = cmndf[peakIndex];
  const y3 = cmndf[peakIndex + 1];
  
  // For CMNDF, we want the minimum, so we invert the parabolic interpolation
  const a = (y1 - 2 * y2 + y3) / 2;
  const b = (y3 - y1) / 2;
  
  if (Math.abs(a) < 1e-10) {
    return sampleRate / peakIndex;
  }
  
  const xOffset = -b / (2 * a);
  const interpolatedPeriod = peakIndex + xOffset;
  
  // Ensure the interpolated period is within reasonable bounds
  if (interpolatedPeriod <= 0 || interpolatedPeriod > cmndf.length) {
    return sampleRate / peakIndex;
  }
  
  return sampleRate / interpolatedPeriod;
}

/**
 * Legacy parabolic interpolation (kept for compatibility)
 */
function parabolicInterpolation(autocorr: Float32Array, peakIndex: number, sampleRate: number): number {
  if (peakIndex === 0 || peakIndex >= autocorr.length - 1) {
    return sampleRate / peakIndex;
  }
  
  const y1 = autocorr[peakIndex - 1];
  const y2 = autocorr[peakIndex];
  const y3 = autocorr[peakIndex + 1];
  
  const a = (y1 - 2 * y2 + y3) / 2;
  const b = (y3 - y1) / 2;
  
  if (a === 0) {
    return sampleRate / peakIndex;
  }
  
  const xOffset = -b / (2 * a);
  const interpolatedPeriod = peakIndex + xOffset;
  
  return sampleRate / interpolatedPeriod;
}

/**
 * High-pass filter to remove low-frequency noise
 */
export function highPassFilter(audioBuffer: Float32Array, cutoffFreq: number, sampleRate: number): Float32Array {
  const rc = 1 / (cutoffFreq * 2 * Math.PI);
  const dt = 1 / sampleRate;
  const alpha = rc / (rc + dt);
  
  const filtered = new Float32Array(audioBuffer.length);
  filtered[0] = audioBuffer[0];
  
  for (let i = 1; i < audioBuffer.length; i++) {
    filtered[i] = alpha * (filtered[i - 1] + audioBuffer[i] - audioBuffer[i - 1]);
  }
  
  return filtered;
}
