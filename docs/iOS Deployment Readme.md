# TunePlay iOS Deployment Playbook

This guide explains how to take the TunePlay Zero Touch tuner from a clean macOS workstation to a production-ready build in App Store Connect. Follow the sections in order; each one includes the exact commands we use internally plus sanity checks and troubleshooting notes.

> **Release hygiene reminder:** Record terminal transcripts, Xcode logs, and App Store Connect screenshots for every build you submit. Treat each release as an auditable event.

---

## 1. Know the project layout

Before touching Xcode, orient yourself in the repo. These touchpoints come up in every release:

- **React Native UI (`src/foundation/BasicApp.tsx`)** renders the simplified flow: a splash screen, a simulated microphone permission prompt, and the placeholder tuner surface. The component owns its own permission state so it can run without the legacy hooks.
- **Native audio stack (`ios/TunePlayAudio/` + `app/audio/`)** now exposes a trimmed `PitchEngine` placeholder. The bindings still compile for when we reattach the real DSP pipeline, but the implementation simply tracks configuration while the React Native shell feeds simulated tuner data.
- **Lifecycle glue (`ios/TunePlayZeroTouch`)**: `AppDelegate.swift` selects between Metro and the packaged bundle, while `SceneDelegate.swift` keeps audio alive through foreground/background transitions.
- **Privacy declarations** live in `ios/TunePlayZeroTouch/Info.plist` and `ios/TunePlayZeroTouch/PrivacyInfo.xcprivacy`. Keep the wording aligned with what you file in App Store Connect.

Having these paths in mind makes it easier to debug deviations between development and archived builds.

---

## 2. Accounts and access checklist

Make sure the following are in place before you start:

- ✅ Active Apple Developer Program membership (Individual or Company).
- ✅ App Store Connect role with certificate/profile management rights.
- ✅ App Store Connect API key (`.p8`), key ID, and issuer ID if you plan to automate submission with EAS or Fastlane.
- ✅ Access to the production Firebase project for analytics/crash reporting.

### Enroll in the Apple Developer Program

1. Visit [https://developer.apple.com/programs/enroll/](https://developer.apple.com/programs/enroll/) and sign in with the Apple ID you want to dedicate to releases.
2. Choose **Individual** (single developer) or **Company/Organization** (shared team) enrollment. Organizations require a D‑U‑N‑S number—request one ahead of time if you do not already have it.
3. Complete the identity verification and purchase the annual membership. Apple will confirm enrollment via email; expect processing to take a few hours for Individuals and up to a few days for Organizations.
4. After approval, log back into [https://developer.apple.com/account](https://developer.apple.com/account) to confirm you see **Certificates, IDs & Profiles** in the sidebar.

### Grant the correct App Store Connect roles

1. In [App Store Connect → Users and Access](https://appstoreconnect.apple.com/access/users), invite collaborators with the **Admin** role if they need to create certificates and profiles.
2. Enable **Access to Certificates, Identifiers & Profiles** so they can generate signing assets without involving the Account Holder.
3. Encourage every collaborator to enable two-factor authentication on their Apple ID before attempting to access App Store Connect.

_Troubleshooting:_ If you cannot see certificates or apps, have an Admin assign you the **Account Holder** or **Admin** role inside **Users and Access**.

---

## 3. Prepare macOS from scratch

Use macOS Ventura (13) or newer. Run these commands in **Terminal**:

| Tool               | Version / Notes                  |
| ------------------ | -------------------------------- |
| macOS              | 13 Ventura or later              |
| Xcode              | 16.x from the Mac App Store      |
| Command line tools | `xcode-select --install`         |
| Homebrew           | Optional but recommended         |
| Node.js            | 20.x (ships with npm 10.x)       |
| CocoaPods          | 1.15+ (`brew install cocoapods`) |
| Expo CLI           | `npm install --global eas-cli`   |

Validate the installs:

```bash
sw_vers
xcodebuild -version
xcode-select -p
git --version
node --version
npm --version
pod --version
eas --version
```

Then accept Xcode’s license and verify simulators exist:

```bash
sudo xcodebuild -license accept
xcrun simctl list devices | head
```

_Troubleshooting:_

- `pod` missing? `brew reinstall cocoapods && pod repo update`
- `xcodebuild` pointing at the wrong developer dir? `sudo xcode-select --switch /Applications/Xcode.app`

---

## 4. Clone and bootstrap the project

```bash
git clone https://github.com/your-org/TunePlay2.git
cd TunePlay2
npm ci
npm run ios:bootstrap
```

> **Bootstrap replaces `--installPods`:** The legacy `react-native run-ios --installPods` flag was
> removed in React Native 0.71. Our `npm run ios:bootstrap` script performs the supported CocoaPods
> install directly, so you never need to pass `--installPods` again.

### Why `npm run ios:bootstrap` fails with `--installPods`

React Native CLI **removed** the legacy `--installPods` flag in v0.71. Older instructions still floating around the internet suggest running:

```bash
react-native run-ios --installPods
```

That command now throws `error: unknown option '--installPods'`, which is exactly the failure you saw. Our `ios:bootstrap` script simply does the supported thing—change into the `ios/` directory and run `pod install` directly—so that we never rely on the deprecated flag.

If you ever need to reset CocoaPods from scratch (for example, after deleting Derived Data), do this:

```bash
rm -rf ios/Pods ios/Podfile.lock ios/build ios/TunePlayZeroTouch.xcworkspace
npm run ios:bootstrap
```

To go even further—clearing DerivedData, reinstalling pods, and refreshing `node_modules`—run the
full cache reset script:

```bash
npm run ios:reset
# wraps scripts/reset-ios-build.sh
```

The script mirrors the manual steps we take when Xcode or clang starts crashing, so favour it over
ad-hoc deletions.

### Verify required environment variables

Before launching Xcode, confirm that the environment variables consumed by the native build pipeline
are present. The minimal set is surfaced via the helper script below:

```bash
source ios/.xcode.env
env | grep -E '^(NODE_ENV|EXPO_PUBLIC_|RCT_|CONFIG_CMD)'
```

If `CONFIG_CMD` or any `EXPO_PUBLIC_*` keys are missing, re-run `npm ci` to restore the `.xcode.env`
file and Metro configuration hook.

### Launch options after bootstrapping

You now have two supported ways to run the app locally:

1. **Bare React Native flow (manual Metro control)**

   ```bash
   npm run start                        # keeps Metro running in a separate terminal
   npx react-native run-ios --no-packager
   ```

   Omit `--no-packager` if you want the CLI to start Metro for you.

2. **Expo dev client flow (recommended for EAS parity)**
   ```bash
   npx expo run:ios --device            # first time, builds the native dev client
   npx expo start --dev-client          # subsequent iterations
   ```

When debugging on a physical device, Metro must listen on an interface the device can reach. Start
Metro bound to your LAN IP and optionally override the port:

```bash
MY_IP=$(ipconfig getifaddr en0)         # adjust for your active interface
npm run start -- --host "$MY_IP" --port 8082
```

Then point the dev client at the host and port:

- Expo dev client → press **s** for tunnel, or scan the QR code with your LAN IP.
- Bare React Native → edit **Settings → Developer Menu → Configure Bundler** on device and set the
  host to `MY_IP:8082`.

_Troubleshooting:_

- `pod install` permission denied → move the repo somewhere writable like `~/Projects`
- Specs stuck resolving → `pod repo update` then rerun `npm run ios:bootstrap`

---

## 5. Configure Firebase

1. Open [https://console.firebase.google.com](https://console.firebase.google.com) → **TunePlay**.
2. Choose the iOS app that matches the production bundle identifier (`com.yourcompany.tuneplay`).
3. Download `GoogleService-Info.plist`.
4. Replace the placeholder file:
   ```bash
   cp ios/Firebase/GoogleService-Info.plist.example ios/Firebase/GoogleService-Info.plist
   # edit ios/Firebase/GoogleService-Info.plist with the downloaded payload
   ```
5. Review `ios/TunePlayZeroTouch/PrivacyInfo.xcprivacy` for accurate API usage disclosures.

_Troubleshooting:_ Crash on launch with Firebase errors? Confirm the bundle ID in `GoogleService-Info.plist` matches the archive’s bundle identifier.

---

## 6. Register bundle identifiers, certificates, and provisioning profiles

Follow these steps every time we stand up a new environment (production, staging, internal testing):

1. Navigate to [https://developer.apple.com/account/resources/identifiers/add/bundleId](https://developer.apple.com/account/resources/identifiers/add/bundleId) and create an **App ID** of type **App**.
   - Use the reverse-DNS convention for the **Bundle ID** (for example `com.tuneplay.zero-touch`).
   - Enable the capabilities we rely on today: **App Sandbox**, **Microphone**, and **Background Modes → Audio, AirPlay, and Picture in Picture** so the tuner can keep the audio graph alive off-screen.
   - Avoid wildcard bundle IDs—the automated tooling and TestFlight distribution require an explicit identifier.
2. Open **Certificates → All Certificates → +** and create an **App Store and Ad Hoc** distribution certificate.
   - Generate the Certificate Signing Request (CSR) with **Keychain Access → Certificate Assistant → Request a Certificate From a Certificate Authority...**.
   - Download the resulting `.cer` file, double-click it, and verify the private key appears under **My Certificates**. Export a `.p12` backup to store in the team password manager.
3. Under **Profiles → +**, create two provisioning profiles tied to the bundle identifier:
   - **App Store** profile for TestFlight and production uploads.
   - **Ad Hoc** profile for emergency sideloading or QA validation without TestFlight.
   Download each `.mobileprovision` file and install it by double-clicking or copying it into `~/Library/MobileDevice/Provisioning Profiles/`.
4. Record the profile UUIDs and expiration dates in the internal release tracker so we know when to rotate them.

_Troubleshooting:_

- Xcode says _No profiles found_ → delete `~/Library/MobileDevice/Provisioning Profiles/*` and re-download the latest profile from the developer portal.
- Need the certificate on another machine? Export it with the private key from Keychain Access, store it in an encrypted vault, and import it on the new Mac before building.

---

## 7. Configure App Store Connect

1. Sign in to [App Store Connect](https://appstoreconnect.apple.com) → **My Apps**.
2. Create the app record if it doesn’t exist yet (platform **iOS**, choose bundle ID, SKU, access level).
3. Fill in metadata (**App Information**, **Pricing and Availability**, **App Privacy**, **Content Rights**).
4. Upload updated screenshots and promo text based on `docs/store-metadata/` and `docs/privacy-policy.md`.

_Troubleshooting:_ **Submit for Review** disabled? Ensure the privacy questionnaire, age rating, pricing, and screenshots are complete for every locale.

---

## 8. Pre-build verification

Run the standard checks from the repo root:

```bash
npm run typecheck
npm run lint
npm run format -- --check
```

Update metadata before building:

- Increment `expo.version` and `expo.ios.buildNumber` in `app.json`.
- Ensure `expo.ios.bundleIdentifier` matches the explicit App ID you registered in the developer portal.
- Replace placeholder AdMob IDs (`expo.extra.ads.iosAppId` and `expo.ios.infoPlist.GADApplicationIdentifier`).
- Draft the release notes in `CHANGELOG.md` so reviewers and stakeholders can track what changed.
- Confirm `NSMicrophoneUsageDescription` text matches what you provided in App Store Connect.

Open the workspace in Xcode and perform a clean build:

```bash
open ios/TunePlayZeroTouch.xcworkspace
```

Inside Xcode select **Any iOS Device (arm64)** → **Product → Build**.

Check that the **Bundle React Native code and images** build phase produced `main.jsbundle`. The `AppDelegate` falls back to this file whenever Metro isn’t available; missing bundles leave the production app on a blank screen.

**Scene lifecycle sanity check (iOS 13+):**

- `UISceneDelegateClassName` must exist under `UIApplicationSceneManifest` in `Info.plist`.
- `AppDelegate.application(_:configurationForConnecting:options:)` should return `SceneDelegate.self`.
- On-device smoke test: launch, background, foreground, and verify audio capture continues.

_Troubleshooting:_

- `Command PhaseScriptExecution failed` → `cd ios && pod install --repo-update`, then **Shift+Cmd+K** to clean.
- Undefined symbols → make sure you opened the `.xcworkspace`, not `.xcodeproj`.

---

## 9. Build with Expo EAS

```bash
eas login
eas whoami
eas build --platform ios --profile ios
```

- Confirm `submit.ios.ascAppId` in `eas.json` points at the App Store Connect App ID.
- When prompted for credentials, either let Expo manage them or upload the existing certificate + profile. Always download backups of anything Expo creates.
- Track progress at [https://expo.dev/builds](https://expo.dev/builds) and record the build ID in the release log.

_Troubleshooting:_

- Two-factor issues with `fastlane pilot` → use an App Store Connect API key or set `EXPO_APPLE_APP_SPECIFIC_PASSWORD`.
- Suspect cache corruption → `eas build --platform ios --profile ios --clear-cache`.
- Need verbose logs → `eas build:inspect --id <BUILD_ID> --output download`.

---

## 10. Automate native archives with Fastlane (optional)

The repo now includes a starter Fastlane configuration at `ios/fastlane/`. Use it when you need a native archive outside of the Expo pipeline or want to script TestFlight uploads.

### Prerequisites

```bash
cd ios
bundle install                      # installs fastlane from ios/Gemfile
cp fastlane/.env.example fastlane/.env  # create per-user secrets (file stays untracked)
```

Populate the following environment variables in `ios/fastlane/.env` or your shell profile:

| Variable | Purpose |
| -------- | ------- |
| `TUNEPLAY_IOS_BUNDLE_ID` | Matches the bundle identifier you registered in the developer portal. |
| `TUNEPLAY_DEVELOPER_TEAM_ID` | 10-character Developer Team ID from Certificates, IDs & Profiles. |
| `TUNEPLAY_APP_STORE_TEAM_ID` | Optional: App Store Connect Team ID if it differs from the developer team ID. |
| `TUNEPLAY_APPLE_ID` | Apple ID email used for notarization and build uploads. |
| `TUNEPLAY_ASC_KEY_ID` | Key ID of the App Store Connect API key. |
| `TUNEPLAY_ASC_ISSUER_ID` | Issuer ID of the App Store Connect API key. |
| `TUNEPLAY_ASC_KEY_PATH` | Absolute path to the `.p8` key (outside version control). |
| `TUNEPLAY_TESTFLIGHT_CHANGELOG` | Optional: default release notes pushed to TestFlight. |
| `TUNEPLAY_IOS_PROFILE_PATH` | Optional: path to a `.mobileprovision` if you require manual signing. |

### Supported lanes

- `bundle exec fastlane ios validate_signing` → confirms the workspace, bundle identifier, and provisioning profile are in place.
- `bundle exec fastlane ios build` → produces a signed `.ipa` in `ios/build/ios/` for manual distribution.
- `bundle exec fastlane ios beta` → builds and uploads to TestFlight using the API key credentials.

Fastlane uses the same scheme and workspace as Xcode (`TunePlayZeroTouch`). Reference the [official Fastlane iOS setup guide](https://docs.fastlane.tools/getting-started/ios/setup/) for background on the commands and environment variables above.

---

## 11. Submit to App Store Connect

### Preferred: EAS Submit

```bash
eas submit --platform ios --profile ios
```

Prerequisites:

- Environment variables for either an App Store Connect API key or an app-specific password.
- Matching `ascAppId` between `eas.json` and App Store Connect.

Check submission status:

```bash
eas submit:list --platform ios --limit 1
```

### Manual upload via Xcode Organizer or Transporter

1. Open **Xcode → Window → Organizer → Archives**.
2. Select the latest archive → **Distribute App → App Store Connect → Upload**.
3. Keep bitcode disabled; ensure **Include app symbols** is enabled.
4. Complete the wizard and resolve any validation warnings.
5. Alternatively, drag the `.ipa` into **Transporter** and click **Deliver**.

_Troubleshooting:_

- `ITMS-90161: Invalid Provisioning Profile` → regenerate the App Store profile and rebuild.
- `ITMS-90034: Missing or invalid signature` → open the `.xcarchive`, inspect `DistributionSummary.plist`, and confirm the signing identity.

---

## 12. App review preparation

- Refresh localized screenshots, keywords, and promotional copy in App Store Connect.
- Double-check `NSMicrophoneUsageDescription` in `Info.plist` matches the review text.
- Review privacy questionnaires and data collection disclosures.
- If using TestFlight, add testers and capture feedback before hitting **Submit for Review**.

---

## 13. Post-submission validation

- Install the TestFlight or production build on physical hardware. Walk through the splash, simulated microphone permission prompt, and the cycling sample-note tuner to confirm the new foundation renders correctly without Metro.
- If you re-enable the native audio engine, extend validation with the latency and accuracy checks documented in `docs/audio.md` and capture analytics/crash reporting smoke tests at the same time.
- Monitor **App Store Connect → Activity → App Store Versions** for processing status, crashes, or rejection notes.
- Export the submission log from Organizer (**View Logs → Export**) and attach it to your release documentation.

---

## 14. Troubleshooting matrix

| Symptom                                   | Likely cause                           | Fix                                                                                               |
| ----------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `eas build` exits 65                      | Expired provisioning profile           | Re-download the distribution profile, run `eas credentials -p ios`, rebuild with `--clear-cache`. |
| Local archive succeeds but EAS fails      | Divergent CocoaPods state              | Delete `ios/Pods`, rerun `npm run ios:bootstrap`, rebuild.                                        |
| App rejected for missing privacy string   | `Info.plist` missing usage description | Update `Info.plist`, bump build number, rebuild, resubmit.                                        |
| Transporter upload stalls                 | Network/CDN hiccup                     | Retry on wired network or upload from Xcode Organizer.                                            |
| TestFlight build stuck in Processing      | Export compliance incomplete           | Finish **Export Compliance** + **Content Rights** in App Store Connect; contact Apple if >24h.    |
| Production build launches to blank screen | `main.jsbundle` missing                | Verify the bundle phase runs during archive and that Metro wasn’t required at runtime.            |

Additional tips:

- Clear Derived Data (`rm -rf ~/Library/Developer/Xcode/DerivedData/*`) if Xcode misbehaves.
- Use `xcrun notarytool history --apple-id <ID> --team-id <TEAM> --password <PASSWORD>` to confirm notarization when manually uploading.
- Capture device logs via **Console.app** or `idevicesyslog` to diagnose runtime crashes. Correlate every issue with the deployed build number.

Document every incident, root cause, and remediation step so each release becomes easier than the last.
