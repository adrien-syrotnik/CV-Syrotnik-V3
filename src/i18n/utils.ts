import { ui, type Locale, type UiKey } from './ui';

export const useT = (locale: Locale) => (key: UiKey): string => ui[locale][key];

/** A text that is the same in both languages (a name) or a { fr, en } pair. */
export type Text = string | { fr: string; en: string };
export const tr = (value: Text, locale: Locale): string => (typeof value === 'string' ? value : value[locale]);

/** "2024-09" -> "09/2024". */
export const formatMonth = (ym: string): string => ym.slice(5, 7) + '/' + ym.slice(0, 4);
