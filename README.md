# Porównywarka cen w Islandii

Strona na telefon po polsku, angielsku i islandzku. Dział „Produkty” podaje islandzkie nazwy i otwiera porównanie cen na stronie ASÍ, a dział „Paliwo” pokazuje najtańsze stacje. Ceny produktów w samej aplikacji dojdą po uzyskaniu zgód na użycie danych.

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

## Publikacja strony

Każda zmiana na gałęzi `main` uruchamia testy i publikuje stronę na GitHub Pages (`.github/workflows/pages.yml`). Wcześniej trzeba raz ustawić **Settings → Pages → Source: GitHub Actions**. Stronę można zainstalować na telefonie z menu przeglądarki.
