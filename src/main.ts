import '@fontsource-variable/overpass/wght.css';
import './style.css';
import { fetchLastChanges, fetchPrices, isStale, loadSaved, readLocal, writeLocal } from './data';
import { h } from './dom';
import { detectLang, formatDateTime, formatKm, formatPrice, LANGS, t, type Lang, type TextKey } from './i18n';
import { discountFor, listStations, type Fuel, type Point, type Row } from './stations';

const RADII = [5, 10, 25, 50];
const PAGE = 30;

const state = {
  lang: detectLang(readLocal('lang'), navigator.languages ?? []),
  fuel: (readLocal('fuel') === 'diesel' ? 'diesel' : 'bensin95') as Fuel,
  card: readLocal('card') === 'yes',
  prices: loadSaved(),
  loading: false,
  failed: false,
  origin: null as Point | null,
  locating: false,
  locateFailed: false,
  radiusKm: null as number | null,
  query: '',
  limit: PAGE,
  open: new Set<string>(),
  changes: 'idle' as 'idle' | 'loading' | 'failed' | Record<string, number>,
};

const app = document.querySelector<HTMLElement>('#app')!;
const results = h('main', { id: 'results' });
const tr = (key: TextKey, vars?: Record<string, string | number>) => t(state.lang, key, vars);
const when = (at: number) => formatDateTime(state.lang, at, Date.now());
const areaName = (km: number | null) => (km === null ? tr('allIceland') : tr('withinKm', { n: km }));

function rowsWithin(radiusKm: number | null): Row[] {
  return listStations(state.prices?.stations ?? [], { ...state, radiusKm });
}

/** Redraws part of the page and gives focus back to the same control. */
function redraw(draw: () => void) {
  const id = document.activeElement?.id;
  draw();
  if (id && document.activeElement?.id !== id) document.getElementById(id)?.focus({ preventScroll: true });
}

function update(change: Partial<typeof state>) {
  Object.assign(state, change);
  redraw(drawPage);
}
function updateResults(change: Partial<typeof state> = {}) {
  Object.assign(state, change);
  redraw(drawResults);
}

async function refresh() {
  if (state.loading) return;
  updateResults({ loading: true });
  try {
    updateResults({ prices: await fetchPrices(), failed: false, loading: false });
  } catch {
    updateResults({ failed: true, loading: false });
  }
}

function locate() {
  const fail = () => update({ locating: false, locateFailed: true });
  if (!navigator.geolocation) return fail();
  update({ locating: true, locateFailed: false });
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => update({
      origin: { lat: coords.latitude, lon: coords.longitude }, radiusKm: 10, locating: false, limit: PAGE,
    }),
    fail,
    { timeout: 15_000, maximumAge: 60_000 },
  );
}

function toggle(key: string) {
  if (!state.open.delete(key)) state.open.add(key);
  updateResults();
  if (state.open.has(key)) void loadChanges();
}

/** The history file is large, so it is fetched only when someone asks for it. */
async function loadChanges() {
  if (state.changes !== 'idle' && state.changes !== 'failed') return;
  updateResults({ changes: 'loading' });
  try {
    updateResults({ changes: await fetchLastChanges() });
  } catch {
    updateResults({ changes: 'failed' });
  }
}

const isCostco = (r: Row) => r.station.company.startsWith('Costco');
const nameOf = ({ station: s }: Row) => `${s.company} ${s.name}`;

function navigateLink(r: Row) {
  return h('a', {
    class: 'navigate',
    href: `https://www.google.com/maps/dir/?api=1&destination=${r.station.lat},${r.station.lon}`,
    target: '_blank', rel: 'noopener noreferrer', 'aria-label': tr('navigateTo', { name: nameOf(r) }),
  }, tr('navigate'));
}

function lastChangeText(company: string): string {
  if (state.changes === 'failed') return tr('noChange');
  if (typeof state.changes === 'string') return tr('loadingChange');
  const at = state.changes[company];
  return at === undefined ? tr('noChange') : tr('lastChange', { when: when(at) });
}

function facts(r: Row) {
  const discount = discountFor(r.station, state.fuel);
  const price = (n: number) => ({ price: formatPrice(state.lang, n) });
  return h('div', { class: 'facts' },
    !isCostco(r) && h('p', {}, r.discounted ? tr('withoutCard', price(r.station[state.fuel]))
      : discount === null ? tr('noCardPrice') : tr('cardPrice', price(discount))),
    isCostco(r) && h('p', {}, tr('costcoNote')),
    state.changes === 'idle'
      ? h('button', { id: 'check-change', type: 'button', onclick: () => void loadChanges() }, tr('checkChange'))
      : h('p', {}, lastChangeText(r.station.company)));
}

function meta(r: Row) {
  return h('span', { class: 'meta' },
    r.km !== null && h('span', {}, formatKm(state.lang, r.km)),
    r.discounted && h('span', { class: 'tag' }, tr('withCard')),
    isCostco(r) && h('span', { class: 'tag' }, tr('membersOnly')));
}

function sign(r: Row) {
  return h('section', { class: 'sign' },
    h('h2', {}, tr(state.origin && state.radiusKm !== null ? 'cheapestNear' : 'cheapest')),
    h('p', { class: 'sign-price' }, formatPrice(state.lang, r.price), h('span', {}, tr('perLitre'))),
    h('p', { class: 'sign-name' }, nameOf(r)),
    meta(r), facts(r), navigateLink(r));
}

function stationRow(r: Row) {
  const { key } = r.station;
  const open = state.open.has(key);
  return h('li', {},
    h('button', { id: `s-${key}`, class: 'station', type: 'button', 'aria-expanded': String(open), onclick: () => toggle(key) },
      h('span', { class: 'price' }, formatPrice(state.lang, r.price)),
      h('span', { class: 'who' }, h('span', { class: 'name' }, nameOf(r)), meta(r))),
    navigateLink(r),
    open && facts(r));
}

function emptyMessage() {
  if (state.query.trim()) {
    return h('div', { class: 'message' }, h('p', {}, tr('nothingFound', { query: state.query.trim() })),
      h('button', { type: 'button', onclick: () => update({ query: '' }) }, tr('clearSearch')));
  }
  const wider = RADII.find((km) => km > (state.radiusKm ?? 0) && rowsWithin(km).length) ?? null;
  return h('div', { class: 'message' }, h('p', {}, tr('nothingNear')),
    h('button', { type: 'button', onclick: () => update({ radiusKm: wider }) }, tr('widen', { area: areaName(wider) })));
}

function drawResults() {
  const { prices } = state;
  if (!prices) {
    results.replaceChildren(state.loading || !state.failed
      ? h('p', { class: 'message', role: 'status' }, tr('loading'))
      : h('div', { class: 'message', role: 'alert' }, h('p', {}, tr('noPrices')),
        h('button', { type: 'button', onclick: () => void refresh() }, tr('retry'))));
    return;
  }
  const rows = rowsWithin(state.radiusKm);
  const searching = state.query.trim() !== '';
  const [first] = rows;
  const listed = searching ? rows : rows.slice(1);
  results.replaceChildren(
    h('div', { class: 'fetched' },
      h('p', { role: 'status', class: state.failed ? 'warning' : '' },
        state.loading ? tr('loading') : tr(state.failed ? 'oldPrices' : 'fetched', { when: when(prices.fetchedAt) })),
      h('button', { id: 'refresh', type: 'button', onclick: () => void refresh() }, tr('refresh'))),
    ...(first ? [
      ...(searching ? [] : [sign(first)]),
      ...(listed.length ? [
        ...(searching ? [] : [h('h2', { class: 'more-title' }, tr('otherStations'))]),
        h('ul', { class: 'stations' }, ...listed.slice(0, state.limit).map(stationRow)),
      ] : []),
      ...(listed.length > state.limit ? [
        h('button', { id: 'more', class: 'more', type: 'button', onclick: () => updateResults({ limit: state.limit + PAGE }) }, tr('showMore')),
      ] : []),
    ] : [emptyMessage()]),
  );
}

function choice(name: string, value: string, label: string, checked: boolean, pick: () => void) {
  return h('label', {},
    h('input', { id: `${name}-${value}`, type: 'radio', name, value, checked, onchange: pick }), h('span', {}, label));
}

function pickLang(lang: Lang) {
  writeLocal('lang', lang);
  update({ lang });
}
function pickFuel(fuel: Fuel) {
  writeLocal('fuel', fuel);
  update({ fuel, limit: PAGE });
}
function pickCard(card: boolean) {
  writeLocal('card', card ? 'yes' : 'no');
  update({ card, limit: PAGE });
}

function areaControl() {
  if (!state.origin) {
    return h('button', { id: 'locate', class: 'locate', type: 'button', 'aria-disabled': String(state.locating),
      onclick: () => { if (!state.locating) locate(); } }, tr(state.locating ? 'locating' : 'locate'));
  }
  return h('label', { class: 'field' }, h('span', {}, tr('area')),
    h('select', { id: 'area', onchange: (e) => {
      const { value } = e.target as HTMLSelectElement;
      update({ radiusKm: value ? Number(value) : null, limit: PAGE });
    } }, ...[...RADII, null].map((km) =>
      h('option', { value: km === null ? '' : String(km), selected: km === state.radiusKm }, areaName(km)))));
}

function drawPage() {
  document.documentElement.lang = state.lang;
  document.title = tr('title');
  document.querySelector('meta[name=description]')?.setAttribute('content', tr('description'));
  const search = h('input', { id: 'search', type: 'search', autocomplete: 'off', enterkeyhint: 'search', oninput: (e) =>
    updateResults({ query: (e.target as HTMLInputElement).value, limit: PAGE }) });
  search.value = state.query;
  app.replaceChildren(
    h('header', {},
      h('h1', {}, tr('title')),
      h('fieldset', { class: 'langs' }, h('legend', {}, tr('language')),
        ...LANGS.map((l) => choice('lang', l, l.toUpperCase(), l === state.lang, () => pickLang(l))))),
    h('div', { class: 'controls' },
      h('fieldset', { class: 'fuels' }, h('legend', {}, tr('fuel')),
        choice('fuel', 'bensin95', tr('petrol'), state.fuel === 'bensin95', () => pickFuel('bensin95')),
        choice('fuel', 'diesel', tr('diesel'), state.fuel === 'diesel', () => pickFuel('diesel'))),
      h('label', { class: 'card' },
        h('input', { id: 'card', type: 'checkbox', checked: state.card, onchange: (e) => pickCard((e.target as HTMLInputElement).checked) }),
        h('span', {}, tr('card'), h('small', {}, tr('cardHint')))),
      areaControl(),
      state.locateFailed && h('p', { class: 'warning', role: 'alert' }, tr('locateFailed')),
      h('label', { class: 'field' }, h('span', {}, tr('search')), search)),
    results,
    h('footer', {},
      h('p', {}, tr('source'), ' ', h('a', { href: 'https://github.com/gasvaktin/gasvaktin', target: '_blank', rel: 'noopener noreferrer' }, 'Gasvaktin')),
      h('p', {}, tr('disclaimer'))));
  drawResults();
}

function refreshIfStale() {
  if (!state.prices || state.failed || isStale(state.prices, Date.now())) void refresh();
}

drawPage();
refreshIfStale();
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshIfStale(); });
window.addEventListener('online', refreshIfStale);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void (async () => {
    try {
      await navigator.serviceWorker.register('./sw.js');
      const { active } = await navigator.serviceWorker.ready;
      await document.fonts.ready;
      active?.postMessage([
        ...performance.getEntriesByType('resource').map((r) => r.name),
        ...['./manifest.webmanifest', './icon-192.png'].map((p) => new URL(p, location.href).href),
      ].filter((u) => u.startsWith(new URL('./', location.href).href) && !u.endsWith('/sw.js')));
    } catch { /* the page works without offline support */ }
  })();
}
