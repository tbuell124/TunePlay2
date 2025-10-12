import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { AdMobTestIds } from '../../services/ads';
import { palette, negativeColor } from '../../theme';

type BannerPlacement = 'loading' | 'settings' | 'minimal';

type BannerPanelProps = {
  placement: BannerPlacement;
  visible: boolean;
  adsEnabled: boolean;
  onDismiss?: () => void;
  requestNonPersonalizedAdsOnly?: boolean;
};

const unitId = Platform.select({
  ios: AdMobTestIds.ios.banner,
  android: AdMobTestIds.android.banner,
  default: AdMobTestIds.android.banner
});

const captions: Partial<Record<BannerPlacement, string>> = {
  loading: 'Thanks for supporting the zero-touch tuner while it warms up.',
  settings: 'Ads help keep TunePlay free while remaining privacy first.'
};

const BannerPanelComponent: React.FC<BannerPanelProps> = ({
  placement,
  visible,
  adsEnabled,
  onDismiss,
  requestNonPersonalizedAdsOnly = false
}) => {
  if (!visible || !adsEnabled || !unitId) {
    return null;
  }

  if (placement === 'minimal') {
    return (
      <View style={styles.minimalContainer}>
        <BannerAd
          unitId={unitId}
          size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
          requestOptions={{ requestNonPersonalizedAdsOnly }}
        />
      </View>
    );
  }

  const dismissible = placement === 'loading' && typeof onDismiss === 'function';

  return (
    <View
      style={[
        styles.container,
        placement === 'settings' ? styles.settingsContainer : styles.loadingContainer
      ]}
    >
      <View style={styles.row}>
        <BannerAd
          unitId={unitId}
          size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
          requestOptions={{ requestNonPersonalizedAdsOnly }}
        />
        {dismissible ? (
          <Pressable onPress={onDismiss} accessibilityRole="button" style={styles.dismissButton}>
            <Text style={styles.dismissText}>Dismiss</Text>
          </Pressable>
        ) : null}
      </View>
      {placement in captions ? <Text style={styles.caption}>{captions[placement]}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8
  },
  loadingContainer: {
    backgroundColor: palette.overlay,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: negativeColor(palette.overlay)
  },
  settingsContainer: {
    backgroundColor: palette.sliderRail,
    borderRadius: 16
  },
  row: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16
  },
  dismissButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#ffffff30'
  },
  dismissText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600'
  },
  caption: {
    color: '#B8C0D6',
    fontSize: 12,
    textAlign: 'center'
  },
  minimalContainer: {
    width: '100%',
    alignItems: 'center'
  }
});

export default BannerPanelComponent;
