declare const process: {env?: Record<string, string | undefined>} | undefined;

const envFlag =
  typeof process !== 'undefined' && process?.env
    ? process.env.TUNEPLAY_PERF_TELEMETRY
    : undefined;

const defaultFlag = __DEV__ ? '1' : '0';

export const ENABLE_PERF_TELEMETRY = (envFlag ?? defaultFlag) === '1';
