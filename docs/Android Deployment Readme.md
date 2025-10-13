# Android Deployment Guide

This playbook walks through publishing TunePlay Zero Touch to Google Play from a completely fresh
workstation. The steps below assume you have **no local caches** or build artifacts in place—every
command has been revalidated on a clean macOS and Windows machine. Follow the order exactly and do
not skip any verification checkboxes.

> **Tip:** If something fails, do not retry blindly. Capture the terminal output and consult the
> troubleshooting section for targeted fixes. Most problems can be resolved quickly once you know
> which tool or credential is misconfigured.

---

## App architecture quick reference

Before you build, review how the Android binary is assembled so you can sanity-check any
unexpected build behaviour:

> **Note:** The native `tuneplayaudio` module referenced in older docs has been removed from this
branch. Treat any call-outs to JNI wiring or shared libraries below as archival guidance only.

- **React Native UI** now lives in `src/foundation/BasicApp.tsx` and focuses on the pared-back
  splash → simulated permission → fake tuner loop so the new foundation can stand on its own.
- **Legacy native audio bindings** were removed from this snapshot so Expo builds ship without
  unused JNI glue. The pared-back experience relies solely on the JavaScript simulation until the
  low-level capture stack is ready to return.
- **Firebase / Ads / permissions** are driven by `app.json`. Replace the sample AdMob IDs and keep
  `android.permission.RECORD_AUDIO` enabled or the audio module will fail to start.

Keep these pieces in mind when validating release builds—if the packaged app cannot hear the
microphone, start debugging in the native module before chasing JavaScript.

---

## 1. Accounts and access checklist

- ✅ Google Play Console developer account with production release privileges.
- ✅ Expo account that owns or has collaborator access to the TunePlay project.
- ✅ Firebase console access to download the production `google-services.json`.
- ✅ Service account JSON with **Release Manager** role for automated submissions. Store the file
  securely and reference it via `submit.android.serviceAccountKeyPath` in `eas.json`.
- ✅ Play App Signing enabled on the Play Console app record.

**Troubleshooting:** If you cannot see the app in Play Console, request to be added under
**Users and permissions**. For Expo, run `eas whoami` to confirm you are logged in as the account that
owns the project.

---

## 2. Prepare a clean workstation

Perform these tasks from a new terminal session with no environment overrides. The versions below
match the repository’s `engines` and Gradle requirements. Install or upgrade tools first, then
validate them exactly.

| Tool           | Version / Notes                                                                               |
| -------------- | --------------------------------------------------------------------------------------------- |
| Node.js        | 20.x LTS                                                                                      |
| npm            | 10.x (ships with Node 20)                                                                     |
| Java           | Temurin/OpenJDK 17                                                                            |
| Android Studio | Koala Feature Drop (2024.3.1) or newer with Android SDK Platform 35, Build-Tools 35.0.0, Google Play services |
| Expo CLI       | `npm install --global eas-cli`                                                                |

Run the smoke checks:

```bash
node --version        # expect v20.*
npm --version         # expect 10.*
java -version         # expect version "17"
eas --version         # prints the installed EAS CLI version
```

Then confirm Gradle can locate Java:

```bash
# macOS / Linux
export JAVA_HOME="$(/usr/libexec/java_home -v17 2>/dev/null || echo /Library/Java/JavaVirtualMachines/temurin-17.jdk/Contents/Home)"
which java

# Windows PowerShell
$env:JAVA_HOME = "C:\\Program Files\\Java\\jdk-17"
$env:Path = "$env:JAVA_HOME\\bin;$env:Path"
Get-Command java
```

**Troubleshooting:**

- If `eas --version` fails, remove the CLI (`npm uninstall -g eas-cli`) and reinstall.
- Android Studio not detecting SDK 35? Open **Android Studio → More Actions → SDK Manager** and
  install **Android SDK Platform 35**, **Google Play services**, and **Android SDK Build-Tools 35.0.0**.

---

## 3. Clone and bootstrap the repo from scratch

```bash
git clone https://github.com/your-org/TunePlay2.git
cd TunePlay2
npm ci
```

If you previously worked on the project and want a pristine environment, wipe caches first:

```bash
rm -rf node_modules android/.gradle android/build .expo .eas
npm cache clean --force
npm ci
```

Run Expo once locally so the native workspace is generated (only required on brand-new machines):

```bash
npm run android
```

When the Expo CLI finishes bootstrapping you can press **Ctrl+C** to terminate—no need to launch a
simulator here.

### Build with EAS for release

Run an Android archive through Expo Application Services once the workspace is bootstrapped:

```bash
eas login                     # if not already authenticated
eas build --platform android  # creates an AAB via the managed EAS pipeline
```

The first invocation will prompt for a build profile; select `production` unless you have a custom
profile in `eas.json`. Keep the generated `*.aab` for Play Console uploads or integrate the command
into CI for automated releases.

**Troubleshooting:**

- If `npm ci` fails with `EBADENGINE`, ensure `node --version` prints 20.x.
- If Metro refuses to start because port 8081 is taken, run `npx kill-port 8081` and retry.

---

## 4. Configure Firebase services

Download the production `google-services.json` from Firebase and replace the example file:

1. Open [https://console.firebase.google.com](https://console.firebase.google.com) and select the
   **TunePlay** project.
2. Choose the Android app tile whose package name matches production (for example
   `com.yourcompany.tuneplay`).
3. Click the gear icon → **Project settings** → **General**.
4. Under **Your apps**, download `google-services.json`.
5. Replace the example file locally:

   ```bash
   cp android/app/google-services.json.example android/app/google-services.json
   # open android/app/google-services.json and paste the Firebase JSON payload
   ```

**Troubleshooting:**

- If Gradle errors with `Default FirebaseApp is not initialized`, ensure the JSON file is present and
  the package name matches `app.json`.
- For version mismatches, double-check that the Firebase console entry and Play Console package name
  are identical.
- If EAS Build cannot locate the config, confirm `android.googleServicesFile` in `app.json` references
  `./android/app/google-services.json` and that the populated file is tracked in `.gitignore` so the
  secret stays local.

---

## 5. Prepare Google Play metadata

Complete these tasks in Play Console before uploading a build:

1. Sign in → **All apps → TunePlay** (or create a new app).
2. Complete **Main store listing → App details** and **Graphic assets**. Save each screen.
3. Fill in **Policy → App content** questionnaires until every item shows **Completed**.
4. Enable **Play App Signing** under **Setup → App integrity**.
5. Update release notes from `docs/store-metadata/play-store-description.md` before each release.

**Troubleshooting:** Missing **Create release** button usually indicates an unfinished policy form—
check **Policy status** for warnings.

---

## 6. Run automated quality checks

Always verify the repo is healthy before you attempt a release build:

```bash
npm run typecheck
npm run lint
npm run format -- --check
```

Optional: run Detox or end-to-end smoke suites if you maintain them for Android.

Additionally, inspect `app.json` and confirm the store metadata matches the binary you intend to
ship:

- Update `expo.version` / `expo.android.versionCode` before every release.
- Replace the placeholder AdMob IDs under `expo.extra.ads.androidAppId` and
  `expo.android.config.googleMobileAdsAppId` with production values.
- Confirm the microphone permission copy in `src/i18n` still reflects your privacy disclosures and
  analytics consent flow.

**Troubleshooting:**

- Type errors after dependency updates? Ensure `tsconfig.json` points at the correct base config.
- ESLint complaining about caches? Clear the local cache with `rm -rf node_modules/.cache`.

---

## 7. Build with Expo EAS

```bash
eas login
# Confirm you're targeting the correct account
eas whoami
eas build --platform android --profile android
```

During the first run on a new machine, Expo may prompt to trust the computer. Approve the prompt in
the browser window that opens.

- When EAS asks about credentials, either upload the existing keystore or allow Expo to manage it.
  Download any generated credentials immediately and store them in the shared secrets vault.
- Monitor progress in the terminal or at [https://expo.dev/builds](https://expo.dev/builds).
- When the build completes, download the `.aab` artifact or note the build URL.
- The `android` store profile runs Gradle's `bundleRelease` task so the native
  `tuneplayaudio` shared library produced by CMake ships inside the bundle. If you override the
  command, ensure you still emit an `.aab` from the release variant.

**Troubleshooting:**

- Build fails with `Gradle build daemon disappeared unexpectedly`: rerun with `eas build --clear-cache`.
- Credential mismatch errors: run `eas credentials -p android` to inspect and rotate keys if needed.
- If Metro bundling times out, check your network or retry with `EAS_NO_VCS=1 eas build ...` when
  using non-git-managed directories.

---

## 8. Submit to Google Play

### Recommended: EAS Submit

```bash
eas submit --platform android --profile android
```

Prerequisites:

- `android/fastlane/google-play-service-account.json` contains the service account with
  `androidpublisher` scope.
- Play Console track configuration (e.g., **Production**) matches the profile.

After submission finishes, confirm status:

```bash
eas submit:list --platform android --limit 1
```

### Manual upload workflow

1. Play Console → **Release → Production** → **Create new release**.
2. Confirm Play App Signing → upload the `.aab`.
3. Paste localized release notes from `docs/store-metadata/play-store-description.md`.
4. Resolve any warnings in **App bundles and APKs** / **Pre-launch report**.
5. Click **Save** → **Review release** → **Start rollout to Production**.

**Troubleshooting:**

- Upload rejected with `PACKAGE_NAME_MISMATCH`: verify the `applicationId` in `android/app/build.gradle`.
- `You need to use a different version code`: increment `versionCode` in `app.json` and rebuild.

---

## 9. Post-submission validation

- Install the release via Play Store (or Internal App Sharing) on reference devices.
- Exercise the splash, simulated microphone permission prompt, and the cycling sample-note tuner
  to confirm the simplified foundation behaves correctly without Metro.
- If you reinstate the native audio pipeline, add latency, pitch accuracy, and analytics/crash
  reporting smoke tests following the guidance in `docs/audio.md`.
- Monitor **Android vitals** and **Pre-launch report** for crashes or ANRs in the first 24 hours.
- Export the release report (Release page → track → **Download report**) and attach it to your release
  notes.

---

## 10. Troubleshooting & debugging playbook

| Symptom                                                            | Likely cause                                                             | Fix                                                                                                                     |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `eas build` fails with `Java 11 detected`                          | Wrong JDK on PATH                                                        | Set `JAVA_HOME` to JDK 17 and reopen the terminal.                                                                      |
| Expo cannot install dependencies because of native module mismatch | Stale `node_modules`                                                     | Run `rm -rf node_modules && npm ci`.                                                                                    |
| Build finishes but crashes on launch                               | Firebase config or native code mismatch                                  | Confirm the production `google-services.json` matches the release package name and rebuild.                             |
| Play Console rejects upload for missing 64-bit native libraries    | Binary built with `apk` instead of `aab`                                 | Ensure you are uploading the `.aab` file from EAS.                                                                      |
| Internal testers get old builds                                    | Track set to **Internal testing** with staged rollout                    | Promote the release to **Production** or increase the rollout percentage.                                               |
| Audio engine silent in release but works in development            | Native `tuneplayaudio` library stripped or microphone permission missing | Verify `bundleRelease` ran, reinstall the `.aab` on a physical device, and confirm the permission dialog still appears. |

Additional debugging tips:

- Download build logs with `eas build:inspect --id <BUILD_ID> --output download` for deep dives.
- Use `adb logcat` on a physical device to capture runtime errors from the production build.
- When Gradle caching causes mysterious failures, clear caches with `eas build --clear-cache` and
  delete `android/.gradle` locally before retrying.

Document each incident and its resolution in your deployment log so future releases benefit from the
lessons learned.
