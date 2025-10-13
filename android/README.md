# Android Native Project

Run `npx react-native run-android` to generate the Android project files if this directory is empty.

Once the project exists, copy `android/app/google-services.json.example` to `android/app/google-services.json`
and fill it with the Firebase credentials for the Android app.

## Native audio engine wiring

The low-level AAudio/Oboe path and its JNI bridge were intentionally removed from this branch to
keep the pared-back foundation easy to audit. When the production capture stack returns, recreate the
module with the archived history from `main` or the `audio-engine` tag and reapply the Gradle + CMake
configuration documented there.
