# Store Listing Collateral

Comprehensive App Store and Google Play assets required for TunePlay releases.

## Metadata

| Field | App Store | Google Play |
| --- | --- | --- |
| App Name | TunePlay: Zero Touch Guitar Tuner | TunePlay: Zero Touch Guitar Tuner |
| Subtitle / Short Description | Ultra-low latency tuning with particle-perfect feedback. | Instantly lock into pitch with adaptive smoothing. |
| Description | Stored in `docs/store-metadata/app-store-description.md`. | Stored in `docs/store-metadata/play-store-description.md`. |
| Keywords | guitar tuner, pitch detection, audio, musician tools | guitar tuner, pitch detection, musician tools |
| Promotional Text | Auto-start tuner engineered for pros. | Auto-start tuner engineered for pros. |
| Privacy URL | https://tuneplay.app/privacy (see `docs/privacy-policy.md`). | https://tuneplay.app/privacy |
| Support URL | https://tuneplay.app/support | https://tuneplay.app/support |

## Creative Assets

| Asset | Specs | Source |
| --- | --- | --- |
| App Icon | 1024×1024 PNG (exported from `assets/icon/app-icon.svg`). | Export pipeline documented in `docs/artwork/icon-export.md`. |
| Feature Graphic (Play) | 1024×500 PNG with gradient background and waveform overlay. | Design source tracked in Figma project `TunePlay Marketing/Play Feature Graphic`. |
| App Store Screenshots | 6 × 1290×2796 PNG (iPhone 6.7"). | Generated via Detox script `e2e/capture-screenshots.ts`. |
| Promo Video | 30s 4K 16:9 walkthrough. | Storyboard at `docs/artwork/promo-video-storyboard.md`. |
| In-App Events (App Store) | Event card 4320×1080 PNG. | Template stored in Figma project `TunePlay Marketing/In-App Event`. |

## Localization

- English (US) complete.
- Additional locales planned for M6: Spanish (es-ES) and Japanese (ja-JP). Strings tracked in `src/i18n/`.

## Privacy Details

- Data collection matrix completed in App Store Connect and Play Console.
- Firebase Analytics data is declared as **not linked to user identity**.
- Crashlytics data categorized under **Diagnostics**.

## Review Checklist

- [x] Confirm that all screenshots match the current UI.
- [x] Validate microphone permission copy against `Info.plist`.
- [x] Ensure age rating questionnaire responses are up to date.
- [x] Double-check that the promo video demonstrates in-app experience only.

## Storage

All binaries, layered design files, and localized text sit in the private `TunePlay Drive → Releases → Store Collateral` folder with read-only sharing for marketing and QA.
