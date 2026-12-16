import { prefs } from '@/src/store/prefs';
import i18n, { LANGUAGES, type Language } from './index';

const KEY = 'language';

/** Switches the UI language (every useTranslation re-renders) and remembers it on the device. */
export async function setLanguage(lng: Language): Promise<void> {
  await i18n.changeLanguage(lng);
  await prefs.set(KEY, lng);
}

export async function hydrateLanguage(): Promise<void> {
  const saved = await prefs.get(KEY);
  if (saved && (LANGUAGES as readonly string[]).includes(saved)) await i18n.changeLanguage(saved);
}
