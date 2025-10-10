import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View, Platform} from 'react-native';
import {useTranslation} from 'react-i18next';
import {AdEventType, ConsentStatus, InterstitialAd} from 'react-native-google-mobile-ads';
import {usePrivacy} from '../hooks/usePrivacy';
import {useMicrophonePermission} from '../hooks/useMicrophonePermission';
import {palette} from '../theme';
import TunePlayMark from '../components/TunePlayMark';
import BannerPanel from '../components/ads/BannerPanel';
import TunerScreen from './TunerScreen';
import {useHapticsPreference} from '../hooks/useHapticsPreference';
import {AdMobTestIds} from '../services/ads';

const SPLASH_MIN_DURATION_MS = 700;
const AD_CLOSE_DELAY_MS = 2000;

type Phase = 'splash' | 'permission' | 'ad' | 'ready';
type InterstitialState = 'idle' | 'loading' | 'loaded' | 'showing' | 'closed' | 'error';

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
  const [interstitialConsumed, setInterstitialConsumed] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [interstitialState, setInterstitialState] = useState<InterstitialState>('idle');
  const [canDismissAd, setCanDismissAd] = useState(false);
  const [dismissCountdown, setDismissCountdown] = useState(Math.ceil(AD_CLOSE_DELAY_MS / 1000));

  const countdownTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const interstitialRef = useRef<InterstitialAd | null>(null);

  const interstitialUnitId = useMemo(
    () =>
      Platform.select({
        ios: AdMobTestIds.ios.interstitial,
        android: AdMobTestIds.android.interstitial,
        default: AdMobTestIds.android.interstitial
      }) ?? AdMobTestIds.android.interstitial,
    []
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setSplashComplete(true);
    }, SPLASH_MIN_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!adsEnabled) {
      interstitialRef.current = null;
      setInterstitialState('idle');
      return;
    }

    const ad = InterstitialAd.createForAdRequest(interstitialUnitId, {
      requestNonPersonalizedAdsOnly
    });
    if (typeof ad.setImmersiveMode === 'function') {
      ad.setImmersiveMode(false);
    }
    interstitialRef.current = ad;
    setInterstitialState('loading');

    const subscriptions = [
      ad.addAdEventListener(AdEventType.LOADED, () => {
        setInterstitialState('loaded');
      }),
      ad.addAdEventListener(AdEventType.CLOSED, () => {
        setInterstitialState('closed');
      }),
      ad.addAdEventListener(AdEventType.ERROR, () => {
        setInterstitialState('error');
      })
    ];

    ad.load();

    return () => {
      subscriptions.forEach(unsubscribe => unsubscribe());
      interstitialRef.current = null;
    };
  }, [adsEnabled, interstitialUnitId, requestNonPersonalizedAdsOnly]);

  useEffect(() => {
    if (phase !== 'ad') {
      if (countdownTimer.current) {
        clearInterval(countdownTimer.current);
        countdownTimer.current = null;
      }
      setCanDismissAd(false);
      return;
    }

    setCanDismissAd(false);
    setDismissCountdown(Math.ceil(AD_CLOSE_DELAY_MS / 1000));
    const startedAt = Date.now();

    countdownTimer.current = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const remaining = Math.max(AD_CLOSE_DELAY_MS - elapsed, 0);
      setDismissCountdown(Math.max(1, Math.ceil(remaining / 1000)));
      if (remaining <= 0) {
        setCanDismissAd(true);
        if (countdownTimer.current) {
          clearInterval(countdownTimer.current);
          countdownTimer.current = null;
        }
      }
    }, 120);

    return () => {
      if (countdownTimer.current) {
        clearInterval(countdownTimer.current);
        countdownTimer.current = null;
      }
    };
  }, [phase]);

  useEffect(() => {
    if (phase === 'ad' && interstitialState === 'loaded') {
      interstitialRef.current?.show();
      setInterstitialState('showing');
    }
  }, [interstitialState, phase]);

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

  useEffect(() => {
    if (!adsEnabled) {
      return;
    }
    if (interstitialState === 'closed' || interstitialState === 'error') {
      setInterstitialConsumed(true);
      setPhase('ready');
    }
  }, [adsEnabled, interstitialState]);

  const handleRequestPermission = useCallback(async () => {
    const granted = await requestPermission();
    if (granted) {
      advanceFlow('permission');
    }
  }, [advanceFlow, requestPermission]);

  const handleDismissAd = useCallback(() => {
    if (!canDismissAd) {
      return;
    }
    setInterstitialConsumed(true);
    setPhase('ready');
  }, [canDismissAd]);

  const handleBannerDismiss = useCallback(() => {
    setBannerDismissed(true);
  }, [setBannerDismissed]);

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

  const renderAdGate = () => (
    <View style={styles.center} testID="startup-ad-gate">
      <ActivityIndicator color={palette.locked} style={styles.spinner} />
      <Text style={styles.subtitle}>{t('startup.loadingAd')}</Text>
      {!canDismissAd ? (
        <Text style={styles.countdown}>{t('startup.adCountdown', {seconds: dismissCountdown})}</Text>
      ) : (
        <Pressable
          onPress={handleDismissAd}
          style={styles.secondaryButton}
          accessibilityRole="button"
          testID="startup-ad-close"
        >
          <Text style={styles.secondaryButtonText}>{t('startup.closeAd')}</Text>
        </Pressable>
      )}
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
      <BannerPanel
        placement="loading"
        visible={showLoadingBanner}
        adsEnabled={adsEnabled}
        onDismiss={handleBannerDismiss}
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
  countdown: {
    color: '#8FA4C9',
    fontSize: 14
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
