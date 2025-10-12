import { NativeModules } from 'react-native';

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

type HostObject = {
  start: () => void;
  stop: () => void;
  poll: () => NativeFrame[];
  configure: (config: Record<string, number>) => void;
};

const FALLBACK_HOST: HostObject = {
  start: () => {},
  stop: () => {},
  poll: () => [],
  configure: () => {}
};

const moduleProxy = NativeModules.TunePlayAudioModule as Installable | undefined;
let isInstalled = false;
let cachedHost: HostObject | undefined;
let hostError: Error | null = null;

function normaliseError(error: unknown): Error {
  if (error instanceof Error) {
    return error;
  }
  if (typeof error === 'string') {
    return new Error(error);
  }
  try {
    return new Error(JSON.stringify(error));
  } catch {
    return new Error('Unknown error');
  }
}

function recordHostFailure(error: Error) {
  if (!hostError) {
    hostError = error;
  }
  cachedHost = undefined;
  console.error('[audio] Native audio unavailable:', error.message);
}

function resolveHostObject(): HostObject {
  if (cachedHost) {
    return cachedHost;
  }

  if (hostError) {
    return FALLBACK_HOST;
  }

  if (!moduleProxy) {
    recordHostFailure(new Error(LINKING_ERROR));
    return FALLBACK_HOST;
  }

  try {
    if (!isInstalled) {
      const installed = moduleProxy.install();
      if (!installed) {
        throw new Error('Failed to install TunePlayAudio host object');
      }
      isInstalled = true;
    }

    const host = (globalThis as unknown as { __tunePlayAudio?: Record<string, unknown> })
      .__tunePlayAudio;
    if (!host) {
      throw new Error('TunePlayAudio host object is unavailable');
    }

    cachedHost = host as HostObject;
    return cachedHost;
  } catch (error) {
    recordHostFailure(normaliseError(error));
    return FALLBACK_HOST;
  }
}

export function ensureNativeAudioBindings(): boolean {
  return resolveHostObject() !== FALLBACK_HOST;
}

export function getNativeAudioError(): Error | null {
  return hostError;
}

export async function startEngine() {
  const host = resolveHostObject();
  if (host === FALLBACK_HOST) {
    return;
  }

  try {
    host.start();
  } catch (error) {
    recordHostFailure(normaliseError(error));
    return;
  }

  try {
    await moduleProxy?.start();
  } catch (error) {
    console.error('[audio] Failed to start TunePlayAudioModule:', normaliseError(error).message);
  }
}

export function stopEngine() {
  const host = resolveHostObject();
  if (host === FALLBACK_HOST) {
    return;
  }

  try {
    moduleProxy?.stop();
  } catch (error) {
    console.error('[audio] Failed to stop TunePlayAudioModule:', normaliseError(error).message);
  }

  try {
    host.stop();
  } catch (error) {
    recordHostFailure(normaliseError(error));
  }
}

export function pollFrames() {
  const host = resolveHostObject();
  if (host === FALLBACK_HOST) {
    return [];
  }

  try {
    return host.poll();
  } catch (error) {
    recordHostFailure(normaliseError(error));
    return [];
  }
}

export function configureEngine(configuration: {
  sampleRate?: number;
  windowSize?: number;
  hopSize?: number;
  confidenceThreshold?: number;
}) {
  const host = resolveHostObject();
  if (host === FALLBACK_HOST) {
    return;
  }

  try {
    host.configure(configuration);
  } catch (error) {
    recordHostFailure(normaliseError(error));
  }
}
