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

From Terminal, validate the toolchain versions before continuing:

```bash
sw_vers             # confirm macOS 13+
xcodebuild -version # confirm Xcode 16.x
git --version       # confirm Git is installed
node --version      # expect v20.*
npm --version       # expect 10.*
pod --version       # CocoaPods 1.15+
eas --version       # prints the installed EAS CLI version
```

## 3. Project checkout and bootstrap

```bash
git clone https://github.com/your-org/TunePlay2.git
cd TunePlay2
npm ci
npm run ios:bootstrap
```

`npm run ios:bootstrap` creates the `ios/` workspace and installs pods. The script is idempotent—run it
after pulling upstream changes that affect native dependencies. For manual updates, execute `cd ios &&
pod install`.

## 4. Configure Firebase
Download `GoogleService-Info.plist` from your Firebase project and replace the example file:

1. Visit [https://console.firebase.google.com](https://console.firebase.google.com) and open the
   **TunePlay** project.
2. Select the iOS app tile whose bundle identifier matches production.
3. Click the gear icon → **Project settings** → **General** tab.
4. Scroll to the iOS app configuration and press **Download GoogleService-Info.plist**.
5. Replace the example file locally:

```bash
cp ios/Firebase/GoogleService-Info.plist.example ios/Firebase/GoogleService-Info.plist
# paste production values into GoogleService-Info.plist
```

Ensure the bundle identifier configured in Firebase matches the identifier you register in Apple
Developer Center and App Store Connect.

## 5. Register identifiers and profiles
1. Browse to [https://developer.apple.com/account](https://developer.apple.com/account) → **Certificates, IDs & Profiles** → **Identifiers** → **+** → **App ID**. Enter the
   bundle ID (e.g. `com.yourcompany.tuneplay`), check **Associated Domains**/**Background modes** as
   needed, and enable the *Microphone* capability. Click **Continue → Register**.
2. Still under **Certificates, IDs & Profiles**, open **Certificates** → **+** → select **App Store and
   Ad Hoc** → follow the wizard. Generate the Certificate Signing Request from Keychain Access via
   *Keychain Access → Certificate Assistant → Request a Certificate From a Certificate Authority…*.
   Upload the CSR, download the certificate, and double-click it to import into the login keychain.
3. Open **Profiles** → **+** → choose **App Store** → select the App ID and the distribution
   certificate created above. Add the devices list (optional for App Store), name the profile, click
   **Generate**, download it, then double-click the `.mobileprovision` file so Xcode installs it.

## 6. App Store Connect setup
1. Sign in to [App Store Connect](https://appstoreconnect.apple.com) → **My Apps** → **+** → **New App**.
2. Select platform **iOS**, enter the app name exactly as it should appear on the store, choose the
   primary language, select the registered bundle ID, enter a SKU (e.g. `tuneplay-ios-prod`), and set
   user access to **Full Access**. Click **Create**.
3. Complete the metadata tabs from left to right: **App Information**, **Pricing and Availability**,
   **App Privacy**, **Privacy Policy URL**, and **Content Rights**. Use the canonical wording stored in
   `docs/store-metadata/` and `docs/privacy-policy.md`. Click **Save** after each screen before leaving
   the page.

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
- After the build finishes, record the build ID using `eas build:list --status finished --platform ios
  --limit 1`.

## 9. Submit to App Store Connect

### Using EAS Submit

```bash
eas submit --platform ios --profile ios
```

- Supply the App Store Connect API key credentials when prompted or set the `EXPO_APPLE_APP_SPECIFIC_PASSWORD`
  environment variable if using Apple ID authentication.
- Choose the destination (TestFlight or App Store) as part of the submission flow.
- Confirm the submission status transitions to **Finished** with
  `eas submit:list --platform ios --limit 1` before notifying stakeholders.

### Manual upload via Transporter/Xcode Organizer
1. Open `ios/TunePlayZeroTouch.xcworkspace` in Xcode.
2. Set the scheme selector (toolbar next to the Run/Stop buttons) to *Any iOS Device (arm64)*.
3. Choose *Product → Archive*. Wait for the archive to appear in the Organizer window.
4. In Organizer, highlight the newest archive → click **Distribute App** → choose **App Store Connect** →
   **Upload** → **Next**.
5. Leave bitcode disabled (React Native default) and ensure **Include app symbols for your application**
   and **Upload your app's bitcode** remain unchecked. Click **Next** until you reach **Upload** and
   confirm.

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
- Export the submission log from Xcode Organizer (**Window → Organizer → Archives → Select archive →
  View Logs → Export**) and store it with the deployment notes.

Documenting and following these steps keeps iOS releases predictable, auditable, and compliant with
Apple’s submission requirements.
