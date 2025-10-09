import 'react-native-reanimated';
import {registerRootComponent} from 'expo';
import App from './src/App';

// Register the root component with Expo so that native code launches the
// correct JavaScript entry point regardless of the build target (dev client or
// production bundle). Expo automatically registers the component using the
// "main" module name expected by the AppDelegate configuration.
registerRootComponent(App);
