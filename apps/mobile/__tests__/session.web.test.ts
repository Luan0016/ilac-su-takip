jest.mock('react-native', () => ({ Platform: { OS: 'web' } }));
// On web expo-secure-store is an empty module: any call would throw.
jest.mock('expo-secure-store', () => ({}));

import { useSession } from '../src/store/session';

const session = { accessToken: 'a', refreshToken: 'r', user: { id: 'u1', email: 'a@b.com' } };

it('on web the session lives in memory and never touches secure store', async () => {
  await expect(useSession.getState().hydrate()).resolves.toBeUndefined();
  await useSession.getState().setSession(session);
  expect(useSession.getState().session).toEqual(session);
  await useSession.getState().clear();
  expect(useSession.getState().session).toBeNull();
});
