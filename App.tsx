// Entry point used by the native bundles. We forward the request straight to the
// new foundation App that lives in the src tree so Metro and the native runtime
// resolve the same component.
export { default } from './src/App';
