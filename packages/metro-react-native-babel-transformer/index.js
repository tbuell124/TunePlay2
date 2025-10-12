const babel = require('@babel/core');
const metroPreset = require('metro-react-native-babel-preset');

function transform({ src, filename, options = {} }) {
  const babelConfig = {
    babelrc: false,
    configFile: false,
    presets: [metroPreset],
    sourceMaps: options.sourceMaps !== false,
    inputSourceMap: options.sourceMap ?? options.inputSourceMap,
    filename
  };

  const result = babel.transformSync(src, babelConfig);

  return {
    ast: result.ast,
    code: result.code,
    map: result.map ?? null,
    filename
  };
}

module.exports.transform = transform;
