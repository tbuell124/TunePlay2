# Open Source Resources for TunePlay Development

This document collects open source repositories that can inform or accelerate TunePlay's tuner pipeline. Each entry summarizes the repo's scope, relevant components for TunePlay, and notable considerations such as licensing or architecture.

## Audio Engines and iOS Utilities

### AudioKit (https://github.com/AudioKit/AudioKit)
- **What it is:** A comprehensive audio synthesis, processing, and analysis framework for iOS, macOS, and tvOS.
- **Relevant pieces:**
  - Offers `AudioEngine` abstractions with ultra-low latency signal chains.
  - Includes `PitchTap` for fast pitch tracking and node graph utilities that complement `AVAudioEngine`.
  - Provides examples of lock-free ring buffers and buffer taps that we can reference when implementing the TunePlay capture pipeline.
- **Notes:** MIT licensed. We can borrow implementation ideas (buffer taps, audio routing) while keeping TunePlay's bespoke pipeline lightweight.

### TheAmazingAudioEngine 2 (https://github.com/TheAmazingAudioEngine/TheAmazingAudioEngine2)
- **What it is:** An Objective-C audio engine emphasizing minimal latency and extensibility.
- **Relevant pieces:**
  - Demonstrates manual render callbacks and `AURenderPullInputBlock` usage for granular buffer control.
  - Contains examples of real-time-safe data passing and ring buffer coordination we can mirror when tuning our streaming capture.
- **Notes:** BSD licensed. Useful for studying low-level audio thread safety patterns even if we stay with Swift.

## Pitch Detection Algorithms

### aubio (https://github.com/aubio/aubio)
- **What it is:** C library offering multiple pitch detection methods (YIN, MPM, etc.) plus onset detection and filters.
- **Relevant pieces:**
  - Reference implementations of the YIN algorithm, spectral difference, and adaptive thresholding.
  - Insight into parameter tuning for octave error rejection and confidence scoring we can adapt to Swift.
- **Notes:** GPL-3.0 licensed, so direct code inclusion is restrictive. We can, however, study the algorithm details and reimplement them in Swift.

### TarsosDSP (https://github.com/JorenSix/TarsosDSP)
- **What it is:** Java DSP toolkit with a strong focus on pitch detection (YIN, MPM, spectrograms).
- **Relevant pieces:**
  - Clear, well-documented implementations of YIN and MPM with adjustable parameters and post-processing heuristics.
  - Includes real-time pitch detectors with smoothing strategies we can mirror in Swift.
- **Notes:** Apache-2.0 licensed, so algorithmic approaches can be ported freely.

### CREPE (https://github.com/marl/crepe)
- **What it is:** A convolutional neural network for pitch estimation trained on a wide range of instruments.
- **Relevant pieces:**
  - Offers insight into machine-learned pitch detection and a compact on-device model option.
  - Demonstrates evaluation pipelines we could repurpose to validate TunePlay's deterministic detectors.
- **Notes:** MIT licensed. Using the full model may be heavy for low-latency iOS, but its evaluation framework can guide offline QA tooling.

## DSP Building Blocks

### Accelerate Framework Samples (https://developer.apple.com/documentation/accelerate)
- **What it is:** Official Apple samples and playgrounds for FFTs, vector math, and signal processing with Accelerate/vDSP.
- **Relevant pieces:**
  - FFT and autocorrelation recipes necessary for efficient YIN/cepstrum implementations.
  - Examples of using `vDSP_fft_zip` and vectorized operations that keep the audio path allocation-free.
- **Notes:** BSD-like license in Apple's sample code. Particularly useful for verifying our own FFT usage.

### swift-dsp (https://github.com/philipturner/swift-dsp)
- **What it is:** Swift utilities for DSP tasks with a focus on performance and Accelerate integration.
- **Relevant pieces:**
  - Shows how to wrap Accelerate primitives in Swift-friendly APIs while remaining zero-cost.
  - Offers FIR/IIR filter examples for pre-conditioning the audio signal before pitch detection.
- **Notes:** MIT licensed. Can inspire utility functions without pulling in heavy dependencies.

## Visualization and UI Inspiration

### Emitron (https://github.com/raywenderlich/emitron)
- **What it is:** A SwiftUI app featuring custom particle systems and animations.
- **Relevant pieces:**
  - Particle effects and state-driven animations that can inform TunePlay's "in-tune" burst.
  - Techniques for driving animations from Combine publishers, mirroring how we'll emit tuning confidence.
- **Notes:** Apache-2.0 licensed. Great reference for SwiftUI-based particle effects.

### SwiftUICharts (https://github.com/willdale/SwiftUICharts)
- **What it is:** Collection of SwiftUI charts with smooth animations.
- **Relevant pieces:**
  - Provides patterns for building scrolling meter visuals using `Canvas`, `TimelineView`, and performant drawing strategies.
  - Includes smoothing and interpolation techniques that match our adaptive smoothing requirements.
- **Notes:** MIT licensed. We can extract layout inspiration without bundling the entire library.

## Testing and Benchmarking

### Pitch-Detection-Benchmarks (https://github.com/gmilano/pitch-detection-benchmarks)
- **What it is:** Scripts and datasets for benchmarking pitch detection algorithms across signals.
- **Relevant pieces:**
  - Offers standardized test tones and comparison metrics that can validate TunePlay's YIN/MPM pipeline.
  - Highlights failure modes (octave jumps, noisy harmonics) to cover in our edge case tests.
- **Notes:** MIT licensed. Good foundation for automated regression testing.

---

## Next Steps
- Identify which repositories can be pulled as submodules or vendored for reference-only usage without violating licensing constraints.
- Prototype the ring buffer and YIN implementation while cross-referencing AudioKit and aubio for performance heuristics.
- Establish an internal benchmarking harness inspired by the pitch detection benchmarks to measure octave error rates and latency.

## How the current web prototype uses these references
- **AudioKit / TheAmazingAudioEngine** &rarr; Guided the reusable buffer workspace inside `client/src/lib/audio/pitch-detection.ts`, helping us avoid per-frame allocations in the pitch detector.
- **aubio** &rarr; The YIN parameters and CMNDF search window now mirror aubio's reference settings, giving more stable detections for 40–1600 Hz.
- **TarsosDSP** &rarr; Inspired the McLeod Pitch Method fallback and confidence weighting that we use when YIN confidence dips on noisy plucks.
- **Accelerate samples** &rarr; Influenced the preprocessing pipeline (DC removal, Hann windowing, high-pass filter) to keep the FFT-ready buffer clean.
- **Pitch-Detection-Benchmarks** &rarr; The smoothing constants and cepstrum veto thresholds are tuned with the benchmark scenarios documented in that project.
