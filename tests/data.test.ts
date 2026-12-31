import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fetchLastChanges, fetchPrices, isStale, loadSaved } from '../src/data';

const station = { key: 'a', name: 'A', company: 'N1', geo: { lat: 64, lon: -21 }, bensin95: 260, bensin95_discount: null, diesel: 320, diesel_discount: null };
const respond = (body: unknown, status = 200) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));

beforeEach(() => localStorage.clear());
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('fetches and saves prices', async () => {
  respond({ stations: [station] });
  const s = await fetchPrices(1000);
  expect(s.fetchedAt).toBe(1000);
  expect(loadSaved()).toEqual(s);
});
it('keeps the saved copy when the feed fails or is empty', async () => {
  respond({ stations: [station] });
  const good = await fetchPrices(1000);
  respond({ stations: [] });
  await expect(fetchPrices(2000)).rejects.toThrow();
  respond({}, 500);
  await expect(fetchPrices(2000)).rejects.toThrow();
  expect(loadSaved()).toEqual(good);
});
it('ignores a damaged saved copy', () => {
  for (const bad of ['{', 'null', '{"stations":"x","fetchedAt":1}', '{"stations":[{}],"fetchedAt":1}', '{"stations":[]}']) {
    localStorage.setItem('prices.v1', bad);
    expect(loadSaved()).toBeNull();
  }
});
it('works when storage is blocked', async () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
  respond({ stations: [station] });
  expect(loadSaved()).toBeNull();
  expect((await fetchPrices(1)).stations).toHaveLength(1);
});
it('is stale after five minutes, or if the clock went back', () => {
  const s = { stations: [], fetchedAt: 1_000_000 };
  expect(isStale(s, 1_000_000 + 299_999)).toBe(false);
  expect(isStale(s, 1_000_000 + 300_000)).toBe(true);
  expect(isStale(s, 0)).toBe(true);
});
it('reads the last price change per company', async () => {
  respond({ n1: [{ timestamp: '2026-12-01T10:00' }, { timestamp: '2026-12-29T10:00' }], co: [], or: 'x' });
  expect(await fetchLastChanges()).toEqual({ N1: Date.UTC(2026, 11, 29, 10) });
});
