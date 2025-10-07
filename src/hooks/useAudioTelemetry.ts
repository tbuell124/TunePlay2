import {useEffect, useState} from 'react';
import {consumeTelemetry, NativeTelemetrySample} from '../services/audio/native/TunePlayAudio';

const DEFAULT_INTERVAL_MS = 2000;
const MAX_SAMPLES = 12;

export function useAudioTelemetry(enabled: boolean, intervalMs: number = DEFAULT_INTERVAL_MS) {
  const [samples, setSamples] = useState<NativeTelemetrySample[]>([]);

  useEffect(() => {
    if (!enabled) {
      setSamples([]);
      return;
    }

    let cancelled = false;
    const poll = () => {
      if (cancelled) {
        return;
      }
      const next = consumeTelemetry();
      if (next.length === 0) {
        return;
      }
      setSamples(prev => {
        const merged = [...prev, ...next];
        return merged.length > MAX_SAMPLES ? merged.slice(merged.length - MAX_SAMPLES) : merged;
      });
    };

    poll();
    const handle = setInterval(poll, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(handle);
    };
  }, [enabled, intervalMs]);

  return samples;
}
