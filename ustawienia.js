// Zakładka Ustawienia i instrukcja
function getBlocksList(){
 if(Array.isArray(S.blocks))return S.blocks;
 if(S.blocks&&typeof S.blocks==='object')return Object.entries(S.blocks).map(([k,v])=>Object.assign({id:k},v));
 return[];
}
function fmtBlockItem(b,idx){
 const id=esc(b.id!=null?b.id:idx);
 const dd=x=>x?esc(lab(x)+'.'+x.slice(0,4)):'';
 const d=b.from?dd(b.from)+(b.to&&b.to!==b.from?' – '+dd(b.to):''):'';
 const tmTxt=b.s&&b.e?esc(b.s)+'–'+esc(b.e):'cały dzień';
 const desc=esc(b.note||b.title||b.name||b.what||'Blokada');
 return`<label style="display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid #1e293b;cursor:pointer">
  <input type=checkbox class=blk_chk data-bid="${id}" style="width:20px;height:20px;margin:2px 0 0 0;flex:0 0 auto">
  <span style="font-size:14px;line-height:1.4"><b>${d||'bez daty'}</b> ${tmTxt?`<span class=m>${tmTxt}</span>`:''}<br><small>${desc}</small></span>
 </label>`;
}
// Miejscowości z pamięci programu, których nie ma w żadnym zleceniu
function wolneMiasta(){
 const uz=new Set([S.base,wp(),'Świecie',...S.jobs.map(j=>normCity(j.city))]);
 return Object.keys(S.cities||{}).filter(c=>!uz.has(normCity(c))).sort((a,b)=>a.localeCompare(b,'pl'));
}
function ekranUstawienia(t,w,old){let h='';
 const blocks=getBlocksList(),miasta=wolneMiasta();
 h=`<small>ORGANIZER GPS · wersja ${APP_VERSION}</small>
<h3>Zleceniodawcy (Kontrahenci)</h3><div class=row style="margin:0 0 8px"><input id=newo placeholder="Nazwa nowego zleceniodawcy" style="flex:1;margin:0"><button class=p data-a=oadd>＋ Dodaj</button></div>
<details data-k=ords ${SO.ords?'open':''}><summary>Lista zleceniodawców (${S.ords.length})</summary>${S.ords.map(o=>`<div class=card><b>${esc(o.n)}</b>${o.arch?'<small>(ukryty)</small>':''}${o.disc?` <small style="color:var(--a)">(rabat ${o.disc}\%)</small>`:''}${stockSum(o)}<div class=row><button data-a=oedit data-i="${esc(o.n)}">✏ Edytuj</button><button data-a=price data-i="${esc(o.n)}">💲 Cennik</button><button data-a=stock data-i="${esc(o.n)}">📦 Magazyn</button><button data-a=oarch data-i="${esc(o.n)}">${o.arch?'Pokaż':'Ukryj'}</button><button class=d data-a=odel data-i="${esc(o.n)}">Usuń</button></div></div>`).join('')||'<small>Pojawią się przy pierwszym zleceniu.</small>'}</details>
<details data-k=blocks ${SO.blocks?'open':''}><summary>⛔ Blokady czasu (${blocks.length})</summary>
<div style="margin-top:8px">
 ${blocks.length?`<div id=blk_list>${blocks.map((b,idx)=>fmtBlockItem(b,idx)).join('')}</div>
 <div class=row style="margin-top:10px">
  <button data-a=blk_all>Zaznacz wszystkie</button>
  <button class=d data-a=blk_del>🗑 Usuń zaznaczone (<span id=blk_cnt>0</span>)</button>
 </div>`:'<small>Brak zapisanych blokad czasu.</small>'}
</div></details>
<details data-k=miasta ${SO.miasta?'open':''}><summary>🏙️ Miejscowości bez zlecenia (${miasta.length})</summary>
<div style="margin-top:8px"><small>Tych nazw nie ma w żadnym zleceniu. Zaznacz urwane albo błędne i usuń, żeby nie pojawiały się w podpowiedziach. Zleceń to nie rusza.</small>
 ${miasta.length?miasta.map(c=>`<label style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #1e293b;cursor:pointer"><input type=checkbox class=cit_chk data-cit="${esc(c)}" style="width:20px;height:20px;margin:0;flex:0 0 auto"><b style="font-size:14px;color:var(--t)">${esc(c)}</b></label>`).join('')+'<div class=row style="margin-top:10px"><button class=d data-a=cit_del>🗑 Usuń zaznaczone</button></div>':'<br><small>Brak.</small>'}
</div></details>
<details data-k=etat ${SO.etat?'open':''}><summary>🏭 Praca na etacie / Dwie zmiany (${S.etat&&S.etat.active?'WŁĄCZONE':'wyłączone'})</summary>
<div style="margin-top:8px">
 <label style="display:flex;align-items:center;gap:8px;font-size:15px;cursor:pointer;margin-bottom:10px">
  <input type=checkbox id=et_act ${S.etat&&S.etat.active?'checked':''} style="width:20px;height:20px;margin:0">
  <b>Włącz tryb pracy na etacie</b>
 </label>
 <label>Tryb planowania zmian</label>
 <select id=et_mode>
  <option value="cycle" ${(S.etat&&S.etat.mode)!=='manual'?'selected':''}>🔁 Cykl 1-tygodniowy (standard: naprzemiennie I i II zmiana)</option>
  <option value="manual" ${(S.etat&&S.etat.mode)==='manual'?'selected':''}>✍️ Grafik z ręki / nieregularny (sam klikasz zmiany w kalendarzu)</option>
 </select>
 <label>Miejscowość / adres zakładu pracy (brama fabryki)</label>
 <input id=et_place placeholder="np. Brzoza lub Ciele" value="${esc((S.etat&&S.etat.workplace)||'Brzoza')}">
 <div id=et_geostat></div>
 <label>Godzina wyjazdu spod fabryki po I zmianie (Pn–Pt)</label>
 <input id=et_mdep type=time value="${esc((S.etat&&S.etat.mornDepart)||'14:00')}">
 <label>Godzina wyjazdu w pracującą sobotę</label>
 <input id=et_sdep type=time value="${esc((S.etat&&S.etat.satDepart)||'14:00')}">
 <label>Godzina zjazdu pod fabrykę przed II zmianą (na bramę)</label>
 <input id=et_arr type=time value="${esc((S.etat&&S.etat.targetArrival)||'13:45')}">
 <div id=et_cycle_wrap style="${(S.etat&&S.etat.mode)==='manual'?'display:none':''}">
  <label>Etat zaczyna się od (poniedziałek, od którego liczą się zmiany)</label>
  <input id=et_cstart type=date value="${esc((S.etat&&S.etat.cycleStart)||'2025-01-06')}">
  <label>W tym pierwszym tygodniu mam zmianę</label>
  <select id=et_ctype>
   <option value="morn" ${(S.etat&&S.etat.cycleType)==='morn'?'selected':''}>☀️ I zmiana (rano 6:00–14:00 · montaż po wyjeździe)</option>
   <option value="aft" ${(S.etat&&S.etat.cycleType)==='aft'?'selected':''}>🌙 II zmiana (popołudnie 14:00–22:00 · montaż rano)</option>
  </select>
 </div>
 <div class=row style="margin-top:10px">
  <button class=p data-a=etsv>Zapisz ustawienia etatu</button>
  ${Object.keys(S.etat.days||{}).length?`<button data-a=etclr>Wyczyść zamiany dni (${Object.keys(S.etat.days).length})</button>`:''}
 </div>
</div>
</details>
<details data-k=help ${SO.help?'open':''}><summary>📖 Instrukcja obsługi i opis aplikacji</summary>
<div style="font-size:14px;line-height:1.6;margin-top:8px">
<b>📞 Umawianie terminów („Znajdź termin”):</b><br>
• <b>Data i godzina klienta:</b> Jeśli klient podaje konkretną godzinę (np. 10:00), wpisujesz ją obok daty. Program natychmiast sprawdza dokładnie tę godzinę: czy zdążysz dojechać i czy nie ma kolizji. „Powrót ok.” jest liczony od roboty, która tego dnia kończy się najpóźniej, także gdy to inne zlecenie. Przy godzinach klienta robota może skończyć się równo z końcem jego czasu.<br>
• <b>Sama data (bez godziny):</b> Zostaw pole godziny puste – program sam podpowie optymalny czas rozpoczęcia montażu.<br>
• <b>Ptaszek „Tylko soboty”:</b> Jest w „Znajdź termin” i w „Dodaj zlecenie”, na początku odznaczony. Po zaznaczeniu program proponuje same wolne soboty z 5 tygodni od wpisanej daty. Zapamiętuje się przy zleceniu: na kafelku jest napis „tylko soboty”, a po „Umów” ptaszek jest już zaznaczony. Datę wpisaną ręcznie możesz mieć dowolną.<br>
• <b>Szukaj innych propozycji (pętli):</b> Przeszukuje 5 tygodni wprzód i proponuje najbardziej opłacalne dni w oparciu o pętle i inne zlecenia w okolicy.<br>
• <b>„Dodaj zlecenie”:</b> Przycisk „💡 Podpowiedz termin” liczy terminy tak samo jak „Znajdź termin”.<br>
• <b>Licznik w poczekalni:</b> W obu oknach pokazuje, ile nieumówionych zleceń czeka w tym samym kierunku geograficznym od Twojej bazy domowej.<br>
• <b>Dojazd płatny przez klienta:</b> Po zaznaczeniu opcji płatnego dojazdu rozwija się pole kwoty dojazdu i zapisuje się razem ze zleceniem.<br>
• <b>Godziny klienta:</b> Jeśli zlecenie ma wpisane „Klient dostępny od / do”, zaznaczony jest przycisk „Godziny klienta” i te godziny zostają. „Rano” i „Po południu” je zmieniają, a „Cały dzień” czyści.<br>
• <b>Zmiana danych po szukaniu:</b> Gdy po wyszukaniu propozycji zmienisz np. miejscowość, czas pracy, kwotę lub datę, stara lista znika, w obu oknach. Kliknij szukanie jeszcze raz.<br>
• <b>Data wstecz:</b> Przy zapisie terminu, który już minął, program prosi o poprawienie daty. Możesz też wybrać „Zapisz mimo to”.<br>
• <b>„Umów” przy anulowanym:</b> Gdy stara data już minęła, okno otwiera się z dzisiejszą datą i bez godziny.<br><br>

<b>🏭 Praca na etacie / Dwie zmiany:</b><br>
• <b>I zmiana (Pn–Pt):</b> Montaże planowane po wyjeździe spod fabryki (domyślnie 14:00). Start spod bramy zakładu (np. Brzoza) → montaż u klienta → zjazd do Bydgoszczy.<br>
• <b>II zmiana (Pn–Pt):</b> Montaże rano ze startem z Bydgoszczy. Zjazd na bramę fabryki na ustaloną godzinę (domyślnie 13:45). Zamiast „powrót ok.” program pisze wtedy „dojazd do pracy ok.”<br>
• <b>Pracująca sobota na etacie:</b> Start montaży po godzinie wyjazdu z fabryki (domyślnie 14:00).<br>
• <b>Od kiedy działa etat:</b> W cyklu tygodniowym etat działa od wpisanej daty. Wcześniejsze dni są bez etatu i nie mają plakietki zmiany w kalendarzu.<br>
• <b>Święta ustawowe w tygodniu:</b> Program wie, że fabryka ma wolne – nie planuje wtedy I ani II zmiany.<br>
• <b>Szybka zmiana w kalendarzu:</b> Kliknij plakietkę zmiany w nagłówku dnia, aby błyskawicznie ustawić urlop, wolne lub zamienić rano/popołudnie.<br>
• <b>Wyłączony etat:</b> Program planuje trasy wyłącznie wokół Twojej bazy w Bydgoszczy i nie wymaga czasów dojazdu do fabryki.<br><br>

<b>🧭 Jak działa pętla i planowanie tras:</b><br>
• Główna baza wypadowa to Bydgoszcz (lub brama zakładu w dni pracy na I zmianę).<br>
• <b>Poniedziałki:</b> Preferowane dla Bydgoszczy i bliskich okolic (dojazd do 20 min z bazy – dzień organizacyjny na miejscu).<br>
• <b>Środy:</b> Stały kierunek na Świecie i pętlę północną/powrotną (Chełmno, Grudziądz, Tuchola, Śliwice, Toruń).<br>
• <b>SOLID:</b> Promowane łączenie w pętlę bez pustych km. Osobny wyjazd sugerowany od 400 zł (do 50 km) lub 500 zł (> 50 km).<br>
• <b>⚡ Ułóż godziny dnia:</b> Układa trasę całego dnia w pętlę, pozwala ręcznie przestawiać zlecenia strzałkami ⬆️/⬇️, pilnuje godzin klienta i blokad. Zapis dopiero po kliknięciu „Zatwierdź”. Blokada między zleceniami oznacza powrót do domu i ponowny wyjazd, a oba przejazdy liczą się do łącznej jazdy. Tak samo jest z blokadą po I zmianie: zakład → dom → klient. Umówione zlecenia stoją zawsze po kolei według godzin, strzałki przesuwają tylko nieumówione. Pierwsze zlecenie może być umówione przed 8:00.<br>
• <b>🧭 Ułóż kolejność w mieście:</b> Układa najkrótszą trasę między adresami w jednym mieście. Pokazuje podgląd ze zmianami i ostrzeżeniami przed zatwierdzeniem.<br>
• <b>Dosuwanie godzin:</b> Gdy zlecenie wypadnie z grafiku lub zostanie przesunięte na inny dzień, program pyta, czy dosunąć pozostałe zlecenia na wcześniejszą porę. Pyta też po zmianie statusu na „Anulowane” w edycji. Nie pyta przy zleceniach, które już wcześniej były anulowane. Po usunięciu, anulowaniu albo przeniesieniu kilku zaznaczonych zleceń pyta raz o wszystkie dni, od dzisiejszego w przód.<br>
• <b>🔒 Godzina umówiona:</b> Zabezpiecza godzinę przed automatycznym przesunięciem przez algorytm.<br>
• <b>Żółty kafelek „Musisz wyjechać o…”:</b> Precyzyjnie wylicza godzinę wyjazdu z bazy lub od poprzedniego klienta z bezpiecznym zapasem. Gdy przed zleceniem masz blokadę, liczy wyjazd z domu. Przy zleceniach z minionych dni się nie pokazuje.<br>
• <b>Powrót do bazy w kalendarzu:</b> W rozwiniętym dniu ze zleceniami pod listą wyświetla się przypomnienie o powrocie do bazy. Przy II zmianie jest tam „Dojazd do pracy” z godziną dojazdu do zakładu.<br><br>

<b>🏷️ Kolory propozycji przy szukaniu terminu:</b><br>
• <b style="color:var(--g)">Zielony:</b> Najbardziej opłacalny termin (to samo miasto lub korzystna pętla).<br>
• <b style="color:var(--y)">Żółty:</b> Czas na styk / dłuższy dzień – powrót po 16:00, ale oszczędzasz osobny wyjazd.<br>
• <b style="color:var(--a)">Niebieski / Szary:</b> Czysty, wolny dzień na osobny wyjazd.<br><br>

<b>⛔ Blokady czasu (sprawy prywatne / lekarz):</b><br>
• Rezerwują czas w kalendarzu (od–do). Blokada traktuje Cię jakbyś był w domu i dolicza dojazdy przed i po niej. Gdy blokada ma godziny, np. 8:00–16:00, program może zaproponować wieczór, jeśli zdążysz wrócić.<br>
• Gdy po I zmianie albo pracującej sobocie nie zdążysz do domu na początek blokady, program ostrzeże przy zapisie i w kalendarzu. Możesz zapisać mimo to.<br>
• W Ustawieniach możesz rozwinąć listę blokad, zaznaczyć ptaszkiem te do usunięcia i kliknąć „Usuń zaznaczone”.<br>
• Zabezpieczenie: godzina zakończenia blokady musi być późniejsza niż godzina rozpoczęcia, a „Do dnia” nie może być wcześniej niż „Od dnia”. Puste „Do dnia” oznacza jeden dzień.<br><br>

<b>🗓 Okno „Nowy układ dnia” (kolizje):</b><br>
• Otwiera się automatycznie, gdy wpisana godzina lub zmiana na etacie powoduje nałożenie się zleceń.<br>
• Twoja wpisana godzina zostaje, a pozostałe przesuwają się na później. Nic nie zapisze się bez kliknięcia „Zatwierdź”. Ostrzeżenia pokazują się też dla zleceń, które przenosisz na inny dzień, a pod zleceniem widać, dokąd trafia. Przy II zmianie na dole jest „Dojazd do pracy”.<br><br>

<b>📋 Zlecenia – filtry, wyszukiwanie i zmiany hurtem:</b><br>
• Wyszukiwarka na bieżąco filtruje listę po kontrahencie, mieście, ulicy, telefonie czy uwagach.<br>
• Ukrycie zleceń przez wyszukiwarkę automatycznie usuwa je z zaznaczonych – nigdy przypadkowo nie usuniesz ani nie zmienisz niewidocznych zleceń.<br>
• Gdy nic nie pasuje, zobaczysz napis „Nic nie pasuje do wyszukiwania”. Przycisk „Pokaż wszystkie” czyści wyszukiwanie i filtry.<br>
• <b>Wykonane zlecenie:</b> musi mieć datę, inaczej program go nie zapisze. W „Edytuj” ma pole „Godzina zakończenia”. Po zmianie startu lub czasu pracy przesuwa się ono samo i możesz je poprawić.<br>
• „Zmień”: masowa edycja terminu, kwoty, statusu czy urządzeń z czytelnym podglądem.<br>
• <b>Przywracanie anulowanych:</b> Przy anulowanych zleceniach dostępny jest przycisk „Umów”, a po zapisaniu nowego terminu status wraca na „Zaplanowane”. Zwykłe „Zapisz” (np. po dopisaniu notatki) zostawia zlecenie anulowane. Po odznaczeniu „Klient płaci za dojazd” i zapisaniu kwota dojazdu jest usuwana. „Przesuń” i „Umów” zachowują zapisaną kwotę dojazdu, także u SOLID. Na liście blokad w Ustawieniach widać dzień i godziny. Na kafelkach widoczna jest data i dzień tygodnia.<br><br>

<b>🏢 Kontrahenci, cennik i magazyn:</b><br>
• Wyszukiwanie adresów obsługuje również kody pocztowe oraz czytelniej prezentuje kod przy wyborze miejscowości.<br>
• Przy usuwaniu pozycji z cennika lub magazynu program bezpiecznie wskazuje i usuwa powiązany wiersz. Kliknięcie „Usuń zaznaczone” bez ptaszków chowa ptaszki.<br>
• Czas usługi w cenniku może być pusty. Wtedy wybór tej usługi nie zmienia czasu pracy w zleceniu. Rabat nie może być ujemny.<br>
• W magazynie jedna nazwa może być tylko raz. Gdy wpiszesz ją dwa razy, program poprosi o poprawienie.<br>
• Usunięcie zleceniodawcy usuwa też jego cennik i magazyn. Program o tym uprzedza.<br><br>

<b>🖨 Wydruki i dokumenty:</b><br>
• Przycisk „🖨 Drukuj” przy nagłówku dnia generuje przejrzystą tabelę zleceń z kontaktami, kwotami i adresami gotową do druku lub zapisu do PDF.<br><br>

<b>☁️ Kopia i synchronizacja:</b><br>
• <b>Dysk Google:</b> Wysyła bazę do prywatnego folderu „Petla”. Pasek na górze przypomina o niewysłanych zmianach, także tych zrobionych w trakcie wysyłania.<br>
• <b>Podpowiedzi adresów:</b> Adres wybiera się po krótkim stuknięciu. Przewijanie listy palcem niczego nie wybiera. Gdy Google nic nie znajdzie albo zgłosi błąd, zobaczysz to pod polem.<br>
• <b>Dwie miejscowości o tej samej nazwie:</b> Lista pokazuje obie z powiatem i województwem. Wybierz właściwą. Druga zapisze się z dopiskiem, np. „Ślesin (nakielski)”, a czas dojazdu liczy się do jej punktu na mapie.<br>
• <b>Miejscowości bez zlecenia:</b> W Ustawieniach możesz usunąć z podpowiedzi urwane lub błędne nazwy. Zleceń to nie zmienia.<br>
• <b>Test Google:</b> Przycisk „Test” sprawdza połączenie, szukanie adresów i czasy przejazdu dla danych, które są teraz wpisane w polach.<br>
• <b>Miasto bazy:</b> Po zmianie i zapisaniu program pyta Google o nowe czasy dojazdu do Twoich miejscowości.<br>
• <b>Kod pocztowy z podpowiedzi „z bazy”:</b> Gdy dopiszesz do niego ulicę ręcznie, program go nie zapisze, bo ulica może mieć inny kod.<br>
• <b>Brak odpowiedzi Google:</b> Program liczy wtedy ostatni zapamiętany czas dojazdu, a gdy go nie ma, tymczasowo 45 min. Zapyta Google ponownie, gdy wróci zasięg.<br>
• <b>Wczytanie kopii:</b> Wczytanie pliku JSON aktualizuje bazę zleceń, ale zawsze chroni Twoje lokalne ustawienia tokenu Google i etatu przed nadpisaniem.<br><br>

<b>⌨️ Skróty klawiszowe (laptop):</b><br>
• <b>N</b> – Nowe zlecenie · <b>F</b> – Szukaj terminu · <b>◀ / ▶</b> – Tydzień w kalendarzu · <b>Esc</b> – Zamyka aktywne okno na wierzchu
</div></details>
<details data-k=goog ${SO.goog?'open':''}><summary>🔒 Połączenie z Google (${S.cfg.url?'✔ skonfigurowane':'brak'})</summary><small>Nie zmieniaj bez potrzeby. Aby edytować, kliknij Odblokuj.</small><label>Adres skryptu (…/exec)</label><input id=gurl disabled value="${esc(S.cfg.url)}"><label>Token</label><input id=gtok type=password disabled value="${esc(S.cfg.token)}"><label>Miasto bazy</label><input id=gbase disabled value="${esc(S.base)}"><div class=row><button data-a=gunlock>🔓 Odblokuj edycję</button><button class=p data-a=gsave disabled>Zapisz</button><button data-a=gtest>Test</button></div></details>
<details data-k=dane ${SO.dane?'open':''}><summary>Dane i synchronizacja</summary>
<small>Synchronizacja przez Twój Dysk Google (folder „Petla”):</small>
<div class=row style="margin:6px 0 10px"><button class=p data-a=csave>☁️ Wyślij na Dysk</button><button data-a=cload>☁️ Pobierz z Dysku</button></div>
<small style="color:${S.cloudDirty?'var(--y)':'var(--m)'};display:block;margin-bottom:12px">
  ${S.cloudDirty?'⚠️ Masz lokalne zmiany, które nie zostały jeszcze wysłane na Dysk.<br>':''}
  ${S.cloudSyncedAt?'Ostatnia synchronizacja: '+new Date(S.cloudSyncedAt).toLocaleString('pl-PL'):'Jeszcze nie synchronizowano z Dyskiem Google'}
</small>
<hr style="border:0;border-top:1px solid #334155;margin:12px 0">
<small>Pliki ręczne na tym urządzeniu (folder Pobrane):</small>
<div class=row style="margin-top:6px"><button data-a=exp>⬇ Zapisz kopię (plik)</button><button data-a=imp>⬆ Wczytaj kopię (plik)</button></div>
<input id=file type=file accept=.json hidden></details>`;
 return h;
}

function poUstawieniach(){
  $('#et_place')&&attachGeoBox($('#et_place'),$('#et_geostat'),g=>{if(g.city)$('#et_place').value=g.city},S.etat?.workplace||'Brzoza');
  const mSel=$('#et_mode');if(mSel)mSel.onchange=()=>{const cw=$('#et_cycle_wrap');if(cw)cw.style.display=mSel.value==='manual'?'none':''};
  const updCnt=()=>{const c=$('#blk_cnt');if(c)c.textContent=document.querySelectorAll('.blk_chk:checked').length};
  document.querySelectorAll('.blk_chk').forEach(x=>x.addEventListener('change',updCnt));
  updCnt();
 }

AKCJE.blk_all=async()=>{
 const chks=[...document.querySelectorAll('.blk_chk')];
 if(!chks.length)return;
 const allChecked=chks.every(x=>x.checked);
 chks.forEach(x=>x.checked=!allChecked);
 const c=$('#blk_cnt');if(c)c.textContent=document.querySelectorAll('.blk_chk:checked').length;
};

AKCJE.blk_del=async()=>{
 const ids=[...document.querySelectorAll('.blk_chk:checked')].map(x=>x.dataset.bid);
 if(!ids.length)return toast('Najpierw zaznacz blokady do usunięcia');
 if(!await askC('Usunąć zaznaczone blokady: '+ids.length+'?','Tak, usuń'))return;
 const idSet=new Set(ids);
 if(Array.isArray(S.blocks)){
  S.blocks=S.blocks.filter((b,idx)=>!idSet.has(String(b.id!=null?b.id:idx)));
 }else if(S.blocks&&typeof S.blocks==='object'){
  ids.forEach(k=>delete S.blocks[k]);
 }
 save();render();toast('Usunięto blokady: '+ids.length);
};

AKCJE.cit_del=async()=>{
 const l=[...document.querySelectorAll('.cit_chk:checked')].map(x=>x.dataset.cit);
 if(!l.length)return toast('Najpierw zaznacz miejscowości do usunięcia');
 if(!await askC('Usunąć z pamięci: '+l.join(', ')+'?\nZlecenia zostają bez zmian.','Tak, usuń'))return;
 l.forEach(c=>{delete S.cities[c];if(S.geo)delete S.geo[c];Object.keys(S.pairs).forEach(k=>{if(k.split(/[>|]/).includes(c))delete S.pairs[k]})});
 save();render();toast('Usunięto miejscowości: '+l.length);
};

AKCJE.etsv=async({b,a,i,j})=>{
  S.etat=S.etat||{};
  S.etat.active=$('#et_act').checked;
  S.etat.mode=$('#et_mode').value||'cycle';
  S.etat.workplace=normCity($('#et_place').value.trim()||'Brzoza');
  S.etat.mornDepart=$('#et_mdep').value||'14:00';
  S.etat.satDepart=$('#et_sdep').value||'14:00';
  S.etat.targetArrival=$('#et_arr').value||'13:45';
  S.etat.cycleStart=$('#et_cstart').value||'2025-01-06';
  S.etat.cycleType=$('#et_ctype').value||'morn';
  save();render();toast('Zapisano ustawienia etatu');checkPlan();
 };

AKCJE.etclr=async({b,a,i,j})=>{if(await askC('Przywrócić wszystkie dni do domyślnego grafiku?','Tak, przywróć')){S.etat.days={};save();render();toast('Wyczyszczono ręczne zamiany')}};