import React, {useCallback, useState} from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
  useWindowDimensions
} from 'react-native';
import {useTranslation} from 'react-i18next';
import {MacroSlider, MicroSlider, NoteLetter, ParticleField} from '../components/tuner';
import {useTunerState} from '../hooks/useTunerState';
import {palette} from '../theme';
import {useHaptics} from '../hooks/useHaptics';
import BannerPanel from '../components/ads/BannerPanel';
import PrivacyScreen from './PrivacyScreen';

type TunerScreenProps = {
  enabled?: boolean;
  hapticsEnabled: boolean;
  onToggleHaptics: (enabled: boolean) => void | Promise<void>;
  adsEnabled: boolean;
  requestNonPersonalizedAdsOnly: boolean;
};

const TunerScreen: React.FC<TunerScreenProps> = ({
  enabled = true,
  hapticsEnabled,
  onToggleHaptics,
  adsEnabled,
  requestNonPersonalizedAdsOnly
}) => {
  const {t} = useTranslation();
  const state = useTunerState(enabled);
  const {width} = useWindowDimensions();
  const sliderWidth = Math.max(280, Math.min(width - 48, 340));
  const [settingsVisible, setSettingsVisible] = useState(false);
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
      <View style={styles.topBar} pointerEvents="box-none">
        <View style={styles.topBarContent}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open tuner settings"
            onPress={() => setSettingsVisible(true)}
            style={styles.settingsButton}
            testID="tuner-open-settings"
          >
            <Text style={styles.settingsIcon}>⚙︎</Text>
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
      <Modal
        visible={settingsVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSettingsVisible(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setSettingsVisible(false)} accessibilityRole="button" />
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{t('tuner.settings')}</Text>
          <View style={styles.preferenceRow}>
            <View style={styles.preferenceCopy}>
              <Text style={styles.preferenceTitle}>{t('tuner.hapticsTitle')}</Text>
              <Text style={styles.preferenceDescription}>{t('tuner.hapticsDescription')}</Text>
            </View>
            <Switch value={hapticsEnabled} onValueChange={handleToggleHaptics} />
          </View>
          <Pressable
            style={styles.linkButton}
            onPress={() => {
              setPrivacyVisible(true);
            }}
            accessibilityRole="button"
            testID="tuner-open-privacy"
          >
            <Text style={styles.linkButtonText}>{t('tuner.privacy')}</Text>
          </Pressable>
          <BannerPanel
            placement="settings"
            visible={adsEnabled}
            adsEnabled={adsEnabled}
            requestNonPersonalizedAdsOnly={requestNonPersonalizedAdsOnly}
          />
          <Pressable
            style={styles.closeButton}
            onPress={() => setSettingsVisible(false)}
            accessibilityRole="button"
          >
            <Text style={styles.closeButtonText}>{t('tuner.close')}</Text>
          </Pressable>
        </View>
      </Modal>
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
  topBar: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-start',
    alignItems: 'flex-end'
  },
  topBarContent: {
    width: '100%',
    alignItems: 'flex-end',
    paddingHorizontal: 24,
    paddingTop: 24
  },
  settingsButton: {
    padding: 8,
    borderRadius: 16,
    backgroundColor: '#ffffff12'
  },
  settingsIcon: {
    fontSize: 20,
    color: '#FFFFFF'
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: '#00000088'
  },
  modalContent: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: '24%',
    backgroundColor: palette.overlay,
    borderRadius: 24,
    padding: 24,
    gap: 24
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF'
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
  linkButton: {
    alignSelf: 'flex-start'
  },
  linkButtonText: {
    color: palette.locked,
    fontWeight: '600'
  },
  closeButton: {
    alignSelf: 'flex-end',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: palette.locked
  },
  closeButtonText: {
    color: '#021118',
    fontWeight: '700',
    fontSize: 15
  }
});

export default TunerScreen;
