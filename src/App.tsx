import React from 'react';
import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
import BasicApp from './foundation/BasicApp';

// The root App component keeps the platform specific SafeArea handling in one place
// and renders our stripped back foundation UI. This gives us a predictable shell
// to rebuild additional features from without carrying over the legacy
// implementation or dependencies.
const App: React.FC = () => {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <BasicApp />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#040A16'
  }
});

export default App;
