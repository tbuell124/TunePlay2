import React from 'react';
import {SafeAreaView, StatusBar, StyleSheet} from 'react-native';
import './i18n';
import PrivacyBootstrap from './components/PrivacyBootstrap';
import PerformanceTelemetry from './components/PerformanceTelemetry';
import {PrivacyProvider} from './providers/PrivacyProvider';
import StartupFlow from './views/StartupFlow';
import {palette} from './theme';

const App: React.FC = () => {
  return (
    <PrivacyProvider>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" />
        <StartupFlow />
        <PrivacyBootstrap />
        <PerformanceTelemetry />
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
