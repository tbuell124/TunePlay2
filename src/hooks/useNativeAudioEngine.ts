import {useEffect, useRef} from 'react';
import {AppState} from 'react-native';
import {
  configureEngine,
  NativeFrame,
  pollFrames,
  startEngine,
  stopEngine
} from '../services/audio/native';

export function useNativeAudioEngine(onFrames: (frames: NativeFrame[]) => void, enabled = true) {
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    if (!enabled) {
      stopEngine();
      return undefined;
    }

    let isMounted = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const tick = () => {
      const frames = pollFrames();
      const hasFrames = frames.length > 0;
      if (hasFrames) {
        onFrames(frames);
      }
      scheduleNextPoll(hasFrames ? 8 : 24);
    };

    function scheduleNextPoll(delay: number) {
      // Bias the poll cadence towards lower CPU usage when the engine is idle/silent.
      if (!isMounted) {
        return;
      }
      timer = setTimeout(tick, delay);
    }

    const handleAppStateChange = (nextState: string) => {
      if (appState.current.match(/inactive|background/) && nextState === 'active') {
        startEngine().catch(error => {
          console.error('[audio] Failed to resume native audio engine', error);
        });
      } else if (nextState.match(/inactive|background/)) {
        stopEngine();
      }
      appState.current = nextState;
    };

    configureEngine({
      sampleRate: 48000,
      windowSize: 1536,
      hopSize: 96,
      confidenceThreshold: 0.6,
    });

    startEngine()
      .then(() => {
        tick();
      })
      .catch(error => {
        console.error('[audio] Failed to start native audio engine', error);
      });

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      isMounted = false;
      if (timer !== null) {
        clearTimeout(timer);
      }
      subscription.remove();
      stopEngine();
    };
  }, [enabled, onFrames]);
}
