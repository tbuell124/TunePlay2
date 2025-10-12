import React from 'react';
import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
import './i18n';
import StartupFlow from './views/StartupFlow';
import { palette } from './theme';

const App: React.FC = () => {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <StartupFlow />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.background
  }
});

export default App;
