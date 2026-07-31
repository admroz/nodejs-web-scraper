---
name: wybierz-lot-z-bydgoszczy
description: Analizuje pliki CSV z wynikami scrapera lotów i wybiera najlepszy wariant podróży samochodem z Bydgoszczy, uwzględniając pełny koszt, dojazd, parking, ewentualny nocleg przy lotnisku, godziny lotów oraz użyteczny czas na miejscu. Używaj przy porównywaniu połączeń z różnych polskich lotnisk, tworzeniu rankingu par wylot-powrót albo wyborze między ceną a wygodą.
---

# Wybór lotu z Bydgoszczy

## Cel

Wybierz najlepszą całą podróż, nie najtańszy pojedynczy lot. Traktuj cenę biletu, dojazd i niewygodne godziny jako elementy jednego wariantu.

## Workflow

1. Ustal plik wejściowy.
   - Gdy użytkownik poda plik, użyj go.
   - Gdy poda nazwę konfiguracji, odczytaj `config.json` i wybierz najnowszy CSV z jej `outputFolder`.
   - Gdy nie poda żadnego z nich, ustal najbardziej prawdopodobny najnowszy plik i wyraźnie podaj wybór.
2. Odczytaj konfigurację podróży, `airports.json` oraz `travel-profile.json`.
3. Uruchom:

   ```bash
   node .agents/skills/wybierz-lot-z-bydgoszczy/scripts/enumerate-options.js <plik.csv>
   ```

4. Odrzuć niewykonalne pary. Przy podróży autem polskie lotnisko wylotu i powrotu musi być identyczne. Lotnisko docelowe może być inne na wylocie i powrocie, jeżeli transfer na miejscu jest realny i zostanie doliczony.
   - Jeśli użytkownik dopuszcza więcej niż jedną długość pobytu, przeanalizuj wszystkie wskazane długości, np. 6 i 7 nocy. Nie zawężaj samodzielnie wyniku do jednej z nich.
5. Przeczytaj [model decyzyjny](references/decision-model.md) i oceń koszty oraz wygodę.
6. Oblicz planowaną godzinę wyjazdu z domu i powrotu do domu z użyciem `bufferedDriveTimeMinutes`.
   - Nie planuj wyjazdu z domu przed `06:00`.
   - Nie planuj powrotu do domu po `24:00`.
   - Jeżeli wariant łamie którykolwiek limit, dolicz nocleg `200-300 PLN` i pokaż logistykę z noclegiem.
7. Jeśli różnice zależą od aktualnych cen lub czasów:
   - sprawdź bieżący czas przejazdu z Bydgoszczy, opłaty drogowe, parking, nocleg i transfer na miejscu;
   - preferuj oficjalne strony parkingów i lotnisk oraz wiarygodne serwisy tras;
   - podaj źródła i datę sprawdzenia;
   - jeśli nie można sprawdzić danych, pokaż jawne założenia i przedział kosztów.
8. Odśwież cenę paliwa, jeśli `fuel.updatedAt` w `travel-profile.json` jest starsze niż `fuel.refreshAfterDays`. Odśwież parking po `parkingRefreshAfterDays` albo wcześniej, jeśli może zmienić werdykt. Zapisz nową wartość, źródło i datę w odpowiednim pliku.
9. Dolicz bagaż rejestrowany według `baggage` w `travel-profile.json`.
   - Opłata jest naliczana za każdą sztukę i każdy odcinek lotu.
   - Domyślnie analizuj 2 osoby z 2 bagażami po 20 kg, jeśli użytkownik nie poda innych danych.
   - Dla podróży w obie strony z 2 bagażami licz 4 opłaty bagażowe, używając stawki właściwej dla linii na każdym odcinku.
   - Pokazuj kwotę bazową i przedział niepewności. Nie traktuj szacunku jako ceny gwarantowanej.
10. Porównaj co najmniej najlepszy wariant ogólny, najtańszy i najwygodniejszy. Użyj wartości czasu z `timeValue`, ale pokaż ją osobno od realnych wydatków.

## Zasady nadrzędne

- Punkt startowy i końcowy podróży samochodem: Bydgoszcz.
- Domyślny środek transportu do polskiego lotniska: własny samochód pozostawiony na parkingu.
- Wylot i powrót: to samo polskie lotnisko. Złam tę zasadę wyłącznie wtedy, gdy użytkownik świadomie wybierze inny transport lub relokację auta.
- Najwcześniejszy wyjazd z domu: `06:00`. Jeśli wymagany byłby wcześniejszy, zaplanuj nocleg przy lotnisku poprzedniej nocy.
- Najpóźniejszy powrót do domu: `24:00`. Jeśli wyliczony przyjazd byłby późniejszy, zaplanuj nocleg po przylocie.
- Używaj buforowanego czasu dojazdu z `airports.json`. Gdy go brakuje, dodaj do czasu bazowego większą z wartości: `25%` albo 30 minut, a wynik zaokrąglij w górę do 5 minut.
- Nocleg przy lotnisku: szacuj na `200-300 PLN`, domyślnie `250 PLN`; pokaż przedział.
- Parking: użyj szacunku z `airports.json` tylko dla odpowiadającej mu liczby dni. Dla innej długości postoju albo nieaktualnych danych sprawdź cennik. Zawsze osobno zweryfikuj Warszawę Okęcie (`WAW`).
- Bagaż: domyślne stawki dotyczą jednej sztuki 20 kg na jednym locie. Przy dwóch osobach i dwóch walizkach rejestrowanych na podróż w obie strony powstają cztery opłaty.
- Cena `PRICE` w CSV jest ceną za jedną osobę dla obecnych providerów Ryanair i Wizz Air. Pomnóż sumę odcinków przez liczbę pasażerów; paliwa, parkingu i wspólnego hotelu nie mnóż przez liczbę osób.
- Czas dojazdu ma wartość, ale nie jest wydatkiem. Dla każdej alternatywy pokaż osobno koszt pieniężny i skorygowany koszt porównawczy: `koszt pieniężny + różnica czasu względem najszybszego lotniska * liczba osób * wartość godziny`.
- Domyślna wartość czasu to `40 PLN/osobogodzinę`; pokaż wrażliwość dla `25-60 PLN`. Nie używaj jej do ukrywania rzeczywistych składowych kosztu.
- Brak godziny przylotu nie oznacza dogodnego lotu. Oznacz go jako niepewny i spróbuj uzupełnić z wiarygodnego źródła.
- Nie zakładaj, że najbliższe lotnisko zawsze wygrywa. Dalszy dojazd o rozsądnej porze może być lepszy od bliższego lotniska wymagającego hotelu lub nocnej jazdy.
- Nie zakładaj też, że najtańszy bilet wygrywa. Porównuj koszt całej podróży i jakość godzin.
- Porównuj sąsiednie długości pobytu. Wyraźnie wskaż wariant zdominowany, gdy dłuższy pobyt jest tańszy albo wymaga niewielkiej dopłaty za znacząco więcej użytecznego czasu.
- Przy porównaniu różnej liczby nocy dolicz koszt dodatkowego noclegu w miejscu docelowym. Jeśli hotel nie jest jeszcze wybrany, sprawdź aktualny przedział dla pokoju całej grupy i pokaż go jako koszt różnicowy, nie ukrywając go w cenie lotu.
- Jeśli dwa powroty i tak wymagają tego samego noclegu po przylocie, preferuj późniejszy lot dający więcej czasu na miejscu, chyba że różnica ceny lub godzina dotarcia do hotelu jest istotnie gorsza. Nie nagradzaj wcześniejszego wylotu z wakacji, jeśli nie eliminuje on noclegu ani innego kosztu.

## Wynik

Zacznij od zwartego podsumowania, a dopiero potem pokaż szczegółowe uzasadnienie. Nie rozpoczynaj od opisu metody ani długiej narracji.

### 1. Podsumowanie

Pokaż 3-5 najlepszych opcji w jednej zwartej tabeli. Umieść rekomendację jako pierwszy wiersz i oznacz ją jednoznacznie. Preferowane kolumny:

| Wariant | Loty | Bilety | Bagaż | Dojazd + parking | Nocleg | Koszt realny | Wyjazd / powrót do domu | Ocena |
|---|---|---:|---:|---:|---:|---:|---|---|

- Łącz daty, godziny i linie w krótkim polu `Loty`.
- Pokazuj koszt dla całej grupy, a nie tylko za osobę. Cenę za osobę możesz dodać w nawiasie.
- Używaj przedziałów tylko tam, gdzie rzeczywiście występuje niepewność.
- W kolumnie `Ocena` używaj krótkich określeń, np. `najlepszy ogólnie`, `najtańszy`, `najwygodniejszy`, `wymaga hotelu`.
- Bezpośrednio pod tabelą podaj jednozdaniowy werdykt i najważniejszy próg kompromisu.

### 2. Szczegółowe uzasadnienie

Po podsumowaniu przedstaw:

1. **Rekomendację**: konkretne loty, daty, godziny, linie, lotnisko, łączna cena biletów i linki.
2. **Koszt całkowity**: bilety, bagaż, dojazd, opłaty drogowe, parking, nocleg przy lotnisku i transfery na miejscu. Obok pokaż koszt porównawczy uwzględniający czas, wyraźnie oznaczony jako niebędący wydatkiem.
3. **Logistykę**: orientacyjna godzina wyjazdu z Bydgoszczy, wymagana obecność na lotnisku, powrót do domu i ryzyka nocnej jazdy.
4. **Czas na miejscu**: godzina przylotu, godzina wylotu powrotnego, liczba pełnych lub użytecznych dni i ewentualnie stracone noclegi.
5. **Alternatywy**: najtańsza i najwygodniejsza opcja oraz kwota lub niedogodność dzieląca je od rekomendacji.
6. **Niepewności**: brakujące godziny, ceny parkingu/hotelu, bagaż, transfery i inne dane mogące zmienić wybór.

Zakończ jednoznacznym werdyktem i krótkim uzasadnieniem progu opłacalności, np. „dopłata 180 PLN eliminuje nocleg i 3 godziny nocnej jazdy”.
