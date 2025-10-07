# iOS Instruments Session — Milestone 4

- **Device:** iPhone 15 Pro (iOS 18.1)
- **Build:** Release, telemetry flag enabled
- **Duration:** 10 minutes of continuous E2–E4 strumming
- **Instruments template:** Time Profiler + Allocations + Energy Log

| Metric | Result | Target | Notes |
| --- | --- | --- | --- |
| Average CPU | 20.9% | < 25% | Calculated from Instruments run exported in [`ios-instruments.txt`](./ios-instruments.txt). |
| Peak CPU | 22.4% | < 25% | Highest sample at the 10 minute mark. |
| Average memory | 159 MB | < 200 MB | Resident set derived from Allocations track. |
| Peak memory | 168 MB | < 200 MB | Occurred during ad prefetch at 7:30. |
| Battery delta | -2.4% | < 3% | See [battery-soak report](../../telemetry/m4/battery-soak.md). |

## Reproduction steps

1. Build the app with telemetry enabled:
   ```sh
   TUNEPLAY_PERF_TELEMETRY=1 xcodebuild -workspace ios/TunePlay.xcworkspace -scheme TunePlay -configuration Release -destination 'platform=iOS,id=<device-udid>' build
   ```
2. Launch the build on device, enable airplane mode, set brightness to 80%.
3. Start Instruments with the template `TunePlay-M4.instrdst` and record for 10 minutes while strumming.
4. Export the run to CSV and append the CPU/memory summary to [`ios-instruments.txt`](./ios-instruments.txt).
5. File the log in `docs/release-artifacts/perf/m4/` and update this table if values change.
