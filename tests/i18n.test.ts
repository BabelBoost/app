import { describe, expect, it } from 'vitest';
import { detectLang, formatDateTime, formatKm, formatPrice, t } from '../src/i18n';
import { en } from '../src/locales/en';
import { is } from '../src/locales/is';
import { pl } from '../src/locales/pl';

const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('texts', () => {
  it.each([['en', en], ['is', is]] as const)('%s matches Polish keys and placeholders', (_, other) => {
    expect(Object.keys(other).sort()).toEqual(Object.keys(pl).sort());
    for (const k of Object.keys(pl) as (keyof typeof pl)[]) {
      expect(other[k].trim(), k).not.toBe('');
      expect(vars(other[k]), k).toEqual(vars(pl[k]));
    }
  });
  it('fills placeholders', () => expect(t('en', 'withinKm', { n: 10 })).toBe('Within 10 km'));
});

it('picks the language', () => {
  expect(detectLang('is', ['pl'])).toBe('is');
  expect(detectLang('xx', ['en-GB'])).toBe('en');
  expect(detectLang(null, ['is-IS', 'en'])).toBe('is');
  expect(detectLang(null, ['de', 'en'])).toBe('pl');
  expect(detectLang(null, [])).toBe('pl');
});

it('formats for each language', () => {
  expect(formatPrice('pl', 232.1)).toBe('232,1');
  expect(formatPrice('en', 232)).toBe('232.0');
  expect(formatKm('is', 1.24)).toBe('1,2 km');
  expect(formatKm('pl', 0.349)).toBe('350 m');
  expect(formatKm('en', 48.6)).toBe('49 km');
  const at = Date.UTC(2026, 11, 29, 9, 5);
  expect(formatDateTime('pl', at, at + 1000)).toBe('09:05');
  expect(formatDateTime('pl', at, at + 86_400_000)).toBe('29.12.2026, 09:05');
  expect(formatDateTime('en', at, at + 86_400_000)).toBe('29 Dec 2026, 09:05');
});
