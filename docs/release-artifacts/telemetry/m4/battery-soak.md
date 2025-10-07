# Battery Soak — Milestone 4

- **Device:** iPhone 15 Pro (iOS 18.1)
- **Build:** Release with telemetry overlay disabled
- **Duration:** 10 minutes continuous tuning (E2 drone + accelerometer wobble)
- **Environment:** 21 °C ambient, 80% screen brightness, airplane mode

Battery readings captured manually (Settings → Battery) and mirrored into
[`battery-soak.txt`](./battery-soak.txt) show a **2.4%** drain over ten minutes, meeting the
<3% acceptance criterion. Thermal state remained "Nominal" for the entire run.

## Instructions

1. Charge to 90%, unplug and wait for system to settle at 85–87%.
2. Enable airplane mode, disable background app refresh.
3. Start the tuner and leave it running with the particle field active.
4. Record battery percentages at 0, 5, 7.5 and 10 minutes.
5. Save the log alongside this document.
