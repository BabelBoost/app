export type Fuel = 'bensin95' | 'diesel';
export interface Point { lat: number; lon: number }
export interface Station extends Point {
  key: string;
  name: string;
  company: string;
  bensin95: number;
  bensin95Discount: number | null;
  diesel: number;
  dieselDiscount: number | null;
}
export interface ListOptions {
  fuel: Fuel;
  card: boolean;
  origin: Point | null;
  /** null means all of Iceland */
  radiusKm: number | null;
  query: string;
}
export interface Row { station: Station; price: number; discounted: boolean; km: number | null }

type Fields = Record<string, unknown>;
const isObject = (v: unknown): v is Fields => typeof v === 'object' && v !== null;
const isPrice = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
const within = (v: unknown, max: number): v is number => typeof v === 'number' && Math.abs(v) <= max;
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const discountOf = (v: unknown, price: number) => (isPrice(v) && v < price ? v : null);

function parseStation(v: unknown): Station | null {
  if (!isObject(v) || !isObject(v.geo)) return null;
  const { key, name, company, bensin95, diesel, geo } = v;
  if (!isText(key) || !isText(name) || !isText(company)) return null;
  if (!isPrice(bensin95) || !isPrice(diesel)) return null;
  if (!within(geo.lat, 90) || !within(geo.lon, 180)) return null;
  return {
    key, name, company, lat: geo.lat, lon: geo.lon, bensin95, diesel,
    bensin95Discount: discountOf(v.bensin95_discount, bensin95),
    dieselDiscount: discountOf(v.diesel_discount, diesel),
  };
}

/** Reads the Gasvaktin feed. Broken stations are skipped so they cannot hide the good ones. */
export function parseStations(raw: unknown): Station[] {
  if (!isObject(raw) || !Array.isArray(raw.stations)) return [];
  return raw.stations.map(parseStation).filter((s) => s !== null);
}

export function distanceKm(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

const LETTERS: Record<string, string> = { ð: 'd', þ: 'th', æ: 'ae', ł: 'l' };
export const plain = (s: string) =>
  s.toLowerCase().replace(/[ðþæł]/g, (c) => LETTERS[c]!).normalize('NFD').replace(/\p{M}/gu, '');

export function discountFor(s: Station, fuel: Fuel): number | null {
  return fuel === 'diesel' ? s.dieselDiscount : s.bensin95Discount;
}

/** Cheapest first; equal prices put the nearer station first. A search covers all of Iceland. */
export function listStations(stations: Station[], o: ListOptions): Row[] {
  const words = plain(o.query).split(/\s+/).filter(Boolean);
  return stations
    .map((station): Row => {
      const discount = o.card ? discountFor(station, o.fuel) : null;
      return {
        station,
        price: discount ?? station[o.fuel],
        discounted: discount !== null,
        km: o.origin && distanceKm(o.origin, station),
      };
    })
    .filter(({ station, km }) => {
      if (words.length) {
        const text = plain(`${station.company} ${station.name}`);
        return words.every((w) => text.includes(w));
      }
      return km === null || o.radiusKm === null || km <= o.radiusKm;
    })
    .sort((a, b) => a.price - b.price || (a.km ?? 0) - (b.km ?? 0)
      || a.station.name.localeCompare(b.station.name, 'is'));
}
