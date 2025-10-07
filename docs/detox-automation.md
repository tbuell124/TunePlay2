# Detox End-to-End Automation

Detox is configured for both iOS and Android and runs the zero-touch onboarding regression suite.

- [`detox.config.js`](../detox.config.js) defines the app binary paths and two configurations:
  - `ios.release` targets `build/Build/Products/Release-iphonesimulator/TunePlay.app`.
  - `android.release` points to `android/app/build/outputs/apk/release/app-release.apk`.
- Tests live under `e2e/` with `startupFlow.test.js` covering the zero-touch path, privacy policy modal
  and localisation bootstrapping.
- `e2e/setup.js` wires the Detox hooks and extends Jest timeouts.

## Running locally

```sh
# Install Detox CLI once
yarn global add detox-cli

# Build release binaries
yarn detox build -c ios.release

# Execute the test suite
yarn detox test -c ios.release --cleanup
```

CI runners invoke the same commands via the `detox-ios` job in [`.github/workflows/ci.yml`](../.github/workflows/ci.yml).
