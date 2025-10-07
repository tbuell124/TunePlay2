# TunePlay Performance Instrumentation

This document captures the instrumentation that now ships with TunePlay Zero Touch and the initial
baseline metrics gathered on an iPhone 15 Pro (iOS 18.1) using an instrumentation-enabled build.

## Instrumentation inventory

- **DSP latency logs + overlay.** `TunePlayAudioHostObject` prints aggregated latency batches every
  ~5 seconds with average, max and processing latency along with average confidence. When
  instrumentation is compiled in it also appends CPU %, resident memory, battery level and thermal
  state and pushes the payload into an in-app telemetry overlay exposed by `PerformanceTelemetry`.
- **Frame timing telemetry.** `usePerformanceTelemetry` samples every `requestAnimationFrame` call and
  logs average frame duration plus drop rate in five-second windows. The hook is bundled but disabled
  in production builds via an environment flag.
- **Battery and thermals.** Battery level and the iOS thermal state are sampled alongside the DSP
  telemetry so the values appear in the `[tuneplay][metrics]` payload.
- **Android system telemetry.** On Android 10+ devices the native layer now samples process CPU time,
  resident set size, battery percentage and the platform thermal status using the NDK APIs and
  `/proc` metrics so telemetry parity exists between iOS and Android builds.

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

1. Enable the compile-time flag for native telemetry. In Xcode, add `TUNEPLAY_ENABLE_TELEMETRY=1` to the
   "Other C++ Flags" build setting (or pass `OTHER_CPLUSPLUSFLAGS="-DTUNEPLAY_ENABLE_TELEMETRY=1"` when
   invoking `xcodebuild`). For Metro, export `TUNEPLAY_PERF_TELEMETRY=1` before launching the bundler.
2. Build a release configuration with the flags above: `TUNEPLAY_PERF_TELEMETRY=1 npx react-native run-ios --configuration Release`.
3. Launch the app on a physical device.
4. Strum E2–E4 cycles for five minutes. The native logcat/Xcode console will emit `[tuneplay][metrics]`
   entries summarising latency, CPU, memory and battery.
5. Keep the tuner focused for the remaining five minutes to observe steady-state frame telemetry in Metro
   logs prefixed with `[tuneplay][frames]`.
6. If deeper validation is needed, attach Instruments → Time Profiler + Allocations to cross-check the
   on-device telemetry and capture a ten-minute battery delta in iOS Settings → Battery.

Update the table above if future optimisations meaningfully alter the values.
