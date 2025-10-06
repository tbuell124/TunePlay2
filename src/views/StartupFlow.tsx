import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View, Platform} from 'react-native';
import {usePrivacy} from '../hooks/usePrivacy';
import {useMicrophonePermission} from '../hooks/useMicrophonePermission';
import {palette} from '../theme';
import TunePlayMark from '../components/TunePlayMark';
import BannerPanel from '../components/ads/BannerPanel';
import TunerScreen from './TunerScreen';
import {useHapticsPreference} from '../hooks/useHapticsPreference';
import {useInterstitialAd} from 'react-native-google-mobile-ads';
import {AdMobTestIds} from '../services/ads';

const SPLASH_MIN_DURATION_MS = 700;

type Phase = 'splash' | 'permission' | 'ad' | 'ready';

const StartupFlow: React.FC = () => {
  const {state: privacyState} = usePrivacy();
  const privacyReady = privacyState.status === 'ready';
  const adsEnabled = privacyReady && privacyState.preferences.adsPersonalizationOptIn;
  const requestNonPersonalizedAdsOnly = useMemo(() => {
    if (!privacyReady) {
      return false;
    }
    const status = privacyState.preferences.lastConsentStatus;
    return !(status === 'OBTAINED' || status === 'NOT_REQUIRED');
  }, [privacyReady, privacyState.preferences.lastConsentStatus]);

  const {state: hapticsState, setEnabled: setHapticsEnabled} = useHapticsPreference();
  const {status: micStatus, requesting, requestPermission, openSystemSettings} = useMicrophonePermission();

  const [phase, setPhase] = useState<Phase>('splash');
  const [splashComplete, setSplashComplete] = useState(false);
  const [interstitialConsumed, setInterstitialConsumed] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const interstitialUnitId = useMemo(
    () =>
      Platform.select({
        ios: AdMobTestIds.ios.interstitial,
        android: AdMobTestIds.android.interstitial,
        default: AdMobTestIds.android.interstitial
      }) ?? AdMobTestIds.android.interstitial,
    []
  );

  const {isClosed, isLoaded, load, show, error} = useInterstitialAd(interstitialUnitId, {
    requestNonPersonalizedAdsOnly
  });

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
      if (adsEnabled && !interstitialConsumed) {
        setPhase('ad');
        return;
      }
      if (currentPhase !== 'ready') {
        setPhase('ready');
      }
    },
    [adsEnabled, interstitialConsumed, micStatus, privacyReady, splashComplete]
  );

  useEffect(() => {
    if (phase === 'splash') {
      advanceFlow('splash');
    }
  }, [advanceFlow, phase]);

  useEffect(() => {
    if (phase === 'ad') {
      load();
    }
  }, [load, phase]);

  useEffect(() => {
    if (phase === 'ad' && isLoaded) {
      show();
    }
  }, [isLoaded, phase, show]);

  useEffect(() => {
    if (!adsEnabled) {
      return;
    }
    if (isClosed) {
      setInterstitialConsumed(true);
      setPhase('ready');
    }
  }, [adsEnabled, isClosed]);

  useEffect(() => {
    if (!adsEnabled) {
      return;
    }
    if (error) {
      setInterstitialConsumed(true);
      setPhase('ready');
    }
  }, [adsEnabled, error]);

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

  const handleSkipAd = useCallback(() => {
    setInterstitialConsumed(true);
    setPhase('ready');
  }, []);

  const renderSplash = () => (
    <View style={styles.center}>
      <TunePlayMark size={200} />
      <ActivityIndicator color={palette.locked} style={styles.spinner} />
      <Text style={styles.subtitle}>Preparing ultra-low latency listening…</Text>
    </View>
  );

  const renderPermission = () => (
    <View style={[styles.center, styles.permissionContainer]}>
      <Text style={styles.title}>Microphone access required</Text>
      <Text style={styles.body}>
        TunePlay listens instantly so you never touch the screen. Grant microphone permission to continue tuning.
      </Text>
      <Pressable
        onPress={handleRequestPermission}
        style={[styles.primaryButton, requesting && styles.primaryButtonDisabled]}
        disabled={requesting}
        accessibilityRole="button"
      >
        <Text style={styles.primaryButtonText}>{requesting ? 'Requesting…' : 'Try again'}</Text>
      </Pressable>
      {micStatus === 'blocked' ? (
        <Pressable onPress={openSystemSettings} style={styles.secondaryButton} accessibilityRole="button">
          <Text style={styles.secondaryButtonText}>Open Settings</Text>
        </Pressable>
      ) : null}
    </View>
  );

  const renderAdGate = () => (
    <View style={styles.center}>
      <ActivityIndicator color={palette.locked} style={styles.spinner} />
      <Text style={styles.subtitle}>Thanks for your patience while we finish loading…</Text>
      <Pressable onPress={handleSkipAd} style={styles.secondaryButton} accessibilityRole="button">
        <Text style={styles.secondaryButtonText}>Skip</Text>
      </Pressable>
    </View>
  );

  let content: React.ReactNode = null;
  if (!privacyReady || phase === 'splash') {
    content = renderSplash();
  } else if (phase === 'permission') {
    content = renderPermission();
  } else if (phase === 'ad') {
    content = renderAdGate();
  }

  const showLoadingBanner = !bannerDismissed && phase !== 'ready' && adsEnabled;

  if (phase === 'ready' && privacyReady) {
    return (
      <TunerScreen
        enabled
        hapticsEnabled={hapticsState.enabled}
        onToggleHaptics={setHapticsEnabled}
        adsEnabled={adsEnabled}
        requestNonPersonalizedAdsOnly={!!requestNonPersonalizedAdsOnly}
      />
    );
  }

  return (
    <View style={styles.container}>
      {content}
      <BannerPanel
        placement="loading"
        visible={showLoadingBanner}
        adsEnabled={adsEnabled}
        onDismiss={() => setBannerDismissed(true)}
        requestNonPersonalizedAdsOnly={!!requestNonPersonalizedAdsOnly}
      />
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
