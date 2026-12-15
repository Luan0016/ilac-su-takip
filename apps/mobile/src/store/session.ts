import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';

export type Session = { accessToken: string; refreshToken: string; user: { id: string; email: string } };

const KEY = 'session';
// shortcut: on web (browser demo) the session is memory-only and lost on reload; tokens are never put in localStorage.
const persist = Platform.OS !== 'web';

type State = {
  session: Session | null;
  setSession: (s: Session) => Promise<void>;
  clear: () => Promise<void>;
  hydrate: () => Promise<void>;
};

// Tokens live only in the OS keystore (expo-secure-store), never in SQLite or logs.
export const useSession = create<State>((set) => ({
  session: null,
  setSession: async (session) => {
    set({ session });
    if (persist) await SecureStore.setItemAsync(KEY, JSON.stringify(session));
  },
  clear: async () => {
    set({ session: null });
    if (persist) await SecureStore.deleteItemAsync(KEY);
  },
  hydrate: async () => {
    if (!persist) return;
    const raw = await SecureStore.getItemAsync(KEY);
    if (!raw) return;
    try {
      set({ session: JSON.parse(raw) as Session });
    } catch {
      await SecureStore.deleteItemAsync(KEY);
    }
  },
}));
