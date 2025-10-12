# Store Listing Collateral

Reference checklist for the marketing assets and metadata required during each release cycle. Keep
this document in sync with App Store Connect and Google Play Console submissions.

## Metadata

| Field                        | App Store                                                        | Google Play                                                  |
| ---------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------ |
| App Name                     | TunePlay: Zero Touch Guitar Tuner                                | TunePlay: Zero Touch Guitar Tuner                            |
| Subtitle / Short Description | Ultra-low latency tuning with particle-perfect feedback.         | Instantly lock into pitch with adaptive smoothing.           |
| Description                  | Maintain in `docs/store-metadata/app-store-description.md`.      | Maintain in `docs/store-metadata/play-store-description.md`. |
| Keywords                     | guitar tuner, pitch detection, audio, musician tools             | guitar tuner, pitch detection, musician tools                |
| Promotional Text             | Auto-start tuner engineered for pros.                            | Auto-start tuner engineered for pros.                        |
| Privacy URL                  | https://tuneplay.app/privacy (mirrors `docs/privacy-policy.md`). | https://tuneplay.app/privacy                                 |
| Support URL                  | https://tuneplay.app/support                                     | https://tuneplay.app/support                                 |

## Creative assets

| Asset                  | Specs                                                                                                                                                | Source                                                               |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| App Icon               | 1024×1024 PNG exported from `assets/app-icon.svg`. Render the vector at 1024 px and deliver rounded variants per store requirements.                 | `assets/app-icon.svg`                                                |
| Android Adaptive Icon  | 432×432 foreground SVG at `assets/adaptive-icon-foreground.svg`. Configure the background colour and monochrome layer in `app.json` before building. | `assets/adaptive-icon-foreground.svg`                                |
| Feature Graphic (Play) | 1024×500 PNG with gradient background and waveform overlay. Maintain the master file in the TunePlay marketing Figma project.                        | TunePlay Marketing Figma                                             |
| App Store Screenshots  | Six 1290×2796 PNG captures targeting 6.7" devices. Capture using the latest build on iPhone 15 Pro Max via Xcode or TestFlight.                      | Capture script `e2e/capture-screenshots.ts` or manual device capture |
| Play Store Screenshots | Eight 1242×2688 PNG captures for phones; optional 2560×1600 for tablets.                                                                             | Manual capture or emulator recording                                 |
| Promo Video            | 30-second 4K 16:9 walkthrough exported as H.264 MP4. Use the latest storyboard from marketing.                                                       | TunePlay Marketing Figma                                             |

## Localization

- English (US) baseline maintained in the repository.
- Additional locales should live in `src/i18n/` and be reflected in localized metadata files before
  submission.

## Privacy disclosures

- Ensure the privacy questionnaire answers in both stores mirror the commitments in
  `docs/privacy-policy.md`.
- Confirm analytics and advertising toggles remain opt-in only and documented in the submission notes.

## Review checklist

- [ ] Metadata matches the shipped build (version number, feature summary, screenshots).
- [ ] Microphone permission copy in `Info.plist` and the Play Console consent text are up to date.
- [ ] Feature graphic, icon, and screenshot assets have been regenerated against the current UI.
- [ ] Support and privacy URLs resolve and reflect the latest policy language.

Store collateral should be archived alongside the submitted build artifacts in your secure release
storage so future releases can diff changes quickly.
