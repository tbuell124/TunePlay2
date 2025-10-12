import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMicrophonePermission } from '../hooks/useMicrophonePermission';
import { palette } from '../theme';
import TunePlayMark from '../components/TunePlayMark';

const TunerScreen = React.lazy(() => import('./TunerScreen'));

const SPLASH_MIN_DURATION_MS = 520;

const StartupFlow: React.FC = () => {
  const { t } = useTranslation();
  const {
    status: micStatus,
    requesting,
    requestPermission,
    openSystemSettings
  } = useMicrophonePermission();
  const [splashComplete, setSplashComplete] = useState(false);
  const [autoRequested, setAutoRequested] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSplashComplete(true);
    }, SPLASH_MIN_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (autoRequested || micStatus === 'checking') {
      return;
    }
    if (micStatus === 'denied') {
      requestPermission().finally(() => setAutoRequested(true));
    }
  }, [autoRequested, micStatus, requestPermission]);

  const renderSplash = () => (
    <View style={styles.center} testID="startup-splash">
      <TunePlayMark size={200} />
      <ActivityIndicator color={palette.locked} style={styles.spinner} />
      <Text style={styles.subtitle} testID="startup-splash-subtitle">
        {t('startup.preparing')}
      </Text>
    </View>
  );

  const renderSplashContainer = () => (
    <View style={styles.container} testID="startup-container">
      {renderSplash()}
    </View>
  );

  if (!splashComplete || micStatus === 'checking') {
    return renderSplashContainer();
  }

  return (
    <React.Suspense fallback={renderSplashContainer()}>
      <TunerScreen
        listening={micStatus === 'granted'}
        micStatus={micStatus}
        requestingPermission={requesting}
        onRequestPermission={requestPermission}
        onOpenSettings={openSystemSettings}
      />
    </React.Suspense>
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
  }
});

export default StartupFlow;
