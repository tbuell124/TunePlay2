import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@tuneplay/hapticsPreference/v1';

export type HapticsPreferenceState = {
  status: 'loading' | 'ready';
  enabled: boolean;
};

export function useHapticsPreference() {
  const [state, setState] = useState<HapticsPreferenceState>({ status: 'loading', enabled: true });

  useEffect(() => {
    let isMounted = true;

    AsyncStorage.getItem(STORAGE_KEY)
      .then((value) => {
        if (!isMounted) {
          return;
        }
        if (value === null) {
          setState({ status: 'ready', enabled: true });
          return;
        }
        setState({ status: 'ready', enabled: value === 'true' });
      })
      .catch((error) => {
        console.warn('[haptics] Unable to load preference', error);
        if (isMounted) {
          setState({ status: 'ready', enabled: true });
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const setEnabled = useCallback(async (enabled: boolean) => {
    setState({ status: 'ready', enabled });
    try {
      await AsyncStorage.setItem(STORAGE_KEY, enabled ? 'true' : 'false');
    } catch (error) {
      console.warn('[haptics] Unable to persist preference', error);
    }
  }, []);

  return { state, setEnabled } as const;
}
