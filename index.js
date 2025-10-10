import { AppRegistry } from 'react-native';
import { registerRootComponent } from 'expo';
import App from './App';
import { name as appName } from './app.json';

// Expo's registerRootComponent wires up the "main" entry point when Metro is used.
// On the packaged release build we still need to ensure the native "main" target
// resolves to our App component, so we explicitly register it (and the app.json
// name) with AppRegistry. This keeps compatibility with both the Expo runtime and
// the bare React Native entry point expected by the native binary.
AppRegistry.registerComponent('main', () => App);
AppRegistry.registerComponent(appName, () => App);

registerRootComponent(App);
