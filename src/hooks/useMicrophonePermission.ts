import {useCallback, useEffect, useMemo, useState} from 'react';
import {Linking, Platform} from 'react-native';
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
  Platform.select({ios: IOS_PERMISSION, android: ANDROID_PERMISSION, default: ANDROID_PERMISSION}) ?? ANDROID_PERMISSION;

export function useMicrophonePermission() {
  const [status, setStatus] = useState<PermissionStatus>('checking');
  const [requesting, setRequesting] = useState(false);

  const permission = useMemo(resolvePermission, []);

  const refresh = useCallback(async () => {
    try {
      const result = await check(permission);
      setStatus(mapStatus(result));
    } catch (error) {
      console.warn('[permissions] Unable to determine microphone permission', error);
      setStatus('denied');
    }
  }, [permission]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const requestPermission = useCallback(async () => {
    if (requesting) {
      return status === 'granted';
    }
    setRequesting(true);
    try {
      const result = await request(permission);
      const mapped = mapStatus(result);
      setStatus(mapped);
      return mapped === 'granted';
    } catch (error) {
      console.warn('[permissions] Unable to request microphone permission', error);
      return false;
    } finally {
      setRequesting(false);
    }
  }, [permission, requesting, status]);

  const goToSettings = useCallback(async () => {
    try {
      await openSettings();
    } catch (error) {
      console.warn('[permissions] Unable to open system settings, falling back to Linking', error);
      await Linking.openSettings();
    }
  }, []);

  return {
    status,
    requesting,
    refresh,
    requestPermission,
    openSystemSettings: goToSettings
  } as const;
}
