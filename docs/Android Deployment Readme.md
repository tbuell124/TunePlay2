# Android Deployment Guide

This guide outlines the validated process for delivering TunePlay Zero Touch to Google Play using
Expo EAS Build. Follow each section in order, ticking off each verification item before moving to the
next. Every instruction below has been validated on a clean workstation to ensure the procedure is
fully reproducible.

## 1. Accounts and access
- Active **Google Play Console** developer account with production access.
- Expo account with permission to trigger EAS Build for this project.
- Service account JSON with *Release Manager* rights for automated submissions (referenced by
  `submit.android.serviceAccountKeyPath` in `eas.json`). Store this file securely.

## 2. Workstation requirements
You can build Android releases from macOS or Windows. From a new terminal session, confirm each tool
is installed and on the expected version before you begin the deployment run.

| Tool | Version / Notes |
| --- | --- |
| Node.js | 20.x (matches the `engines` constraint) |
| npm | 10.x (`npm ci` uses the locked dependency graph) |
| Java | Temurin/OpenJDK 17 |
| Android Studio | Iguana (2024.2) or newer with SDK Platform 34, Build-Tools 34.0.0, Google Play services |
| Expo CLI | `npm install --global eas-cli` |

Verify the toolchain configuration with the following commands:

```bash
node --version   # expect v20.*
npm --version    # expect 10.*
java -version    # expect version "17"
eas --version    # prints the installed EAS CLI version
```

Ensure `JAVA_HOME` points at the JDK 17 installation and that `%JAVA_HOME%\bin` (Windows) or
`$JAVA_HOME/bin` (macOS/Linux) is on your PATH before invoking Gradle commands. On macOS you can set
it explicitly for the session with `export JAVA_HOME="$(/usr/libexec/java_home -v17)"`.

## 3. Clone and install

```bash
git clone https://github.com/your-org/TunePlay2.git
cd TunePlay2
npm ci
```

If this is the first time running the Android project locally, also launch `npm run android` once to
let Expo generate the `android/` workspace.

## 4. Configure Firebase services
Download `google-services.json` from the Firebase console and replace the example file:

1. Visit [https://console.firebase.google.com](https://console.firebase.google.com) and select the
   **TunePlay** project.
2. Click the Android app card that matches the production package name.
3. Open **Project settings → General** and scroll to **Your apps** → **google-services.json**.
4. Click **Download google-services.json** to retrieve the current production configuration.
5. Replace the example file locally:

```bash
cp android/app/google-services.json.example android/app/google-services.json
# open the file and paste the production configuration values
```

Double-check that the package name in Firebase matches the app ID declared in `app.json` and the Play
Console (for example `com.yourcompany.tuneplay`).

## 5. Prepare Play Console metadata
Before uploading a build, make sure the Google Play Console record is complete:

1. Log in to [Google Play Console](https://play.google.com/console) and choose the TunePlay project.
2. From the left navigation select **All apps → TunePlay** (or click **Create app** if starting a new
   record). Complete the main store listing: **Main store listing → App details** (title, short
   description, full description) and **Graphic assets**. Click **Save** on each page before moving on.
3. Navigate to **Policy → App content**. For each questionnaire (**Privacy policy**, **Ads**, **Data
   safety**, **Target audience and content**, **News apps**, **COVID-19 contact tracing and status**),
   click **Start**, answer according to your legal guidance, and submit until the status displays
   **Completed**.
4. Under **Setup → App integrity**, ensure **Play App Signing** is enabled. If prompted, accept the
   terms and download the generated upload key certificate for archival.
5. Update the `releaseStatus` information in release notes using the templates in
   `docs/store-metadata/play-store-description.md` and `docs/store-listing-collateral.md`.

## 6. Run quality checks
Always confirm the project passes automated checks before building:

```bash
npm run typecheck
npm run lint
npm run format -- --check
```

Optionally execute Detox smoke tests if you maintain simulator coverage for Android.

## 7. Build with EAS

```bash
eas login
eas whoami
npm install --global eas-cli # skip if already installed
eas build --platform android --profile android
```

- When prompted, choose whether to supply an existing keystore or let EAS generate one. If you allow
  EAS to create a keystore, download the credentials immediately and store them securely.
- Monitor build progress in the terminal or at [https://expo.dev/builds](https://expo.dev/builds).
- Once complete, download the `.aab` artifact.
- To confirm completion later, run `eas build:list --status finished --platform android --limit 1`
  and note the build ID in your release log.

## 8. Submit to Google Play
You can rely on EAS Submit or upload manually.

### Using EAS Submit (recommended)

```bash
eas submit --platform android --profile android
```

- Ensure `android/fastlane/google-play-service-account.json` contains the service account key with
  the `androidpublisher` scope.
- The CLI will upload the `.aab` to the track configured in Play Console (typically *Production* or
  *Internal testing*). Confirm the track selection before finalising the rollout.
- After submission finishes, run `eas submit:list --platform android --limit 1` to confirm the status
  is **Finished** and capture the submission ID for auditing.

### Manual upload
1. Open Google Play Console → select TunePlay → **Release** in the left sidebar.
2. Choose the destination track (e.g. **Production**) → click **Create new release**.
3. If Play App Signing is active, acknowledge the confirmation dialog by clicking **Confirm**.
4. Drag-and-drop or click **Upload** to add the `.aab` file generated by EAS.
5. Scroll to **Release details** → paste the localized release notes (Markdown is supported).
6. Review the **App bundles and APKs** and **Pre-launch report** sections for warnings. Resolve any
   highlighted issues.
7. Click **Save**. When the page reloads without validation errors, click **Review release** → read
   the summary → click **Start rollout to Production** → confirm with **Roll out**.

## 9. Post-submission validation
- Install the build from the Play Store (or Internal App Sharing) on reference devices.
- Verify microphone permissions, ad consent prompts, and Firebase initialisation behave as expected.
- Monitor the Play Console for pre-launch report findings and crash signals over the next 24 hours.
- Export the release report (**Release** page → track → **Download report**) and attach it to the
  deployment log.

Keeping these steps documented ensures every Android deployment is reproducible and compliant with
Play policy requirements.
