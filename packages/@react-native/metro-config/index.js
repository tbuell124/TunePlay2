// Minimal shim for `@react-native/metro-config`.
//
// The standard React Native CLI publishes this package, but the TunePlay
// project avoids installing the full CLI to keep the dependency tree light.
// Metro only needs a handful of helpers so we proxy them to the upstream
// `metro-config` implementation and mark the global flag that the CLI expects.

const metroConfig = require('metro-config');

function markLoaded() {
  // Xcode's bundling step checks this flag to suppress a warning banner.
  global.__REACT_NATIVE_METRO_CONFIG_LOADED = true;
}

function applyReactNativeDefaults(config) {
  const output = {...config};
  output.transformer = {
    ...(config.transformer ?? {}),
    // Ensure Flow and TypeScript syntax are transpiled the same way the
    // official React Native Metro config would handle them.
    babelTransformerPath: require.resolve('metro-react-native-babel-transformer'),
  };
  output.resolver = {
    ...(config.resolver ?? {}),
    assetExts: Array.from(new Set([...(config.resolver?.assetExts ?? [])])),
    sourceExts: Array.from(
      new Set([...(config.resolver?.sourceExts ?? []), 'cjs', 'mjs', 'ts', 'tsx']),
    ),
  };
  output.watchFolders = config.watchFolders ?? [];
  return output;
}

function getDefaultConfig(projectRoot) {
  markLoaded();
  const defaults = metroConfig.getDefaultConfig(projectRoot);
  return applyReactNativeDefaults(defaults);
}

function setFrameworkDefaults(defaults) {
  // The upstream helper wires additional defaults when running inside the full
  // CLI. We mirror the pieces Metro requires to bundle Flow code.
  markLoaded();
  return applyReactNativeDefaults(defaults);
}

async function loadConfig(options) {
  markLoaded();
  const resolved = await metroConfig.loadConfig(options);
  return applyReactNativeDefaults(resolved);
}

async function resolveConfig(filePath, cwd) {
  markLoaded();
  return metroConfig.resolveConfig(filePath, cwd);
}

module.exports = {
  ...metroConfig,
  getDefaultConfig,
  setFrameworkDefaults,
  loadConfig,
  resolveConfig,
};
