# Milestone M1 Verification

The checklist below captures the current state of the native audio deliverables for Milestone M1 of the
Zero-Touch Guitar Tuner project. Each scope item from the plan is marked as complete (✅) or
incomplete (❌) based on the audited repository contents.

## ✅ Dual detector DSP core
- `pitch_mpm.cpp` implements the normalized squared difference function with quadratic interpolation
  to refine the peak estimate, matching the McLeod Pitch Method requirements.【F:app/audio/dsp/pitch_mpm.cpp†L1-L93】
- `pitch_yin.cpp` covers the classic YIN difference and cumulative mean normalized difference
  workflow, including threshold-based period selection and interpolation.【F:app/audio/dsp/pitch_yin.cpp†L1-L105】

## ✅ Native engine orchestration (iOS)
- `PitchEngine` performs Hann windowing, RMS gating, YIN-first evaluation with MPM fallback, and
  emits MIDI/cents annotated frames through the lock-free ring buffer.【F:app/audio/engine/PitchEngine.cpp†L1-L165】
- `AudioEngine.mm` configures `AVAudioSession` for low latency, installs a tap on the input node, and
  forwards timestamped float buffers straight into the shared `PitchEngine` instance.【F:ios/TunePlayAudio/AudioEngine.mm†L1-L88】

## ✅ JSI surface & JS lifecycle glue
- `TunePlayAudioModule.mm` owns the shared `PitchEngine`, injects the host object into the JSI runtime,
  and exposes `start`/`stop` commands for iOS session control.【F:ios/TunePlayAudio/TunePlayAudioModule.mm†L1-L65】
- `TunePlayAudioHostObject.cpp` provides the `start`, `stop`, `poll`, and `configure` hooks consumed by
  the JavaScript layer, pushing out `PitchFrame` data when polled.【F:app/jsi/TunePlayAudioHostObject.cpp†L1-L130】
- The React Native wrapper resolves the host object, drives polling at ~120 Hz, and tracks app-state
  transitions to suspend or resume the engine.【F:src/services/audio/native/TunePlayAudio.ts†L1-L82】【F:src/hooks/useNativeAudioEngine.ts†L1-L55】

## ✅ DSP regression harness
- `app/tests/pitch_engine_test.cpp` synthesizes noisy sine waves covering E2–E4, feeds them through the
  engine, and asserts the RMS cents error stays within the ≤2 cents budget specified for M1.【F:app/tests/pitch_engine_test.cpp†L1-L106】

## ❌ Android low-latency audio engine
- The repository lacks the Android AAudio/Oboe implementation promised for M1; no Kotlin or C++ source
  files exist under the Android project tree, leaving the platform without a native audio capture path.【562c01†L1-L2】
- Because the Android module is absent, the JS bridge only attempts to start the native audio session on
  iOS (`Platform.OS === 'ios'`), meaning Android builds would never open the microphone even if the host
  object were present.【F:src/services/audio/native/TunePlayAudio.ts†L50-L62】

## Conclusion
The iOS DSP pipeline, JSI bridge, and regression tests are in place, but the Android low-latency engine
has not been implemented. As written, Milestone M1 is **not yet complete**—closing the gap will require
adding the planned Android AAudio/Oboe layer (native engine, module wiring, and start/stop plumbing) so
that both platforms satisfy the milestone scope.
