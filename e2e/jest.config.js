module.exports = {
  rootDir: '..',
  testMatch: ['**/e2e/**/*.test.js'],
  testTimeout: 120000,
  reporters: ['detox/runners/jest/streamlineReporter'],
  setupFilesAfterEnv: ['<rootDir>/e2e/setup.js'],
  testEnvironment: 'node'
};
