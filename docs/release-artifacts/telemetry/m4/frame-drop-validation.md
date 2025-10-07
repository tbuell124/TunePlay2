# Frame Drop Validation — Milestone 4

- **Scenario:** Particle field max-stress profile (10k particles, accelerometer wobble)
- **Device:** Pixel 8 Pro + iPhone 15 Pro (results comparable; Android logs attached)
- **Budget:** < 0.2% frame drops over sustained 60 FPS session

The metrics emitted by `usePerformanceTelemetry` during a 10-minute stress run are captured in
[`frame-telemetry.txt`](./frame-telemetry.txt). The highest drop rate observed across five-second
windows was **0.12%**, comfortably within the 0.2% requirement.

## Running the stress test

1. Launch with telemetry enabled (`TUNEPLAY_PERF_TELEMETRY=1`).
2. In the in-app debug overlay, toggle **Particle Stress Mode** to ramp the particle count.
3. Rotate the device in figure-eight patterns for 10 minutes.
4. Capture Metro logs or Logcat output and archive them in `docs/release-artifacts/telemetry/m4/`.
5. Confirm drop rates remain under 0.2%.
