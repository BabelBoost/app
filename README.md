# Tanie paliwo w Islandii

Strona na telefon pokazująca najtańsze stacje paliw w Islandii, po polsku, angielsku i islandzku. To pierwszy etap porównywarki cen; ceny w sklepach dojdą po uzyskaniu zgód na użycie ich danych.

- [Projekt](docs/superpowers/specs/2026-12-31-porownywarka-cen-islandia-design.md)
- [Plan prac](docs/superpowers/plans/2026-12-31-fuel-prices.md)

## Uruchomienie

```bash
npm install
npm run dev
```

| Polecenie | Co robi |
|---|---|
| `npm test` | testy reguł, danych i języków |
| `npm run build` | gotowa strona w katalogu `dist/` |
| `npm run build:shop` | kod do wklejenia w sklepie Payhip: `embed/fuel-prices.html` |
| `npm run check` | test zbudowanej strony w przeglądarce (wymaga globalnie zainstalowanego Playwright) |

Strona działa w sklepie Payhip jako sekcja „Embed Code”. Po każdej zmianie uruchom `npm run build:shop` i wklej na nowo zawartość `embed/fuel-prices.html`.

Teksty są w `src/locales/`, po jednym pliku na język.

## Dane

Ceny pochodzą z projektu [Gasvaktin](https://github.com/gasvaktin/gasvaktin) (licencja MIT). Krój pisma: Overpass (SIL OFL). Strona nie ma serwera ani analityki, a lokalizacja użytkownika nie opuszcza urządzenia.
