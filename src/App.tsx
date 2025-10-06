import React, {useCallback} from 'react';
import {
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View
} from 'react-native';
import TunePlayMark from './components/TunePlayMark';
import PrivacyBootstrap from './components/PrivacyBootstrap';
import { PrivacyProvider } from './providers/PrivacyProvider';
import {useNativeAudioEngine} from './hooks/useNativeAudioEngine';
import {NativeFrame} from './services/audio/native';

const App: React.FC = () => {
  const handleFrames = useCallback((_frames: NativeFrame[]) => {
    // Native frames are streamed into the hook; UI integration arrives with the M2 milestone.
  }, []);

  useNativeAudioEngine(handleFrames);

  return (
    <PrivacyProvider>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" />
        <View style={styles.container}>
          <TunePlayMark size={196} />
          <Text style={styles.title}>TunePlay Zero Touch</Text>
          <Text style={styles.subtitle}>
            Ultra-low-latency tuning is coming next. This milestone keeps the surface lean while
            showcasing the crystalline resonance badge rendered entirely as vector geometry.
          </Text>
        </View>
        <PrivacyBootstrap />
      </SafeAreaView>
    </PrivacyProvider>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#050505'
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 24
  },
  title: {
    color: '#F5F5F5',
    fontSize: 28,
    fontWeight: '600'
  },
  subtitle: {
    color: '#BBBBBB',
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    maxWidth: 320
  }
});

export default App;
