import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import {
  PERMISSIONS,
  RESULTS,
  check,
  openSettings,
  request,
  type Permission,
  type PermissionStatus as NativePermissionStatus
} from 'react-native-permissions';

export type PermissionStatus = 'checking' | 'granted' | 'denied' | 'blocked';

const IOS_PERMISSION: Permission = PERMISSIONS.IOS.MICROPHONE;
const ANDROID_PERMISSION: Permission = PERMISSIONS.ANDROID.RECORD_AUDIO;

const mapStatus = (status: NativePermissionStatus): PermissionStatus => {
  switch (status) {
    case RESULTS.GRANTED:
      return 'granted';
    case RESULTS.LIMITED:
    case RESULTS.DENIED:
      return 'denied';
    case RESULTS.BLOCKED:
      return 'blocked';
    case RESULTS.UNAVAILABLE:
    default:
      return 'denied';
  }
};

const resolvePermission = (): Permission =>
  Platform.select({
    ios: IOS_PERMISSION,
    android: ANDROID_PERMISSION,
    default: ANDROID_PERMISSION
  }) ?? ANDROID_PERMISSION;

export function useMicrophonePermission() {
  const [status, setStatus] = useState<PermissionStatus>('checking');
  const [requesting, setRequesting] = useState(false);
  const isMountedRef = useRef(true);

  const permission = useMemo(resolvePermission, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const setStatusIfMounted = useCallback((next: PermissionStatus) => {
    if (!isMountedRef.current) {
      return;
    }
    setStatus((prev) => (prev === next ? prev : next));
  }, []);

  const setRequestingIfMounted = useCallback((value: boolean) => {
    if (!isMountedRef.current) {
      return;
    }
    setRequesting((prev) => (prev === value ? prev : value));
  }, []);

  const refresh = useCallback(async () => {
    try {
      const result = await check(permission);
      setStatusIfMounted(mapStatus(result));
    } catch (error) {
      console.warn('[permissions] Unable to determine microphone permission', error);
      setStatusIfMounted('denied');
    }
  }, [permission, setStatusIfMounted]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState === 'active') {
        refresh();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [refresh]);

  const requestPermission = useCallback(async () => {
    if (requesting) {
      return status === 'granted';
    }
    setRequestingIfMounted(true);
    try {
      const result = await request(permission);
      const mapped = mapStatus(result);
      setStatusIfMounted(mapped);
      return mapped === 'granted';
    } catch (error) {
      console.warn('[permissions] Unable to request microphone permission', error);
      return false;
    } finally {
      setRequestingIfMounted(false);
    }
  }, [permission, requesting, setRequestingIfMounted, setStatusIfMounted, status]);

  const goToSettings = useCallback(async () => {
    try {
      await openSettings();
    } catch (error) {
      console.warn('[permissions] Unable to open system settings, falling back to Linking', error);
      await Linking.openSettings();
    } finally {
      await refresh();
    }
  }, [refresh]);

  return {
    status,
    requesting,
    refresh,
    requestPermission,
    openSystemSettings: goToSettings
  } as const;
}
