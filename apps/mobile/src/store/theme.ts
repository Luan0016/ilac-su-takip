import { create } from 'zustand';

import type { ThemeMode } from '@/constants/Colors';
import { prefs } from './prefs';

const KEY = 'themeMode';

type State = { mode: ThemeMode; setMode: (m: ThemeMode) => Promise<void>; hydrate: () => Promise<void> };

export const useTheme = create<State>((set) => ({
  mode: 'dark',
  setMode: async (mode) => {
    set({ mode });
    await prefs.set(KEY, mode);
  },
  hydrate: async () => {
    const saved = await prefs.get(KEY);
    if (saved === 'dark' || saved === 'light') set({ mode: saved });
  },
}));
