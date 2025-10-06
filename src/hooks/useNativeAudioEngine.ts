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
      if (frames.length > 0) {
        onFrames(frames);
      }
      if (isMounted) {
        timer = setTimeout(tick, 8);
      }
    };

    const handleAppStateChange = (nextState: string) => {
      if (appState.current.match(/inactive|background/) && nextState === 'active') {
        startEngine().catch(console.error);
      } else if (nextState.match(/inactive|background/)) {
        stopEngine();
      }
      appState.current = nextState;
    };

    configureEngine({sampleRate: 48000, windowSize: 2048, hopSize: 256, confidenceThreshold: 0.6});

    startEngine()
      .then(() => {
        tick();
      })
      .catch(console.error);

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
