jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 4, DEFAULT: 3 },
  setNotificationHandler: jest.fn(),
  // Expo Go on some Android phones rejects channel creation with a native NullPointerException.
  setNotificationChannelAsync: jest.fn(async () => {
    throw new Error("Call to function 'ExpoNotificationChannelManager.setNotificationChannelAsync' has been rejected.");
  }),
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
}));

it('a failing channel does not block notifications: setup resolves and reports no channels', async () => {
  let setup!: typeof import('../src/notifications/setup');
  await jest.isolateModulesAsync(async () => {
    jest.doMock('react-native', () => ({ Platform: { OS: 'android' } }));
    setup = require('../src/notifications/setup');
  });
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);

  await expect(setup.setupNotifications(false)).resolves.toBe(true);
  expect(setup.channelsReady()).toBe(false);
});
