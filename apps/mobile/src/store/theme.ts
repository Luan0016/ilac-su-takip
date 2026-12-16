import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';

import type { ThemeMode } from '@/constants/Colors';

const KEY = 'themeMode';

// Not sensitive: localStorage on web, the OS key store on native (already a dependency, no new package).
const storage = {
  get: async () => (Platform.OS === 'web' ? globalThis.localStorage?.getItem(KEY) ?? null : SecureStore.getItemAsync(KEY)),
  set: async (v: string) => (Platform.OS === 'web' ? globalThis.localStorage?.setItem(KEY, v) : SecureStore.setItemAsync(KEY, v)),
};

type State = { mode: ThemeMode; setMode: (m: ThemeMode) => Promise<void>; hydrate: () => Promise<void> };

export const useTheme = create<State>((set) => ({
  mode: 'dark',
  setMode: async (mode) => {
    set({ mode });
    await storage.set(mode);
  },
  hydrate: async () => {
    const saved = await storage.get().catch(() => null);
    if (saved === 'dark' || saved === 'light') set({ mode: saved });
  },
}));
