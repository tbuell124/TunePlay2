import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import { MacroSlider, MicroSlider, NoteLetter } from '../components/tuner';
import { useTunerState } from '../hooks/useTunerState';
import { palette } from '../theme';
import { useHaptics } from '../hooks/useHaptics';
import type { PermissionStatus } from '../hooks/useMicrophonePermission';

const ParticleField = React.lazy(() => import('../components/tuner/ParticleField'));

const PERMISSION_OVERLAY_OPACITY = '#01060FDD';

export type TunerScreenProps = {
  listening: boolean;
  micStatus: PermissionStatus;
  requestingPermission: boolean;
  onRequestPermission: () => Promise<boolean>;
  onOpenSettings: () => Promise<void> | void;
};

const TunerScreen: React.FC<TunerScreenProps> = ({
  listening,
  micStatus,
  requestingPermission,
  onRequestPermission,
  onOpenSettings
}) => {
  const { t } = useTranslation();
  const state = useTunerState(listening);
  const { width } = useWindowDimensions();
  const sliderWidth = Math.max(280, Math.min(width - 48, 340));
  const [confettiKey, setConfettiKey] = useState(0);

  useHaptics({
    enabled: listening,
    cents: state.cents,
    confidence: state.confidence,
    isSilent: state.isSilent,
    levelDb: state.levelDb,
    lockHoldMillis: state.lockHoldMillis
  });

  const handleMicAction = useCallback(() => {
    if (micStatus === 'granted') {
      return;
    }

    try {
      if (micStatus === 'blocked') {
        const outcome = onOpenSettings();
        if (outcome instanceof Promise) {
          outcome.catch((error) => console.warn('[mic] Unable to open system settings', error));
        }
      } else {
        onRequestPermission().catch((error) =>
          console.warn('[mic] Unable to request permission', error)
        );
      }
    } catch (error) {
      console.warn('[mic] Unable to resolve microphone action', error);
    }
  }, [micStatus, onOpenSettings, onRequestPermission]);

  const handleLockAchieved = useCallback(() => {
    setConfettiKey((previous) => previous + 1);
  }, []);

  const showPermissionOverlay = !listening;
  const actionLabel = requestingPermission
    ? t('startup.requesting')
    : micStatus === 'blocked'
      ? t('startup.openSettings')
      : t('tuner.enableMic');

  return (
    <View style={styles.container} testID="tuner-screen">
      <React.Suspense fallback={null}>
        <ParticleField
          colour={state.particleColor}
          energy={state.energy}
          cents={state.cents}
          locked={state.isLocked}
          isSilent={state.isSilent}
          lockHoldMillis={state.lockHoldMillis}
          confettiKey={confettiKey}
          style={StyleSheet.absoluteFill}
        />
      </React.Suspense>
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
          lockHoldMillis={state.lockHoldMillis}
          onLockAchieved={handleLockAchieved}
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
      {showPermissionOverlay ? (
        <View style={styles.permissionOverlay} pointerEvents="auto">
          <View style={styles.permissionCard}>
            <Text style={styles.permissionTitle}>{t('startup.micTitle')}</Text>
            <Text style={styles.permissionBody}>{t('startup.micBody')}</Text>
            <Pressable
              onPress={handleMicAction}
              style={[styles.primaryButton, requestingPermission && styles.primaryButtonDisabled]}
              accessibilityRole="button"
              disabled={requestingPermission}
              testID="tuner-permission-action"
            >
              <Text style={styles.primaryButtonText}>{actionLabel}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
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
  permissionOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    backgroundColor: PERMISSION_OVERLAY_OPACITY
  },
  permissionCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#071327',
    borderRadius: 32,
    padding: 28,
    gap: 18,
    alignItems: 'center'
  },
  permissionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center'
  },
  permissionBody: {
    color: '#D6E2FF',
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center'
  },
  primaryButton: {
    backgroundColor: palette.locked,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 26
  },
  primaryButtonDisabled: {
    opacity: 0.72
  },
  primaryButtonText: {
    color: '#021118',
    fontSize: 16,
    fontWeight: '700'
  }
});

export default TunerScreen;
