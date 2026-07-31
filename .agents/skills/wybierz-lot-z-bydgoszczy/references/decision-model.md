# Model decyzyjny

## 1. Budowanie wariantów

Połącz każdy lot z Polski z każdym późniejszym lotem powrotnym do tego samego polskiego lotniska.

- Wylot: `ORIGIN` jest polskim lotniskiem.
- Powrót: `DESTINATION` jest tym samym polskim lotniskiem.
- Data powrotu musi być późniejsza niż data wylotu.
- Lotnisko zagraniczne w obie strony nie musi być identyczne, ale podróż typu open-jaw wymaga oceny kosztu i czasu transferu.
- Nie łącz lotów tylko dlatego, że należą do tej samej linii.

## 2. Pełny koszt pieniężny

Licz przedział:

`bilety + bagaż + paliwo + opłaty drogowe + parking + hotel przy lotnisku + transfery na miejscu + dodatkowe noclegi wynikające z godzin`

Stosuj następujące reguły:

- Dla obecnych providerów Ryanair i Wizz Air `PRICE` w CSV oznacza cenę jednego odcinka za jednego pasażera. Koszt biletów to `(cena wylotu + cena powrotu) * liczba pasażerów`. `numPassengers` w konfiguracji służy też do sprawdzenia dostępności tej samej taryfy dla całej grupy.
- Dolicz bagaż osobno dla każdego odcinka i linii: `liczba bagaży * stawka linii za bagaż na danym locie`. Dwa bagaże na locie tam i z powrotem oznaczają cztery opłaty. Użyj wartości bazowej oraz przedziału z `travel-profile.json`.
- Oblicz dojazd jako trasę Bydgoszcz-lotnisko-Bydgoszcz, ponieważ auto pozostaje na parkingu. Użyj `distanceKm` z `airports.json`.
- Jeśli spalanie samochodu nie jest znane, użyj jawnego sensownego przedziału zamiast pytać od razu o dokładną wartość.
- Użyj ceny paliwa i przedziału spalania z `travel-profile.json`. Odśwież cenę po terminie `refreshAfterDays`, zapisując nowe `pricePerLiterPln`, `updatedAt` i `source`.
- Dla hotelu przy lotnisku stosuj `200-300 PLN`, dopóki nie ma ceny rzeczywistej.
- Parking licz za cały okres od przyjazdu przed wylotem do odbioru auta po powrocie. Szacunek z `airports.json` dotyczy liczby dni zapisanej jako `durationDays`; nie przeliczaj go liniowo dla innych długości postoju. Dla `WAW` zawsze sprawdź osobno cenę i warunki transferu z parkingu.
- Uwzględnij koszt dojazdu między różnymi lotniskami docelowymi lub miastami.
- Wskaż koszty nieuwzględnione, np. bagaż, wybór miejsc lub wynajem auta, jeśli brak ich w CSV.

## 3. Dojazd na wylot

Przyjmij wartości z `travel-profile.json`: wymaganą obecność w terminalu 2 godziny przed odlotem i dodatkowy czas między parkingiem a terminalem.

Oblicz:

`wyjazd z Bydgoszczy = odlot - airportArrivalLeadMinutes - parkingToTerminalMinutes - bufferedDriveTimeMinutes`

`bufferedDriveTimeMinutes` odczytaj z `airports.json`. Jeśli go brakuje, oblicz:

`driveTimeMinutes + max(25% * driveTimeMinutes, 30 min)`, zaokrąglając w górę do 5 minut.

Jeśli wynik wymaga wyjazdu z domu przed `06:00`, wariant obowiązkowo wymaga noclegu przy lotnisku poprzedniej nocy. Dolicz hotel, dodatkowy dzień parkingu, jeśli ma zastosowanie, oraz dojazd dzień wcześniej. Nie przedstawiaj nocnej jazdy jako równorzędnej alternatywy bez wyraźnej prośby użytkownika.

## 4. Powrót do Bydgoszczy

Oblicz:

`przyjazd do domu = lądowanie + arrivalToCarMinutes + bufferedDriveTimeMinutes`

Jeśli wynik wypada po `24:00`, wariant obowiązkowo wymaga noclegu po przylocie. Dolicz hotel i uwzględnij powrót do Bydgoszczy następnego dnia. Przyjazd równy `24:00` jest dopuszczalny.

Nie ignoruj braku godziny lądowania. Uzupełnij ją lub obniż pewność rekomendacji.

## 5. Godziny po stronie docelowej

Oceń rzeczywiście użyteczny pobyt:

- późny przylot może oznaczać opłacenie noclegu bez zyskania dnia;
- przylot po `22:00` utrudnia transfer i zameldowanie;
- bardzo wczesny lot powrotny skraca ostatnią noc i może wymagać drogiego transferu;
- późny lot powrotny daje dodatkowy dzień, ale może prowadzić do nocnej jazdy po lądowaniu;
- porównuj liczbę pełnych dni oraz godziny dostępne pierwszego i ostatniego dnia, nie tylko liczbę nocy.
- jeśli wcześniejszy i późniejszy powrót wymagają tego samego noclegu przy lotnisku, licz tylko różnicę ceny i czasu na miejscu; wcześniejszy lot nie ma wtedy przewagi wynikającej z hotelu;
- porównaj każdą dopuszczoną długość pobytu i oznacz wariant zdominowany, gdy krótszy pobyt kosztuje tyle samo lub więcej po uwzględnieniu dodatkowej doby zakwaterowania na miejscu;
- gdy konkretne zakwaterowanie nie jest znane, sprawdź aktualny przedział ceny pokoju dla całej grupy i pokaż koszt dodatkowej nocy osobno od wspólnych kosztów pobytu.

## 6. Ranking bez fałszywej precyzji

Najpierw zastosuj warunki twarde, potem porównaj cztery osie:

1. pełny koszt pieniężny;
2. obciążenie dojazdem i ryzyko nocnej jazdy;
3. jakość godzin lotów i transferów;
4. użyteczny czas na miejscu.

Wybierz wariant dominujący, jeśli jest nie droższy i nie gorszy na żadnej ważnej osi. W pozostałych przypadkach pokaż koszt kompromisu:

- ile kosztuje uniknięcie hotelu;
- ile kosztuje godzina lub pełny dzień więcej na miejscu;
- ile oszczędza dalsze lotnisko mimo większej odległości;
- jaka dopłata eliminuje późny powrót lub nocną jazdę.

Nie sumuj arbitralnych „punktów wygody” z pieniędzmi bez pokazania składowych. Gdy wybór zależy od subiektywnego progu, podaj próg wprost.

### Wartość czasu dojazdu

Koszt czasu służy tylko do porównania wariantów i nie należy go dodawać do sekcji z realnymi wydatkami.

1. Znajdź lotnisko z najkrótszym łącznym buforowanym dojazdem w obie strony wśród porównywanych wariantów.
2. Dla pozostałych oblicz dodatkowy czas wszystkich podróżnych:

   `dodatkowe osobogodziny = dodatkowe godziny dojazdu w obie strony * liczba osób`

3. Oblicz:

   `kara za czas = dodatkowe osobogodziny * timeValue.plnPerPersonHour`

4. Pokaż wynik dla wartości bazowej `40 PLN/osobogodzinę` oraz przedziału `25-60 PLN`.

Przedstaw również próg dopłaty, np. „dla dwóch osób Poznań może kosztować 240 PLN więcej łącznie niż Modlin i nadal być równoważny po uwzględnieniu krótszego dojazdu”. Uwzględnij przy tym również różnicę paliwa i parkingu.

## 7. Kontrola jakości

Przed wydaniem rekomendacji sprawdź:

- czy lot powrotny kończy się na tym samym polskim lotnisku;
- czy cena obejmuje oba kierunki i właściwą liczbę osób;
- czy liczba opłat bagażowych odpowiada liczbie bagaży, odcinków i liniom lotniczym;
- czy godziny są w czasie lokalnym;
- czy nie pomylono godziny odlotu z przylotem;
- czy parking obejmuje właściwą liczbę dni;
- czy zastosowano buforowany, a nie bazowy czas jazdy;
- czy wartość czasu pokazano osobno od faktycznych wydatków;
- czy wyjazd z domu nie wypada przed `06:00`;
- czy powrót do domu nie wypada po `24:00`;
- czy dla każdego naruszenia limitu doliczono właściwy nocleg;
- czy hotel został doliczony dokładnie tam, gdzie jest potrzebny;
- czy lot open-jaw jest logistycznie wykonalny;
- czy brakujące dane są jawnie oznaczone;
- czy rekomendowane linki odpowiadają wskazanym lotom.
