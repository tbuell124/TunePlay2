import React, {useCallback, useMemo, useState} from 'react';
import {Pressable, StyleSheet, Switch, Text, View, useWindowDimensions} from 'react-native';
import {useTranslation} from 'react-i18next';
import {MacroSlider, MicroSlider, NoteLetter, ParticleField} from '../components/tuner';
import {useTunerState} from '../hooks/useTunerState';
import {palette} from '../theme';
import {useHaptics} from '../hooks/useHaptics';
import BannerPanel from '../components/ads/BannerPanel';
import PrivacyScreen from './PrivacyScreen';
import type {PermissionStatus} from '../hooks/useMicrophonePermission';

type TunerScreenProps = {
  enabled?: boolean;
  hapticsEnabled: boolean;
  onToggleHaptics: (enabled: boolean) => void | Promise<void>;
  adsEnabled: boolean;
  requestNonPersonalizedAdsOnly: boolean;
  micStatus: PermissionStatus;
  onRequestMicPermission: () => Promise<boolean>;
  onOpenMicSettings: () => Promise<void> | void;
  onRefreshMicStatus: () => Promise<void> | void;
};

const TunerScreen: React.FC<TunerScreenProps> = ({
  enabled = true,
  hapticsEnabled,
  onToggleHaptics,
  adsEnabled,
  requestNonPersonalizedAdsOnly,
  micStatus,
  onRequestMicPermission,
  onOpenMicSettings,
  onRefreshMicStatus
}) => {
  const {t} = useTranslation();
  const state = useTunerState(enabled);
  const {width} = useWindowDimensions();
  const sliderWidth = Math.max(280, Math.min(width - 48, 340));
  const [privacyVisible, setPrivacyVisible] = useState(false);

  useHaptics({
    enabled: enabled && hapticsEnabled,
    cents: state.cents,
    confidence: state.confidence,
    isSilent: state.isSilent,
    levelDb: state.levelDb,
    lockHoldMillis: state.lockHoldMillis
  });

  const handleToggleHaptics = useCallback(
    (value: boolean) => {
      const result = onToggleHaptics(value);
      if (result instanceof Promise) {
        result.catch(error => console.warn('[haptics] Failed to persist toggle', error));
      }
    },
    [onToggleHaptics]
  );

  const listening = enabled && micStatus === 'granted';

  const micDescription = useMemo(() => {
    if (listening) {
      return state.isSilent ? t('tuner.listeningCalm') : t('tuner.listeningActive');
    }
    return t('tuner.micRevokedDescription');
  }, [listening, state.isSilent, t]);

  const micTitle = listening ? t('tuner.listeningTitle') : t('tuner.micRevokedTitle');
  const micActionLabel = micStatus === 'blocked' ? t('tuner.openSettingsShort') : t('tuner.enableMic');

  const handleMicAction = useCallback(() => {
    if (micStatus === 'granted') {
      return;
    }
    try {
      if (micStatus === 'blocked') {
        const outcome = onOpenMicSettings();
        if (outcome instanceof Promise) {
          outcome.catch(error => console.warn('[mic] Unable to open system settings', error));
        }
      } else {
        onRequestMicPermission().catch(error => console.warn('[mic] Unable to request permission', error));
      }
    } catch (error) {
      console.warn('[mic] Unable to resolve microphone action', error);
    }
  }, [micStatus, onOpenMicSettings, onRequestMicPermission]);

  const handleRefreshMic = useCallback(() => {
    const outcome = onRefreshMicStatus();
    if (outcome instanceof Promise) {
      outcome.catch(error => console.warn('[mic] Unable to refresh microphone status', error));
    }
  }, [onRefreshMicStatus]);

  return (
    <View style={styles.container} testID="tuner-screen">
      <ParticleField
        colour={state.particleColor}
        energy={state.energy}
        cents={state.cents}
        locked={state.isLocked}
        isSilent={state.isSilent}
        lockHoldMillis={state.lockHoldMillis}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.controlOverlay} pointerEvents="box-none">
        <View style={styles.controlCard} pointerEvents="auto">
          <View style={styles.micRow} testID="tuner-mic-status">
            <View style={[styles.statusDot, listening ? styles.statusDotActive : styles.statusDotInactive]} />
            <View style={styles.micCopy}>
              <Text style={styles.micTitle}>{micTitle}</Text>
              <Text style={styles.micSubtitle}>{micDescription}</Text>
            </View>
            <View style={styles.micActions}>
              {!listening ? (
                <Pressable
                  onPress={handleMicAction}
                  style={[styles.secondaryButton, styles.micActionButton]}
                  accessibilityRole="button"
                  testID="tuner-mic-action"
                >
                  <Text style={styles.secondaryButtonText}>{micActionLabel}</Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={handleRefreshMic}
                style={[styles.secondaryButton, listening ? styles.refreshButtonListening : styles.refreshButtonMuted]}
                accessibilityRole="button"
                testID="tuner-mic-refresh"
              >
                <Text style={styles.secondaryButtonText}>{t('tuner.refreshMicStatus')}</Text>
              </Pressable>
            </View>
          </View>
          <View style={styles.preferenceRow}>
            <View style={styles.preferenceCopy}>
              <Text style={styles.preferenceTitle}>{t('tuner.hapticsTitle')}</Text>
              <Text style={styles.preferenceDescription}>{t('tuner.hapticsDescription')}</Text>
            </View>
            <View style={styles.hapticsControl}>
              <Text style={styles.hapticsLabel}>{t('tuner.hapticsLabel')}</Text>
              <Switch
                value={hapticsEnabled}
                onValueChange={handleToggleHaptics}
                trackColor={{false: '#2A3147', true: palette.locked}}
                thumbColor="#FFFFFF"
                accessibilityLabel={t('tuner.hapticsAccessibility')}
              />
            </View>
          </View>
          <Pressable
            style={styles.linkButton}
            onPress={() => setPrivacyVisible(true)}
            accessibilityRole="button"
            testID="tuner-open-privacy"
          >
            <Text style={styles.linkButtonText}>{t('tuner.privacy')}</Text>
          </Pressable>
        </View>
      </View>
      <View style={styles.overlay} pointerEvents="none">
        <NoteLetter
          noteParts={state.noteParts}
          colour={state.particleColor}
          ringColour={state.ringColor}
          negativeText={state.negativeText}
          cents={state.cents}
          isSilent={state.isSilent}
          energy={state.energy}
          locked={state.isLocked}
        />
        <View style={styles.sliders}>
          <MacroSlider
            progress={state.macroProgress}
            labels={state.sliderLabels}
            accent={state.accentColor}
            textColour={state.negativeText}
            width={sliderWidth}
          />
          <MicroSlider
            value={state.microNormalized}
            accent={state.accentColor}
            textColour={state.negativeText}
            width={sliderWidth}
          />
        </View>
      </View>
      {adsEnabled ? (
        <View style={styles.bottomBanner} pointerEvents="box-none">
          {/* Minimalist ad placement that stays out of the core tuning canvas. */}
          <BannerPanel
            placement="minimal"
            visible={adsEnabled}
            adsEnabled={adsEnabled}
            requestNonPersonalizedAdsOnly={requestNonPersonalizedAdsOnly}
          />
        </View>
      ) : null}
      <PrivacyScreen visible={privacyVisible} onClose={() => setPrivacyVisible(false)} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.background
  },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 36
  },
  sliders: {
    gap: 24
  },
  controlOverlay: {
    ...StyleSheet.absoluteFillObject,
    paddingTop: 24,
    paddingHorizontal: 24,
    alignItems: 'stretch'
  },
  controlCard: {
    backgroundColor: palette.overlay,
    borderRadius: 24,
    padding: 20,
    gap: 20,
    alignSelf: 'stretch',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#FFFFFF14'
  },
  micRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16
  },
  statusDot: {
    width: 14,
    height: 14,
    borderRadius: 7
  },
  statusDotActive: {
    backgroundColor: palette.locked,
    shadowColor: palette.locked,
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.6,
    shadowRadius: 4
  },
  statusDotInactive: {
    backgroundColor: '#FF453A'
  },
  micCopy: {
    flex: 1,
    gap: 4
  },
  micTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700'
  },
  micSubtitle: {
    color: '#C8D5F2',
    fontSize: 13
  },
  micActions: {
    gap: 8
  },
  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16
  },
  preferenceCopy: {
    flex: 1,
    gap: 4
  },
  preferenceTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600'
  },
  preferenceDescription: {
    color: palette.quietText,
    fontSize: 14
  },
  hapticsControl: {
    alignItems: 'flex-end',
    gap: 6
  },
  hapticsLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500'
  },
  linkButton: {
    alignSelf: 'flex-start'
  },
  linkButtonText: {
    color: palette.locked,
    fontWeight: '600'
  },
  secondaryButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#FFFFFF50',
    alignItems: 'center'
  },
  micActionButton: {
    borderColor: '#FF453A90'
  },
  secondaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600'
  },
  refreshButtonListening: {
    borderColor: '#FFFFFF30'
  },
  refreshButtonMuted: {
    borderColor: '#FF453A60'
  },
  bottomBanner: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 24,
    paddingBottom: 24,
    alignItems: 'center'
  }
});

export default TunerScreen;
