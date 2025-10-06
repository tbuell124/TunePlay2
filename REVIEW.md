# Codebase Feedback

## Overview
This document captures initial feedback gathered while reviewing the TunePlay codebase. It highlights structural gaps, potential bugs, and experience issues that should be addressed before shipping.

## Server
- `server/routes.ts` exposes no API routes even though the client expects data interactions. The exported function simply creates an HTTP server without registering any endpoints, leaving the backend unusable for the tuner functionality. 【F:server/routes.ts†L1-L14】
- The Express error middleware rethrows the captured error after responding. This causes the process to crash on every handled exception instead of logging and continuing to serve requests. 【F:server/index.ts†L36-L42】

## Client Audio Pipeline
- `useAudioProcessor` allocates a fresh `AudioContext` every time microphone access is granted and never reuses it. The hook is also recreated on each render, so the `requestPermission` function identity changes, retriggering the auto-request `useEffect` on every render until permission is granted, potentially causing repeated prompts. The hook should memoize callbacks and reuse the single low-latency context established for the app. 【F:client/src/hooks/use-audio-processor.tsx†L4-L55】【F:client/src/pages/tuner.tsx†L18-L26】
- `usePitchDetector` spins up yet another `AudioContext`/`AnalyserNode` pair instead of consuming the one produced by `useAudioProcessor`, doubling CPU and memory usage and preventing buffer size tuning for latency. It also leaks contexts on stream changes because `AudioContext.close()` is async and the references are reused immediately. 【F:client/src/hooks/use-pitch-detector.tsx†L21-L72】
- The pitch detection loop calls `detectPitchWithTracking` every animation frame but the implementation is littered with verbose console logging intended for debugging A2 (110 Hz). This will spam logs, hurt performance, and expose internal debugging strings in production. 【F:client/src/lib/audio/pitch-detection.ts†L49-L116】

## Algorithm Accuracy
- The `pitch-detection` module claims to implement advanced techniques (YIN, HPS, cepstral veto, Quinn refinement), yet key pieces are stubbed or disabled—e.g., cepstral gating is commented out, and "professional" notes are marketing language in comments. Tight accuracy targets will not be met without finishing these algorithms and adding automated tests. 【F:client/src/hooks/use-pitch-detector.tsx†L1-L102】【F:client/src/lib/audio/pitch-detection.ts†L1-L158】

## UX Consistency
- The tuner page auto-requests microphone permission on mount, even before showing context or a user gesture. Modern browsers often block autoplay getUserMedia calls, which would leave the app stuck. Consider deferring the request until the user taps the permission CTA. 【F:client/src/pages/tuner.tsx†L18-L64】
- An `AdBanner` component is rendered at the bottom despite requirements for a minimal, distraction-free UI. Ads degrade the tuning experience and introduce layout instability. 【F:client/src/pages/tuner.tsx†L5-L63】

## Next Steps
1. Implement the missing Express routes (or remove the unused server) and fix error handling to prevent crashes.
2. Refactor audio hooks to share a single `AudioContext`, memoize permission callbacks, and gate the auto-request flow behind explicit user intent.
3. Finish the pitch detection algorithms, remove noisy debug logs, and add confidence/latency benchmarks with automated tests.
4. Revisit UI requirements to ensure the tuning interface remains minimal and ad-free as specified.
