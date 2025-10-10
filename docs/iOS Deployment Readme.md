# iOS Deployment Guide

Follow this procedure to deliver TunePlay Zero Touch to the Apple App Store. The flow assumes Expo
EAS Build for production archives, with Xcode available for verification and manual uploads.

## 1. Accounts and certificates
- Active **Apple Developer Program** membership (Individual or Company).
- App Store Connect access with permission to manage certificates, identifiers, and profiles.
- App Store Connect API key if you plan to automate submissions via EAS Submit. Store the `.p8`
  securely alongside the key ID and issuer ID.

## 2. macOS workstation requirements

| Tool | Version / Notes |
| --- | --- |
| macOS | 13 Ventura or later |
| Xcode | 16.x (install from the Mac App Store) |
| Command-line tools | `xcode-select --install` |
| Homebrew | Optional but recommended for dependency management |
| Node.js | 20.x with npm 10.x |
| CocoaPods | Install via `brew install cocoapods` |
| Expo CLI | `npm install --global eas-cli` |

After installing Xcode, launch it once to allow component installation.

## 3. Project checkout and bootstrap

```bash
git clone https://github.com/your-org/TunePlay2.git
cd TunePlay2
npm ci
npm run ios:bootstrap
```

`npm run ios:bootstrap` creates the `ios/` workspace and installs pods. Later updates can be applied by
running `cd ios && pod install`.

## 4. Configure Firebase
Download `GoogleService-Info.plist` from your Firebase project and replace the example file:

```bash
cp ios/Firebase/GoogleService-Info.plist.example ios/Firebase/GoogleService-Info.plist
# paste production values into GoogleService-Info.plist
```

Ensure the bundle identifier configured in Firebase matches the identifier you register in Apple
Developer Center and App Store Connect.

## 5. Register identifiers and profiles
1. In Apple Developer Center, create an App ID (e.g. `com.yourcompany.tuneplay`). Enable the
   *Microphone* capability and any additional background modes you require.
2. Generate an **iOS Distribution** certificate. You can create the Certificate Signing Request from
   Keychain Access (*Certificate Assistant → Request a Certificate From a Certificate Authority*).
3. Create an **App Store** provisioning profile that references the distribution certificate and the
   App ID. Download the profile and double-click to install it in Xcode.

## 6. App Store Connect setup
1. Sign in to [App Store Connect](https://appstoreconnect.apple.com) and create a new app record.
2. Provide the platform (iOS), app name, primary language, bundle ID, SKU, and user access level.
3. Complete **App Information**, **Pricing and Availability**, and the privacy questionnaires. Use the
   metadata and policy templates stored under `docs/store-metadata/` and `docs/privacy-policy.md`.

## 7. Pre-build checks
Run automated checks before archiving:

```bash
npm run typecheck
npm run lint
npm run format -- --check
```

If you maintain device or simulator tests, execute them here as well.

### Verify Scene Delegate adoption (iOS 13+)

iOS 18.4 introduces warnings—and future releases will enforce failures—when apps
that link against UIKit do not participate in the scene lifecycle. The TunePlay
workspace ships with a `SceneDelegate` implementation at
`ios/TunePlayZeroTouch/SceneDelegate.swift` and an explicit scene configuration
in `AppDelegate.application(_:configurationForConnecting:options:)`. Before
submitting an archive:

- Confirm that `UISceneDelegateClassName` is present in
  `ios/TunePlayZeroTouch/Info.plist` under the `UIApplicationSceneManifest`
  entry.
- Ensure that custom edits to `AppDelegate.swift` continue returning a
  `UISceneConfiguration` whose `delegateClass` is `SceneDelegate.self`.
- When merging upstream Expo or React Native upgrades, re-run the project and
  verify the scene lifecycle by backgrounding/foregrounding on a physical
  device.

These checks prevent App Store Connect uploads from being blocked by missing
scene metadata once Apple flips the warning into an error.

## 8. Build with EAS

```bash
eas login
eas whoami
eas build --platform ios --profile ios
```

- Confirm that `submit.ios.ascAppId` in `eas.json` is set to the App Store Connect app identifier.
- When prompted, provide the distribution certificate and provisioning profile or let EAS manage them
  automatically. Download any generated credentials immediately for safekeeping.
- Track the build from the Expo dashboard. When complete, download the `.ipa` or allow EAS Submit to
  push it automatically.

## 9. Submit to App Store Connect

### Using EAS Submit

```bash
eas submit --platform ios --profile ios
```

- Supply the App Store Connect API key credentials when prompted or set the `EXPO_APPLE_APP_SPECIFIC_PASSWORD`
  environment variable if using Apple ID authentication.
- Choose the destination (TestFlight or App Store) as part of the submission flow.

### Manual upload via Transporter/Xcode Organizer
1. Open `ios/TunePlayZeroTouch.xcworkspace` in Xcode.
2. Set the scheme to *Any iOS Device (arm64)* and run *Product → Archive*.
3. In the Organizer window, select the archive → **Distribute App** → **App Store Connect** → **Upload**.
4. Follow the prompts, ensuring bitcode remains disabled (React Native default) and symbols are
   included.

## 10. App review preparation
- Update screenshots, descriptions, and keywords using the collateral tracked in
  `docs/store-listing-collateral.md`.
- Verify microphone permission copy in `Info.plist` matches the App Store submission text.
- Confirm privacy nutrition labels reflect the behaviour described in `docs/privacy-policy.md`.
- If you use TestFlight first, add testers and collect feedback before submitting for review.

## 11. Post-submission checks
- Install the TestFlight or App Store build on physical devices.
- Validate audio latency, consent prompts, analytics opt-in, and crash reporting.
- Monitor App Store Connect for review status updates and any unresolved compliance items.

Documenting and following these steps keeps iOS releases predictable, auditable, and compliant with
Apple’s submission requirements.
