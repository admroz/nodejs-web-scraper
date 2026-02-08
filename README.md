# Scraper Biletów Ryanair

Prosty scraper do zbierania cen biletów lotniczych z Ryanair oparty na Node.js i Puppeteer.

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
      "origins": ["GDN", "POZ", "WMI"],
      "destinations": ["STN", "LTN"],
      "departureDates": ["2025-04-30", "2025-05-01"],
      "arrivalDates": ["2025-05-03", "2025-05-04"],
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
  "origins": ["GDN", "POZ"],
  "destinations": ["FCO", "CIA"],
  "departureDates": ["2026-06-01", "2026-06-02"],
  "arrivalDates": ["2026-06-08", "2026-06-09"],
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
- **departureDates** - lista dat wylotu (format: YYYY-MM-DD)
- **arrivalDates** - lista dat powrotu (format: YYYY-MM-DD)
- **numPassengers** - liczba pasażerów (domyślnie: 1)
- **outputFolder** - folder na pliki CSV z wynikami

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

Plik [airports.json](airports.json) zawiera mapowanie kodów IATA lotnisk na przyjazne nazwy miast. Możesz dodawać nowe lotniska w formacie:

```json
"KOD": { "city": "Nazwa miasta", "country": "Kraj" }
```

## Stare skrypty

This project is licensed under the MIT License. See the LICENSE file for details.