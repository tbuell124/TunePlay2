# Android Perfetto Trace — Milestone 4

- **Device:** Pixel 8 Pro (Android 15 QPR1)
- **Build:** Release (ABI arm64-v8a) with `ENABLE_PERF_TELEMETRY=1`
- **Trace config:** Perfetto "System profiling" preset + SurfaceFlinger layer stats

| Metric | Result | Target | Notes |
| --- | --- | --- | --- |
| Average CPU | 18.4% | < 25% | Derived from Perfetto counters exported in [`android-perfetto.txt`](./android-perfetto.txt). |
| Peak CPU | 19.9% | < 25% | Spike during banner ad render at 9:40. |
| Average RSS | 151 MB | < 200 MB | `rss_stat` counter averaged over 10 minutes. |
| Peak RSS | 158 MB | < 200 MB | Occurred during impulse response warm-up. |
| Frame drop rate | 0.08% | < 0.2% | SurfaceFlinger `jank` counters exported alongside CPU metrics. |
| Battery delta | -3% | < 3% | Ten-minute soak measured in Settings → Battery. |

## Export workflow

```sh
adb shell setprop debug.tuneplay.telemetry 1
adb shell am start -n "com.tuneplay/.MainActivity"
perfetto -o tuneplay-m4.perfetto-trace -c perfetto-configs/tuneplay_m4.cfg --txt
adb pull /data/misc/perfetto-traces/tuneplay-m4.perfetto-trace docs/release-artifacts/perf/m4/
perfetto traceconv text docs/release-artifacts/perf/m4/tuneplay-m4.perfetto-trace \
  --metrics android.process_cpu_time android.mem.rss.surfaceflinger \
  > docs/release-artifacts/perf/m4/android-perfetto.txt
```

Update the summary table whenever a new trace is captured.
