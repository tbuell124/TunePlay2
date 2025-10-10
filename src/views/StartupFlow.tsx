import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {ConsentStatus} from 'react-native-google-mobile-ads';
import {usePrivacy} from '../hooks/usePrivacy';
import {useMicrophonePermission} from '../hooks/useMicrophonePermission';
import {palette} from '../theme';
import TunePlayMark from '../components/TunePlayMark';
import TunerScreen from './TunerScreen';
import {useHapticsPreference} from '../hooks/useHapticsPreference';

const SPLASH_MIN_DURATION_MS = 700;

type Phase = 'splash' | 'permission' | 'ready';

const StartupFlow: React.FC = () => {
  const {t} = useTranslation();
  const {state: privacyState} = usePrivacy();
  const privacyReady = privacyState.status === 'ready';
  const adsEnabled = privacyReady && privacyState.preferences.adsPersonalizationOptIn;
  const requestNonPersonalizedAdsOnly = useMemo(() => {
    if (!privacyReady) {
      return false;
    }
    const status = privacyState.preferences.lastConsentStatus;
    if (status === 'UNKNOWN') {
      return true;
    }
    return status !== ConsentStatus.OBTAINED && status !== ConsentStatus.NOT_REQUIRED;
  }, [privacyReady, privacyState.preferences.lastConsentStatus]);

  const {state: hapticsState, setEnabled: setHapticsEnabled} = useHapticsPreference();
  const {
    status: micStatus,
    requesting,
    requestPermission,
    openSystemSettings,
    refresh: refreshMicStatus
  } = useMicrophonePermission();

  const [phase, setPhase] = useState<Phase>('splash');
  const [splashComplete, setSplashComplete] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSplashComplete(true);
    }, SPLASH_MIN_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  const advanceFlow = useCallback(
    (currentPhase: Phase) => {
      if (!privacyReady || !splashComplete) {
        return;
      }
      if (micStatus === 'checking') {
        return;
      }
      if (micStatus !== 'granted') {
        setPhase('permission');
        return;
      }
      if (currentPhase !== 'ready') {
        setPhase('ready');
      }
    },
    [micStatus, privacyReady, splashComplete]
  );

  useEffect(() => {
    if (phase === 'splash') {
      advanceFlow('splash');
    }
  }, [advanceFlow, phase]);

  useEffect(() => {
    if (phase !== 'permission') {
      return;
    }
    if (micStatus === 'checking') {
      return;
    }
    if (micStatus === 'granted') {
      advanceFlow('permission');
    }
  }, [advanceFlow, micStatus, phase]);

  const handleRequestPermission = useCallback(async () => {
    const granted = await requestPermission();
    if (granted) {
      advanceFlow('permission');
    }
  }, [advanceFlow, requestPermission]);

  const renderSplash = () => (
    <View style={styles.center} testID="startup-splash">
      <TunePlayMark size={200} />
      <ActivityIndicator color={palette.locked} style={styles.spinner} />
      <Text style={styles.subtitle} testID="startup-splash-subtitle">
        {t('startup.preparing')}
      </Text>
    </View>
  );

  const renderPermission = () => (
    <View style={[styles.center, styles.permissionContainer]} testID="startup-permission">
      <Text style={styles.title} testID="startup-permission-title">
        {t('startup.micTitle')}
      </Text>
      <Text style={styles.body}>{t('startup.micBody')}</Text>
      <Pressable
        onPress={handleRequestPermission}
        style={[styles.primaryButton, requesting && styles.primaryButtonDisabled]}
        disabled={requesting}
        accessibilityRole="button"
        testID="startup-permission-cta"
      >
        <Text style={styles.primaryButtonText}>
          {requesting ? t('startup.requesting') : t('startup.tryAgain')}
        </Text>
      </Pressable>
      {micStatus === 'blocked' ? (
        <Pressable
          onPress={openSystemSettings}
          style={styles.secondaryButton}
          accessibilityRole="button"
          testID="startup-open-settings"
        >
          <Text style={styles.secondaryButtonText}>{t('startup.openSettings')}</Text>
        </Pressable>
      ) : null}
    </View>
  );

  let content: React.ReactNode = null;
  if (!privacyReady || phase === 'splash') {
    content = renderSplash();
  } else if (phase === 'permission') {
    content = renderPermission();
  }

  if (phase === 'ready' && privacyReady) {
    return (
      <TunerScreen
        enabled={micStatus === 'granted'}
        hapticsEnabled={hapticsState.enabled}
        onToggleHaptics={setHapticsEnabled}
        adsEnabled={adsEnabled}
        requestNonPersonalizedAdsOnly={!!requestNonPersonalizedAdsOnly}
        micStatus={micStatus}
        onRequestMicPermission={requestPermission}
        onOpenMicSettings={openSystemSettings}
        onRefreshMicStatus={refreshMicStatus}
      />
    );
  }

  return (
    <View style={styles.container} testID="startup-container">
      {content}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: palette.background,
    paddingHorizontal: 24,
    paddingVertical: 32
  },
  center: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16
  },
  spinner: {
    marginTop: 24
  },
  subtitle: {
    color: '#C9D4EF',
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 22
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center'
  },
  body: {
    color: '#D6E2FF',
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 24
  },
  permissionContainer: {
    gap: 20
  },
  primaryButton: {
    backgroundColor: palette.locked,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 24
  },
  primaryButtonDisabled: {
    opacity: 0.7
  },
  primaryButtonText: {
    color: '#021118',
    fontSize: 16,
    fontWeight: '700'
  },
  secondaryButton: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#FFFFFF45'
  },
  secondaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600'
  }
});

export default StartupFlow;
