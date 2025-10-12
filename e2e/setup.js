const detox = require('detox');
const config = require('../detox.config');

detox.globalInit = async () => {
  await detox.init(config, { initGlobals: false });
};

detox.globalCleanup = async () => {
  await detox.cleanup();
};

beforeAll(async () => {
  await detox.globalInit();
});

afterAll(async () => {
  await detox.globalCleanup();
});
