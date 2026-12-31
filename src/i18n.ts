import { en } from './locales/en';
import { is } from './locales/is';
import { pl } from './locales/pl';

const texts = { pl, en, is };
export type Lang = keyof typeof texts;
export type TextKey = keyof typeof pl;
export type Texts = Record<TextKey, string>;
export const LANGS: Lang[] = ['pl', 'en', 'is'];

const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang);

export function detectLang(saved: string | null, browser: readonly string[]): Lang {
  if (isLang(saved)) return saved;
  const first = browser[0]?.slice(0, 2).toLowerCase();
  return isLang(first) ? first : 'pl';
}

export function t(lang: Lang, key: TextKey, vars: Record<string, string | number> = {}): string {
  return texts[lang][key].replace(/\{(\w+)\}/g, (whole, name: string) => String(vars[name] ?? whole));
}

// Written by hand because browsers differ in how much Icelandic formatting they include.
const decimal = (lang: Lang, n: number) => (lang === 'en' ? n.toFixed(1) : n.toFixed(1).replace('.', ','));

export const formatPrice = decimal;

export function formatKm(lang: Lang, km: number): string {
  if (km < 0.95) return `${Math.round(km * 20) * 50} m`;
  return `${km < 10 ? decimal(lang, km) : Math.round(km)} km`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (n: number) => String(n).padStart(2, '0');

/** Icelandic time (UTC all year). The date is left out when it is today. */
export function formatDateTime(lang: Lang, at: number, now: number): string {
  const d = new Date(at);
  const time = `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
  if (d.toISOString().slice(0, 10) === new Date(now).toISOString().slice(0, 10)) return time;
  const date = lang === 'en'
    ? `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
    : `${d.getUTCDate()}.${d.getUTCMonth() + 1}.${d.getUTCFullYear()}`;
  return `${date}, ${time}`;
}
