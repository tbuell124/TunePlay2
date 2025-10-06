# TunePlay Zero Touch

Minimal React Native 0.81.4 scaffold prepared for the zero-touch guitar tuner project. Milestone M0
keeps only the essentials so that upcoming work can focus on the native audio engine and visual
experience without legacy baggage. All artwork is rendered procedurally in code so the repository
remains free from binary icon files.

## Getting started

### Prerequisites

- Node.js 20+
- Yarn or npm
- Xcode 16 with command-line tools (for iOS)
- Android Studio Iguana and the latest SDK (for Android)
- Firebase projects for iOS and Android with Analytics + Crashlytics enabled
- Google AdMob account with production identifiers (replace the bundled test IDs before release)
- Expo Application Services (EAS) account with an EAS token stored as `EAS_TOKEN` in repository secrets

### Install dependencies

```bash
yarn install
```

### Running locally

Start Metro in one terminal:

```bash
yarn start
```

Then build the desired platform in another terminal:

```bash
yarn ios
# or
yarn android
```

### Firebase configuration

1. Download the native Firebase config files and place them alongside the provided examples:

   ```bash
   cp ios/Firebase/GoogleService-Info.plist.example ios/Firebase/GoogleService-Info.plist
   # paste the real values into GoogleService-Info.plist
   cp android/app/google-services.json.example android/app/google-services.json
   # paste the real values into google-services.json
   ```

2. Run `pod install` from the `ios` directory to pull in the Firebase pods once the native project is generated.

3. Launch the app. Analytics and Crashlytics remain disabled until the user opts in via the privacy controller; see `src/providers/PrivacyProvider.tsx`.

### AdMob + User Messaging Platform (UMP)

- Test AdMob IDs are pre-configured through `app.json` and `src/services/ads/ids.ts`. Replace them with production IDs before shipping.
- UMP consent is requested during bootstrap via the `PrivacyBootstrap` component. Consent results are persisted locally so that the tuner respects user choices across launches.

### Icon workflow

- Vector sources for the app icon, adaptive icon foreground and favicon live in `assets/`.
- Convert them to PNG assets that match Apple/Google requirements during release automation (EAS can ingest SVGs directly, while the native projects will require rasterized variants once generated).

### Continuous integration with EAS

- `eas.json` defines store and internal build profiles for both iOS and Android.
- GitHub Actions workflows trigger EAS builds on pushes to `main` or `work`, and on every pull request.
- Supply an `EAS_TOKEN` secret to authenticate the CI runners.

### TypeScript and linting

```bash
yarn typecheck
yarn lint
```

### Formatting

```bash
yarn format
```

## Repo conventions

- Do not add binary image assets (PNG, JPG, etc.). Create vector artwork directly in code using
  libraries such as `react-native-svg` instead.
- Keep commits focused on a single milestone slice where possible.
- Document any platform setup changes in this README so the baseline stays reproducible.
- Keep Firebase service files (`google-services.json` and `GoogleService-Info.plist`) out of version control. Use the provided `.example` templates.

## Next steps

- Add the low-latency audio engine built with AVAudioEngine (iOS) and Oboe (Android).
- Implement the pitch-detection pipeline (YIN with MPM fallback) and real-time smoothing.
- Design the dual-slider tuner UI and supporting particle system visuals.
