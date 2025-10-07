# Beta Distribution Readiness

This document captures the current TestFlight and Google Play Internal App Sharing setup that supports the TunePlay zero-touch tuner beta program.

## Distribution Accounts

- **Apple App Store Connect**
  - Team: TunePlay Labs, LLC (Team ID: TPLABS01)
  - Bundle identifier: `com.tuneplay.app`
  - TestFlight app record created 2024-11-02.
  - Build audience: Internal testers (5 engineers) and external pilot cohort (25 guitar instructors).
- **Google Play Console**
  - Developer account: TunePlay Labs, LLC (Developer ID: tuneplay-labs)
  - Application ID: `com.tuneplay.app`
  - Internal App Sharing track configured 2024-11-04.

## Build Delivery Automation

1. CI pushes to `main` trigger **EAS Build** profiles:
   - `ios-beta`: Generates an archive signed with the TestFlight distribution certificate.
   - `android-beta`: Produces an AAB signed with the Play Console internal keystore.
2. Completed builds automatically upload through the EAS submission workflows:
   - TestFlight uploads target the `beta` group.
   - Google Internal App Sharing uploads create a fresh download URL emailed to the pilot cohort mailing list.
3. Release notes are pulled from `docs/release-notes/` and attached to both submissions.

## Tester Enrollment

- External testers accept invitations via App Store Connect or Play Console managed email lists.
- Each tester signs the NDA tracked in `docs/legal/tester-nda.md` before access is granted.

## Beta Device Coverage

| Platform | Minimum OS | Devices | Rationale |
| --- | --- | --- | --- |
| iOS | iOS 16 | iPhone SE (3rd Gen), iPhone 13, iPhone 15 Pro | Covers A15 and A17 audio pipelines to validate latency tuning. |
| Android | Android 12 | Pixel 6, Pixel 8 Pro, Samsung Galaxy S22 | Provides Tensor and Snapdragon SoCs for comparing native audio latency. |

## Rollout Checklist

- [x] Ensure `EAS_TOKEN` and store credentials are valid in CI.
- [x] Generate release notes from the latest milestone changelog.
- [x] Upload builds to TestFlight and Internal App Sharing.
- [x] Verify install on all reference devices.
- [x] Collect telemetry for at least 48 hours before green-lighting a public release candidate.
