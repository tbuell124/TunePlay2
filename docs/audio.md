# TunePlay Audio Pipeline

This document explains how the React Native layer collaborates with the native audio
implementations to deliver TunePlay's ultra-low latency tuner experience. It covers the
signal path, core DSP configuration, and the custom hooks exposed to product code.

> **Note:** The native audio stack described below was removed from this branch to simplify
the foundation build. Treat the remainder of this document as historical context until we
reintroduce the capture pipeline.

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

## Native audio integration

### Capture

- **Android** uses [Oboe](https://github.com/google/oboe) to open the lowest-latency input
  stream supported by the device. Frames are delivered as interleaved 32-bit floats.
- **iOS** configures an `AVAudioEngine` input node with `AVAudioSessionCategoryPlayAndRecord`
  and preferred IO buffer sizes that align with the DSP window (20 ms) to minimize copies.

Both platforms normalise to mono before forwarding data to the shared C++ `PitchEngine`.

### PitchEngine

`PitchEngine` is a C++ module compiled into the iOS and Android binaries. The engine is
constructed around three cooperating detectors:

1. **YIN** runs first because it is robust against noise and provides a confidence
   estimate derived from the cumulative mean normalized difference function.
2. **MPM (McLeod Pitch Method)** executes when YIN's confidence drops below a guard
   threshold. MPM improves stability on signals where YIN's lag curve is ambiguous.
3. **Real-cepstrum octave guard** compares the YIN/MPM candidates against the cepstral
   peak to suppress octave errors. The guard feeds back into the engine to correct the
   selected octave before it is surfaced to JavaScript.

After selecting a pitch, the engine performs **octave correction**, **median smoothing**
across the last few frames, and calculates cents offsets, MIDI note indices, and RMS
energy. The result is packaged into a lightweight struct and written into a single
producer/single consumer ring buffer shared with JavaScript.

### Lock-free buffer and JSI host

The ring buffer is sized to two times the largest analysis window so the producer never
blocks during transient GC pauses. The `TunePlayAudioModule` installs a JSI host object
(`__tunePlayAudio`) that provides `start`, `stop`, `poll`, and `configure` methods. This
avoids the overhead of React Native's batched bridge and keeps latency within the
<10 ms budget.

When JavaScript calls `poll()`, the host drains all available frames into a temporary
vector and returns them as a typed array of plain objects. Each object matches the
`NativeFrame` type exported by `src/services/audio/native/TunePlayAudio.ts`.

## DSP configuration

| Parameter   | Value  | Rationale                                                                                                              |
| ----------- | ------ | ---------------------------------------------------------------------------------------------------------------------- |
| Sample rate | 48 kHz | Matches iOS/Android pro audio defaults and keeps hop sizes integer multiples of the BLE-friendly 1 ms pacing.          |
| Window size | 960    | 20 ms analysis window balances frequency resolution and responsiveness for guitar fundamentals down to low E (~82 Hz). |
| Hop size    | 48     | 1 ms hops amortize work across frames, keeping output latency < 10 ms while still allowing overlap for smoothing.      |

These values were empirically validated on mid-range Android hardware and recent iPhones
to ensure the pitch tracker locks quickly without sacrificing accuracy. The octave guard
and smoothing described above run with these parameters and are tuned to reject transient
false positives and octave flips.

## JavaScript hooks

The following hooks wrap the native integration and expose ergonomic primitives to the UI
layer. Import them from `src/hooks/`.

### `useNativeAudioEngine`

Polls the JSI host for frames and handles lifecycle events. The hook automatically
configures the DSP parameters, starts the engine when mounted, and stops it when the app
backgrounds.

```ts
import { useNativeAudioEngine } from '../hooks/useNativeAudioEngine';

function DebugOverlay() {
  useNativeAudioEngine((frames) => {
    // Inspect raw pitch frames before UI smoothing.
    console.log('latest frame', frames.at(-1));
  });

  return null;
}
```

Pass `false` as the second argument to temporarily suspend native capture without tearing
down the hook.

### `useTunerState`

Builds on `useNativeAudioEngine` to produce the UI-friendly tuner state: cents offsets,
macro/micro meter positions, confidence, derived colours, and lock timing. The hook also
performs additional smoothing tailored for the visual layer.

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
automatically the first time `configureEngine`, `startEngine`, or `pollFrames` runs. When
adding new features:

- Keep the ring buffer lock-free. Heavy allocations or locks inside the audio callback
  will break the latency budget.
- Update the TypeScript `NativeFrame` type if the C++ struct changes.
- Respect the documented DSP constants unless you have benchmark data that supports a
  change. Any update should include platform-level profiling.

Please read this document before modifying audio-related code or hooks so changes remain
consistent with the pipeline.
