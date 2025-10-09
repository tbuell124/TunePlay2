# Privacy and Consent Architecture Overview

This document summarises how TunePlay manages consent, privacy, and advertising initialisation across the mobile application. It captures the current behaviour of the privacy-related providers and startup flows so future changes can be audited quickly.

## PrivacyProvider responsibilities

- Loads persisted user preferences from `AsyncStorage` at startup.
- Exposes setters for analytics, Crashlytics, and ad personalisation toggles so other modules can opt-in only after consent.
- Records the most recent User Messaging Platform (UMP) consent status and the timestamp of the last update.
- Emits non-fatal warnings when storage reads or writes fail to ensure the UI continues to function even when persistence is unavailable.

## UMP and AdMob integration

- `requestUserMessagingConsent` retrieves the latest consent information and displays the consent form whenever required.
- `initialiseMobileAds` is blocked on consent and configures the ad request with the correct PG rating and child-directed flags before calling `mobileAds().initialize()`.
- Both helpers return a boolean that indicates whether ads can be served. The startup flow uses this flag to decide whether to present the interstitial gate before entering the tuner.
- Interstitial ads are loaded via `InterstitialAd.createForAdRequest()` and expose event listeners that manage when the ad is displayed and when the user can dismiss it.
- Banner ads are rendered inside the `BannerPanel` component using Google-provided test identifiers in development builds.

## Consent and privacy UX

- The startup flow delays navigation until privacy preferences finish loading so consent screens are not skipped.
- Microphone permissions are requested with `react-native-permissions`, providing a shortcut to open the system settings when access is denied.
- `TunerScreen` contains shortcuts to the privacy policy, toggles for haptics, and an embedded banner ad within the settings panel.
- The published privacy policy guarantees that audio never leaves the device and details how advertising identifiers and analytics are used.

## Data minimisation

- Audio capture only keeps the pitch analysis frames that are required for tuning. No full-length recordings are stored or transmitted.
- Telemetry such as CPU, memory, and thermal readings travels through the `NativeTelemetrySample` interface and is activated exclusively when performance monitoring is explicitly enabled.
- Ads and analytics services are not initialised until the user opts in, fulfilling TunePlay's privacy commitments while maintaining compliance with app store requirements.

