// Instrukcja: [klucz, dział, dopisek, tematy]. Temat: [klucz, nazwa, treść], sam napis = nagłówek między tematami. Klucze trzymają kolejność użytkownika, nie zmieniać
const INSTRUKCJA=[
['start',`🏠 Start`,`przypomnienia, dziś, zarobki`,[
['przyp',`🔔 Przypomnienia`,()=>`• <b>Jedno naraz, od najważniejszego:</b> „Wystaw faktury”, „Do potwierdzenia”, „Brak telefonu do klienta”, „Do umówienia”. Guziki w środku mówią, co jest pilne, a co może poczekać.<br>
• <b>Czerwona linijka na dole</b> pokazuje coś pilnego z innego przypomnienia. Stuknij ją, strzałka ← wraca.<br>
• <b>Zwijanie:</b> Stuknij tytuł albo krzyżyk. Za pierwszym razem wybierasz „Tylko to” albo „Wszystkie”, na 15 minut albo do ponownego otwarcia. Potem, aż do zamknięcia programu, zwija się od razu, bez pytania.<br>
• <b>Mała linijka „pokaż”</b> zostaje po schowaniu wszystkich. Stuknij ją, żeby rozwinąć. Gdy programu nie zamkniesz, przypomnienia wrócą same następnego dnia.<br>
• <b>Zlecenia zostają</b> na swoich miejscach. Program nie wysyła powiadomień na telefon, przypomina tylko po otwarciu.`],
['dzis',`🗓 „Dziś” i „Jutro”`,()=>`• <b>„Dziś” rozwija się i zwija</b> stuknięciem w górę kafla. Zwinięte pokazuje kwotę, ile zostało do zrobienia, gdzie, „Musisz wyjechać o…” i czy jest kolizja. Rozwinięte pokazuje zlecenia i przejazdy. „Cały dzień” na dole otwiera dzień w Kalendarzu.<br>
• <b>Miejsce:</b> Dopóki masz dziś coś do zrobienia, „Dziś” stoi nad przypomnieniami. Po ostatnim „Wykonane” schodzi pod zarobki.<br>
• <b>„Jutro”</b> i dzień bez zleceń otwierają się od razu jako cały dzień.`],
['zar',`🎯 Zarobki: paski i kółka`,()=>`• <b>Trzy paski:</b> dzień, tydzień i miesiąc. Mocny odcień to zarobione, czyli zlecenia z „Wykonane”. Jaśniejszy odcień tego samego koloru to prognoza, czyli umówione. Szary to brakujące do planu.<br>
• <b>Kolor mówi, czy nadążasz.</b> Czerwony: mniej niż połowa. Żółty: od połowy. Zielony: plan zrobiony. Liczy się tylko zarobione, umówione koloru nie poprawia.<br>
• <b>Pasek dnia</b> porównuje z planem na dzień. Rano jest czerwony, dopóki nie klikniesz pierwszych „Wykonane”.<br>
• <b>Pasek tygodnia i miesiąca</b> porównuje z tym, ile powinno być do dziś według dni roboczych. Przykład: plan 18 000 zł, jest 8 stycznia 2027, więc powinno być około 3 800 zł. Zarobione 2 000 zł to mocny żółty, a umówione 7 000 zł to jaśniejszy żółty.`]]],
['kal',`🗓 Kalendarz`,`dzień, trasy, planowanie, kolizje`,[
['dzien',`🗓 Tydzień i dzień`,()=>`• <b>Tydzień:</b> 7 dni jako kafelki: miasta, liczba zleceń i kwota. Kropki mają kolory zleceń. Strzałki zmieniają tydzień, „Dziś” wraca do bieżącego.<br>
• <b>Stuknij dzień,</b> a zobaczysz tylko jego: zlecenia, przejazdy, powrót i duże guziki. „← Kalendarz” albo „Wstecz” wraca do tego samego tygodnia. Na laptopie dzień otwiera się pod tygodniem.<br>
• <b>„Idź do dnia”</b> na dole od razu otwiera wybraną datę.<br>
• <b>Wykonane</b> są schowane w jednej linijce „✔ Wykonane: 3 · 900 zł”. Stuknij, żeby je rozwinąć. Kwoty i czas dnia liczą się dalej razem z nimi.<br>
• <b>Drukuj</b> robi tabelę z kontaktami, kwotami i adresami.<br>
• <b>Kolory kwot przy dniach</b> idą za planem dnia: czerwona poniżej połowy (${zlote(S.plan.d/2)} zł), żółta od połowy, zielona od planu (${zlote(S.plan.d)} zł), ciemnozielona od półtora planu (${zlote(S.plan.d*1.5)} zł).`],
['trasa',`🛣️ Skąd, dokąd i „Musisz wyjechać”`,()=>`• <b>Nad każdym zleceniem dnia</b> jest linijka, np. „Piła → Wałcz · 30 min · 28 km”. Od razu widać, czy trasa ma sens. To sama jazda, 10 min zapasu program dolicza osobno.<br>
• <b>Po „Wykonane”</b> liczy od zlecenia, które kliknąłeś ostatnio, także gdy robisz je w innej kolejności niż w planie. Gdy klikasz kilka naraz w ciągu dnia, na końcu kliknij to, przy którym stoisz.<br>
• <b>W jednym mieście</b> pokazuje ulice.<br>
• <b>„Szacowany”</b> znaczy, że nie ma jeszcze czasu z Google. Wtedy nie ma też kilometrów.<br>
• <b>Żółte „Musisz wyjechać o…”</b> jest przy najbliższym zleceniu i ma już wliczony zapas. Gdy przed zleceniem masz blokadę, liczy wyjazd z domu albo z miejsca, które w niej wpisałeś.<br>
• <b>Na dole dnia</b> są dwa kafelki: „Do firmy” i „Do domu”, każdy z godziną, czasem jazdy i kilometrami. Stuknij ten, którego potrzebujesz, a włączy się nawigacja. Bez wpisanego adresu domu jest jeden, do firmy. Na II zmianie prowadzi do zakładu.<br>
• <b>Powrót ok. 16:00</b> przy planowaniu liczy się zawsze do firmy.<br>
• <b>„Nawiguj trasę”</b> w widoku dnia otwiera w Mapach wszystkie zaplanowane zlecenia po kolei. Mapy na telefonie przyjmują naraz 4 punkty, więc przy dłuższym dniu kliknij jeszcze raz po odhaczeniu pierwszych.`],
['tydz',`🗓 Zaplanuj tydzień`,()=>`• <b>Gdzie:</b> Kalendarz albo Zlecenia, grupa „Do umówienia”. Program ustawia najbliższy poniedziałek i 1 tydzień. Możesz zmienić dzień albo wybrać 2 tygodnie.<br>
• <b>Co robi:</b> Rozkłada zlecenia z „Do umówienia”: dokłada do dni, które już masz, albo robi nowe pętle. Ma być jak najmniej dni i powrót ok. 16:00. Dłużej tylko wtedy, gdy zlecenia są po drodze i mają kwotę.<br>
• <b>Kolejność w dniu:</b> Najpierw taka, żeby zdążyć do klientów. Potem zaczyna od najdalszego i wraca w stronę bazy. W dniu stałego kierunku (środa, Świecie) zaczyna od tego kierunku. Możesz to zmienić, przeciągając.<br>
• <b>Przeciąganie:</b> Złap za ≡ i przesuń zlecenie wyżej, niżej albo na inny dzień, także pusty. Godziny i powrót liczą się od nowa.<br>
• <b>„🔄 Zamień”:</b> Pokazuje inne zlecenia z „Do umówienia”, które naprawdę zmieszczą się w tym miejscu. Pierwsze są te, które dokładają najmniej jazdy. Wyjęte wraca do „Do umówienia”.<br>
• <b>Zlecenia, które już są w grafiku:</b> 📌 potwierdzone stoją w miejscu. ☎ niepotwierdzone też możesz przeciągnąć, także na inny dzień. Obok widać, kiedy były wcześniej. Program sam przesuwa ich godzinę tylko wtedy, gdy inaczej dzień się nie ułoży po Twojej zmianie.<br>
• <b>🕐 „klient do 12:00”</b> znaczy, że klient ma ograniczone godziny.<br>
• Gdy przez przesunięcie nie zdążysz na umówioną godzinę, dzień robi się czerwony i nie da się zatwierdzić, dopóki go nie poprawisz.<br>
• <b>Ptaszek</b> z lewej: odznaczone zlecenie nie zostanie zaplanowane. Daleki wyjazd do jednego zlecenia jest na początku odznaczony, chyba że kończy się jego „Zrobić do”.<br>
• <b>„Zrobić do”:</b> Takie zlecenia program planuje najpierw. Soboty są tylko dla „Tylko soboty”.<br>
• <b>Szary dzień:</b> święto albo blokada na cały dzień, z powodem.<br>
• <b>Godzina startu i ostrzeżenie o wyjeździe przed 6:30</b> są takie same jak w „Znajdź termin”.<br>
• <b>„Zatwierdź”:</b> Dopiero teraz zlecenia wchodzą do grafiku, do potwierdzenia.<br>
• <b>Bez zasięgu</b> czasy są szacowane. Gdy zasięg wróci, program sprawdzi je sam i ostrzeże, jeśli coś się nie mieści.`],
['uloz',`⚡ Ułóż godziny dnia`,()=>`• <b>Gdzie:</b> W widoku dnia, gdy są co najmniej 2 zaplanowane zlecenia. Program od razu proponuje najkrótszą trasę.<br>
• <b>Poprawianie:</b> Przeciągnij za ≡ albo użyj strzałek. 🔒 umówione stoją po kolei według godzin. „Zamień” działa tak samo jak w „Zaplanuj tydzień”.<br>
• <b>Czerwone ostrzeżenie:</b> Gdy nie zdążysz na umówioną godzinę, „Zatwierdź” jest zablokowane.<br>
• <b>Blokada między zleceniami</b> oznacza powrót do domu i ponowny wyjazd, oba przejazdy się liczą. Gdy w blokadzie jest wpisane miejsce, liczy się jazda tam i stamtąd. Tak samo po I zmianie: zakład, dom, klient.<br>
• <b>„Ułóż kolejność w mieście”:</b> Najkrótsza trasa między adresami w jednym mieście, z podglądem przed zapisem.<br>
• <b>Dosuwanie godzin:</b> Gdy zlecenie wypadnie, program pyta, czy przesunąć pozostałe na wcześniej. Po zmianie kilku zleceń naraz pyta raz.`],
['koliz',`⚠️ Kolizje: „Nowy układ dnia”`,()=>`• <b>Jedna kolizja, jedno ostrzeżenie:</b> Gdy dwa zlecenia się gryzą, czerwone pole stoi między nimi, z nazwami i godzinami obu. Jest na nim jeden guzik „Przelicz dzień”.<br>
• Okno otwiera się automatycznie, gdy wpisana godzina lub zmiana na etacie powoduje nałożenie się zleceń.<br>
• Twoja wpisana godzina zostaje, a pozostałe przesuwają się na później. Nic nie zapisze się bez kliknięcia „Zatwierdź”. Ostrzeżenia pokazują się też dla zleceń, które przenosisz na inny dzień, a pod zleceniem widać, dokąd trafia. Przy II zmianie na dole jest „Dojazd do pracy”.`]]],
['zlec',`📋 Zlecenia`,`szukanie, zmiana kilku, grupy`,[
['szuk',`🔍 Grupy, szukanie i filtry`,()=>`• <b>Grupy:</b> Każdy kafelek pokazuje, ile w nim jest zleceń. Stuknij, a zobaczysz listę pod spodem. Widać jedną grupę naraz.<br>
• <b>Szukanie</b> przegląda wszystkie grupy i nie patrzy na filtry. Szuka w: firma, numer, miasto, ulica, „Co do zrobienia”, notatka, osoby i telefony. Możesz pisać bez polskich liter, kilka słów w dowolnej kolejności, a numer ze spacjami albo bez. „Pokaż wszystkie” czyści szukanie i filtry.<br>
• <b>„Wszyscy” i „Wybierz firmy”:</b> Drugi przycisk rozwija kafelki firm, które mają zlecenia w otwartej grupie. Stuknięcie zaznacza, drugie odznacza, możesz zaznaczyć kilka. Wybór zostaje, gdy przejdziesz do innej grupy. „Wszyscy” odznacza wszystko.<br>
• <b>„Daty i kwoty”</b> też działają w otwartej grupie. Zlecenia bez terminu nie pasują do żadnej daty. W „Wykonane, do faktury” wydruk i „Faktura wystawiona” obejmują tylko to, co widać po filtrach. Plik dla Budżetu ma zawsze wszystko.`],
['kilka',`☑ Zmień kilka`,()=>`• <b>„Zmień kilka”:</b> Zaznacz zlecenia, potem „Zmień” (termin, kwota, status, kontrahent, urządzenie) albo „Usuń”. „Wszystkie pasujące” zaznacza tylko zlecenia z otwartej grupy, a przy wybranych firmach tylko ich. Przy szukaniu zaznacza znalezione. Zlecenia ukryte przez szukanie same się odznaczają. „Ceny z cennika” działają dla zleceń z wybraną usługą.`],
`Grupy, w kolejności jak na ekranie:`,
['um',`⏳ Do umówienia i „Czekamy”`,()=>`• <b>Pilne:</b> do „Zrobić do” zostało 7 dni lub mniej, termin minął, zlecenie leży ponad 14 dni albo minęło „Czekamy”. Dni liczą się od dodania albo od powrotu do tej grupy.<br>
• <b>„⏸ Czekamy”:</b> Np. auto jest w naprawie. Wybierz tydzień, 2 tygodnie albo datę, możesz wpisać powód. Do tego dnia zlecenie się nie przypomina, a „Zaplanuj tydzień” i „Zamień” je pomijają. Potem wraca na czerwono.<br>
• <b>Koniec czekania wcześniej:</b> Kliknij „Czekamy” drugi raz. Tak samo zmienisz datę: wyłącz i włącz jeszcze raz.`],
['dp',`☎ Do potwierdzenia`,()=>`• <b>Zwykła droga:</b> zapisz termin, zadzwoń, stuknij zlecenie i kliknij „Potwierdzone”. Wtedy godzina jest ustawiona na sztywno (🔒).<br>
• <b>Od razu zaznaczone</b> w nowych zleceniach, przy „Umów” i „Przesuń”. Gdy klient już się zgodził, kliknij „Klient się zgodził” albo zaznacz „Godzina umówiona”. Działa tylko jedno z dwojga.<br>
• <b>Inny dzień:</b> Zlecenie przeniesione na inny dzień znowu jest do potwierdzenia.<br>
• <b>Zlecenie zajmuje swoje miejsce</b> w dniu, ale dopóki klient nie potwierdzi, godzina jest ruchoma.<br>
• <b>„Nie pasuje”</b> oddaje zlecenie do „Do umówienia” z notatką, jaki termin nie pasował. To tylko notatka. Gdy klient oddzwoni, że jednak może, kliknij „Jednak pasuje”. „Wypadło” oddaje bez notatki.<br>
• <b>Sama zmiana godziny</b> niczego nie potwierdza.`],
['plan',`📅 Potwierdzone`,()=>`• <b>Co tu jest:</b> Klient zgodził się na dzień i godzinę, a termin jest dziś albo później. Godzina stoi na sztywno (🔒).<br>
• <b>Pomyłka:</b> Kliknij „Potwierdzone” drugi raz, a zlecenie wróci do „Do potwierdzenia”.`],
['appr',`❓ Zrobione? Kliknij`,()=>`• <b>Co tu jest:</b> Potwierdzone zlecenia, których dzień już minął, a nie mają „Wykonane”.<br>
• <b>Co zrobić:</b> Stuknij zlecenie i kliknij „Wykonane”. Gdy go nie zrobiłeś: „Przesuń” na inny dzień albo „Wypadło”, wtedy wróci do „Do umówienia”.`],
['fak',`🧾 Wykonane, do faktury`,()=>`• <b>Kiedy:</b> Po ostatnim „Wykonane” w danym dniu otwiera się okno „Dzień zrobiony, wystaw faktury”. Czego nie odhaczysz, przypomina się na Starcie i jest w Zleceniach, w grupie „do faktury”.<br>
• <b>Podział:</b> Każdy zleceniodawca z danego dnia to osobna faktura z sumą. Stuknij nazwę, a rozwinie się lista.<br>
• <b>Usługi:</b> Pod zleceniem jest sześć kafelków: LOK, CAN, CAN/TACHO, SERWIS, DEM, PRZEKŁADKA. Stuknij, wpisz cenę i ilość, OK. Podpowiada się ostatnia cena tej usługi u tej firmy, możesz ją od razu zmienić. Każde stuknięcie kafelka dodaje nową pozycję, więc ta sama usługa może być dwa razy, za różne ceny.<br>
• <b>Pomyłka w usłudze:</b> Stuknij linijkę z ołówkiem pod kafelkami. Poprawisz cenę i ilość albo klikniesz „Usuń pozycję”. Zlecenie zostaje.<br>
• <b>Która kwota się liczy:</b> Dopóki nie ma żadnej usługi, liczy się kwota wpisana w zleceniu. Od pierwszej usługi liczy się suma z kafelków: na fakturze, na wydruku i w zarobkach. Gdy usuniesz wszystkie usługi, wraca kwota ze zlecenia.<br>
• <b>Numer zlecenia</b> stoi w ramce przy swoim zleceniu, nad opisem. Gdy go brakuje, stuknij czerwone „brak nr zlecenia”, wpisz i OK. Wpisany numer poprawisz w „Edytuj”.<br>
• <b>„Edytuj”:</b> Poprawisz kwotę albo numer, suma sama się przeliczy. Gdy są usługi, pod kwotą widać, ile wyszło z kafelków, i to idzie na fakturę. Na czerwono widać „brak nr zlecenia” i „brak kwoty”, także na zwiniętej fakturze. Przy kilku zleceniach jest napisane, w ilu. „Brak kwoty” świeci też przy zaznaczonym dojeździe bez kwoty.<br>
• <b>Powtórzony numer:</b> Gdy ten sam numer jest w kilku zleceniach jednej firmy, które czekają na fakturę, na żółto widać „Sprawdź: nr 145 jest w 2 zleceniach” z dniem i miejscem. To tylko uwaga na ekranie, na wydruku jej nie ma i niczego nie blokuje. Firma daje jeden numer na wiele miejsc? Ustawienia, „Zleceniodawcy, cenniki, magazyn”, stuknij firmę, „Edytuj”, zaznacz „Ten sam numer w kilku zleceniach”.<br>
• <b>„Faktura wystawiona”:</b> Zlecenia przechodzą do „Zafakturowane”. Pomyłkę cofniesz paskiem „Cofnij” albo drugim kliknięciem w panelu zlecenia. Wykonane przed wersją v3.73 są od razu zafakturowane.<br>
• <b>„Drukuj zestawienie”:</b> Kartka do przepisania w programie do faktur. Każde zlecenie w jednej linijce: numer, co zrobione, kwota, dojazd i miejsce. Usługi są wypisane z ceną i ilością, a pod nimi małymi literami Twój opis.`],
['done',`✅ Zafakturowane`,()=>`• <b>„Zafakturowane”:</b> lista jest zwinięta, stuknij „Lista zleceń”.<br>
• <b>Zmiana kwoty po fakturze:</b> Gdy faktura jest już wystawiona, program zapyta, czy zmienić kwotę albo dojazd. W „Zmień kilka” zapyta raz, z listą zleceń, które mają już fakturę. „Zostaw” przywraca poprzednią kwotę w oknie.<br>
• <b>„Zapisz do folderu” (tylko laptop, Chrome):</b> Zlecenia, grupa „Zafakturowane”. Przycisk jest tam zawsze, także przy pustej grupie. Folder wybierasz raz. Potem plik dla programu Budżet zapisuje się sam: po otwarciu Organizera i po każdej zmianie, także pobranej z telefonu. Gdy Chrome zapyta o zgodę na folder, wybierz zgodę przy każdej wizycie. Plik „Organizer_do_budzetu” jest zawsze jeden i zaszyfrowany Twoim hasłem do szyfrowania. Bez ustawionego hasła nic się nie zapisze. W trybie testowym powstaje osobny plik z „TEST” w nazwie. Po teście program sam go usuwa.`],
['bt',`👤 Brak telefonu`,()=>`• <b>„Brak telefonu”:</b> Wpisz osobę i numer od razu na liście i kliknij „Zapisz kontakt”.`],
['an',`✖ Anulowane`,()=>`• <b>Anulowane:</b> „Umów” przywraca zlecenie z nowym terminem. Samo „Zapisz” zostawia je anulowane.`]]],
['dod',`➕ Dodawanie i umawianie`,`termin, dojazd, dyktowanie, trasy`,[
['find',`📞 Znajdź termin`,()=>`• <b>Po co:</b> Ktoś dzwoni i pyta, kiedy możesz. Wybierz firmę, wpisz miejscowość i czas pracy. „Szukaj najlepszych terminów” szuka od dziś, „Szukaj od jutra” od jutra.<br>
• <b>Propozycje:</b> Jedna linijka na dzień. Stuknij, a zobaczysz, co już masz tego dnia, ile zł i dlaczego program go proponuje. Szuka 5 tygodni wprzód.<br>
• <b>Zapis:</b> „Zapisz, zadzwonię” daje zlecenie do potwierdzenia, godzina jest ruchoma. „Klient się zgodził” ustawia godzinę na sztywno (🔒).<br>
• <b>Klient podał konkretny dzień:</b> Rozwiń „Kiedy pasuje klientowi” i wpisz go. Program od razu odpowie, czy pasuje, a po szukaniu niżej będą inne dni. Gdy ten dzień jest dalej niż za 5 tygodni, szuka od tygodnia przed nim. Puste pole godziny: program podpowie sam. „Powrót ok.” liczy się od roboty, która kończy się najpóźniej.<br>
• <b>„Musiałbyś przesunąć: Piła 13:00”:</b> Dzień jest zajęty, ale zmieści się po przesunięciu. „Przesuń” otwiera nowy układ dnia, gdzie poprawisz godziny. „Zostaw” niczego nie rusza. Tak samo, gdy zajęta jest najbliższa środa w kierunku Świecia.<br>
• <b>Pierwszy klient dnia:</b> Od 8:00, a przy ponad 2 godzinach jazdy od 9:00. Gdy trzeba by wyjechać przed 6:30, widać ostrzeżenie. Niczego nie blokuje, godzinę możesz zmienić.<br>
• <b>Rano, po południu, godziny klienta:</b> „Rano” znaczy, że zaczynasz przed 12:00, skończyć możesz później. Domyślnie jest „Cały dzień”. Kliknij „Rano” albo „Po południu”, gdy klient tak powiedział. Program pilnuje tego przy planowaniu. Gdy zlecenie wypadnie i wróci do „Do umówienia”, godziny się zerują, a przy następnej rozmowie zaznaczasz od nowa.<br>
• <b>„Klient dostępny do”:</b> To pole w „Dodaj” i „Edytuj”, w „Rzadziej używane”. Ostrzega, ale nie blokuje. Gdy skończysz po tej godzinie, przy terminie jest żółta uwaga, na przykład „skończysz ok. 12:40, klient jest do 12:00”, a Ty decydujesz. „Zaplanuj tydzień” najpierw układa tak, żeby zdążyć, a sam wstawia najwyżej godzinę po czasie. Dalej możesz przeciągnąć zlecenie ręcznie i zatwierdzić.<br>
• <b>„Tylko soboty”:</b> Program proponuje same wolne soboty z 5 tygodni. Bez tego sobót nie proponuje, chyba że szukasz w sobotę „od dziś”. Zapamiętuje się przy zleceniu.<br>
• <b>Zmiana danych po szukaniu:</b> Gdy zmienisz np. miejscowość albo kwotę, stara lista znika. Szukaj jeszcze raz.<br>
• <b>Data wstecz:</b> Przy zapisie terminu, który już minął, program prosi o poprawienie daty. Możesz też zapisać mimo to.<br>
• <b>„Przesuń” i „Umów”</b> otwierają to samo okno z danymi zlecenia. U góry widać, kiedy zlecenie jest teraz. Szuka od dziś, więc pokaże też wcześniejsze dni.<br>
• <b>„Zrobić do”:</b> Gdy do tego dnia nie ma nic wolnego, mówi o tym napis na górze. Późniejsze propozycje są niżej.<br>
• <b>Środa:</b> Pusta ma napis „środa, kierunek Świecie”. W zajętej widać, ile minut jazdy dokładasz.<br>
• <b>💡 „lepiej odwrotnie”:</b> Nowe zlecenie jest dalej niż niepotwierdzone, które stoi przed nim, więc lepiej zacząć od niego i wracać. To tylko uwaga, w środę też. Godzin nie zmienia. Kolejność zmienisz po zapisie w widoku dnia, guzik „Ułóż godziny dnia”.<br>
• <b>Kolory:</b> zielony to samo miasto albo po drodze, żółty dłuższy dzień, szary wolny dzień, niebieski inny kierunek.`],
['add',`➕ Dodaj i Edytuj`,()=>`• <b>Cztery części:</b> „Kto i gdzie”, „Co i za ile”, „Kiedy”, „Kontakt i notatka”. Stuknij część, a się rozwinie i zamknie poprzednią. Zwinięta pokazuje, co w niej jest. „Dodaj” zaczyna od „Kto i gdzie”. „Edytuj” otwiera się zwinięte i ma na górze „Kiedy”. „Zapisz” jest zawsze na dole.<br>
• <b>Rzadsze pola</b> są zwinięte w środku: godziny klienta od / do, „Zrobić do”, soboty, status, cennik i magazyn, drugi kontakt.<br>
• <b>Pora klienta:</b> „Cały dzień”, „Rano” (start przed 12:00) albo „Po południu” (od 14:00). Inne godziny wpiszesz w „Rzadziej używane”.<br>
• <b>Guziki pod polami</b> (dziś, jutro, 8:00, 2 h) wpisują wartość do pola. Możesz też wpisać ją ręcznie.<br>
• <b>Bez terminu</b> zlecenie trafia do „Do umówienia”.<br>
• <b>„Szukaj najlepszych terminów” i „Szukaj od jutra”</b> działają tak samo jak w „Znajdź termin”.<br>
• <b>„Do potwierdzenia”</b> pokazuje się po wybraniu dnia, od razu zaznaczone.<br>
• <b>„Co do zrobienia” i kwota:</b> „Co do zrobienia” to Twój opis, niczego nie zmienia. Do zysku liczy się „Kwota netto za całe zlecenie” razem z dojazdem.<br>
• <b>Cennik i magazyn:</b> Nieobowiązkowe, w części „Co i za ile”. Usługa wstawia kwotę i czas tylko wtedy, gdy kwota jest pusta. Gdy masz już swoją kwotę, zobaczysz cenę z cennika i przycisk „Wstaw”.<br>
• <b>Nr zlecenia:</b> Nieobowiązkowy, potrzebny do faktury. Szuka się też po nim.<br>
• <b>💡 „W Do umówienia czeka jeszcze…”</b> mówi, ile zleceń bez terminu masz w tym samym kierunku.<br>
• <b>Wykonane zlecenie</b> musi mieć datę. Ma też pole „Godzina zakończenia”, które przesuwa się samo po zmianie startu lub czasu pracy.`],
['dojazd',`🚗 Dojazd płatny`,()=>`• <b>„Klient płaci dojazd”</b> jest od razu zaznaczone w nowym zleceniu i przy „Wypadło” oraz „Przesuń”. Wpisujesz kwotę albo odklikujesz. Kwota może zostać pusta, ale wtedy przy fakturze świeci „brak kwoty”. Wpisz kwotę albo 0, a zgaśnie.<br>
• <b>Kto nie płaci:</b> Ustawienia, „Zleceniodawcy, cenniki, magazyn”, stuknij firmę, guzik „Płaci dojazd”. Na początku płacą wszyscy. To ustawia tylko to, co jest zaznaczone na początku. W zleceniu zawsze możesz zmienić.<br>
• <b>Wpisana kwota</b> zostaje przy zleceniu, także po „Wypadło” i „Przesuń”. Po odznaczeniu i zapisaniu znika.<br>
• <b>Planowanie:</b> Kilka zleceń z płatnym dojazdem w jedną stronę to jedna jazda, za którą płaci kilku, więc taki dzień jest wyżej. Liczy się samo zaznaczenie, także bez kwoty.`],
['mow',`🎤 Dyktowanie`,()=>`• Przycisk „🎤 Mów” jest przy „Co do zrobienia” i przy „Notatce”. Powiedz, a tekst dopisze się na końcu pola. Potrzebny jest zasięg i zgoda na mikrofon. Mowę na tekst zamienia przeglądarka przez Google. Gdy przeglądarka tego nie umie, przycisku nie ma.`],
['petle',`🧭 Jak program układa trasy i pętle`,()=>`• <b>1. Najważniejsza jest jazda.</b> Program liczy, ile minut dokłada nowe zlecenie do dnia. To samo miasto jest najlepsze, potem „bardzo po drodze”, „dobra pętla” i „lekki objazd”. Inny kierunek spada na dół.<br>
• <b>2. Płatne dojazdy.</b> Gdy pasuje kilka dni, wyżej jest ten, w którym inne firmy też płacą dojazd w tę stronę. Kolejne zlecenie tej samej firmy liczy się trochę mniej niż inna firma.<br>
• <b>3. Firma ze swoimi kwotami:</b> Ustawienia, „Zleceniodawcy, cenniki, magazyn”, stuknij firmę, „Edytuj”. Wpisujesz, od ilu złotych opłaca się osobny wyjazd do 50 km i dalej. Od tej kwoty pusty dzień jest wyżej w propozycjach. Liczy się tylko przy niepłatnym dojeździe i pustym dniu. Puste pole: firma bez swojej kwoty. „Zaplanuj tydzień” z tych kwot nie korzysta.<br>
• <b>4. Osobny wyjazd</b> na wolny dzień jest gorszy od pętli, a najgorszy, gdy nikt nie płaci za dojazd.<br>
• <b>5. Wcześniejszy dzień</b> wygrywa przy podobnej trasie. Dłuższy dzień, z powrotem po 16:00, jest niżej.<br>
• <b>Czego program nigdy nie rusza:</b> umówionych godzin (🔒), „Zrobić do”, godzin klienta, blokad, świąt i etatu.<br>
• <b>Poniedziałki:</b> chętniej miasto Twojej bazy i miejsca do 20 min jazdy. <b>Stałe kierunki</b> ustawiasz w Ustawieniach, „Planowanie”. To luźne sugestie, niczego nie blokują.<br>
• <b>Zapas:</b> do każdego przejazdu 10 min, po każdej robocie 15 min. Czasy z Google są bez korków.<br>
• <b>Program podpowie coś bez sensu?</b> Zapisz, jaki to był dzień i co byś zrobił sam. Po tym poprawia się zasady.`]]],
['ust',`⚙️ Ustawienia`,`adresy, etat, kopie, PIN, test`,[
['adr',`📍 Adresy i czasy dojazdu`,()=>`• <b>Dom:</b> Stamtąd ruszasz rano, tam też jesteś w czasie blokady bez adresu. Ustawienia, „Adresy”, „Adres domu (start rano)”. Puste pole znaczy, że rano ruszasz z firmy.<br>
• <b>Firma:</b> Do niej liczy się planowany powrót na koniec dnia. Gdy masz zjechać do firmy w ciągu dnia, wpisz jej adres w zleceniu albo w blokadzie.<br>
• <b>Jak ustawić:</b> Ustawienia, „Adresy”, „Adres firmy (powrót z trasy)”. Wpisz miejscowość, ulicę i numer, wybierz adres z listy i kliknij „Zapisz adres firmy”. Program od razu pyta Google o nowe czasy.<br>
• <b>Dokładne adresy:</b> Czas dojazdu liczy się do adresu klienta, także w tym samym mieście. Tak samo między klientami, z zakładu i z powrotem.<br>
• <b>Zlecenie bez ulicy:</b> Czas liczy się do środka miejscowości. Po dopisaniu ulicy program przeliczy go sam.<br>
• <b>Zapas i korki:</b> Do każdego przejazdu dochodzi 10 min zapasu. Czasy z Google są bez korków.<br>
• <b>Najpewniej:</b> wybieraj adres z listy pod polem. Adres wpisany bez wyboru program sprawdza w Google sam, a gdy go nie rozpozna, liczy do środka miejscowości.<br>
• Wyszukiwanie adresów obsługuje również kody pocztowe oraz czytelniej prezentuje kod przy wyborze miejscowości.<br>
• <b>Podpowiedzi adresów:</b> Adres wybiera się po krótkim stuknięciu. Przewijanie listy palcem niczego nie wybiera. Gdy Google nic nie znajdzie albo zgłosi błąd, zobaczysz to pod polem.<br>
• <b>Dwie miejscowości o tej samej nazwie:</b> Lista pokazuje obie z powiatem i województwem. Wybierz właściwą. Druga zapisze się z dopiskiem, np. „Ślesin (nakielski)”, a czas dojazdu liczy się do jej punktu na mapie.<br>
• <b>Kod pocztowy z podpowiedzi „z bazy”:</b> Gdy dopiszesz do niego ulicę ręcznie, program go nie zapisze, bo ulica może mieć inny kod.<br>
• <b>Miejscowości bez zlecenia:</b> W Ustawieniach, „Adresy”, możesz usunąć z podpowiedzi urwane lub błędne nazwy. Zleceń to nie zmienia.<br>
• <b>Brak odpowiedzi Google:</b> Program liczy wtedy ostatni zapamiętany czas dojazdu, a gdy go nie ma, szacuje go z odległości na mapie albo przyjmuje tymczasowo 45 min. Zapyta Google ponownie, gdy wróci zasięg.`],
['ords',`🏢 Zleceniodawcy, cenniki, magazyn`,()=>`• Na liście są same nazwy firm. Stuknij nazwę, a zobaczysz guziki: „Edytuj”, „Cennik”, „Magazyn”, „Płaci dojazd”, „Ukryj” i „Usuń”.<br>
• Przy usuwaniu pozycji z cennika lub magazynu program bezpiecznie wskazuje i usuwa powiązany wiersz. Kliknięcie „Usuń zaznaczone” bez ptaszków chowa ptaszki.<br>
• Czas usługi w cenniku może być pusty. Wtedy wybór tej usługi nie zmienia czasu pracy w zleceniu. Rabat nie może być ujemny.<br>
• W magazynie jedna nazwa może być tylko raz. Gdy wpiszesz ją dwa razy, program poprosi o poprawienie.<br>
• Usunięcie zleceniodawcy usuwa też jego cennik i magazyn. Program o tym uprzedza.<br>
• <b>„Płaci dojazd”:</b> Ustawia, czy w nowych zleceniach tej firmy dojazd jest od razu zaznaczony.`],
['blocks',`⛔ Blokady czasu`,()=>`• Rezerwują czas w kalendarzu (od–do). W polu „Gdzie będę” możesz wpisać adres, podpowiada go Google. Program policzy wtedy jazdę tam i stamtąd do klienta. Puste pole znaczy, że jesteś w domu. Gdy blokada ma godziny, np. 8:00–16:00, program może zaproponować wieczór, jeśli zdążysz wrócić.<br>
• Gdy po I zmianie albo pracującej sobocie nie zdążysz do domu na początek blokady, program ostrzeże przy zapisie i w kalendarzu. Możesz zapisać mimo to.<br>
• W Ustawieniach, „Planowanie”, możesz rozwinąć listę blokad, zaznaczyć ptaszkiem te do usunięcia i kliknąć „Usuń zaznaczone”.<br>
• Zabezpieczenie: godzina zakończenia blokady musi być późniejsza niż godzina rozpoczęcia, a „Do dnia” nie może być wcześniej niż „Od dnia”. Puste „Do dnia” oznacza jeden dzień.`],
['etat',`🏭 Praca na etacie, dwie zmiany`,()=>`• <b>I zmiana (Pn–Pt):</b> Montaże planowane po wyjeździe spod fabryki (domyślnie 14:00). Start spod bramy zakładu → montaż u klienta → powrót do firmy.<br>
• <b>II zmiana (Pn–Pt):</b> Montaże rano ze startem z domu. Zjazd na bramę fabryki na ustaloną godzinę (domyślnie 13:45). Zamiast „powrót ok.” program pisze wtedy „dojazd do pracy ok.”<br>
• <b>Pracująca sobota na etacie:</b> Start montaży po godzinie wyjazdu z fabryki (domyślnie 14:00).<br>
• <b>Adres zakładu:</b> Możesz wpisać samą miejscowość albo pełny adres i wybrać go z listy.<br>
• <b>Od kiedy działa etat:</b> W cyklu tygodniowym etat działa od wpisanej daty. Wcześniejsze dni są bez etatu i nie mają plakietki zmiany w kalendarzu.<br>
• <b>Święta ustawowe w tygodniu:</b> Program wie, że fabryka ma wolne – nie planuje wtedy I ani II zmiany.<br>
• <b>Szybka zmiana w kalendarzu:</b> Kliknij plakietkę zmiany w nagłówku dnia, aby błyskawicznie ustawić urlop, wolne lub zamienić rano/popołudnie.<br>
• <b>Wyłączony etat:</b> Program planuje trasy wyłącznie wokół adresu firmy i domu i nie wymaga czasów dojazdu do fabryki. W Ustawieniach widać wtedy sam włącznik, reszta pól pokaże się po włączeniu.`],
['powiad',`🔔 Powiadomienia`,()=>`• <b>OFF na stałe:</b> Ustawienia, „Start i kolory”, „Powiadomienia”. Wyłączone nie wraca, dopóki sam nie włączysz ON. Telefon i laptop ustawiasz osobno.`],
['wygl',`🎯 Wygląd zarobków, plany i kolory`,()=>`• <b>Ustawienia, „Start i kolory”:</b> W „Wygląd zarobków” wybierasz linijkę, paski albo kółka. W „Plany” wpisujesz plany. Kolory zmieniasz w „Kolory zarobków” i „Kolory zleceń”.<br>
• <b>Twój plan:</b> Teraz masz ${zlote(S.plan.d)} zł na dzień i ${zlote(S.plan.m)} zł na miesiąc. Kwoty na Starcie są tylko do patrzenia.<br>
• <b>Plan tygodnia:</b> Puste pole znaczy, że liczy się sam z miesięcznego, według dni roboczych.<br>
• <b>Własne kolory:</b> każdy pasek ma w Ustawieniach swoje trzy kolory, z opisem, kiedy się świecą. Jaśniejszy odcień robi się sam.<br>
• <b>Kolory zleceń:</b> Osobny dla każdej grupy. Zmieniony działa wszędzie tak samo. „Przywróć wszystkie kolory” wraca do początkowych.<br>
• <b>Gdzie się zapisuje:</b> Wygląd i kolory osobno na każdym urządzeniu. Plany idą na Dysk i do kopii.`],
['dane',`💾 Dane i synchronizacja`,()=>`• <b>Synchronizacja sama:</b> Po otwarciu program sprawdza Dysk Google (folder „Petla”) i pobiera nowsze dane. Każdą zmianę wysyła sam po kilku sekundach. Gdy program jest otwarty, sprawdza Dysk co minutę i po powrocie do niego.<br>
• <b>Bez zasięgu:</b> Pracujesz normalnie. Zmiany zostają w urządzeniu, także po jego wyłączeniu, i wyślą się same, gdy wróci zasięg i program będzie otwarty. Przy otwarciu program porównuje dane z ostatnim wysłaniem i dosyła to, czego brakuje. Zamknięty program nic nie wysyła, więc po pracy bez zasięgu otwórz go na chwilę z zasięgiem.<br>
• <b>Mały kafelek na górze:</b> Zielony ON LINE: wszystko działa. „Odebrane”: kiedy ostatnio przyszło coś nowego z drugiego urządzenia. „Wysłane”: kiedy to urządzenie ostatnio wysłało zmiany. Dzisiaj widać godzinę, starsze mają datę, kreska znaczy, że jeszcze nic nie było. „⏳ wysyłam zmiany”: zaraz pójdą. Czerwony OFF LINE: brak zasięgu. Szary ON LINE: zasięg jest, ale Google nie odpowiada, hasło do Dysku jest złe albo jest inny kłopot z Dyskiem, pełny opis jest w Ustawieniach, „Dane i bezpieczeństwo”, „Dane i synchronizacja”. Szary „⏳ sprawdzam Dysk…” widać chwilę po otwarciu.<br>
• <b>Duży żółty pasek:</b> Zmiany nie dały się wysłać albo trzeba coś wybrać. Stoi wtedy zamiast małego kafelka.<br>
• <b>Otwieranie bez zasięgu:</b> Program otwiera się także bez internetu, ze wszystkimi zleceniami i telefonami klientów. Każde urządzenie musi go najpierw raz otworzyć z zasięgiem. W „Dane i synchronizacja” widać wtedy „Otwieranie bez zasięgu: ✔ gotowe”. Bez zasięgu nie działają mapy, podpowiedzi adresów i nowe czasy przejazdów.<br>
• <b>Nowa wersja programu:</b> Wchodzi sama przy otwarciu z zasięgiem. Przy słabym zasięgu zobaczysz ją przy następnym otwarciu.<br>
• <b>Zmiany na telefonie i laptopie:</b> Program łączy je sam. Gdy to samo (np. jedno zlecenie) zmienisz w obu miejscach inaczej, pokaże obie wersje i zapyta, która ma zostać. „Później” odkłada wybór, nic nie ginie. Przed łączeniem program zapisuje kopię, znajdziesz ją w „Dane i synchronizacja”.<br>
• <b>Otwarte okno:</b> Gdy wpisujesz zlecenie albo coś w Ustawieniach, program czeka z wczytaniem nowszych danych, aż skończysz.<br>
• <b>„Wyślij na Dysk” i „Pobierz z Dysku”:</b> Pierwszy przycisk synchronizuje od razu. Drugi zastępuje dane na tym urządzeniu tymi z Dysku, ostrzega o niewysłanych zmianach i zapisuje kopię do pliku.<br>
• <b>Pusta baza:</b> Gdy usuniesz wszystkie zlecenia, program nie wyśle pustej bazy sam. Trzeba kliknąć pasek i potwierdzić.<br>
• <b>Kopie dzienne na Dysku:</b> Działają po wgraniu nowego skryptu Google. W folderze „Petla” są pliki „petla-kopia-” z datą, po jednym na dzień, 14 ostatnich dni, w których coś się zmieniło. Żeby wrócić do takiej kopii: pobierz plik z Dysku i użyj „Wczytaj kopię (plik)”.<br>
• <b>Wczytanie kopii:</b> Wczytanie pliku JSON aktualizuje bazę zleceń, ale zawsze chroni Twoje lokalne ustawienia tokenu Google, adresu firmy, domu i etatu przed nadpisaniem. Na nowym urządzeniu połączenie z Google bierze z pliku.`],
['goog',`🔒 Połączenie z Google i szyfrowanie`,()=>`• <b>Test Google:</b> Przycisk „Test” sprawdza połączenie, szukanie adresów, czasy przejazdu, kopie dzienne i tryb testowy dla danych, które są teraz wpisane w polach.<br>
• <b>Co daje:</b> Pliki na Dysku Google i kopie do pliku są nieczytelne dla każdego, kto nie zna hasła, także dla kogoś, kto wejdzie na Twoje konto Google.<br>
• <b>Jak włączyć:</b> Sprawdź, czy telefon i laptop mają u góry tę samą wersję. Ustawienia, „Dane i bezpieczeństwo”, „Połączenie z Google i szyfrowanie”, „Hasło do szyfrowania”: „Odblokuj edycję”, wpisz co najmniej 8 znaków, „Zapisz” i powtórz.<br>
• <b>Drugie urządzenie</b> samo poprosi o to hasło. Wpisujesz je raz, potem program pamięta. Dopóki go nie wpiszesz, pracujesz normalnie, a zmiany czekają. „Później” zostawia żółty pasek, kliknij go, gdy będziesz gotowy.<br>
• <b>Podgląd:</b> 👁 pokazuje hasło na tym samym ekranie. Zapisz je też na kartce w domu. Gdy stracisz oba urządzenia i hasło, kopii nikt nie otworzy.<br>
• <b>Zmiana hasła:</b> Drugie urządzenie poprosi o nowe. Kopie zapisane wcześniej otwiera stare hasło.<br>
• <b>Kopie sprzed włączenia</b> zostają czytelne. Kopie dzienne znikną, gdy uzbiera się 14 nowych, albo usuń je z folderu „Petla” i z kosza na Dysku. Google może jeszcze przez jakiś czas trzymać dawną wersję pliku w jego historii.<br>
• <b>Dane w samym telefonie i laptopie</b> też są zaszyfrowane, zawsze, także bez tego hasła.`],
['klodka',`🔐 PIN i odcisk (kłódka)`,()=>`• <b>Zawsze włączona:</b> Przy pierwszym otwarciu program prosi o ustawienie PIN-u z 6 cyfr. Blokady nie da się wyłączyć na stałe.<br>
• <b>Telefon:</b> Wchodzisz odciskiem albo PIN-em. Gdy odcisk się nie uda, stuknij „Odblokuj odciskiem” na dole. Odcisk włączysz w Ustawieniach, „Dane i bezpieczeństwo”, „PIN i odcisk”, „Włącz odcisk palca”.<br>
• <b>Laptop:</b> Tylko PIN. Każde urządzenie ma swój.<br>
• <b>Kiedy się zamyka:</b> Przy każdym uruchomieniu i po 5 minutach bez dotykania albo poza aplikacją. W polu „Zamykaj po” wybierzesz 1, 5 albo 15 minut. „Zamknij teraz” zamyka od razu. Telefon może sam wyłączyć program w tle, wtedy kłódka pojawi się wcześniej.<br>
• <b>Laptop, praca w kilku oknach:</b> Na górze, obok zakładek, jest przycisk „🔒 Blokada ON”. Kliknij, zmieni się na „🔓 Blokada OFF” i program nie zamknie się sam, choćbyś długo siedział w innym oknie. Gdy odchodzisz, kliknij jeszcze raz: znów jest ON i kłódka wróci po ustawionym czasie. Po zamknięciu i otwarciu programu zawsze jest ON. Przycisk jest tylko na laptopie.<br>
• <b>Niedokończone zlecenie</b> zostaje pod kłódką. Po odblokowaniu piszesz dalej.<br>
• <b>Zapomniany PIN:</b> Na kłódce kliknij „Nie pamiętam PIN-u” i wpisz hasło do szyfrowania. Potem ustawisz nowy PIN. Gdy hasła do szyfrowania nie masz ustawionego, program poprosi o hasło (token) ze skryptu Google.<br>
• <b>Po 5 pomyłkach</b> trzeba poczekać 30 sekund.<br>
• <b>Zmiana:</b> „Zmień PIN” pyta o obecny PIN. PIN nie trafia do kopii ani na Dysk.<br>
• <b>Przed czym chroni:</b> Przed kimś, kto weźmie Twój telefon albo laptop. Dane w urządzeniu są zaszyfrowane. Na laptopie po zamknięciu programu otwiera je dopiero PIN. Zostawiony otwarty program z „Blokada OFF” nie jest chroniony.`],
['nowytel',`📱 Nowy telefon albo laptop`,()=>`• <b>Nowy telefon albo laptop:</b> Kod QR i kroki po kolei są w Ustawieniach, „Dane i bezpieczeństwo”, „📱 Nowy telefon”.`],
['test',`🧪 Tryb testowy`,()=>`• <b>Po co:</b> Możesz wpisywać wymyślone zlecenia i sprawdzać wszystko bez obaw. Pracujesz na kopii swoich danych. Prawdziwe zlecenia i ich plik na Dysku stoją w miejscu.<br>
• <b>Jak włączyć:</b> Ustawienia, „Dane i bezpieczeństwo”, „Tryb testowy”, „Włącz tryb testowy”. Telefon i laptop testują razem: drugie urządzenie przejdzie na test samo, gdy będzie otwarte i złapie internet. Wyłączysz go też na dowolnym z nich.<br>
• <b>Po czym poznać:</b> Na górze każdego ekranu stoi żółty pasek „TRYB TESTOWY”, w oknach jest taki sam napis. Zlecenia dodane w teście mają znaczek TEST.<br>
• <b>Zadzwonił prawdziwy klient:</b> Wpisz zlecenie normalnie. Przy kończeniu testu zaznacz je ptaszkiem, zostanie jako prawdziwe. Zmiany w zleceniach, które były już przed testem, nie przechodzą.<br>
• <b>„Zakończ test”</b> na żółtym pasku daje trzy możliwości. „Usuń dane testowe”: wraca to, co było przed testem, na telefonie i laptopie. „Schowaj test na później”: wracają prawdziwe zlecenia, a test czeka i pojawi się, gdy znowu go włączysz. „Wróć do testu”: nic się nie zmienia.<br>
• <b>Co się cofa:</b> Zlecenia, blokady, adresy, cenniki, magazyn, etat i plan zarobku. Kolory, powiadomienia, PIN i połączenie z Google zostają takie, jak ustawisz.<br>
• <b>W trakcie testu</b> zamknięte są: kopia do pliku, wczytanie kopii, połączenie z Google i hasło do szyfrowania. Dotyczą prawdziwych danych.<br>
• <b>Ważne:</b> Potrzebny jest nowy skrypt Google. Sprawdzi to przycisk „Test” w „Połączenie z Google i szyfrowanie”.`],
['samoch',`🚗 Samochód: paliwo i dojazdy`,()=>`• <b>Po co:</b> Widzisz, ile kilometrów wyszło, ile teoretycznie spaliło auto, ile zapłacili za dojazd i ile zostało na plus. To tylko podgląd: zarobków, zleceń i faktur nie zmienia.<br>
• <b>Gdzie:</b> Ustawienia, kafel „Samochód” na samym dole. Stuknij go, potem „Otwórz i ustaw”. Wpisz auto, spalanie na 100 km i paliwo.<br>
• <b>Za godzinę jazdy:</b> „Na plus” podzielone przez czas samej jazdy, bez montażu i bez 10 min zapasu. Kwota netto.<br>
• <b>Co liczyć:</b> „Wykonane”, „Zaplanowane” i „Do umówienia” mają osobne ON/OFF. Anulowane nie liczą się nigdy. „Do umówienia” nie mają jeszcze dnia, więc każde liczy się jako osobny wyjazd tam i z powrotem, gdy okres obejmuje dzisiaj.<br>
• <b>Okres:</b> Ten miesiąc, Poprzedni, Ostatni rok albo Własny. Po „Własny” pokazują się pola „Od” i „Do”. Kilometry są trzymane rok.<br>
• <b>Kilometry</b> to cała trasa dnia razem z powrotem. Brakujące program sam po trochu dociąga z Google.<br>
• <b>Cena paliwa:</b> Puste pole to średnia w Polsce z każdego tygodnia (dane Komisji Europejskiej). Twoja cena jest ważniejsza i liczy się nią cały okres.<br>
• <b>VAT:</b> Od paliwa odjęta jest połowa VAT, według stawki z danego dnia (8% albo 23%). Duże kwoty są netto. Brutto pod spodem to cena na stacji, a przy dojazdach kwota z 23% VAT, który płacisz od swojej faktury, więc nie wchodzi do „Na plus”.<br>
• <b>Budżet:</b> Samochód jest wspólny. Zmienisz go tu albo w Budżecie, a wygrywa nowszy wpis. ON/OFF ustawiasz w każdym programie osobno.`],
['szust',`🔍 Szukaj w Ustawieniach`,()=>`• Wpisz słowo albo kilka, na górze Ustawień. Możesz pisać bez polskich liter i w dowolnej kolejności.<br>
• Pod spodem są dwie grupy: „W instrukcji” i „W ustawieniach”, z liczbą podpowiedzi. Stuknij grupę, potem podpowiedź, a program otworzy to miejsce. Podpowiedzi zostają na górze.`],
['kafle',`≡ Przestawianie kafli`,()=>`• Stuknij kafel, a rozwinie się w miejscu. Otwarty jest zawsze jeden. Drugie stuknięcie zwija.<br>
• <b>Kolejność:</b> Przytrzymaj ≡ po prawej i przeciągnij kafel tam, gdzie ma stać. Telefon i laptop pamiętają swoją kolejność osobno.<br>
• <b>Instrukcja:</b> Tak samo przestawisz działy, a w otwartym dziale także tematy.`]]],
['wsz',`👆 Wszędzie w programie`,`kafelek, „Cofnij”, „Wstecz”, laptop`,[
['kaf',`👆 Kafelek, panel i „Cofnij”`,()=>`• <b>Kafelek zlecenia</b> jest mały. Kolorowy pasek z lewej mówi, na jakim jest etapie. 💬 znaczy, że jest notatka. 📞 dzwoni, 🧭 włącza nawigację. Czerwone 📵 znaczy brak telefonu: stuknij, żeby dopisać.<br>
• <b>Stuknij kafelek,</b> a na dole otworzy się panel z adresem, kontaktem, notatką i dużymi guzikami. Taki sam jest na Starcie, w Kalendarzu, w Zleceniach i w przypomnieniach. Zamykasz krzyżykiem, stuknięciem obok albo „Wstecz”.<br>
• <b>Na laptopie</b> jest tak samo: klikasz zlecenie i otwiera się panel. „Potwierdzone”, „Wykonane” i „Edytuj” masz dodatkowo od razu na kafelku.<br>
• <b>Guziki, które się włączają:</b> „Potwierdzone”, „Wykonane”, „Faktura wystawiona” i „Czekamy”. Włączony jest kolorowy. Drugie kliknięcie cofa i zlecenie wraca do tego, co było przed nim.<br>
• <b>„Wykonane”</b> to jedno kliknięcie, bez pytania o godzinę. Od razu też potwierdza. Możesz klikać po każdym aucie albo wszystko wieczorem, w dowolnej kolejności. Godzinę zakończenia zmienisz w „Edytuj”. Gdy je cofniesz, niepotwierdzone znowu będzie niepotwierdzone. Jeśli faktura jest już odhaczona, program najpierw zapyta.<br>
• <b>„Cofnij”:</b> Po każdej zmianie przez kilka sekund widać pasek z tym guzikiem, także po „Wypadło”, „Nie pasuje” i „Usuń”. Znika przy następnym stuknięciu.`],
['wstecz',`◀ „Wstecz” w telefonie`,()=>`• <b>Rozwinięty kafel</b> ma jaśniejszy pasek z nazwą. „Wstecz” najpierw go zwija, od ostatnio rozwiniętego, także w otwartym oknie.<br>
• Potem zamyka okno albo panel. Z ekranu dnia wraca o krok, w Ustawieniach czyści szukanie, z innej zakładki na Start. Na Starcie pokazuje „Naciśnij jeszcze raz, aby wyjść”. Drugie „Wstecz” w ciągu 3 sekund zamyka program.<br>
• O niewysłanych zmianach przypomina żółty pasek na górze, widoczny także po przewinięciu.`],
['laptop',`💻 Laptop: jedno okno i skróty klawiszowe`,()=>`• <b>Laptop, jedno okno naraz:</b> Gdy Organizer jest już otwarty, drugie okno pokaże tylko „Organizer GPS jest już otwarty w drugim oknie”. Zamknij tamto albo wróć do niego. Gdy zamkniesz pierwsze, drugie samo poprosi o PIN. Telefon może być otwarty równocześnie. Okno bez paska adresu zawsze otwiera się na cały ekran.<br>
• <b>N</b> – Nowe zlecenie · <b>F</b> – Szukaj terminu · <b>◀ / ▶</b> – Tydzień w kalendarzu · <b>Esc</b> – Zamyka aktywne okno na wierzchu`]]]
];
