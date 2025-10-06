import React from 'react';
import {SafeAreaView, StatusBar, StyleSheet} from 'react-native';
import PrivacyBootstrap from './components/PrivacyBootstrap';
import { PrivacyProvider } from './providers/PrivacyProvider';
import TunerScreen from './views/TunerScreen';
import {palette} from './theme';

const App: React.FC = () => {
  return (
    <PrivacyProvider>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" />
        <TunerScreen />
        <PrivacyBootstrap />
      </SafeAreaView>
    </PrivacyProvider>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.background
  }
});

export default App;
