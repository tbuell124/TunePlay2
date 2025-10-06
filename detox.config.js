/**
 * Detox configuration targeting the release iOS simulator build. Android support can be added once the
 * native audio engine is wired up.
 */
module.exports = {
  testRunner: {
    args: {
      $0: 'jest',
      config: 'e2e/jest.config.js'
    },
    command: 'jest'
  },
  apps: {
    'ios.sim.release': {
      type: 'ios.app',
      binaryPath: 'ios/build/Build/Products/Release-iphonesimulator/TunePlayZeroTouch.app',
      build:
        'xcodebuild -workspace ios/TunePlayZeroTouch.xcworkspace -scheme TunePlayZeroTouch -configuration Release -sdk iphonesimulator -derivedDataPath ios/build'
    }
  },
  devices: {
    'ios.sim.release': {
      type: 'ios.simulator',
      device: {
        type: 'iPhone 15'
      }
    }
  },
  configurations: {
    'ios.sim.release': {
      device: 'ios.sim.release',
      app: 'ios.sim.release'
    }
  }
};
