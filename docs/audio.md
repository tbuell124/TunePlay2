# TunePlay Audio Pipeline

This document explains how the React Native layer collaborates with the native audio
implementations to deliver TunePlay's ultra-low latency tuner experience. It covers the
signal path, core DSP configuration, and the custom hooks exposed to product code.

## High-level signal flow

```
┌───────────────────────────────┐
│  Platform audio input         │
│  • Android: Oboe              │
│  • iOS: AVAudioEngine         │
└──────────────┬────────────────┘
               │ 48 kHz float frames
               ▼
┌───────────────────────────────┐
│  C++ PitchEngine              │
│  • YIN primary detector       │
│  • MPM fallback               │
│  • Real-cepstrum octave guard │
│  • Octave correction & smoothing
└──────────────┬────────────────┘
               │ per-hop pitch frames (20 ms window / 1 ms hop)
               ▼
┌───────────────────────────────┐
│  Lock-free ring buffer        │
│  (single producer, single consumer)
└──────────────┬────────────────┘
               │ batched pull
               ▼
┌───────────────────────────────┐
│  TunePlayAudio JSI host       │
│  (C++ → JavaScript bridge)    │
└──────────────┬────────────────┘
               │ `poll()` → frames
               ▼
┌───────────────────────────────┐
│  `useTunerState` hook         │
│  (polling & visual smoothing) │
└──────────────┬────────────────┘
               │ derived UI state
               ▼
┌───────────────────────────────┐
│  React Native UI              │
│  (Tuner meters, haptics, etc.)│
└───────────────────────────────┘
```

> **Note:** The detector blocks depicted above are temporarily stubbed out. The native
> module still participates in lifecycle management, but real pitch frames are not
> produced while the foundation app renders simulated data.

## Native audio integration

### Capture

- **Android** uses [Oboe](https://github.com/google/oboe) to open the lowest-latency input
  stream supported by the device. Frames are delivered as interleaved 32-bit floats.
- **iOS** configures an `AVAudioEngine` input node with `AVAudioSessionCategoryPlayAndRecord`
  and preferred IO buffer sizes that align with the DSP window (20 ms) to minimize copies.

Both platforms normalise to mono before forwarding data to the shared C++ `PitchEngine`.

### PitchEngine

`PitchEngine` now ships as a placeholder that simply stores configuration data. The
bindings remain in place so the real detectors can be wired back in, but the current
foundation experience renders simulated tuner state directly in React Native. Native
audio still feeds buffers through the engine so lifecycle code continues to execute,
yet no DSP work or frame queuing occurs.

### JSI host

The `TunePlayAudioModule` continues to install the `__tunePlayAudio` host object so the
JavaScript surface can transition back to native pitch frames without additional wiring.
For now the host's `poll()` handler returns an empty array because the placeholder engine
never produces frames.

## DSP configuration

| Parameter   | Value  | Rationale                                                                                                              |
| ----------- | ------ | ---------------------------------------------------------------------------------------------------------------------- |
| Sample rate | 48 kHz | Matches iOS/Android pro audio defaults and keeps hop sizes integer multiples of the BLE-friendly 1 ms pacing.          |
| Window size | 960    | 20 ms analysis window balances frequency resolution and responsiveness for guitar fundamentals down to low E (~82 Hz). |
| Hop size    | 48     | 1 ms hops amortize work across frames, keeping output latency < 10 ms while still allowing overlap for smoothing.      |

These values were previously tuned for the retired detector stack. They remain documented
here so we can restore the old behaviour or reintroduce new DSP primitives without
rediscovering the key latency targets.

## JavaScript hooks

The following hooks wrap the native integration and expose ergonomic primitives to the UI
layer. Import them from `src/hooks/`.

### `useNativeAudioEngine`

The hook remains available for future work, but the current foundation app does not call
it. When the native pipeline is restored the hook will once again poll the host object
and forward frames to the UI layer.

### `useTunerState`

Builds on `useNativeAudioEngine` to produce the UI-friendly tuner state: cents offsets,
macro/micro meter positions, confidence, derived colours, and lock timing. The hook also
performs additional smoothing tailored for the visual layer. The foundation shell does
not currently invoke this hook while the placeholder engine is active.

```ts
import {useTunerState} from '../hooks/useTunerState';

export function TunerMeters() {
  const state = useTunerState(true);
  return <PitchMeter cents={state.cents} confidence={state.confidence} />;
}
```

### `useMicrophonePermission`

Wraps `react-native-permissions` to request and monitor microphone access.

```ts
import {useMicrophonePermission} from '../hooks/useMicrophonePermission';

function PermissionGate({children}: {children: React.ReactNode}) {
  const {status, requestPermission} = useMicrophonePermission();

  if (status === 'granted') {
    return <>{children}</>;
  }
  return <RequestButton onPress={requestPermission} />;
}
```

The hook automatically refreshes when the app returns to the foreground and exposes
helpers for opening system settings.

### `useHaptics`

Generates contextual haptic feedback when the tuner approaches or locks on to the target
pitch. Internally it debounces triggers and handles double-tap celebrations.

```ts
import { useHaptics } from '../hooks/useHaptics';

function HapticsDriver({ tuner }: { tuner: ReturnType<typeof useTunerState> }) {
  useHaptics({
    enabled: true,
    cents: tuner.cents,
    confidence: tuner.confidence,
    isSilent: tuner.isSilent,
    levelDb: tuner.levelDb,
    lockHoldMillis: tuner.lockHoldMillis
  });
  return null;
}
```

### `useHapticsPreference`

Persists the user's haptic preference to `AsyncStorage` and exposes a setter. The default
state enables haptics so first-time users receive tactile guidance immediately.

```ts
import {useHapticsPreference} from '../hooks/useHapticsPreference';

function HapticsToggle() {
  const {
    state: {status, enabled},
    setEnabled,
  } = useHapticsPreference();

  if (status === 'loading') {
    return <LoadingSpinner />;
  }

  return (
    <Switch value={enabled} onValueChange={setEnabled} label="Enable haptics" />
  );
}
```

Combine `useHapticsPreference` with `useHaptics` to honour the toggle before triggering
feedback.

## Working with the native module

The `TunePlayAudioModule` must be installed before the hooks are used. This happens
automatically the first time `configureEngine`, `startEngine`, or `pollFrames` runs. While
the placeholder engine is active, the module simply accepts configuration updates and
returns no frames. When restoring the full DSP stack:

- Reintroduce a lock-free communication channel so audio callbacks avoid blocking.
- Update the TypeScript `NativeFrame` type if the C++ struct grows new fields.
- Validate any DSP parameter changes with platform-level profiling before landing them.

Please read this document before modifying audio-related code or hooks so the eventual
restoration of the native pipeline stays consistent.
