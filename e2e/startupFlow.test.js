const { device, expect, element, by, waitFor } = require('detox');

describe('Startup flow', () => {
  beforeAll(async () => {
    await device.installApp();
  });

  afterAll(async () => {
    await device.uninstallApp();
  });

  it('prompts for microphone access when permission is denied', async () => {
    await device.launchApp({
      newInstance: true,
      delete: true,
      permissions: { microphone: 'deny' }
    });

    await waitFor(element(by.id('startup-permission')))
      .toBeVisible()
      .withTimeout(5000);
    await expect(element(by.id('startup-permission-title'))).toBeVisible();
  });

  it('enters the tuner once prerequisites are satisfied', async () => {
    await device.launchApp({
      newInstance: true,
      delete: true,
      permissions: { microphone: 'YES' }
    });

    await waitFor(element(by.id('tuner-screen')))
      .toBeVisible()
      .withTimeout(10000);
    await expect(element(by.id('tuner-mic-status'))).toBeVisible();
    await expect(element(by.id('tuner-open-privacy'))).toBeVisible();
  });
});
