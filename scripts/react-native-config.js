#!/usr/bin/env node
/**
 * Minimal React Native config command replacement for Xcode bundling.
 *
 * The standard `react-native` CLI is not bundled with this project to keep the
 * dependency graph slim. Newer versions of the iOS bundling script expect a
 * `react-native config` command to exist, so we emulate the tiny subset that
 * Metro needs when producing the JS bundle during archive builds.
 */
const path = require('path');
const fs = require('fs');

const projectRoot = path.resolve(__dirname, '..');
const reactNativeRoot = path.dirname(require.resolve('react-native/package.json'));

const iosSourceDir = path.join(projectRoot, 'ios');
const iosProjectName = 'TunePlayZeroTouch';
const iosProjectPath = path.join(iosSourceDir, `${iosProjectName}.xcodeproj`);
const iosPodfilePath = path.join(iosSourceDir, 'Podfile');

const androidSourceDir = path.join(projectRoot, 'android');
const androidManifestPath = path.join(
  androidSourceDir,
  'app',
  'src',
  'main',
  'AndroidManifest.xml',
);
const androidBuildGradlePath = path.join(androidSourceDir, 'build.gradle');

function existingOrNull(candidatePath) {
  return fs.existsSync(candidatePath) ? candidatePath : null;
}

const config = {
  root: projectRoot,
  reactNativePath: reactNativeRoot,
  watchFolders: [],
  assets: [],
  dependencies: {},
  platforms: {
    ios: {
      npmPackageName: null,
      projectConfig: {
        sourceDir: iosSourceDir,
        projectPath: existingOrNull(iosProjectPath),
        xcodeProject: {
          name: `${iosProjectName}.xcodeproj`,
          path: existingOrNull(iosProjectPath),
          isWorkspace: false,
        },
        podfile: existingOrNull(iosPodfilePath),
      },
      dependencyConfig: {},
    },
    android: {
      npmPackageName: null,
      projectConfig: {
        sourceDir: existingOrNull(androidSourceDir),
        manifestPath: existingOrNull(androidManifestPath),
        buildGradlePath: existingOrNull(androidBuildGradlePath),
      },
      dependencyConfig: {},
    },
  },
  project: {
    ios: {
      sourceDir: iosSourceDir,
      podfile: existingOrNull(iosPodfilePath),
      xcodeProject: {
        name: `${iosProjectName}.xcodeproj`,
        path: existingOrNull(iosProjectPath),
        isWorkspace: false,
      },
    },
    android: {
      sourceDir: existingOrNull(androidSourceDir),
      manifestPath: existingOrNull(androidManifestPath),
      buildGradlePath: existingOrNull(androidBuildGradlePath),
    },
  },
};

process.stdout.write(JSON.stringify(config));
