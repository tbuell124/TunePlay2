import {useEffect} from 'react';

const FRAME_DROP_THRESHOLD_MS = 26; // ~38 FPS
const WINDOW_MS = 5000;

export function usePerformanceTelemetry(enabled: boolean) {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    const performanceApi = globalThis?.performance;
    const requestFrame = globalThis.requestAnimationFrame;
    const cancelFrame = globalThis.cancelAnimationFrame;

    if (!performanceApi || typeof performanceApi.now !== 'function') {
      console.warn('[perf] Performance API unavailable, skipping frame telemetry');
      return;
    }

    if (typeof requestFrame !== 'function' || typeof cancelFrame !== 'function') {
      console.warn('[perf] Animation frame API unavailable, skipping frame telemetry');
      return;
    }

    let running = true;
    let frameCount = 0;
    let dropped = 0;
    let lastTimestamp = performanceApi.now();
    let windowStart = lastTimestamp;

    const step = (timestamp: number) => {
      if (!running) {
        return;
      }
      const delta = timestamp - lastTimestamp;
      if (delta > FRAME_DROP_THRESHOLD_MS) {
        dropped += 1;
      }
      frameCount += 1;
      lastTimestamp = timestamp;

      if (timestamp - windowStart >= WINDOW_MS) {
        const elapsed = timestamp - windowStart;
        const avgFrame = elapsed / Math.max(frameCount, 1);
        const dropRate = frameCount === 0 ? 0 : (dropped / frameCount) * 100;
        // eslint-disable-next-line no-console
        console.log(
          `[tuneplay][frames] window=${(elapsed / 1000).toFixed(1)}s avgFrameMs=${avgFrame.toFixed(2)} dropRate=${dropRate.toFixed(1)}%`
        );
        frameCount = 0;
        dropped = 0;
        windowStart = timestamp;
      }

      requestFrame(step);
    };

    const handle = requestFrame(step);
    return () => {
      running = false;
      cancelFrame(handle);
    };
  }, [enabled]);
}
