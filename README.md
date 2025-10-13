# TunePlay Zero Touch

TunePlay Zero Touch is the React Native 0.81.4 workspace that now ships a trimmed-down
foundation for the next-generation TunePlay tuner. The simplified app renders a new
`BasicApp` shell under `src/foundation/` with simulated tuner data so designers and
engineers can iterate on flows without the legacy codebase. The repository is tuned for
reproducible Android and iOS deployments with Expo Run/EAS Build and excludes
non-essential artwork so store collateral can be generated during release preparation.

## Prerequisites

### Common tooling

- **Node.js 20.x** and **npm 10.x** (enforced through the `engines` field).
- **Expo CLI** available via `npx expo …` (installing the legacy `expo-cli` package is no longer required).
- **EAS CLI** (`npm install --global eas-cli`) for managed builds, submissions, and credentials management. See Expo's [Create your first build](https://docs.expo.dev/build/setup/) guide for a walkthrough.
- **Git** for source control.
- **Firebase** access for iOS and Android projects with Analytics and Crashlytics enabled. Production configuration files are supplied out-of-band; see [Firebase configuration](#firebase-configuration).

### Platform requirements

- **iOS builds** require a Mac running macOS 13 Ventura or later, **Xcode 16.x** with command-line tools (`xcode-select --install`), and **CocoaPods** (`brew install cocoapods`). Apple only allows App Store submissions from macOS hardware—there is **no Docker dev container** in this repo. iOS simulators and archives must be produced locally with Xcode.
- **Android builds** run on macOS, Windows, or Linux. Install **Android Studio Iguana (2024.2)** or newer with Android SDK Platform 34 and Build Tools 34.0.0, plus **JDK 17** (Temurin/OpenJDK). A Google Play developer account is required for store uploads.

### Supporting tools

- **Expo CLI & dev client** workflows assume you have the macOS/iOS requirements above fulfilled before invoking `npm run ios` (Expo's `run:ios`). If Expo prints errors about a missing “development-client container”, it simply needs the native pods; run `npm run ios:bootstrap` and ensure Xcode and CocoaPods are installed locally.
- Optional: enable Yarn through Corepack if you prefer (`corepack enable && corepack prepare yarn@stable --activate`).

## Quick start

```bash
# Clone the repository
git clone https://github.com/your-org/TunePlay2.git
cd TunePlay2

# Install JavaScript dependencies with the pinned lockfile
npm ci

# (macOS) Install native iOS dependencies via CocoaPods
npm run ios:bootstrap

# Copy Firebase configuration (replace with production payloads)
cp ios/Firebase/GoogleService-Info.plist.example ios/Firebase/GoogleService-Info.plist
cp android/app/google-services.json.example android/app/google-services.json

# Start Metro in one terminal
npm run start

# In another terminal, launch the desired platform
npm run ios                     # requires macOS with Xcode
npm run android                 # requires Android Studio SDKs
```

`npm run ios:bootstrap` shells into `ios/` and runs `pod install` so the workspace is ready for archiving. Older documentation sometimes recommends `react-native run-ios --installPods`; React Native removed the `--installPods` flag in v0.71, so that command now fails with `error: unknown option '--installPods'`. The bootstrap script performs the supported CocoaPods install and avoids the deprecated flag entirely.

Once the pods are installed you can open `ios/TunePlayZeroTouch.xcworkspace` in Xcode for device testing or archiving. For Expo dev-client flows, run `npm run ios` (alias for `expo run:ios`) **after** Metro is running and the bootstrap step has completed.

The simplified foundation renders `BasicApp`, which shows a short splash screen, a simulated
microphone permission prompt, and a fake tuner surface that cycles through common guitar
notes. The placeholder logic keeps the UI lively while we rebuild the native audio and
signal-processing layers.

## Firebase configuration

Firebase powers analytics and crash reporting once the user opts in. Copy the provided examples and populate them with production values obtained from the Firebase console:

```bash
cp ios/Firebase/GoogleService-Info.plist.example ios/Firebase/GoogleService-Info.plist
cp android/app/google-services.json.example android/app/google-services.json
```

Keep the populated files out of version control. Analytics and Crashlytics remain disabled until consent is granted in-app.

## Running locally

Start Metro in one terminal with `npm run start`. In another terminal, launch the desired platform using `npm run ios` or `npm run android`. Both commands rely on Expo Run to generate native projects on the fly; run them once before opening the generated `ios/` or `android/` folders directly in Xcode or Android Studio.

## Troubleshooting scripts

- `npm run ios:reset` wraps [`scripts/reset-ios-build.sh`](scripts/reset-ios-build.sh) to clear DerivedData, CocoaPods, and node modules whenever Xcode starts crashing, segfaulting, or missing Swift modules during compilation.
- `npm run ios:pif-reset` runs [`scripts/ios-pif-reset.sh`](scripts/ios-pif-reset.sh) to resolve "unable to initiate PIF transfer session" errors by wiping Project Information (PIF) caches and re-resolving Swift packages.
- [`ios/.xcode.env`](ios/.xcode.env) sets the `CONFIG_CMD` environment variable so Xcode runs `scripts/react-native-config.js` when bundling. If bundling fails, verify that file resolves to the correct Node binary and script path.

## Quality gates

Before cutting a release, ensure the static checks pass:

```bash
npm run typecheck
npm run lint
npm run format -- --check   # prettier --check .
npm run build:e2e           # builds Detox runner (requires iOS simulator)
```

`npm run test:e2e` executes the Detox suite headlessly once the build artefacts are ready.

## Additional documentation

- [Audio pipeline guide](docs/audio.md) — details the native engine, DSP parameters, and React Native integration.
- [iOS deployment playbook](docs/iOS%20Deployment%20Readme.md) — macOS setup, signing, and App Store Connect checklist.
- [Android deployment guide](docs/Android%20Deployment%20Readme.md) — workstation setup and Google Play release workflow.
- [Troubleshooting](docs/troubleshooting) — deeper dives into common Expo, Metro, and native build errors.
- [Changelog](CHANGELOG.md) — running log of user-facing changes shipped across releases.

EAS Build remains the supported path for distribution builds; refer to the platform-specific guides above for the full release checklist.
