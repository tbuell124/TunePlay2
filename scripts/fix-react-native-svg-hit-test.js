#!/usr/bin/env node
/**
 * Ensures react-native-svg exposes hitTestEdgeInsets via @dynamic when building with the new architecture.
 *
 * Xcode 16 treats the inherited property as an implementation conflict unless it is explicitly marked dynamic,
 * causing builds to fail inside RNSVGSvgView.mm. The script mutates the vendored source in-place after installation.
 */
const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const targetFile = path.join(
  projectRoot,
  'node_modules',
  'react-native-svg',
  'apple',
  'Elements',
  'RNSVGSvgView.mm',
);

function log(message) {
  console.log(`[fix-react-native-svg] ${message}`);
}

if (!fs.existsSync(targetFile)) {
  log('react-native-svg is not installed yet; skipping patch.');
  process.exit(0);
}

const source = fs.readFileSync(targetFile, 'utf8');

if (source.includes('@dynamic hitTestEdgeInsets;')) {
  log('Patch already applied.');
  process.exit(0);
}

const implementationIndex = source.indexOf('@implementation RNSVGSvgView');

if (implementationIndex === -1) {
  log('Unable to find @implementation block; leaving file untouched.');
  process.exit(0);
}

const braceOpenIndex = source.indexOf('{', implementationIndex);

if (braceOpenIndex === -1) {
  log('Unable to locate ivar block. Manually verify RNSVGSvgView.mm.');
  process.exit(0);
}

const braceCloseIndex = source.indexOf('\n}', braceOpenIndex);

if (braceCloseIndex === -1) {
  log('Unable to locate end of ivar block. Manually verify RNSVGSvgView.mm.');
  process.exit(0);
}

const insertionIndex = braceCloseIndex + 2; // position after the closing brace newline
const patchedSource =
  source.slice(0, insertionIndex) +
  '\n@dynamic hitTestEdgeInsets;\n' +
  source.slice(insertionIndex);

fs.writeFileSync(targetFile, patchedSource, 'utf8');

log('Added @dynamic hitTestEdgeInsets; to RNSVGSvgView.mm for Xcode 16 compatibility.');
