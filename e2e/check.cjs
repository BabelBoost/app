// Browser check of the built page: npm run build && npm run build:shop, then npm run check.
// Uses a globally installed Playwright. SHOTS=<dir> saves screenshots, FEED=<file> uses a real feed for them.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { chromium } = require('playwright');

const st = (key, company, name, lat, lon, b, bd, d) => ({ key, company, name, geo: { lat, lon }, bensin95: b, bensin95_discount: bd, diesel: d, diesel_discount: null });
const stations = [
  st('co', 'Costco Iceland', 'Kauptún', 64.067, -21.9, 212, null, 280),
  st('o1', 'Orkan', 'Dalvegur', 64.105, -21.88, 232, null, 300),
  st('n1', 'N1', 'Lækjargata', 64.066, -21.95, 260, 230, 299),
  st('ob', 'ÓB', 'Akureyri', 65.68, -18.1, 250, 240, 310),
  st('xx', 'Olís', '<img src=x onerror=window.pwned=1>', 64.14, -21.9, 262, null, 330),
  ...Array.from({ length: 40 }, (_, i) => st(`f${i}`, 'N1', `Far ${i}`, 65.5, -14 - i / 100, 263.4, null, 324)),
];
const REYKJAVIK = { latitude: 64.1, longitude: -21.9 };

(async () => {
  const { preview } = await import('vite');
  const server = await preview({ preview: { port: 4179, strictPort: true } });
  const URL_ = 'http://localhost:4179/';
  const browser = await chromium.launch();
  let failures = 0;

  const running = [];
  const check = async (...args) => { running.push(runCheck(...args)); };
  async function runCheck(name, run, options = {}) {
    const { view, ...browserOptions } = options;
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'pl-PL', serviceWorkers: 'block', ...browserOptions });
    if (view !== 'products') await context.addInitScript(() => { localStorage.view ??= 'fuel'; });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const env = { feed: { stations }, down: false, trends: { n1: [{ timestamp: '2026-01-02T10:00' }] }, trendCalls: 0, outside: [], errors: [] };
    page.on('pageerror', (e) => env.errors.push(e.message));
    await context.route((u) => u.origin !== 'http://localhost:4179', (route) => {
      const url = route.request().url();
      if (env.down) return route.abort();
      if (url.endsWith('gas.min.json')) return route.fulfill({ json: env.feed, headers: { 'access-control-allow-origin': '*' } });
      if (url.endsWith('trends.min.json')) { env.trendCalls++; return route.fulfill({ json: env.trends, headers: { 'access-control-allow-origin': '*' } }); }
      env.outside.push(url);
      return route.abort();
    });
    try {
      await run(page, env, context);
      assert.deepEqual(env.errors, []);
      assert.deepEqual(env.outside, [], 'unexpected requests');
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(wide <= 0, `overflows by ${wide}px`);
      console.log('ok  ', name);
    } catch (e) { failures++; console.log('FAIL', name, '\n    ', e.message); }
    await context.close();
  }
  const signName = (p) => p.locator('.sign-name').textContent();
  const names = (p) => p.locator('.stations .name').allTextContents();

  await check('lists, switches fuel and card, remembers choices', async (p) => {
    await p.goto(URL_);
    await p.locator('.sign').waitFor();
    assert.equal(await signName(p), 'Costco Iceland Kauptún');
    assert.match(await p.locator('.sign').textContent(), /Tylko dla członków Costco/);
    assert.equal((await names(p))[0], 'Orkan Dalvegur');
    assert.match(await p.locator('.fetched').textContent(), /Pobrano: \d\d:\d\d/);
    assert.equal(await p.locator('.stations li').count(), 30);
    await p.click('#more');
    assert.equal(await p.locator('.stations li').count(), 44);
    await p.locator('#card').check();
    assert.equal((await names(p))[0], 'N1 Lækjargata');
    assert.match(await p.locator('.stations li').first().textContent(), /230,0.*z kartą/);
    await p.locator('#fuel-diesel').check();
    assert.equal((await names(p))[0], 'N1 Lækjargata');
    await p.locator('#lang-is').check();
    assert.equal(await p.locator('h1').textContent(), 'Verðsamanburður á Íslandi');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'lang-is');
    await p.reload();
    assert.equal(await p.locator('html').getAttribute('lang'), 'is');
    assert.ok(await p.locator('#fuel-diesel').isChecked());
    assert.ok(await p.locator('#card').isChecked());
  });
  await check('opens on products, finds them in Polish and links to ASÍ', async (p, env) => {
    const asi = (w) => `https://verdlagseftirlit.is/dashboard/search/${encodeURIComponent(w)}/`;
    let fuelCalls = 0;
    p.on('request', (r) => { if (r.url().endsWith('gas.min.json')) fuelCalls++; });
    await p.goto(URL_);
    assert.equal(await p.locator('h1').textContent(), 'Porównywarka cen w Islandii');
    assert.match(await p.locator('.products').textContent(), /mleko/);
    await p.locator('#product-search').pressSequentially('maslo');
    const row = p.locator('.product').first();
    assert.match(await row.textContent(), /masło.*smjör/);
    assert.equal(await row.getAttribute('href'), asi('smjör'));
    assert.equal(await row.getAttribute('rel'), 'noopener noreferrer');
    await p.fill('#product-search', 'wazon');
    assert.equal(await p.getByRole('link', { name: 'Szukaj w ASÍ: wazon' }).getAttribute('href'), asi('wazon'));
    await p.locator('#category-pets').check();
    assert.equal(await p.locator('#product-search').inputValue(), '');
    assert.equal(await p.locator('.product').count(), 4);
    assert.equal(fuelCalls, 0);
    await p.locator('#view-fuel').check();
    await p.locator('.sign').waitFor();
    await p.reload();
    await p.locator('.sign').waitFor();
    await p.locator('#view-products').check();
    await p.locator('#lang-is').check();
    assert.equal(await p.locator('.plate').count(), 0);
  }, { view: 'products' });
  await check('products fit a 320 px screen in every language', async (p) => {
    await p.goto(URL_);
    for (const l of ['pl', 'en', 'is']) for (const c of ['pantry', 'cleaning', 'dairy']) {
      await p.locator(`#lang-${l}`).check();
      await p.locator(`#category-${c}`).check();
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${l} ${c}`);
    }
  }, { view: 'products', viewport: { width: 320, height: 640 } });
  await check('searches while typing, and shows markup in names as text', async (p) => {
    await p.goto(URL_);
    await p.locator('.sign').waitFor();
    await p.locator('#search').pressSequentially('akureyri');
    assert.deepEqual(await names(p), ['ÓB Akureyri']);
    await p.fill('#search', 'zzz');
    await p.getByRole('button', { name: 'Wyczyść wyszukiwanie' }).click();
    await p.fill('#search', 'olis');
    assert.deepEqual(await names(p), ['Olís <img src=x onerror=window.pwned=1>']);
    assert.equal(await p.evaluate(() => window.pwned), undefined);
  });
  await check('uses the location only after a tap and never sends it', async (p) => {
    await p.goto(URL_);
    await p.locator('.sign').waitFor();
    await p.click('#locate');
    await p.locator('#area').waitFor();
    assert.equal(await p.locator('#area').inputValue(), '10');
    assert.equal(await p.locator('.stations li').count(), 3);
    assert.match(await p.locator('.stations li').first().textContent(), /1,1 km/);
    await p.selectOption('#area', '');
    assert.equal(await p.locator('.stations li').count(), 30);
    assert.doesNotMatch(await p.evaluate(() => JSON.stringify({ ...localStorage })), /21\.9001/);
    const href = await p.locator('.navigate').first().getAttribute('href');
    assert.equal(href, 'https://www.google.com/maps/dir/?api=1&destination=64.067,-21.9');
  }, { geolocation: { latitude: 64.1, longitude: -21.9001 }, permissions: ['geolocation'] });
  await check('offers a wider area when nothing is near', async (p) => {
    await p.goto(URL_);
    await p.click('#locate');
    await p.getByRole('button', { name: 'Pokaż: Do 25 km' }).click();
    assert.equal(await p.locator('#area').inputValue(), '25');
    assert.equal(await signName(p), 'ÓB Akureyri');
  }, { geolocation: { latitude: 65.53, longitude: -18.1 }, permissions: ['geolocation'] });
  await check('refused location keeps the full list', async (p) => {
    await p.goto(URL_);
    await p.locator('.sign').waitFor();
    await p.click('#locate');
    await p.getByText('Nie udało się ustalić lokalizacji').waitFor();
    assert.equal(await p.locator('.stations li').count(), 30);
  });
  await check('loads the last change only when asked', async (p, env) => {
    await p.goto(URL_);
    await p.locator('.sign').waitFor();
    assert.equal(env.trendCalls, 0);
    await p.click('#s-n1');
    await p.getByText('Sieć ostatnio zmieniła ceny: 2.1.2026, 10:00').waitFor();
    assert.match(await p.locator('.stations .facts').textContent(), /Z kartą lub brelokiem: 230,0 kr\/l/);
    await p.click('#s-o1');
    assert.equal(env.trendCalls, 1);
  });
  await check('shows saved prices with a warning when the feed is down', async (p, env) => {
    await p.goto(URL_);
    await p.locator('.sign').waitFor();
    await p.evaluate(() => {
      const s = JSON.parse(localStorage['prices.v1']);
      localStorage['prices.v1'] = JSON.stringify({ ...s, fetchedAt: Date.UTC(2026, 0, 5, 8, 7) });
    });
    env.down = true;
    await p.reload();
    await p.getByText('Pokazuję ceny pobrane: 5.1.2026, 08:07').waitFor();
    assert.equal(await signName(p), 'Costco Iceland Kauptún');
    env.down = false;
    await p.click('#refresh');
    await p.getByText(/^Pobrano: \d\d:\d\d$/).waitFor();
  });
  await check('explains a failure without saved prices and retries', async (p, env) => {
    env.feed = { stations: [] };
    await p.goto(URL_);
    await p.getByText('Nie udało się pobrać cen.').waitFor();
    env.feed = { stations };
    await p.getByRole('button', { name: 'Spróbuj ponownie' }).click();
    await p.locator('.sign').waitFor();
  });
  await check('opens offline after one visit', async (p, env, context) => {
    await p.goto(URL_);
    await p.locator('.sign').waitFor();
    await p.waitForFunction(async () => (await (await caches.open('shell-v1')).keys()).some((r) => r.url.endsWith('.js')));
    await p.waitForTimeout(500);
    env.down = true;
    await context.setOffline(true);
    await p.reload();
    await p.getByText('Nie udało się pobrać nowych cen').or(p.getByText(/^Pobrano/)).waitFor();
    assert.equal(await signName(p), 'Costco Iceland Kauptún');
    await p.waitForFunction(() => [...document.fonts].some((f) => f.status === 'loaded'));
  }, { serviceWorkers: 'allow' });
  await check('fits a 320 px screen in every language', async (p) => {
    await p.goto(URL_);
    for (const l of ['pl', 'en', 'is']) {
      await p.locator(`#lang-${l}`).check();
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), l);
    }
  }, { viewport: { width: 320, height: 640 } });

  await check('embedded in a shop theme keeps its own look', async (p) => {
    await p.route(`${URL_}shop`, (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"><title>Shop</title>
      <style>html{font-size:62.5%} body{margin:0;font-size:1.6rem;text-align:center} *{letter-spacing:5px} button,a,h2,li{color:red!important;display:none!important}</style>
      <h1>Shop header</h1>${readFileSync('embed/fuel-prices.html', 'utf8')}</html>` }));
    await p.goto(`${URL_}shop`);
    await p.locator('.sign').waitFor();
    assert.equal(await p.locator('.stations li').first().isVisible(), true);
    assert.equal(await p.locator('.sign-name').evaluate((e) => getComputedStyle(e).fontSize), '22px');
    assert.equal(await p.locator('h2').first().evaluate((e) => getComputedStyle(e).letterSpacing), 'normal');
    assert.equal(await p.locator('[data-fuel-prices]').evaluate((e) => getComputedStyle(e).backgroundColor), 'rgb(234, 240, 242)');
    assert.equal(await p.title(), 'Shop');
    await p.locator('#lang-en').check();
    assert.equal(await p.locator('html').getAttribute('lang'), 'en');
    assert.equal(await p.evaluate(() => document.querySelector('[data-fuel-prices]').shadowRoot.activeElement.id), 'lang-en');
    await p.locator('#search').pressSequentially('akureyri');
    assert.deepEqual(await names(p), ['ÓB Akureyri']);
    if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/shop.png` });
  }, { colorScheme: 'dark' });

  for (const [name, lang, colorScheme] of process.env.SHOTS ? [['products-pl', 'pl', 'light'], ['products-en-dark', 'en', 'dark']] : []) {
    await check(`screenshot ${name}`, async (p) => {
      await p.goto(URL_);
      await p.locator(`#lang-${lang}`).check();
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({ path: `${process.env.SHOTS}/${name}.png`, clip: { x: 0, y: 0, width: 390, height: 1300 }, fullPage: true });
    }, { view: 'products', colorScheme, deviceScaleFactor: 2 });
  }
  if (process.env.SHOTS) {
    const feed = process.env.FEED ? JSON.parse(readFileSync(process.env.FEED, 'utf8')) : { stations };
    for (const [name, lang, colorScheme] of [['pl-light', 'pl', 'light'], ['is-dark', 'is', 'dark']]) {
      await check(`screenshot ${name}`, async (p, env) => {
        env.feed = feed;
        await p.goto(URL_);
        await p.locator(`#lang-${lang}`).check();
        await p.click('#locate');
        await p.locator('#area').waitFor();
        await p.locator('.station').nth(1).click();
        await p.waitForTimeout(300);
        await p.screenshot({ path: `${process.env.SHOTS}/${name}.png`, clip: { x: 0, y: 0, width: 390, height: 1500 }, fullPage: true });
      }, { colorScheme, deviceScaleFactor: 2, geolocation: REYKJAVIK, permissions: ['geolocation'] });
    }
  }
  await Promise.all(running);
  await browser.close();
  await server.close();
  console.log(failures ? `${failures} failed` : 'all passed');
  process.exit(failures ? 1 : 0);
})();
