import {NativeModules} from 'react-native';

const LINKING_ERROR =
  "The native module 'TunePlayAudioModule' is not linked. Ensure you have run 'pod install' and rebuilt the app.";

export type NativeFrame = {
  pitchHz: number;
  cents: number;
  confidence: number;
  rms: number;
  timestamp: number;
  midiNote: number;
  noteName: string;
  processedTimestamp?: number;
  latencyMs?: number;
};

type Installable = {
  install: () => boolean;
  start: () => Promise<boolean>;
  stop: () => void;
};

const moduleProxy = NativeModules.TunePlayAudioModule as Installable | undefined;
let isInstalled = false;

function resolveHostObject() {
  if (!moduleProxy) {
    throw new Error(LINKING_ERROR);
  }
  if (!isInstalled) {
    const installed = moduleProxy.install();
    if (!installed) {
      throw new Error('Failed to install TunePlayAudio host object');
    }
    isInstalled = true;
  }
  const host = (globalThis as unknown as {__tunePlayAudio?: Record<string, unknown>}).__tunePlayAudio;
  if (!host) {
    throw new Error('TunePlayAudio host object is unavailable');
  }
  return host as {
    start: () => void;
    stop: () => void;
    poll: () => NativeFrame[];
    configure: (config: Record<string, number>) => void;
  };
}

let cachedHost: ReturnType<typeof resolveHostObject> | undefined;

export async function startEngine() {
  if (!cachedHost) {
    cachedHost = resolveHostObject();
  }
  cachedHost.start();
  await moduleProxy?.start();
}

export function stopEngine() {
  moduleProxy?.stop();
  cachedHost?.stop();
}

export function pollFrames() {
  if (!cachedHost) {
    cachedHost = resolveHostObject();
  }
  return cachedHost.poll();
}

export function configureEngine(configuration: {
  sampleRate?: number;
  windowSize?: number;
  hopSize?: number;
  confidenceThreshold?: number;
}) {
  if (!cachedHost) {
    cachedHost = resolveHostObject();
  }
  cachedHost.configure(configuration);
}

