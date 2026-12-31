import { parseStations, type Station } from './stations';

const FEED = 'https://raw.githubusercontent.com/gasvaktin/gasvaktin/master/vaktin/';
const SAVED = 'prices.v1';
const FRESH_MS = 5 * 60_000;
const COMPANIES: Record<string, string> = {
  ao: 'Atlantsolía', co: 'Costco Iceland', n1: 'N1', ob: 'ÓB', ol: 'Olís', or: 'Orkan',
};

export interface Snapshot { stations: Station[]; fetchedAt: number }

/** localStorage can be blocked (private mode); the page then works without remembering. */
export function readLocal(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
export function writeLocal(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* not remembered */ }
}

async function getJson(file: string, cache: RequestCache): Promise<unknown> {
  const res = await fetch(FEED + file, { cache, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  return res.json();
}

export function loadSaved(): Snapshot | null {
  try {
    const { raw, fetchedAt } = JSON.parse(readLocal(SAVED) ?? '');
    const stations = parseStations(raw);
    return stations.length && Number.isFinite(fetchedAt) ? { stations, fetchedAt } : null;
  } catch {
    return null;
  }
}

/** Downloads prices and saves them. A failed or empty download leaves the saved copy alone. */
export async function fetchPrices(now = Date.now()): Promise<Snapshot> {
  const raw = await getJson('gas.min.json', 'no-cache');
  const stations = parseStations(raw);
  if (!stations.length) throw new Error('No usable stations in the feed');
  writeLocal(SAVED, JSON.stringify({ raw, fetchedAt: now }));
  return { stations, fetchedAt: now };
}

export function isStale(s: Snapshot, now: number): boolean {
  const age = now - s.fetchedAt;
  return age < 0 || age >= FRESH_MS;
}

/** When each company last changed a price. The feed uses Icelandic time, which is UTC all year. */
export async function fetchLastChanges(): Promise<Record<string, number>> {
  const raw = (await getJson('trends.min.json', 'default')) as Record<string, unknown>;
  const out: Record<string, number> = {};
  for (const [key, company] of Object.entries(COMPANIES)) {
    const entries = raw?.[key];
    const last = Array.isArray(entries) ? entries.at(-1)?.timestamp : undefined;
    const at = typeof last === 'string' ? Date.parse(`${last}Z`) : NaN;
    if (Number.isFinite(at)) out[company] = at;
  }
  return out;
}
