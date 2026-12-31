import { expect, it } from 'vitest';
import { asiLink, CATEGORIES, findProducts, PRODUCTS } from '../src/products';

const first = (q: string) => findProducts(q)[0]?.is;

it('has a complete, unique list in every category', () => {
  for (const p of PRODUCTS) expect(p.is && p.pl && p.en, JSON.stringify(p)).toBeTruthy();
  expect(new Set(PRODUCTS.map((p) => p.is)).size).toBe(PRODUCTS.length);
  for (const c of CATEGORIES) expect(PRODUCTS.some((p) => p.category === c), c).toBe(true);
});
it('finds a product by its name in each language', () => {
  for (const p of PRODUCTS) for (const name of [p.pl, p.en, p.is]) expect(findProducts(name), name).toContain(p);
});
it('puts the closest match first and ignores accents', () => {
  expect(first('masło')).toBe('smjör');
  expect(first('maslo')).toBe('smjör');
  expect(first('MASŁO ORZECHOWE')).toBe('hnetusmjör');
  expect(first('smjor')).toBe('smjör');
  expect(first('butter')).toBe('smjör');
  expect(first('pieluch')).toBe('bleiur');
  expect(first('ser')).toBeDefined();
  expect(first('cukier')).toBe('sykur');
  expect(findProducts('mielone').map((p) => p.is)).toContain('nautahakk');
});
it('never links a word too short for ASÍ', () => {
  for (const p of PRODUCTS) expect(p.search.length, p.is).toBeGreaterThan(3);
  expect(PRODUCTS.find((p) => p.is === 'egg')?.search).toBe('stór egg');
});
it('returns nothing for blank or unknown text', () => {
  expect(findProducts('  ')).toEqual([]);
  expect(findProducts('qqqq')).toEqual([]);
});
it('builds a safe link', () => {
  expect(asiLink('smjör')).toBe('https://verdlagseftirlit.is/dashboard/search/smj%C3%B6r/');
  expect(asiLink(' a/../b?c#d ')).toBe('https://verdlagseftirlit.is/dashboard/search/a%20..%20b%20c%20d/');
});
