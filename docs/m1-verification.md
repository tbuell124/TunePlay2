# Milestone M1 Verification

The checklist below confirms that the repository satisfies every deliverable defined for Milestone M1
(Native Audio Engine) of the Zero-Touch Guitar Tuner plan.

## ✅ Core DSP implementation
- `app/audio/dsp/pitch_mpm.cpp` realises the McLeod Pitch Method, including the normalised squared
  difference function, quadratic peak interpolation and clarity scoring needed for reliable
  fundamental estimation.
- `app/audio/dsp/pitch_yin.cpp` implements the YIN algorithm with cumulative mean normalisation and
  parabolic refinement so that it can act as the primary detector with octave-error resilience.
- `app/audio/engine/PitchEngine.*` orchestrates Hann windowing, RMS gating, adaptive switching
  between YIN and MPM, MIDI/cents conversion and writes results into a lock-free ring buffer defined
  in `app/audio/engine/RingBuffer.hpp`.

## ✅ iOS low-latency audio path
- `ios/TunePlayAudio/AudioEngine.mm` configures `AVAudioSession` for play-and-record with preferred
  sample rate and IO buffer duration that matches the DSP hop size, installs a tap on the input node
  and forwards float buffers directly into the C++ engine without extra copies.
- `ios/TunePlayAudio/TunePlayAudioModule.mm` instantiates the shared `PitchEngine`, installs the JSI
  host object, and exposes `start`/`stop` methods that manage the Objective-C audio engine lifecycle.
- `app/jsi/TunePlayAudioHostObject.*` exposes synchronous `start`, `stop`, `poll` and
  `configure` bindings over JSI so JavaScript can drive the engine at ~120 Hz without crossing the
  legacy bridge.

## ✅ React Native bindings
- `src/services/audio/native/TunePlayAudio.ts` performs the one-time host object installation, wraps
  the native module promises and exposes helpers to start/stop the engine, poll frames and adjust the
  DSP configuration.
- `src/hooks/useNativeAudioEngine.ts` attaches lifecycle-aware polling that feeds `NativeFrame`
  batches into listeners every ~8 ms while pausing automatically when the app goes into the
  background.

## ✅ DSP validation harness
- `app/tests/pitch_engine_test.cpp` generates noisy sine waves covering the E2–E4 guitar range and
  asserts that RMS cents error stays under the 2-cent requirement, providing a deterministic harness
  for CI and local validation.

All M1 acceptance criteria are therefore covered by the existing implementation.
