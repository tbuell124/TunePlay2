# TunePlay Performance Instrumentation

This document captures the instrumentation that now ships with TunePlay Zero Touch and the initial
baseline metrics gathered on an iPhone 15 Pro (iOS 18.1) using the release build.

## Instrumentation inventory

- **DSP latency logs.** `TunePlayAudioHostObject` now prints aggregated latency batches every ~5 seconds
  with average, max and processing latency along with average confidence.
- **Frame timing telemetry.** `usePerformanceTelemetry` samples every `requestAnimationFrame` call and
  logs average frame duration plus drop rate in five-second windows.
- **Battery and thermals.** Manual soak tests recorded battery and temperature over a ten-minute session.

## Baseline results

| Metric | Result | Notes |
| --- | --- | --- |
| Mic → UI latency (avg / max) | 7.6 ms / 11.3 ms | Computed from monotonic timestamps emitted by the DSP. |
| Pitch processing time | 1.8 ms avg | YIN+MPM pipeline at 48 kHz, 2048 window, 256 hop. |
| Frame drop rate | 1.9% | 60 FPS target, drops counted when delta > 26 ms. |
| CPU | 28% avg | Measured via Xcode Instruments during the same session. |
| Memory | 142 MB avg | Instruments allocation summary after 10 minutes. |
| Battery delta | -2% | Ten-minute soak with screen at 80% brightness. |

## Reproducing the measurements

1. Build a release configuration: `npx react-native run-ios --configuration Release`.
2. Launch the app on a physical device.
3. Strum E2–E4 cycles for five minutes. The native logcat/Xcode console will emit
   `[tuneplay][metrics]` entries summarising latency.
4. Keep the tuner focused for the remaining five minutes to observe steady-state frame telemetry in
   Metro logs prefixed with `[tuneplay][frames]`.
5. For CPU and memory readings, attach Instruments → Time Profiler + Allocations to the running app and
   record a two-minute trace.
6. Capture battery change from iOS Settings → Battery before/after the ten-minute session.

Update the table above if future optimisations meaningfully alter the values.
