// The production app lives under `src/App.tsx`. Re-exporting the TypeScript
// implementation keeps Metro and the native bundle entry point aligned while
// allowing the rest of the project to rely on typed modules.
// eslint-disable-next-line import/no-default-export
export { default } from './src/App';
