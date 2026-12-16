import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Small non-sensitive preferences (theme, language): localStorage on web, the OS key store on native (already a dependency).
export const prefs = {
  get: async (key: string): Promise<string | null> =>
    Platform.OS === 'web' ? (globalThis.localStorage?.getItem(key) ?? null) : SecureStore.getItemAsync(key).catch(() => null),
  set: async (key: string, value: string): Promise<void> =>
    Platform.OS === 'web' ? globalThis.localStorage?.setItem(key, value) : SecureStore.setItemAsync(key, value),
};
