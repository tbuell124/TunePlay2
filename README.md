# TunePlay Zero Touch

TunePlay Zero Touch is the React Native 0.81.4 workspace that powers the ultra-low latency,
zero-touch tuner shipping to the Apple App Store and Google Play. The repository is tuned for
reproducible Android and iOS deployments with Expo Run/EAS Build and excludes non-essential
artwork so store collateral can be generated during release preparation.

## Prerequisites

### Common tooling
- **Node.js 20.x** and **npm 10.x** (the project enforces these versions via the `engines` field).
- **Git** for source control.
- **Expo CLI / EAS CLI** (`npm install --global eas-cli`) for store builds and submissions.
- **Firebase projects** for iOS and Android with Analytics and Crashlytics enabled. Production
  config files are not committed; see [Firebase configuration](#firebase-configuration).

### macOS for iOS builds
- macOS 13 Ventura or later.
- Xcode 16.x with the command-line tools installed (`xcode-select --install`).
- CocoaPods (install with `brew install cocoapods`).
- A paid Apple Developer Program membership and access to App Store Connect.

### macOS or Windows for Android builds
- Android Studio Iguana (2024.2) or newer with Android SDK Platform 34 and Build Tools 34.0.0.
- Java Development Kit (JDK) 17. On macOS install via `brew install openjdk@17`; on Windows use
  Temurin 17 from [Adoptium](https://adoptium.net/).
- If you prefer Yarn, enable it through Corepack (`corepack enable && corepack prepare yarn@stable --activate`).

## Initial setup

```bash
# Clone the repository
git clone https://github.com/your-org/TunePlay2.git
cd TunePlay2

# Install JavaScript dependencies with the pinned lockfile
npm ci

# Generate the native iOS workspace and install pods (first-time macOS setup)
npm run ios:bootstrap
```

`npm run ios:bootstrap` runs the React Native CLI with `--installPods`. Afterwards you can open
`ios/TunePlayZeroTouch.xcworkspace` directly in Xcode when you need to archive locally.

## Firebase configuration

Firebase is required for analytics and crash reporting once the user opts in. Copy the provided
examples and populate them with production values obtained from the Firebase console:

```bash
cp ios/Firebase/GoogleService-Info.plist.example ios/Firebase/GoogleService-Info.plist
cp android/app/google-services.json.example android/app/google-services.json
```

Keep these files out of version control. The `.example` templates document the keys that must be
supplied. Analytics and Crashlytics remain disabled until consent is granted in-app.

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

### Debugging on physical iOS devices

When running from Xcode on device, Metro must be reachable on your development machine's LAN IP.
Set the following environment variables on the *Run → Arguments → Environment Variables* screen in
Xcode when launching the **TunePlayZeroTouch** scheme:

| Variable | Value | Purpose |
| --- | --- | --- |
| `TUNEPLAY_USE_METRO` | `1` | Forces the native host to prefer Metro over the packaged bundle. |
| `METRO_HOST` | e.g. `192.168.1.224` | LAN IP of the Mac running Metro. |
| `METRO_PORT` *(optional)* | e.g. `8081` | Override if Metro runs on a non-default port. |
| `METRO_URL` *(optional)* | e.g. `http://192.168.1.224:8081` | Full URL if you need to provide a custom scheme/port in one value. |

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

## Release builds with EAS

EAS Build is the supported path for store-ready binaries.

1. Authenticate:
   ```bash
   eas login
   eas whoami
   ```
2. Ensure the `EAS_TOKEN` secret is configured in CI for automated builds.
3. For Android store bundles:
   ```bash
   eas build --platform android --profile android
   ```
   - Configure signing either by supplying an existing keystore or letting Google Play App Signing
     manage it. When managing keys yourself, back up the keystore and passwords securely.
4. For iOS App Store archives:
   ```bash
   eas build --platform ios --profile ios
   ```
   - Populate `submit.ios.ascAppId` inside `eas.json` with your App Store Connect app identifier.
   - Ensure your Apple credentials or App Store Connect API key are configured when prompted.
5. Submit builds once they finish:
   ```bash
   eas submit --platform android --profile android
   eas submit --platform ios --profile ios
   ```
   - Android submissions require a Play Console service-account JSON at the path specified in
     `eas.json`.

Track build progress at [https://expo.dev/accounts](https://expo.dev/accounts). Download the
resulting `.aab` (Android) and `.ipa` (iOS) artifacts for manual upload if automatic submission is
not configured.

## Manual archiving (fallback)

If you must build locally instead of using EAS:

- **Android**: open the `android/` directory in Android Studio, select *Build → Generate Signed
  Bundle / APK*, choose **Android App Bundle**, and provide your release keystore credentials. The
  output lives at `android/app/build/outputs/bundle/release/`.
- **iOS**: open `ios/TunePlayZeroTouch.xcworkspace` in Xcode, set the scheme to *Any iOS Device
  (arm64)*, and archive via *Product → Archive*. Use the Organizer to upload the build to App Store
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
