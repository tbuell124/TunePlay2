# TunePlay Zero Touch

Minimal React Native 0.81.4 scaffold prepared for the zero-touch guitar tuner project. Milestone M0
keeps only the essentials so that upcoming work can focus on the native audio engine and visual
experience without legacy baggage. All artwork is rendered procedurally in code so the repository
remains free from binary icon files.

## Getting started

### Prerequisites

- Node.js 20+
- Yarn or npm
- Xcode 16 with command-line tools (for iOS)
- Android Studio Iguana and the latest SDK (for Android)

### Install dependencies

```bash
yarn install
```

### Running locally

Start Metro in one terminal:

```bash
yarn start
```

Then build the desired platform in another terminal:

```bash
yarn ios
# or
yarn android
```

### TypeScript and linting

```bash
yarn typecheck
yarn lint
```

### Formatting

```bash
yarn format
```

## Repo conventions

- Do not add binary image assets (PNG, JPG, etc.). Create vector artwork directly in code using
  libraries such as `react-native-svg` instead.
- Keep commits focused on a single milestone slice where possible.
- Document any platform setup changes in this README so the baseline stays reproducible.

## Next steps

- Add the low-latency audio engine built with AVAudioEngine (iOS) and Oboe (Android).
- Implement the pitch-detection pipeline (YIN with MPM fallback) and real-time smoothing.
- Design the dual-slider tuner UI and supporting particle system visuals.
