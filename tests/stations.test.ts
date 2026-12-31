import { describe, expect, it } from 'vitest';
import { distanceKm, listStations, parseStations, type ListOptions } from '../src/stations';

const raw = (key: string, over: Record<string, unknown> = {}) => ({
  key, name: key, company: 'N1', geo: { lat: 64.1, lon: -21.9 },
  bensin95: 260, bensin95_discount: null, diesel: 320, diesel_discount: null, ...over,
});
const parse = (...s: unknown[]) => parseStations({ stations: s });
const opts = (o: Partial<ListOptions> = {}): ListOptions =>
  ({ fuel: 'bensin95', card: false, origin: null, radiusKm: null, query: '', ...o });
const keys = (rows: { station: { key: string } }[]) => rows.map((r) => r.station.key);

describe('parseStations', () => {
  it('skips broken stations and keeps the rest', () => {
    const s = parse(raw('ok'), null, 'x', raw('noprice', { bensin95: null }), raw('zero', { diesel: 0 }),
      raw('text', { bensin95: '260' }), raw('nogeo', { geo: null }), raw('badgeo', { geo: { lat: 640, lon: 1 } }),
      raw('noname', { name: undefined }));
    expect(s.map((x) => x.key)).toEqual(['ok']);
  });
  it('returns nothing for an unexpected shape', () => {
    for (const bad of [null, [], {}, { stations: 'x' }, 'x']) expect(parseStations(bad)).toEqual([]);
  });
  it('ignores a discount that is not lower than the price', () => {
    const [s] = parse(raw('a', { bensin95_discount: 260, diesel_discount: 300 }));
    expect(s!.bensin95Discount).toBeNull();
    expect(s!.dieselDiscount).toBe(300);
  });
});

describe('listStations', () => {
  it('sorts by the selected fuel, cheapest first', () => {
    const s = parse(raw('a', { bensin95: 250, diesel: 310 }), raw('b', { bensin95: 240, diesel: 330 }));
    expect(keys(listStations(s, opts()))).toEqual(['b', 'a']);
    expect(keys(listStations(s, opts({ fuel: 'diesel' })))).toEqual(['a', 'b']);
  });
  it('puts the nearer station first when prices are equal', () => {
    const s = parse(raw('far', { geo: { lat: 64.5, lon: -21.9 } }), raw('near', { geo: { lat: 64.11, lon: -21.9 } }));
    expect(keys(listStations(s, opts({ origin: { lat: 64.1, lon: -21.9 } })))).toEqual(['near', 'far']);
  });
  it('uses card prices only when asked, and falls back when there is none', () => {
    const s = parse(raw('a', { bensin95: 250 }), raw('b', { bensin95: 255, bensin95_discount: 240 }));
    expect(listStations(s, opts()).map((r) => [r.station.key, r.price, r.discounted])).toEqual([['a', 250, false], ['b', 255, false]]);
    expect(listStations(s, opts({ card: true })).map((r) => [r.station.key, r.price, r.discounted])).toEqual([['b', 240, true], ['a', 250, false]]);
  });
  it('applies the radius only when the location is known and nothing is searched', () => {
    const s = parse(raw('near'), raw('Akureyri', { geo: { lat: 65.68, lon: -18.1 } }));
    const origin = { lat: 64.1, lon: -21.9 };
    expect(keys(listStations(s, opts({ origin, radiusKm: 10 })))).toEqual(['near']);
    expect(listStations(s, opts({ radiusKm: 10 }))).toHaveLength(2);
    expect(keys(listStations(s, opts({ origin, radiusKm: 10, query: 'akureyri' })))).toEqual(['Akureyri']);
  });
  it('finds names and companies typed without Icelandic letters', () => {
    const s = parse(raw('Kópavogur'), raw('Þingeyri'), raw('Bæjarlind'), raw('Hella', { company: 'Olís' }), raw('Norðlingaholt'));
    const find = (query: string) => keys(listStations(s, opts({ query })));
    expect(find('kopavogur')).toEqual(['Kópavogur']);
    expect(find(' KÓPAVOGUR ')).toEqual(['Kópavogur']);
    expect(find('thingeyri')).toEqual(['Þingeyri']);
    expect(find('baejar')).toEqual(['Bæjarlind']);
    expect(find('nordling')).toEqual(['Norðlingaholt']);
    expect(find('olis hella')).toEqual(['Hella']);
    expect(find('xyz')).toEqual([]);
  });
});

it('measures distance', () => {
  expect(distanceKm({ lat: 64.1466, lon: -21.9426 }, { lat: 65.6885, lon: -18.1262 })).toBeCloseTo(249, -1);
  expect(distanceKm({ lat: 64, lon: -21 }, { lat: 64, lon: -21 })).toBe(0);
});
