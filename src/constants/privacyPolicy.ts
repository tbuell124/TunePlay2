export const privacyPolicyMarkdown = `# TunePlay Zero Touch Privacy Policy

_Last updated: November 2024_

TunePlay Zero Touch ("TunePlay", "we", "our") only captures microphone audio to detect the pitch of
instruments in real time. Audio never leaves your device. We do not persist raw recordings or upload
them to any server.

## Data we collect

- **Microphone signal (processed on-device only).** The native audio engine analyses frames in memory
to determine pitch and loudness. No recordings are stored.
- **Advertising identifiers.** If you grant personalised ads consent, Google Mobile Ads may access the
device advertising ID to serve relevant campaigns. Declining consent serves contextual ads only.
- **Crash and performance telemetry.** When analytics toggles are enabled, anonymised crash dumps and
performance events are sent to Firebase to help us resolve issues.

## How we use your data

- Drive the pitch-detection visualiser and haptic guidance entirely on-device.
- Measure reliability (latency, frame drops) to maintain ultra-low latency performance.
- Honour your advertising and analytics preferences at runtime.

## Your choices

- **Microphone access.** You can revoke the microphone permission from iOS Settings → TunePlay.
- **Ads and analytics.** Use the Settings gear in the tuner to disable haptics and open the privacy
policy. Consent preferences live under Settings → Privacy.
- **Contact.** Reach out at support@tuneplay.app for data questions or deletion requests.

## Third-party services

We rely on:

1. **Google Mobile Ads** for interstitial and banner ads. See Google’s Privacy Policy for more details.
2. **Firebase Analytics and Crashlytics** for optional diagnostics.

By continuing to use TunePlay you agree to this policy. We will update this document whenever features
change how data is processed.`;
