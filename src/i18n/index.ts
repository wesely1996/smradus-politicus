import { en, type Locale } from './en';

/**
 * To add a language: copy en.ts to e.g. sr.ts, translate the values, and register it here.
 * test/i18n.test.ts checks that no key is missing.
 */
export const LOCALES: Record<string, Locale> = { en };
let current: Locale = en;
export const setLocale = (code: string) => { current = LOCALES[code] ?? en; };
export const L = () => current;

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
export type UiKey = keyof Locale['ui'];
export const t = (k: UiKey, v: Record<string, string | number> = {}) => fill(current.ui[k], v);
export const cardName = (id: string) => current.cards[id]?.[0] ?? id;
export const cardText = (id: string) => current.cards[id]?.[1] ?? '';
export const cardFlavor = (id: string) => current.cards[id]?.[2] ?? '';
