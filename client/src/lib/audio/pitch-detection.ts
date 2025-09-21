export interface PitchResult {
  frequency: number;
  confidence: number;
}

/**
 * Autocorrelation-based pitch detection algorithm
 * Inspired by YIN algorithm for robust fundamental frequency estimation
 */
export function detectPitch(audioBuffer: Float32Array, sampleRate: number): PitchResult {
  const bufferSize = audioBuffer.length;
  const autocorrelation = new Float32Array(bufferSize);
  
  // Calculate autocorrelation
  for (let lag = 0; lag < bufferSize; lag++) {
    let sum = 0;
    for (let i = 0; i < bufferSize - lag; i++) {
      sum += audioBuffer[i] * audioBuffer[i + lag];
    }
    autocorrelation[lag] = sum;
  }
  
  // Find the fundamental frequency
  const minPeriod = Math.floor(sampleRate / 800); // Highest frequency ~800Hz
  const maxPeriod = Math.floor(sampleRate / 80);  // Lowest frequency ~80Hz
  
  let bestPeriod = 0;
  let bestCorrelation = 0;
  
  for (let period = minPeriod; period < Math.min(maxPeriod, bufferSize / 2); period++) {
    const correlation = autocorrelation[period];
    
    if (correlation > bestCorrelation) {
      bestCorrelation = correlation;
      bestPeriod = period;
    }
  }
  
  // Calculate confidence based on the strength of the correlation
  const energy = autocorrelation[0];
  const confidence = energy > 0 ? Math.min(bestCorrelation / energy, 1) : 0;
  
  // Apply noise gate
  if (confidence < 0.1 || bestPeriod === 0) {
    return { frequency: 0, confidence: 0 };
  }
  
  // Parabolic interpolation for more accurate frequency
  const frequency = parabolicInterpolation(autocorrelation, bestPeriod, sampleRate);
  
  return {
    frequency: frequency > 0 ? frequency : 0,
    confidence: Math.max(0, Math.min(1, confidence))
  };
}

/**
 * Parabolic interpolation to get more accurate frequency estimation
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
