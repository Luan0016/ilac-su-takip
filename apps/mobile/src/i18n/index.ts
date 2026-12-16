import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './en.json';
import tr from './tr.json';

export const LANGUAGES = ['tr', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

// shortcut: defaults to Turkish rather than the device locale; add expo-localization if device detection is wanted.
// The saved choice is applied at start by language.ts (kept apart so importing i18n stays free of native storage).
void i18n.use(initReactI18next).init({
  lng: 'tr',
  fallbackLng: 'tr',
  resources: { tr: { translation: tr }, en: { translation: en } },
  interpolation: { escapeValue: false },
});

export default i18n;
