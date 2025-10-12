# TunePlay Zero Touch

TunePlay Zero Touch is the React Native 0.81.4 workspace that powers the ultra-low latency,
zero-touch tuner shipping to the Apple App Store and Google Play. The repository is tuned for
reproducible Android and iOS deployments with Expo Run/EAS Build and excludes non-essential
artwork so store collateral can be generated during release preparation.

## Prerequisites

### Common tooling

- **Node.js 20.x** and **npm 10.x** (the project enforces these versions via the `engines` field).
- **Expo CLI** (`npm install --global expo-cli`) for local development workflows.
- **EAS CLI** (`npm install --global eas-cli`) for managed builds, submissions, and credentials management. See Expo's [Create your first build](https://docs.expo.dev/build/setup/) guide for a walkthrough.
- **Git** for source control.
- **Firebase projects** for iOS and Android with Analytics and Crashlytics enabled. Production
  config files are not committed; see [Firebase configuration](#firebase-configuration).

### macOS requirements for iOS builds

- macOS 13 Ventura or later with **Xcode 16.x** and the associated command-line tools installed (`xcode-select --install`).
- **CocoaPods** (install with `brew install cocoapods`).
- An active **Apple Developer Program** membership and App Store Connect access. Apple's enrollment requirements are summarized in the Flutter deployment guide's [Apple Developer Program section](https://docs.flutter.dev/deployment/ios#apple-developer-program).

### Android build requirements

- Android builds can be produced from **macOS, Windows, or Linux** workstations.
- Install **Android Studio Iguana (2024.2)** or newer with Android SDK Platform 34 and Build Tools 34.0.0.
- Install **JDK 17**. On macOS install via `brew install openjdk@17`; on Windows use Temurin 17 from [Adoptium](https://adoptium.net/).
- A **Google Play developer account** is required to publish releases. Expo documents the account setup within the [Android build guide](https://docs.expo.dev/build-reference/android-studio-emulator/).
- If you prefer Yarn, enable it through Corepack (`corepack enable && corepack prepare yarn@stable --activate`).

## Initial setup

```bash
# Clone the repository
git clone https://github.com/your-org/TunePlay2.git
cd TunePlay2

# Install JavaScript dependencies with the pinned lockfile
npm ci

# Install native iOS dependencies (first-time macOS setup)
npm run ios:bootstrap
```

`npm run ios:bootstrap` shells into `ios/` and runs `pod install` so the workspace is ready for
archiving. Afterwards you can open `ios/TunePlayZeroTouch.xcworkspace` directly in Xcode when you
need to archive locally. If you prefer to launch the simulator from the command line, use
`npx react-native run-ios` after Metro is running (`npm run start`).

## Firebase configuration

Firebase is required for analytics and crash reporting once the user opts in. Copy the provided
examples and populate them with production values obtained from the Firebase console:

```bash
cp ios/Firebase/GoogleService-Info.plist.example ios/Firebase/GoogleService-Info.plist
```

The Android configuration lives in `android/app/google-services.json` and ships with placeholder
values. Replace the placeholders with the Firebase console values provisioned for each build type,
keeping the populated file out of version control. Analytics and Crashlytics remain disabled until
consent is granted in-app.

## Running locally

Start Metro in one terminal:

```bash
npm run start
```

In another terminal, launch the desired platform:

```bash
npm run ios      # requires macOS with Xcode
npm run android  # requires Android Studio SDK components
```

Both commands rely on Expo Run to generate native projects on the fly. If you plan to archive from
Xcode or Android Studio, open the generated `ios/` or `android/` folders after running the platform
commands at least once.

## Performance optimizations

- **Hermes JavaScript engine.** Expo and EAS builds are configured to run Hermes on Android and iOS.
  Hermes compiles your JavaScript bundle to bytecode ahead of time, trims the JavaScriptCore
  dependency, and dramatically cuts the amount of script parsing work performed during startup.
  The result is a noticeably faster cold boot and quicker transition from the splash screen to the
  interactive tuner experience, especially on lower-end devices. See the React Native documentation
  on [Hermes](https://reactnative.dev/docs/hermes) for more detail on its startup and memory
  benefits.

## Audio architecture

If you plan to modify any audio, pitch detection, or haptics code, read the
[audio pipeline guide](docs/audio.md) first. It documents how the JavaScript layer talks to the
native `TunePlayAudio` module, the DSP parameters (48 kHz sample rate, 960-sample window, 48-sample
hop) we ship with, and the hooks that surface the engine to React components. Aligning with the
documented flow keeps changes consistent and protects the <10 ms latency budget.

### Debugging on physical iOS devices

When running from Xcode on device, Metro must be reachable on your development machine's LAN IP.
Set the following environment variables on the _Run → Arguments → Environment Variables_ screen in
Xcode when launching the **TunePlayZeroTouch** scheme:

| Variable                  | Value                            | Purpose                                                            |
| ------------------------- | -------------------------------- | ------------------------------------------------------------------ |
| `TUNEPLAY_USE_METRO`      | `1`                              | Forces the native host to prefer Metro over the packaged bundle.   |
| `METRO_HOST`              | e.g. `192.168.1.224`             | LAN IP of the Mac running Metro.                                   |
| `METRO_PORT` _(optional)_ | e.g. `8081`                      | Override if Metro runs on a non-default port.                      |
| `METRO_URL` _(optional)_  | e.g. `http://192.168.1.224:8081` | Full URL if you need to provide a custom scheme/port in one value. |

`METRO_URL` takes precedence when supplied; otherwise `METRO_HOST` and the optional `METRO_PORT`
are combined. IPv6 literals are supported using the `[::1]` syntax. Ensure Metro is started with a
host binding accessible to your device, for example:

```bash
npx react-native start --host 0.0.0.0 --reset-cache
```

## Quality gates

Before cutting a release, ensure the static checks pass:

```bash
npm run typecheck
npm run lint
npm run format -- --check
```

Detox end-to-end tests are available for iOS simulators via `npm run build:e2e` and
`npm run test:e2e` when a simulator is available.

## Build and release

EAS Build is the supported path for store-ready binaries. The steps below complement Expo's
[Create your first build](https://docs.expo.dev/build/setup/) documentation.

1. Install the EAS CLI:
   ```bash
   npm install -g eas-cli
   ```
2. Authenticate with your Expo account:
   ```bash
   eas login
   ```
3. Configure the project for EAS builds (generates or updates `eas.json`):
   ```bash
   eas build:configure
   ```
4. Trigger platform-specific store builds:
   ```bash
   eas build --platform android
   eas build --platform ios
   ```
   Use `eas build --platform all` to build Android and iOS binaries simultaneously.

### Managing signing credentials

EAS can manage credentials automatically or you can supply your own via `credentials.json`. See the
[Using local credentials](https://docs.expo.dev/build-reference/using-local-credentials/) guide for
end-to-end instructions.

- **Let EAS handle credentials**: During `eas build`, choose the prompts that allow EAS to generate
  and store signing assets. Expo keeps the certificates securely and reuses them for subsequent
  builds.
- **Provide your own credentials**: Generate signing artifacts locally and reference them in
  `credentials.json`.

To create an Android release keystore manually:

```bash
keytool -genkeypair \
  -v \
  -storetype JKS \
  -storepass "your-store-password" \
  -keypass "your-key-password" \
  -alias tuneplay \
  -keyalg RSA \
  -keysize 2048 \
  -validity 9125 \
  -keystore android-tuneplay-release.jks
```

Example `credentials.json` structure pointing to locally managed credentials:

```json
{
  "android": {
    "keystore": {
      "keystorePath": "./android-tuneplay-release.jks",
      "keystorePassword": "your-store-password",
      "keyAlias": "tuneplay",
      "keyPassword": "your-key-password"
    }
  },
  "ios": {
    "distributionCertificate": {
      "path": "./certs/ios_distribution.p12",
      "password": "certificate-password"
    },
    "provisioningProfilePath": "./certs/ios_distribution.mobileprovision"
  }
}
```

Ensure the referenced files remain outside of version control and are rotated according to your
security policies.

### Submitting to stores

When builds finish, download the resulting `.aab` (Android) and `.ipa` (iOS) artifacts from the Expo
dashboard.

- **Google Play**: Upload the `.aab` through the Google Play Console. Follow the Expo documentation
  on [submitting Android apps](https://docs.expo.dev/submit/android/) for service account and track
  management guidance.
- **App Store**: Upload the `.ipa` via Transporter or Xcode's Organizer as documented in Expo's
  [submit iOS guide](https://docs.expo.dev/submit/ios/). Apple requires a published privacy policy
  URL and mandates that tablet builds work on both iPhone and iPad size classes.

Track build progress at [https://expo.dev/accounts](https://expo.dev/accounts). If automatic
submission is configured in `eas.json`, Expo can forward builds directly to the store listings.

## Manual archiving (fallback)

If you must build locally instead of using EAS:

- **Android**: open the `android/` directory in Android Studio, select _Build → Generate Signed
  Bundle / APK_, choose **Android App Bundle**, and provide your release keystore credentials. The
  output lives at `android/app/build/outputs/bundle/release/`.
- **iOS**: open `ios/TunePlayZeroTouch.xcworkspace` in Xcode, set the scheme to _Any iOS Device
  (arm64)_, and archive via _Product → Archive_. Use the Organizer to upload the build to App Store
  Connect.

## Store submission checklist

- Update app metadata using the templates in `docs/store-metadata/` and
  `docs/store-listing-collateral.md`.
- Verify privacy disclosures align with `docs/privacy-policy.md` and the runtime consent flow.
- Capture fresh screenshots on current hardware before each submission.
- Increment the version and build numbers in `app.json` (managed by Expo) prior to triggering
  store builds.
- Retain signing assets (keystores, certificates, provisioning profiles) in your secure secrets
  repository.

## Additional references

- `docs/Android Deployment Readme.md` – detailed Play Store deployment guide.
- `docs/iOS Deployment Readme.md` – detailed App Store deployment guide.
- `docs/troubleshooting/no-script-url.md` – fix for missing bundle errors when archiving iOS.
- `docs/release-notes/README.md` – workflow for generating release notes consumed by automation.
- `docs/privacy-policy.md` – canonical privacy statement linked from both stores.
