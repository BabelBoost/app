# Fuel Prices (stage 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A public phone-first page in Polish, English and Icelandic listing the cheapest fuel stations in Iceland.

**Architecture:** Static page, no server. Pure modules (stations, data, i18n) hold the rules and are unit tested; `main.ts` renders them. A small service worker keeps the page shell available offline; prices are kept in localStorage.

**Tech Stack:** TypeScript, Vite, Vitest with jsdom; browser check with the preinstalled Playwright.

**Spec:** `docs/superpowers/specs/2026-12-31-porownywarka-cen-islandia-design.md`

## Global Constraints

- Never label a price as live; show the time it was fetched.
- The user's location never leaves the device and is not stored.
- No analytics, no third-party requests other than the two Gasvaktin files.
- Languages `pl`, `en`, `is`; unknown browser language gives `pl`.
- Refresh at most every 5 minutes unless the user presses the button.
- Relative asset paths, so the page works under `/app/`.

## Review Focus

- Feed is valid JSON but holds no usable station: treat as an error, keep the saved prices.
- localStorage is blocked or holds garbage: page still works.
- Discount missing for a station while the card switch is on: normal price, unlabelled.
- Location answer arrives late or is refused: the all-Iceland list stays usable.
- Station names contain HTML characters: shown as text.

### Task 1: Station rules

**Files:** create `package.json`, `tsconfig.json`, `vite.config.ts`, `src/stations.ts`; test `tests/stations.test.ts`

**Interfaces, produces:**
- `type Fuel = 'bensin95' | 'diesel'`; `interface Station { key; name; company; lat; lon; bensin95; bensin95Discount: number|null; diesel; dieselDiscount: number|null }`
- `parseStations(raw: unknown): Station[]` skips invalid stations
- `distanceKm(a: Point, b: Point): number`
- `listStations(stations, { fuel, card, origin, radiusKm, query }): Row[]`, `Row = { station; price; discounted: boolean; km: number|null }`

- [x] Write failing tests: invalid stations skipped; cheapest first, ties nearest first; card on uses discount and marks it, missing discount falls back; radius excludes; radius ignored without origin; `kopavogur` finds `Kópavogur`, `olis` finds `Olís`, `thingeyri` finds `Þingeyri`; Reykjavík to Akureyri is about 249 km
- [x] Run `npm test`, expect failure; implement; expect pass; commit

### Task 2: Data and saved prices

**Files:** create `src/data.ts`; test `tests/data.test.ts`

**Interfaces, produces:**
- `interface Snapshot { stations: Station[]; fetchedAt: number }`
- `loadSaved(): Snapshot | null`, `fetchPrices(now?): Promise<Snapshot>` (saves; throws on HTTP error or no usable station), `isStale(s, now): boolean` (5 minutes)
- `fetchLastChanges(): Promise<Record<string, string>>` company name to timestamp

- [x] Write failing tests for each, including garbage and blocked storage and an empty feed leaving the saved copy intact
- [x] Implement, pass, commit

### Task 3: Languages

**Files:** create `src/i18n.ts`, `src/locales/{pl,en,is}.ts`; test `tests/i18n.test.ts`

**Interfaces, produces:** `type Lang`; `detectLang(saved, browser: readonly string[]): Lang`; `t(lang, key, vars?)`; `formatPrice`, `formatKm`, `formatDateTime`

- [x] Failing tests: same keys and placeholders in all files; saved choice wins; `de` gives `pl`; formats per language
- [x] Implement, pass, commit

### Task 4: Page

**Files:** create `index.html`, `src/main.ts`, `src/style.css`, `public/manifest.webmanifest`, `public/sw.js`, icons, `README.md`; test `e2e/check.cjs`

- [x] Build the page with every item in the spec's scope and exceptional-situation sections
- [x] Browser check at 390 px: list, fuel, card, search, radius, language and persistence, refused location, details with last change, feed error with and without saved prices, offline reload, HTML in a name, no horizontal overflow, no unexpected requests
- [x] Look at screenshots in light and dark; run `npm test`, `npm run build`; commit and push
