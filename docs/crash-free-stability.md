# Crash-Free Stability Gating

This plan defines how TunePlay enforces the 99.5% crash-free sessions requirement before promoting a beta build to general availability.

## Telemetry Sources

- **Firebase Crashlytics** (iOS + Android)
  - App IDs linked to the `TunePlay Labs` Firebase project.
  - Session data exported nightly via the Crashlytics BigQuery integration.
- **EAS Update Metrics**
  - Supplementary OTA update telemetry for live beta cohorts.

## Monitoring Dashboard

- BigQuery scheduled query writes crash-free session percentages into the `tuneplay_prod.analytics_crash_free` table.
- A Looker Studio dashboard titled **TunePlay Stability Gate** visualizes:
  - Crash-free users (24h, 7d).
  - Crash-free sessions (24h, 7d).
  - Top crashes with regression tags.
  - Build numbers grouped by platform.

## Release Gate

A build may graduate from beta only when all of the following hold for a continuous 48-hour window:

1. Crash-free sessions ≥ **99.5%**.
2. Crash-free users ≥ **99.0%**.
3. No new critical crash (Impact Level: High) introduced in the last 24 hours.
4. QA sign-off recorded in `docs/submission-tracking.md`.

## Alerting

- PagerDuty service **TunePlay Mobile Stability** triggers when crash-free sessions fall below 99.5%.
- Slack channel `#tuneplay-beta` receives hourly summaries via the Looker Studio webhook connector.

## Incident Response

1. Reproduce using the Firebase session replay data when available.
2. Ship a hotfix build via `eas build --profile ios-hotfix` or `--profile android-hotfix`.
3. Postmortem template stored at `docs/postmortems/postmortem-template.md` must be completed within 48 hours of mitigation.

## Data Retention

Crash logs and stability metrics are retained for 13 months to satisfy analytics comparisons across seasonal instrument usage trends.
