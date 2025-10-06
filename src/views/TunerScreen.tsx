import React from 'react';
import {StyleSheet, View, useWindowDimensions} from 'react-native';
import {MacroSlider, MicroSlider, NoteLetter, ParticleField} from '../components/tuner';
import {useTunerState} from '../hooks/useTunerState';
import {palette} from '../theme';

const TunerScreen: React.FC = () => {
  const state = useTunerState();
  const {width} = useWindowDimensions();
  const sliderWidth = Math.max(280, Math.min(width - 48, 340));

  return (
    <View style={styles.container}>
      <ParticleField colour={state.particleColor} energy={state.energy} cents={state.cents} style={StyleSheet.absoluteFill} />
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
  }
});

export default TunerScreen;
