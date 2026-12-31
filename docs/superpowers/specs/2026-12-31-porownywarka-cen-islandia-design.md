# Porównywarka cen w Islandii: projekt, etap 1 (paliwa)

Status: zaakceptowany 2026-12-31.

## Po co i dla kogo

Publiczna strona dla Polaków mieszkających w Islandii. Docelowo porównuje ceny
w sklepach; etap 1 pokazuje ceny paliw, bo tylko te dane można dziś legalnie
publikować. Działająca strona ma też pomóc w rozmowach ze sklepami o zgodzie
na użycie ich cen.

Sukces: osoba z telefonem w kilka sekund widzi najtańszą stację w okolicy i
wie, czy podana cena wymaga karty lub breloka.

## Zakres etapu 1

- Lista stacji od najtańszej; przy równej cenie bliższa jest wyżej.
- Wybór paliwa: benzyna 95 albo diesel.
- Przełącznik „mam kartę/brelok”: domyślnie wyłączony. Po włączeniu lista używa
  ceny ze zniżką tam, gdzie istnieje, i oznacza ją jako cenę ze zniżką.
- Lokalizacja po naciśnięciu przycisku, z promieniem 5, 10, 25, 50 km albo cała
  Islandia. Domyślnie 10 km po włączeniu lokalizacji.
- Bez lokalizacji: cała Islandia oraz wyszukiwanie po nazwie stacji lub firmie.
  Wyszukiwanie działa także bez islandzkich znaków („Kopavogur”, „Olis”).
- Przycisk „Nawiguj” otwiera mapę telefonu ze współrzędnymi stacji.
- Języki: polski, angielski, islandzki. Przełącznik PL / EN / IS jest zawsze
  widoczny. Pierwszy wybór według języka przeglądarki, inny język daje polski.
  Wybór jest zapamiętany na urządzeniu. Nazwy stacji pozostają oryginalne.
- Stronę można dodać do ekranu głównego telefonu.
- Costco: stała informacja, że wymaga członkostwa, a cena jest wpisywana ręcznie
  i może być nieaktualna.
- Stopka: źródło danych Gasvaktin (z linkiem) i zastrzeżenie, że obowiązuje cena
  na dystrybutorze.

## Poza zakresem

- Ceny produktów spożywczych, koszyk, skaner kodów: osobne projekty w kolejnych
  etapach, publicznie dopiero po pisemnej zgodzie źródła.
- Konta, komentarze, ceny od użytkowników, powiadomienia, reklamy, wykresy.

Czego nie wolno zrobić: pokazać starej ceny jako bieżącej, opublikować cen
sklepu bez zgody, wysłać lokalizacji użytkownika na serwer.

## Podejścia

1. **Start od paliw, sklepy po zgodach (wybrane).** Szybko daje coś użytecznego;
   na początku brak cen jedzenia.
2. Ceny od użytkowników. Niezależne od sklepów, ale na starcie puste i wymagają
   serwera oraz moderacji.
3. Najpierw zgody. Najmniejsze ryzyko, ale do odpowiedzi nie ma nic.

## Dane

Źródło: `https://raw.githubusercontent.com/gasvaktin/gasvaktin/master/vaktin/gas.min.json`
(licencja MIT). Sprawdzone 2026-12-31: 243 stacje, wszystkie mają obie ceny
i współrzędne, 204 mają cenę ze zniżką; plik ma 44 kB, przeglądarka może go
pobrać bezpośrednio, a pamięć podręczna trwa 5 minut.

Pola stacji: `key`, `name`, `company`, `geo.lat`, `geo.lon`, `bensin95`,
`bensin95_discount`, `diesel`, `diesel_discount` (zniżki bywają `null`).

Aktualność:

- Gasvaktin deklaruje sprawdzanie co 15 minut, ale plik cen nie zawiera czasu
  sprawdzenia. Strona pisze więc „pobrano o 14:05”, nigdy „na żywo”.
- Data ostatniej zmiany cen firmy pochodzi z `vaktin/trends.min.json`
  (ostatni wpis firmy, pole `timestamp`). Plik ma 1,2 MB, więc jest pobierany
  dopiero po otwarciu szczegółów stacji. Jego brak nie blokuje strony.
- Klucze firm w tym pliku: `ao` Atlantsolía, `co` Costco, `n1` N1, `ob` ÓB,
  `ol` Olís, `or` Orkan.
- Dane odświeżają się przy otwarciu i powrocie do strony, nie częściej niż co
  5 minut, oraz po naciśnięciu przycisku.

## Sytuacje wyjątkowe

- Brak sieci lub błąd źródła: ostatnio pobrane ceny z wyraźną godziną i datą.
  Bez zapisanych cen: komunikat i przycisk „Spróbuj ponownie”.
- Odmowa lokalizacji: lista całej Islandii i krótka informacja.
- Brak stacji w promieniu: propozycja zwiększenia promienia.
- Stacja z niepoprawnymi danymi jest pomijana i nie psuje reszty listy.

## Wykonanie (decyzje autora projektu)

- Statyczna strona w TypeScript i Vite, bez serwera, bazy i analityki.
- Teksty w jednym pliku na język; test pilnuje, że wszystkie trzy mają te same
  klucze. Islandzkie teksty powinien przeczytać native speaker przed promocją.
- Liczby i daty w formacie wybranego języka.
- Testy: sortowanie, zniżki, odległość, wyszukiwanie, dane uszkodzone, tryb bez
  sieci, języki; do tego przejście całej strony w przeglądarce o szerokości
  telefonu.
- Hosting (decyzja właściciela, 2026-12-31): podstrona sklepu Payhip pod domeną
  babelboost.com, przez sekcję „Embed Code”. Kod jest jednym plikiem bez
  zewnętrznych skryptów i krojów pisma; właściciel wkleja go samodzielnie. W
  sklepie strona nie otwiera się bez internetu i nie ma własnej ikony aplikacji.
- Dostępność: obsługa klawiaturą, czytelny kontrast, jasny i ciemny motyw.

Do swobody wykonawcy: nazwa robocza, wygląd, układ plików.

## Dodatek: dział „Produkty” (zaakceptowany 2026-12-31)

- Aplikacja ma dwa działy: „Produkty” (domyślny) i „Paliwo”.
- Słownik ok. 160 codziennych produktów w trzech językach, w 11 kategoriach
  (`src/products.ts`). Wyszukiwanie działa bez znaków diakrytycznych.
- „Porównaj ceny” otwiera wyszukiwarkę ASÍ z islandzką nazwą. Aplikacja nie
  pobiera, nie zapisuje i nie pokazuje cen ASÍ ani sklepów, dopóki nie ma zgody.
- ASÍ nie zwraca wyników dla słów do 3 liter, więc takie produkty mają osobne
  hasło wyszukiwania (np. „egg” szuka „stór egg”).
- Po zgodzie: ceny w aplikacji, potem koszyk z najtańszym sklepem.
