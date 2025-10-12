# iOS Deployment Guide

The following runbook walks you through submitting TunePlay Zero Touch to the App Store starting from
an empty macOS machine. Every step has been tested from a clean clone using Expo EAS. Work through
the sections sequentially and check off each verification item before proceeding.

> **Reminder:** Treat each release as an auditable event. Capture terminal transcripts, screenshots of
> App Store Connect pages, and archive logs in your deployment record.

---

## App architecture quick reference

Use this snapshot of the repo to orient yourself before building archives:

- **React Native UI** in `src/` handles the splash (`StartupFlow`) and the zero-touch tuner
  (`TunerScreen`). Microphone permission gating flows through `useMicrophonePermission`.
- **Native audio stack** lives in `ios/TunePlayAudio`. `TunePlayAudioEngine.mm` wires
  `AVAudioEngine` into the shared C++ `PitchEngine` from `app/audio/engine`, while
  `TunePlayAudioSession.swift` configures `AVAudioSession` for low-latency capture.
- **Scene lifecycle** is managed by `SceneDelegate.swift` and a custom `AppDelegate` that selects
  between Metro and packaged bundles. Archives must include `main.jsbundle` so the packaged fallback
  works when Metro is unavailable.
- **Privacy disclosures** are defined in `ios/TunePlayZeroTouch/Info.plist` and
  `ios/TunePlayZeroTouch/PrivacyInfo.xcprivacy`. Keep both files in sync with your App Store Connect
  answers.

Keeping these pieces in mind will help you debug any build that behaves differently from development
runs.

---

## 1. Accounts, certificates, and access

- ✅ Active Apple Developer Program membership (Individual or Company).
- ✅ App Store Connect access with permission to manage apps, certificates, identifiers, and profiles.
- ✅ App Store Connect API key (`.p8`), key ID, and issuer ID if automating with EAS Submit. Store these
  securely.
- ✅ Access to the Firebase project that serves production analytics.

**Troubleshooting:** If you cannot see certificates or apps, have an Admin grant you the **Account
Holder** or **Admin** role via **Users and Access**.

---

## 2. Prepare macOS from scratch

Run these commands from **Terminal** on macOS 13 Ventura or newer. Use a clean shell session so cached
paths don’t interfere with the toolchain.

| Tool | Version / Notes |
| --- | --- |
| macOS | 13 Ventura or later |
| Xcode | 16.x from the Mac App Store |
| Command-line tools | `xcode-select --install` |
| Homebrew | Optional but recommended for utilities |
| Node.js | 20.x with npm 10.x |
| CocoaPods | 1.15+ (`brew install cocoapods`) |
| Expo CLI | `npm install --global eas-cli` |

Once installed, validate the versions:

```bash
sw_vers             # confirm macOS 13+
xcodebuild -version # confirm Xcode 16.x
xcode-select -p     # points to /Applications/Xcode.app/Contents/Developer
git --version
node --version      # expect v20.*
npm --version       # expect 10.*
pod --version       # CocoaPods 1.15+
eas --version
```

Then accept Xcode license prompts and verify simulators can launch:

```bash
sudo xcodebuild -license accept
xcrun simctl list devices | head
```

**Troubleshooting:**
- `pod` missing? Reinstall with `brew reinstall cocoapods` and run `pod repo update`.
- `xcodebuild` complains about missing tools? Run `sudo xcode-select --switch /Applications/Xcode.app`.

---

## 3. Clone and bootstrap the project

```bash
git clone https://github.com/your-org/TunePlay2.git
cd TunePlay2
npm ci
npm run ios:bootstrap
```

`npm run ios:bootstrap` now shells into `ios/` and runs `pod install`. The React Native CLI removed
the legacy `--installPods` flag, so we install pods explicitly. If you need to reset the workspace
entirely (say, after removing derived data), run:

```bash
rm -rf ios/Pods ios/Podfile.lock ios/build ios/TunePlayZeroTouch.xcworkspace
npm run ios:bootstrap
```

After pods install successfully you have two supported launch flows:

- **Bare React Native flow (manual Metro control):**

  ```bash
  npm run start                       # starts Metro (leave running)
  npx react-native run-ios --no-packager
  ```

  If you prefer Metro to auto-start, omit `--no-packager` and let the CLI manage Metro for you.

- **Expo Dev Client flow (recommended for Expo/EAS builds):**

  ```bash
  npx expo run:ios --device   # first time to generate the native dev client
  npx expo start --dev-client # subsequent iterations
  ```

During dependency installation npm may print deprecation warnings originating from transitive Expo
and React Native packages. These are expected and safe to ignore unless they cause the install to
abort.

**Troubleshooting:**
- If `pod install` fails with `permission denied`, ensure your repo is not under `/Applications` or a
  restricted directory. Move it to `~/Projects` and retry.
- CocoaPods stuck resolving specs? Run `pod repo update` then rerun the bootstrap script.

---

## 4. Configure Firebase

Replace the example configuration with production credentials:

1. Visit [https://console.firebase.google.com](https://console.firebase.google.com) → **TunePlay**.
2. Select the iOS app tile matching the production bundle identifier (for example
   `com.yourcompany.tuneplay`).
3. Click the gear icon → **Project settings** → **General**.
4. Download `GoogleService-Info.plist`.
5. Replace the example file locally:

   ```bash
   cp ios/Firebase/GoogleService-Info.plist.example ios/Firebase/GoogleService-Info.plist
   # open ios/Firebase/GoogleService-Info.plist and paste the production payload
   ```

**Troubleshooting:** If the app crashes immediately after launch with Firebase errors, confirm the
bundle identifier in the plist matches the archive’s bundle ID.

After Firebase is configured, open `ios/TunePlayZeroTouch/PrivacyInfo.xcprivacy` and review the
accessed API declarations. Update the reasons if your release includes new SDKs or data collection so
App Store Connect's privacy questionnaires remain accurate.

---

## 5. Register identifiers and provisioning profiles

1. Visit [https://developer.apple.com/account](https://developer.apple.com/account) → **Certificates, IDs & Profiles**.
2. Under **Identifiers**, click **+ → App ID** and register the bundle identifier (e.g.
   `com.yourcompany.tuneplay`). Enable required capabilities (Microphone, Background audio if used).
3. Under **Certificates**, create an **App Store and Ad Hoc** distribution certificate. Generate the
   CSR in Keychain Access (`Certificate Assistant → Request a Certificate From a Certificate
   Authority…`), upload it, download the certificate, and double-click to install.
4. Under **Profiles**, create an **App Store** profile bound to the App ID and distribution certificate.
   Download the `.mobileprovision` file and open it to install.

**Troubleshooting:**
- Xcode reporting `No profiles found`? Delete `~/Library/MobileDevice/Provisioning Profiles/*` and
  re-download from the developer portal.
- Certificate already exists? Reuse it—multiple machines can export and import the same certificate +
  private key via Keychain Access.

---

## 6. Configure App Store Connect

1. Sign in to [App Store Connect](https://appstoreconnect.apple.com) → **My Apps** → **+ → New App** if the record does not yet
   exist.
2. Choose platform **iOS**, set the app name, primary language, bundle ID, SKU, and access level.
3. Complete metadata sections (**App Information**, **Pricing and Availability**, **App Privacy**,
   **Privacy Policy URL**, **Content Rights**) using canonical text from `docs/store-metadata/` and
   `docs/privacy-policy.md`.
4. Upload up-to-date screenshots and promotional text. Save after each section.

**Troubleshooting:** If **Submit for Review** is disabled, verify all mandatory metadata (age rating,
privacy, screenshots) is filled in for every locale.

---

## 7. Pre-build verification

Run the standard health checks:

```bash
npm run typecheck
npm run lint
npm run format -- --check
```

Audit `app.json` and privacy copy before building:

- Increment `expo.version` and `expo.ios.buildNumber`.
- Replace placeholder AdMob IDs under `expo.extra.ads.iosAppId` and
  `expo.ios.infoPlist.GADApplicationIdentifier`.
- Confirm `NSMicrophoneUsageDescription` and related localization strings match the disclosures in
  App Store Connect.

Then open the project in Xcode to ensure it builds locally:

```bash
open ios/TunePlayZeroTouch.xcworkspace
```

From Xcode: select the **Any iOS Device (arm64)** scheme and run **Product → Build**.

When archiving locally, confirm the **Bundle React Native code and images** build phase generates
`main.jsbundle`. The custom `AppDelegate` falls back to this asset when Metro is unavailable; missing
bundles will cause production launches to stall on a blank screen.

**Scene lifecycle sanity check (iOS 13+)**

- Confirm `UISceneDelegateClassName` exists in `ios/TunePlayZeroTouch/Info.plist` under
  `UIApplicationSceneManifest`.
- In `AppDelegate.swift`, ensure `application(_:configurationForConnecting:options:)` returns a
  configuration whose delegate is `SceneDelegate.self`.
- Launch on a device, background, then foreground to confirm the app continues receiving audio.

**Troubleshooting:**
- Build fails with `Command PhaseScriptExecution failed with a nonzero exit code`: run `cd ios && pod
  install --repo-update` then clean the build folder (`Shift+Cmd+K`).
- Undefined symbols for architecture? Ensure you opened the `.xcworkspace`, not the `.xcodeproj`.

---

## 8. Build with Expo EAS

```bash
eas login
eas whoami
eas build --platform ios --profile ios
```

- Verify `submit.ios.ascAppId` in `eas.json` matches the App Store Connect App ID.
- When EAS requests credentials, allow it to manage automatically or upload the existing certificate
  and provisioning profile. Always download copies of any credentials generated by Expo.
- Track progress from [https://expo.dev/builds](https://expo.dev/builds) and note the build ID.

**Troubleshooting:**
- `fastlane pilot` errors about two-factor auth? Use an App Store Connect API key or set
  `EXPO_APPLE_APP_SPECIFIC_PASSWORD` in your environment.
- Build fails because of caching? Retry with `eas build --platform ios --profile ios --clear-cache`.
- Need to inspect logs? Run `eas build:inspect --id <BUILD_ID> --output download`.

---

## 9. Submit to App Store Connect

### Using EAS Submit (preferred)

```bash
eas submit --platform ios --profile ios
```

Prerequisites:

- Configure environment variables (`EXPO_APPLE_APP_SPECIFIC_PASSWORD` or App Store Connect API key).
- Ensure the `ascAppId` matches the App Store Connect record.

Check status after submission:

```bash
eas submit:list --platform ios --limit 1
```

### Manual upload via Transporter or Xcode Organizer

1. Open Xcode Organizer (**Window → Organizer → Archives**).
2. Select the latest archive → click **Distribute App** → **App Store Connect** → **Upload**.
3. Leave bitcode disabled; ensure **Include app symbols** is enabled.
4. Proceed through the wizard and watch for validation warnings. Resolve any issues before uploading.
5. Alternatively, drag the `.ipa` into **Transporter** and click **Deliver**.

**Troubleshooting:**
- Upload fails with `ITMS-90161: Invalid Provisioning Profile`: regenerate the App Store profile and
  rebuild. Ensure the archive uses the distribution provisioning profile.
- `ERROR ITMS-90034: Missing or invalid signature`: open the archive in Organizer → **Reveal in Finder**
  → open the `.xcarchive` → inspect `DistributionSummary.plist` to verify the signing identity.

---

## 10. App review preparation

- Update localized screenshots, keywords, and promotional text in App Store Connect.
- Verify `NSMicrophoneUsageDescription` in `ios/TunePlayZeroTouch/Info.plist` matches the review
  wording.
- Double-check privacy questionnaires and data collection disclosures for accuracy.
- If running a TestFlight beta, add testers and collect feedback before submitting for review.

---

## 11. Post-submission validation

- Install the TestFlight or production build on physical devices and validate audio latency, tuning
  accuracy, analytics, crash reporting, haptics, and the particle lock celebration. These behaviours
  exercise the native `TunePlayAudio` module that ships with the archive.
- Monitor App Store Connect → **Activity → App Store Versions** for processing status, crashes, or
  rejection messages.
- Export the submission log from Organizer (**View Logs → Export**) and attach it to the release notes.

---

## 12. Troubleshooting & debugging guide

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `eas build` fails with `xcodebuild exited with code 65` | Missing provisioning profile or expired certificate | Re-download the distribution certificate & profile, run `eas credentials -p ios`, and rerun with `--clear-cache`. |
| Archive builds locally but EAS fails | Divergent CocoaPods state | Delete `ios/Pods`, rerun `npm run ios:bootstrap`, and rebuild. |
| App rejected for missing privacy usage description | `Info.plist` missing usage string | Update `Info.plist`, increment build number, rebuild, and resubmit. |
| Transporter upload stalls | Network or CDN issue | Retry using a wired connection or switch to Xcode Organizer upload. |
| TestFlight build stuck in `Processing` | Missing compliance forms | Fill out **Export Compliance** and **Content Rights** in App Store Connect, then contact Apple if processing exceeds 24 hours. |
| Audio engine silent only in TestFlight/production | `main.jsbundle` missing or `AVAudioSession` not configured | Confirm the bundle phase ran, ensure microphone permission is granted, and review device logs for `TunePlayAudio` errors. |

Additional debugging tips:

- Clear Derived Data (`rm -rf ~/Library/Developer/Xcode/DerivedData/*`) if Xcode behaves strangely.
- Use `xcrun notarytool history --apple-id <ID> --team-id <TEAM> --password <PASSWORD>` to confirm notarization status when using manual uploads.
- For runtime crashes, capture device logs via **Console.app** or `idevicesyslog` and correlate with the build number deployed.

Record all incidents, their root cause, and remediation steps in the deployment log to continually
improve release resilience.
