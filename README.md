# Scraper Biletów Lotniczych

Prosty scraper do zbierania cen biletów lotniczych z Ryanair i Wizzair oparty na Node.js.

## Instalacja

```bash
npm install
```

## Użycie

### Metoda 1: Użycie skryptu run.sh (zalecane)

```bash
./run.sh <nazwa-konfiguracji>
```

Przykłady:
```bash
./run.sh londyn-majowka-2025
./run.sh apulia-wrzesien-2025
./run.sh bergamo-wielkanoc-2025
```

### Metoda 2: Bezpośrednie wywołanie Node.js

```bash
node src/index.js --trip=<nazwa-konfiguracji>
```

lub krócej:

```bash
node src/index.js <nazwa-konfiguracji>
```

### Sprawdzenie dostępnych konfiguracji

```bash
node src/index.js
```

## Konfiguracja

Wszystkie konfiguracje podróży znajdują się w pliku `config.json`.

### Struktura pliku config.json

```json
{
  "trips": {
    "nazwa-konfiguracji": {
      "airlines": ["ryanair", "wizzair"],
      "origins": ["GDN", "POZ", "WMI"],
      "destinations": ["STN", "LTN"],
      "departureDateRange": ["2025-04-30", "2025-05-01"],
      "arrivalDateRange": ["2025-05-03", "2025-05-04"],
      "numPassengers": 1,
      "outputFolder": "output/nazwa-folderu"
    }
  }
}
```

### Dodawanie nowej konfiguracji

1. Otwórz plik `config.json`
2. Dodaj nowy wpis w sekcji `trips`:

```json
"twoja-nowa-trasa": {
  "airlines": ["ryanair", "wizzair"],
  "origins": ["GDN", "POZ"],
  "destinations": ["FCO", "CIA"],
  "departureDateRange": ["2026-06-01", "2026-06-02"],
  "arrivalDateRange": ["2026-06-08", "2026-06-09"],
  "numPassengers": 2,
  "outputFolder": "output/rzym-czerwiec-2026"
}
```

3. Uruchom: `./run.sh twoja-nowa-trasa`

## Format wyjściowy

Wyniki są zapisywane jako pliki CSV w folderze określonym w konfiguracji. Nazwa pliku zawiera timestamp wykonania (format: `YYYYMMDD-HHMMSS.csv`).

## Parametry konfiguracji

- **origins** - lista kodów IATA lotnisk startowych
- **destinations** - lista kodów IATA lotnisk docelowych
- **departureDateRange** - zakres dat wylotu, inkluzywnie (format: `["YYYY-MM-DD", "YYYY-MM-DD"]`)
- **arrivalDateRange** - zakres dat powrotu, inkluzywnie (format: `["YYYY-MM-DD", "YYYY-MM-DD"]`)
- **numPassengers** - liczba pasażerów (domyślnie: 1)
- **airlines** - lista linii do sprawdzenia: `ryanair`, `wizzair` (domyślnie: wszystkie obsługiwane linie)
- **outputFolder** - folder na pliki CSV z wynikami

## Wizzair

Wizzair jest obsługiwany przez endpoint timetable API, a nie przez scrapowanie DOM. Przed pierwszym zapytaniem scraper automatycznie odczytuje aktualną wersję API z konfiguracji oficjalnej strony Wizzair i używa jej do końca procesu.

W razie potrzeby możesz wyłączyć automatyczne wykrywanie i wymusić konkretną wersję zmienną środowiskową:

```bash
WIZZAIR_API_VERSION=29.7.1 ./run.sh londyn-czerwiec-2026
```

Jeśli wykrywanie jest chwilowo niedostępne, scraper używa zapasowej wersji API. Przy limitowaniu API Wizzair ponawia request z krótkim opóźnieniem i przechodzi dalej, jeśli dana trasa nadal zwraca błąd.

## Generowanie tabelki dla małżonki

Po zebraniu danych możesz wygenerować ładną tabelkę z najlepszymi ofertami:

```bash
./table.sh <nazwa-konfiguracji>
```

Przykład:
```bash
./table.sh sardynia-sierpien-2026
```

Skrypt wyświetli:
- 📅 Pogrupowane loty według dat
- ✈️ Nazwy miast zamiast kodów lotnisk
- 🥇🥈🥉 Najlepsze oferty według ceny
- Przejrzysty format z godzinami i cenami

## Mapowanie lotnisk

Plik [airports.json](airports.json) zawiera mapowanie kodów IATA lotnisk na przyjazne nazwy miast. Dla polskich lotnisk przechowuje też odległość i bazowy oraz buforowany czas dojazdu z Bydgoszczy, a także datowany szacunek parkingu.

```json
"POZ": {
  "city": "Poznań",
  "country": "Polska",
  "travelFromBydgoszcz": {
    "distanceKm": 155,
    "driveTimeMinutes": 120,
    "bufferedDriveTimeMinutes": 150
  },
  "parking": {
    "estimatedCostPln": 200,
    "durationDays": 7,
    "updatedAt": "2026-07-23",
    "source": "https://poznanairport.pl/parking/cennik/"
  }
}
```

Ogólne założenia podróży znajdują się w [travel-profile.json](travel-profile.json): domyślne 2 osoby i 2 bagaże rejestrowane, szacunkowe opłaty bagażowe, dopuszczalne godziny wyjazdu i powrotu do domu, reguła bufora drogowego, wartość czasu, koszt hotelu oraz cena paliwa. Skill analityczny odświeża paliwo po 30 dniach, a bagaż i parkingi po 90 dniach lub wcześniej, jeśli cena może zmienić rekomendację.

## Stare skrypty

This project is licensed under the MIT License. See the LICENSE file for details.
