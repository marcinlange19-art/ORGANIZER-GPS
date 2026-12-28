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
 const uz=new Set([S.base,wp(),...kierunki().map(k=>k.m),...S.jobs.map(j=>normCity(j.city))]);
 return Object.keys(S.cities||{}).filter(c=>!uz.has(normCity(c))).sort((a,b)=>a.localeCompare(b,'pl'));
}
// Pełny tekst adresu do pola: miejscowość i ulica
const adresTekst=(m,ul)=>[m,ul].filter(Boolean).join(', ');
const wierszKier=k=>`<div data-kier style="display:flex;gap:6px;align-items:flex-start;margin-bottom:8px"><select data-kd style="margin:0;flex:0 0 42%">${[1,2,3,4,5,6].map(d=>`<option value=${d}${d===k.d?' selected':''}>${DNI[d]}</option>`).join('')}</select><div style="flex:1;min-width:0"><input data-km type=search placeholder="np. Toruń" autocomplete=off value="${esc(k.m)}" style="margin:0"></div><button class=d data-kx aria-label="Usuń kierunek" style="padding:11px 13px">✖</button></div>`;

function sekcjaBlokady(){
 const x=kl();
 return`<details data-k=klodka ${SO.klodka?'open':''}><summary>🔐 Blokada aplikacji (${x?'WŁĄCZONA':'wyłączona'})</summary><div style="margin-top:8px">
${x?`<small>Kłódka pojawia się przy każdym uruchomieniu i po czasie bez dotykania albo poza aplikacją. Dotyczy tylko tego urządzenia.</small>
<label for=kl_min style="display:block;margin-top:10px">Zamykaj po</label><select id=kl_min>${[1,5,15].map(m=>`<option value=${m}${m===(x.min||5)?' selected':''}>${m===1?'1 minucie':m+' minutach'}</option>`).join('')}</select>
<div class=row><button data-a=kl_teraz>🔒 Zamknij teraz</button><span id=kl_odc_box></span><button data-a=kl_zmien>Zmień PIN</button><button class=d data-a=kl_wyl>Wyłącz blokadę</button></div>`
:`<small>Po włączeniu program po otwarciu pokazuje tylko kłódkę, bez zleceń i kwot. Na telefonie odblokujesz go odciskiem albo PIN-em, na laptopie PIN-em. Ustawiasz osobno na każdym urządzeniu.</small>
<div class=row><button class=p data-a=kl_wlacz>Włącz blokadę</button></div>`}</div></details>`;
}

// Kod QR z adresem aplikacji. Jest w nim tylko adres, bez hasła i danych
const ADRES_APKI='https://marcinlange19-art.github.io/ORGANIZER-GPS/';
const KOD_QR='<svg viewBox="0 0 41 41" role="img" aria-label="Kod QR z adresem aplikacji" style="display:block;width:220px;max-width:100%;background:#fff;border-radius:8px;margin:10px 0"><path stroke="#000" d="M4 4.5h7m2 0h1m2 0h1m3 0h1m1 0h2m1 0h1m1 0h1m2 0h7m-33 1h1m5 0h1m2 0h4m2 0h1m2 0h1m1 0h1m5 0h1m5 0h1m-33 1h1m1 0h3m1 0h1m1 0h1m1 0h3m1 0h3m4 0h1m2 0h1m1 0h1m1 0h3m1 0h1m-33 1h1m1 0h3m1 0h1m1 0h2m5 0h1m2 0h2m3 0h1m2 0h1m1 0h3m1 0h1m-33 1h1m1 0h3m1 0h1m1 0h1m1 0h1m2 0h5m2 0h1m5 0h1m1 0h3m1 0h1m-33 1h1m5 0h1m1 0h1m2 0h1m7 0h1m2 0h1m3 0h1m5 0h1m-33 1h7m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h7m-25 1h3m5 0h1m2 0h3m-22 1h1m1 0h5m3 0h5m1 0h2m1 0h2m1 0h1m1 0h1m1 0h5m-31 1h1m1 0h1m4 0h3m1 0h1m1 0h2m1 0h4m3 0h1m2 0h2m1 0h2m1 0h1m-31 1h5m2 0h9m2 0h3m2 0h1m2 0h1m1 0h2m-30 1h4m1 0h1m3 0h1m1 0h1m1 0h1m1 0h2m2 0h6m1 0h3m1 0h1m-33 1h1m1 0h1m1 0h3m2 0h3m2 0h1m1 0h1m4 0h2m1 0h2m1 0h1m1 0h1m1 0h2m-33 1h1m3 0h1m2 0h1m1 0h1m1 0h1m1 0h1m1 0h1m2 0h1m12 0h2m-33 1h1m1 0h5m1 0h1m1 0h2m1 0h1m1 0h2m1 0h1m2 0h2m1 0h8m-31 1h1m1 0h3m1 0h4m4 0h1m5 0h1m1 0h5m1 0h2m-31 1h1m2 0h1m1 0h2m2 0h1m1 0h5m1 0h1m2 0h1m1 0h4m1 0h2m3 0h1m-33 1h4m1 0h1m2 0h3m2 0h1m2 0h1m2 0h1m1 0h1m1 0h1m2 0h2m1 0h2m1 0h1m-32 1h2m3 0h1m1 0h1m3 0h1m2 0h2m1 0h1m1 0h1m1 0h1m1 0h1m2 0h2m1 0h1m-29 1h3m2 0h1m5 0h2m1 0h1m3 0h6m1 0h4m1 0h1m-33 1h1m1 0h5m4 0h3m1 0h1m2 0h1m2 0h2m2 0h1m3 0h1m-30 1h2m1 0h3m1 0h1m1 0h1m2 0h1m2 0h2m4 0h2m6 0h1m2 0h1m-33 1h1m2 0h1m2 0h1m1 0h1m1 0h1m1 0h1m1 0h1m2 0h2m1 0h2m3 0h2m1 0h2m1 0h1m-32 1h1m1 0h1m4 0h1m2 0h1m1 0h1m3 0h1m1 0h5m1 0h2m2 0h1m1 0h1m1 0h1m-33 1h1m1 0h3m1 0h1m4 0h2m4 0h1m1 0h1m2 0h7m-21 1h1m2 0h1m1 0h2m1 0h2m1 0h3m1 0h2m3 0h1m1 0h1m1 0h1m-33 1h7m2 0h2m4 0h1m1 0h1m2 0h2m1 0h2m1 0h1m1 0h1m1 0h2m-32 1h1m5 0h1m1 0h1m2 0h2m1 0h1m1 0h6m1 0h2m3 0h4m-32 1h1m1 0h3m1 0h1m1 0h1m3 0h2m2 0h1m4 0h2m1 0h6m1 0h1m-32 1h1m1 0h3m1 0h1m1 0h1m1 0h1m2 0h3m2 0h2m2 0h4m2 0h2m1 0h2m-33 1h1m1 0h3m1 0h1m1 0h1m3 0h1m2 0h2m3 0h1m1 0h1m1 0h1m1 0h2m1 0h1m-30 1h1m5 0h1m2 0h2m1 0h4m2 0h2m1 0h1m2 0h3m1 0h3m-31 1h7m1 0h1m1 0h2m3 0h1m1 0h2m3 0h3m1 0h2m2 0h2"/></svg>';
function sekcjaPowiadomienia(){
 const off=POWIAD.filter(x=>POWOFF[x[0]]).length;
 return`<details data-k=powiad ${SO.powiad?'open':''}><summary>🔔 Powiadomienia (${off?'wyłączone: '+off:'ON'})</summary><div style="margin-top:8px"><small>Ramki z przypomnieniami. OFF działa, dopóki sam nie włączysz ON. Dotyczy tylko tego urządzenia.</small>
${POWIAD.map(([k,n,gdzie])=>{const o=POWOFF[k];return`<div class=card style="display:flex;justify-content:space-between;align-items:center;gap:10px;background:#0b1220"><span><b>${n}</b><br><small>${gdzie}</small>${o?`<br><small style="color:var(--y);font-weight:700">wyłączone od ${lab(o)}</small>`:''}</span><button data-a=pow data-i=${k} aria-pressed=${!o} aria-label="${n}: ${o?'OFF, włącz':'ON, wyłącz'}" style="flex:none;min-width:72px;${o?'':'background:var(--g);color:#04210f'}">${o?'OFF':'ON'}</button></div>`}).join('')}</div></details>`;
}
function sekcjaNowyTelefon(){
 return`<details data-k=nowytel ${SO.nowytel?'open':''}><summary>📱 Nowy telefon</summary><div style="margin-top:8px;font-size:14px;line-height:1.6">
Zeskanuj ten kod aparatem nowego telefonu. Kliknij go, żeby powiększyć:<div data-a=qr role=button aria-label="Powiększ kod QR" style="cursor:pointer">${KOD_QR}</div><small style="overflow-wrap:anywhere">${ADRES_APKI}</small><br><br>
<b>Na starym telefonie</b> (albo na laptopie)<br>
1. Poczekaj na zielony kafelek „ON LINE · ✔ wysłane”.<br>
2. „Dane i synchronizacja”, „Zapisz kopię (plik)”. Przenieś plik na nowy telefon. Jest w nim hasło do Google, nie dawaj go nikomu.<br><br>
<b>Na nowym telefonie</b><br>
1. Zeskanuj kod i otwórz stronę w Chrome. Po chwili na górze pojawi się „📲 Zainstaluj aplikację”. Kliknij i potwierdź. Gdy przycisku nie ma: trzy kropki w Chrome i „Zainstaluj aplikację” albo „Dodaj do ekranu głównego”.<br>
2. Otwórz program z nowej ikony. Ustawienia, „Dane i synchronizacja”, „Wczytaj kopię (plik)”.<br>
3. Przejdź na Start. Gdy wyskoczy okno „Inne dane tutaj i na Dysku”, kliknij <b>„Pobierz z Dysku”</b>. Nie klikaj „Nadpisz Dysk”, bo z Dysku zginą adres firmy i etat.<br>
4. Gdy kafelek jest zielony, włącz „Blokadę aplikacji”.<br><br>
<b>Nowy laptop:</b> otwórz ten adres w Chrome i zrób kroki 2-4. Ikonę na pulpit daje Chrome: mały znak instalacji na końcu paska adresu.</div></details>`;
}

AKCJE.qr=async()=>{
 const o=modal(KOD_QR.replace('width:220px','width:100%').replace('margin:10px 0','margin:0')+'<p style="text-align:center;color:#334155;font-weight:700;margin:10px 0 0">Kliknij, żeby zamknąć</p>');
 o.style.alignItems='center';o.querySelector('.bx').style.cssText='background:#fff;padding:10px;width:min(94vw,82vh);max-width:none;cursor:pointer';
 o.onclick=()=>o.close();
};

function ekranUstawienia(t,w,old){let h='';
 const blocks=getBlocksList(),miasta=wolneMiasta();
 h=`<small>ORGANIZER GPS · wersja ${APP_VERSION}</small>
<div class=card><b>🏠 Adres firmy (start i powrót)</b>
<label for=baza_adr>Miejscowość albo pełny adres z ulicą i numerem</label>
<input id=baza_adr type=search autocomplete=off placeholder="np. Bydgoszcz, Grunwaldzka 117" value="${esc(adresTekst(S.base,S.baseAdr))}"><div id=baza_stat></div>
${S.basePt?'':'<small style="color:var(--y)">Nie ma jeszcze dokładnego adresu, więc czasy liczą się od środka miejscowości. Wpisz ulicę, wybierz adres z listy i zapisz.</small>'}
<div class=row><button class=p data-a=baza_sv>Zapisz adres firmy</button></div></div>
<details data-k=plan ${SO.plan?'open':''}><summary>🎯 Plan zarobku (dzień ${zlote(S.plan.d)} zł, miesiąc ${zlote(S.plan.m)} zł)</summary><div style="margin-top:8px"><small>Od planu zależą kółka na Starcie i kolory kwot przy dniach. Plan tygodnia liczy się sam z miesięcznego. Zleceń i kwot to nie zmienia.</small>
<label for=plan_d style="display:block;margin-top:10px">Plan na dzień (zł)</label><input id=plan_d type=search inputmode=numeric autocomplete=off value="${zlote(S.plan.d)}">
<label for=plan_m>Plan na miesiąc (zł)</label><input id=plan_m type=search inputmode=numeric autocomplete=off value="${zlote(S.plan.m)}">
<div class=row><button class=p data-a=plan_sv>Zapisz plan</button></div></div></details>
${sekcjaBlokady()}
${sekcjaPowiadomienia()}
<details data-k=kier ${SO.kier?'open':''}><summary>🧭 Stałe kierunki (${kierunki().length})</summary><div style="margin-top:8px"><small>Luźna sugestia: w wybrany dzień program chętniej podpowiada zlecenia w tę stronę. Niczego nie blokuje. Pusta lista wyłącza tę zasadę.</small>
<div id=kier_l style="margin-top:10px">${kierunki().map(wierszKier).join('')}</div>
<div class=row><button data-a=kier_plus>＋ Dodaj kierunek</button><button class=p data-a=kier_sv>Zapisz kierunki</button></div></div></details>
<h3>Zleceniodawcy (Kontrahenci)</h3><div class=row style="margin:0 0 8px"><input id=newo type=search placeholder="Nazwa nowego zleceniodawcy" style="flex:1;margin:0"><button class=p data-a=oadd>＋ Dodaj</button></div>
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
 <input id=et_place type=search autocomplete=off placeholder="miejscowość albo pełny adres" value="${esc(adresTekst(wp(),S.etat.workAdr))}">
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
${sekcjaNowyTelefon()}
<details data-k=help ${SO.help?'open':''}><summary>📖 Instrukcja obsługi i opis aplikacji</summary>
<div style="font-size:14px;line-height:1.6;margin-top:8px">
<b>📞 Umawianie terminów („Znajdź termin”):</b><br>
• <b>Data i godzina klienta:</b> Jeśli klient podaje konkretną godzinę (np. 10:00), wpisujesz ją obok daty. Program natychmiast sprawdza dokładnie tę godzinę: czy zdążysz dojechać i czy nie ma kolizji. „Powrót ok.” jest liczony od roboty, która tego dnia kończy się najpóźniej, także gdy to inne zlecenie. Przy godzinach klienta robota może skończyć się równo z końcem jego czasu.<br>
• <b>Sama data (bez godziny):</b> Zostaw pole godziny puste – program sam podpowie optymalny czas rozpoczęcia montażu.<br>
• <b>Ptaszek „Tylko soboty”:</b> Jest w „Znajdź termin” i w „Dodaj zlecenie”, na początku odznaczony. Po zaznaczeniu program proponuje same wolne soboty z 5 tygodni od wpisanej daty. Zapamiętuje się przy zleceniu: na kafelku jest napis „tylko soboty”, a po „Umów” ptaszek jest już zaznaczony. Datę wpisaną ręcznie możesz mieć dowolną.<br>
• <b>Szukaj innych propozycji (pętli):</b> Przeszukuje 5 tygodni wprzód i proponuje najbardziej opłacalne dni w oparciu o pętle i inne zlecenia w okolicy.<br>
• <b>„Dodaj zlecenie”:</b> Przycisk „💡 Podpowiedz termin” liczy terminy tak samo jak „Znajdź termin”.<br>
• <b>Kwota dnia:</b> Przy każdym podpowiadanym dniu widać, ile zł już w nim masz i ile będzie z tym zleceniem. Kolory są takie jak w Kalendarzu. To tylko informacja.<br>
• <b>„Co do zrobienia” i kwota:</b> „Co do zrobienia” to Twój opis, niczego nie zmienia. „Kwota netto za całe zlecenie” jest w obu oknach zaraz pod nim i to ona, razem z płatnym dojazdem, liczy się do zysku.<br>
• <b>Kontakt w „Dodaj zlecenie”:</b> Pierwsza osoba i telefon są od razu widoczne, nad „Więcej szczegółów”. W „Znajdź termin” ich nie ma, dopisujesz je później przez „Edytuj”.<br>
• <b>Ramka „Brak telefonu do klienta”:</b> Jest na górze Zleceń, gdy przy jakimś zleceniu nie ma żadnego numeru. Kółka mówią, kiedy jest zlecenie, niebieskie to „Do umówienia”. Kliknij kółko, wpisz osobę i telefon od razu na liście i kliknij „Zapisz kontakt”. „＋ Druga osoba” rozwija drugi kontakt. To te same pola co w edycji, więc numer od razu jest wszędzie. Wystarczy jeden numer i zlecenie znika z ramki. Wykonanych, anulowanych i minionych tu nie ma. Niepotwierdzone są na górze listy, z różowym znaczkiem. „Edytuj” otwiera całe zlecenie. Krzyżyk chowa ramkę tak samo jak na Starcie, a w jej miejscu pojawia się wtedy ramka „Do umówienia”.<br>
• <b>„Więcej szczegółów”:</b> Nic tam nie musisz wpisywać. Jest tam cennik, magazyn, notatka, godziny klienta i drugi kontakt. Możesz wybrać z listy usługę z cennika i urządzenie z magazynu. Usługa wstawia kwotę i czas tylko wtedy, gdy kwota jest pusta. Gdy masz już swoją kwotę, zobaczysz cenę z cennika i przycisk „Wstaw”.<br>
• <b>Licznik w poczekalni:</b> W obu oknach pokazuje, ile nieumówionych zleceń czeka w tym samym kierunku geograficznym od Twojej bazy domowej.<br>
• <b>Dojazd płatny przez klienta:</b> W obu oknach jest blisko kwoty. Po zaznaczeniu opcji płatnego dojazdu rozwija się pole kwoty dojazdu i zapisuje się razem ze zleceniem.<br>
• <b>Godziny klienta:</b> Jeśli zlecenie ma wpisane „Klient dostępny od / do”, zaznaczony jest przycisk „Godziny klienta” i te godziny zostają. „Rano” i „Po południu” je zmieniają, a „Cały dzień” czyści.<br>
• <b>Zmiana danych po szukaniu:</b> Gdy po wyszukaniu propozycji zmienisz np. miejscowość, czas pracy, kwotę lub datę, stara lista znika, w obu oknach. Kliknij szukanie jeszcze raz.<br>
• <b>Data wstecz:</b> Przy zapisie terminu, który już minął, program prosi o poprawienie daty. Możesz też wybrać „Zapisz mimo to”.<br>
• <b>„Umów” przy anulowanym:</b> Gdy stara data już minęła, okno otwiera się z dzisiejszą datą i bez godziny.<br><br>

<b>🗓 „Zaplanuj tydzień”:</b><br>
• <b>Gdzie:</b> Zlecenia, grupa „Do umówienia”. Program ustawia najbliższy poniedziałek i 1 tydzień. Możesz zmienić dzień albo wybrać 2 tygodnie.<br>
• <b>Co robi:</b> Rozkłada zlecenia z „Do umówienia”: dokłada do dni, które już masz, albo tworzy nowe pętle. Ma być jak najmniej dni i powrót ok. 16:00. Dłużej tylko wtedy, gdy zlecenia są po drodze i mają kwotę. Umówionych zleceń nie rusza. Omija niedziele, święta, blokady i etat.<br>
• <b>„Zrobić do”:</b> Nieobowiązkowy termin od zleceniodawcy, w „Dodaj zlecenie” i „Znajdź termin”. Takie zlecenia program planuje najpierw i najdalej na ten dzień. Gdy nie ma miejsca, zlecenie jest na dole listy z powodem.<br>
• <b>Podgląd:</b> Przy każdym dniu widać zlecenia z godzinami, zarobek i powrót. Odznacz to, co Ci nie pasuje, dzień przeliczy się sam. Daleki wyjazd do jednego zlecenia (ponad godzina w jedną stronę) jest na początku odznaczony, chyba że kończy się jego „Zrobić do”. Soboty są tylko dla zleceń z ptaszkiem „Tylko soboty”.<br>
• <b>„Zatwierdź”:</b> Dopiero teraz zlecenia wchodzą do grafiku jako „do potwierdzenia”, z różowym paskiem. Zajmują miejsce w dniu i liczą się jako zaplanowane. Są w osobnej grupie „Umówione, do potwierdzenia” z licznikiem.<br>
• <b>Po rozmowie z klientem:</b> „Potwierdzone” ustawia godzinę na sztywno (🔒). „Nie pasuje” zwraca zlecenie do „Do umówienia” z notatką, jaki termin nie pasował. To tylko notatka, niczego nie blokuje. Gdy klient oddzwoni, że jednak może, kliknij „Jednak pasuje”. Godzina zostaje taka, jaka była. W edycji i w „Przesuń” potwierdza zaznaczony ptaszek „Godzina umówiona”. Sama zmiana godziny niczego nie potwierdza.<br>
• <b>Następne planowanie:</b> Układa tylko nowe zlecenia. Te, które czekają na potwierdzenie, zostają na swoich miejscach.<br>
• <b>Bez zasięgu:</b> Program liczy na szacowanych czasach dojazdu i to pisze. Gdy wróci zasięg i program jest otwarty, sprawdzi je sam. Jeśli coś się nie mieści, na kafelku będzie ostrzeżenie i „Przelicz dzień”.<br><br>

<b>☎ „Do potwierdzenia”:</b><br>
• <b>Od razu zaznaczone:</b> W „Dodaj zlecenie”, w „Znajdź termin” (także przy każdej propozycji), przy „Umów” i „Przesuń”. Zwykła droga: zapisz, zadzwoń, kliknij „Potwierdzone”. Gdy klient zgodził się już w trakcie wpisywania, zaznacz „Godzina umówiona”, a „Do potwierdzenia” zniknie. Zlecenie bez daty trafia do „Do umówienia”.<br>
• <b>Inny dzień:</b> Zlecenie przeniesione na inny dzień znowu jest „do potwierdzenia”, także w edycji, w „Zmień” i w oknie „nowy układ dnia”.<br>
• <b>Co się dzieje:</b> Zlecenie zostaje w swoim dniu, zajmuje miejsce i ma różowy pasek. Zaznaczony może być tylko jeden ptaszek: „Godzina umówiona” albo „Do potwierdzenia”. Dopóki klient nie potwierdzi, godzina jest ruchoma.<br>
• <b>Ramka na Starcie:</b> Pokazuje, do ilu klientów masz zadzwonić. Czerwone kółko: dziś, jutro i po terminie. Żółte: za 2–4 dni. Różowe: za 5 dni i dalej. Kliknij kółko, a zobaczysz listę z adresem, telefonem i notatką oraz przyciskami „Zadzwoń”, „Potwierdzone”, „Nie pasuje” i „Edytuj”. Gdy nie ma numeru, zamiast „Zadzwoń” jest czerwone „Brak telefonu”. Po edycji wracasz do tej samej listy. Drugie kliknięcie ją zwija. Gdy nie ma do kogo dzwonić, ramki nie ma.<br>
• <b>Schowanie ramki (✕):</b> „Na 15 minut” albo „Do ponownego otwarcia aplikacji”. Odblokowanie kłódki jej nie przywraca. Gdy programu nie zamkniesz, wróci następnego dnia. Program nie wysyła powiadomień na telefon, przypomina tylko po otwarciu.<br>
• <b>Status „Do umówienia”</b> usuwa termin i zlecenie wypada z dnia. Do czekania na telefon służy „Do potwierdzenia”.<br><br>

<b>🔔 Powiadomienia ON / OFF:</b><br>
• <b>Gdzie:</b> Ustawienia, „Powiadomienia”. Osobny przycisk ma każda ramka: „Do potwierdzenia”, „Brak telefonu do klienta” i „Do umówienia”. Na początku wszystkie są ON.<br>
• <b>OFF:</b> Ramki nie ma, dopóki sam nie włączysz ON, także po zamknięciu programu i następnego dnia. Obok jest napis, od kiedy jest wyłączona. Krzyżyk w ramce chowa ją tylko na chwilę.<br>
• <b>Zlecenia zostają</b> na swoich miejscach w Zleceniach i w Kalendarzu. Telefon i laptop ustawiasz osobno.<br><br>

<b>⏳ Ramka „Do umówienia” i „Czekamy”:</b><br>
• <b>Kiedy ją widać:</b> Widać jedną ramkę naraz. Na Starcie najpierw jest „Do potwierdzenia”, w Zleceniach „Brak telefonu do klienta”. Gdy tamtej nie ma albo ją schowasz, pojawia się „Do umówienia”.<br>
• <b>Kółka:</b> Czerwone, pilne: do „Zrobić do” zostało 7 dni lub mniej, termin minął, zlecenie leży ponad 14 dni albo minęło „Czekamy”. Żółte: leży 7–14 dni. Niebieskie: krócej. Dni liczą się od dodania albo od powrotu do „Do umówienia”.<br>
• <b>„Pilne do umówienia”:</b> Czerwona linijka na dole ważniejszej ramki. Stuknij ją, a zobaczysz listę pilnych. Strzałka ← na górze cofa. Linijka zostaje, dopóki nie załatwisz pilnych albo nie schowasz ramki „Do umówienia” krzyżykiem.<br>
• <b>„⏸ Czekamy”:</b> Np. auto jest w naprawie. Przycisk jest w tej ramce i na zleceniach w grupie „Do umówienia”. Wybierz tydzień, 2 tygodnie albo datę, możesz wpisać powód. Do tego dnia zlecenie się nie przypomina, a „Zaplanuj tydzień” je pomija. Leży na dole grupy „Do umówienia”. W wybranym dniu wraca na czerwono.<br>
• <b>Koniec czekania wcześniej:</b> Kliknij „Umów” albo „Zmień czekanie” i „Już nie czekamy”.<br><br>

<b>🏠 Adres firmy i czasy dojazdu:</b><br>
• <b>Jak ustawić:</b> Ustawienia, „Adres firmy (start i powrót)”. Wpisz miejscowość, ulicę i numer, wybierz adres z listy i kliknij „Zapisz adres firmy”. Program od razu pyta Google o nowe czasy.<br>
• <b>Dokładne adresy:</b> Czas dojazdu liczy się do adresu klienta, także w tym samym mieście. Tak samo między klientami, z zakładu i z powrotem.<br>
• <b>Zlecenie bez ulicy:</b> Czas liczy się do środka miejscowości. Po dopisaniu ulicy program przeliczy go sam.<br>
• <b>Zapas i korki:</b> Do każdego przejazdu dochodzi 10 min zapasu. Czasy z Google są bez korków.<br>
• <b>Najpewniej:</b> wybieraj adres z listy pod polem. Adres wpisany bez wyboru program sprawdza w Google sam, a gdy go nie rozpozna, liczy do środka miejscowości.<br><br>

<b>🔐 Blokada aplikacji (kłódka):</b><br>
• <b>Telefon:</b> Ustawienia, „Blokada aplikacji”, „Włącz blokadę”. Wpisz dwa razy PIN z 6 cyfr i kliknij „Dalej”. Program zapyta, czy włączyć też odcisk palca. Odcisk włączysz także później przyciskiem „Włącz odcisk palca”.<br>
• <b>Laptop:</b> Tak samo, tylko PIN. Blokadę ustawiasz osobno na każdym urządzeniu.<br>
• <b>Kiedy się zamyka:</b> Przy każdym uruchomieniu i po 5 minutach bez dotykania albo poza aplikacją. W polu „Zamykaj po” wybierzesz 1, 5 albo 15 minut. „Zamknij teraz” zamyka od razu. Telefon może sam wyłączyć program w tle, wtedy kłódka pojawi się wcześniej.<br>
• <b>Niedokończone zlecenie</b> zostaje pod kłódką. Po odblokowaniu piszesz dalej.<br>
• <b>Zapomniany PIN:</b> Na kłódce kliknij „Nie pamiętam PIN-u” i wpisz hasło (token) ze skryptu Google. Blokada się wyłączy i ustawisz nowy PIN. Zapisz sobie to hasło w bezpiecznym miejscu.<br>
• <b>Po 5 pomyłkach</b> trzeba poczekać 30 sekund.<br>
• <b>Zmiana i wyłączenie:</b> „Zmień PIN” i „Wyłącz blokadę” pytają o obecny PIN. PIN nie trafia do kopii ani na Dysk.<br>
• <b>Przed czym chroni:</b> Przed kimś, kto weźmie Twój telefon i zacznie klikać. Same dane w urządzeniu nie są zaszyfrowane.<br><br>

<b>🎯 Kółka na Starcie:</b><br>
• Pełne kółko to wykonany plan. Teraz masz wpisane ${zlote(S.plan.d)} zł na dzień i ${zlote(S.plan.m)} zł na miesiąc. Plan tygodnia to część miesięcznego według dni roboczych.<br>
• <b>Zmiana planu:</b> Ustawienia, „Plan zarobku”. Wpisz pełne złote i kliknij „Zapisz plan”. Zleceń i kwot to nie rusza. Plan idzie razem z danymi na Dysk i do kopii. Starsza kopia, bez planu, wczytuje się z planem 1000 i 15 000 zł.<br>
• Jasny kolor to zlecenia wykonane, ciemniejszy to zaplanowane. Kwota w środku to jedno i drugie razem.<br>
• <b style="color:var(--g)">Zielony:</b> idziesz zgodnie z planem. <b style="color:var(--y)">Żółty:</b> trochę brakuje. <b style="color:var(--r)">Czerwony:</b> brakuje dużo. W tygodniu i miesiącu liczy się to, ile powinno być do dziś.<br>
• <b>Kolory kwot przy dniach w kalendarzu</b> idą za planem dnia: czerwona poniżej połowy planu (${zlote(S.plan.d/2)} zł), żółta od połowy, zielona od planu (${zlote(S.plan.d)} zł), ciemnozielona od półtora planu (${zlote(S.plan.d*1.5)} zł).<br><br>

<b>◀ „Wstecz” w telefonie:</b><br>
• Zamyka otwarte okno, a z innej zakładki wraca na Start. Na Starcie pokazuje „Naciśnij jeszcze raz, aby wyjść”. Drugie „Wstecz” w ciągu 3 sekund zamyka program.<br>
• O niewysłanych zmianach przypomina żółty pasek na górze, widoczny także po przewinięciu.<br><br>

<b>🏭 Praca na etacie / Dwie zmiany:</b><br>
• <b>I zmiana (Pn–Pt):</b> Montaże planowane po wyjeździe spod fabryki (domyślnie 14:00). Start spod bramy zakładu → montaż u klienta → zjazd do domu (adres firmy).<br>
• <b>II zmiana (Pn–Pt):</b> Montaże rano ze startem z adresu firmy. Zjazd na bramę fabryki na ustaloną godzinę (domyślnie 13:45). Zamiast „powrót ok.” program pisze wtedy „dojazd do pracy ok.”<br>
• <b>Pracująca sobota na etacie:</b> Start montaży po godzinie wyjazdu z fabryki (domyślnie 14:00).<br>
• <b>Adres zakładu:</b> Możesz wpisać samą miejscowość albo pełny adres i wybrać go z listy.<br>
• <b>Od kiedy działa etat:</b> W cyklu tygodniowym etat działa od wpisanej daty. Wcześniejsze dni są bez etatu i nie mają plakietki zmiany w kalendarzu.<br>
• <b>Święta ustawowe w tygodniu:</b> Program wie, że fabryka ma wolne – nie planuje wtedy I ani II zmiany.<br>
• <b>Szybka zmiana w kalendarzu:</b> Kliknij plakietkę zmiany w nagłówku dnia, aby błyskawicznie ustawić urlop, wolne lub zamienić rano/popołudnie.<br>
• <b>Wyłączony etat:</b> Program planuje trasy wyłącznie wokół adresu firmy i nie wymaga czasów dojazdu do fabryki.<br><br>

<b>🧭 Jak działa pętla i planowanie tras:</b><br>
• Główna baza wypadowa to adres firmy z Ustawień (lub brama zakładu w dni pracy na I zmianę).<br>
• <b>Poniedziałki:</b> Program chętniej podpowiada całe miasto Twojej bazy i miejsca do 20 min jazdy.<br>
• <b>Stałe kierunki:</b> W Ustawieniach, „Stałe kierunki”, wpisujesz dzień tygodnia i miejscowość. Przycisk „＋ Dodaj kierunek” dodaje następny wiersz, także na ten sam dzień, ✖ usuwa. Potem „Zapisz kierunki”. To luźna sugestia, niczego nie blokuje. Na początku jest środa i Świecie.<br>
• <b>SOLID:</b> Promowane łączenie w pętlę bez pustych km. Osobny wyjazd sugerowany od 400 zł (do 50 km) lub 500 zł (> 50 km).<br>
• <b>⚡ Ułóż godziny dnia:</b> Układa trasę całego dnia w pętlę, pozwala ręcznie przestawiać zlecenia strzałkami ⬆️/⬇️, pilnuje godzin klienta i blokad. Zapis dopiero po kliknięciu „Zatwierdź”. Blokada między zleceniami oznacza powrót do domu i ponowny wyjazd, a oba przejazdy liczą się do łącznej jazdy. Tak samo jest z blokadą po I zmianie: zakład → dom → klient. Umówione zlecenia stoją zawsze po kolei według godzin, strzałki przesuwają tylko nieumówione. Pierwsze zlecenie może być umówione przed 8:00.<br>
• <b>🧭 Ułóż kolejność w mieście:</b> Układa najkrótszą trasę między adresami w jednym mieście. Pokazuje podgląd ze zmianami i ostrzeżeniami przed zatwierdzeniem.<br>
• <b>Dosuwanie godzin:</b> Gdy zlecenie wypadnie z grafiku lub zostanie przesunięte na inny dzień, program pyta, czy dosunąć pozostałe zlecenia na wcześniejszą porę. Pyta też po zmianie statusu na „Anulowane” w edycji. Nie pyta przy zleceniach, które już wcześniej były anulowane. Po usunięciu, anulowaniu albo przeniesieniu kilku zaznaczonych zleceń pyta raz o wszystkie dni, od dzisiejszego w przód.<br>
• <b>🔒 Godzina umówiona:</b> Program sam nie przesunie takiej godziny. Ptaszek jest na początku pusty, bo od razu zaznaczone jest „Do potwierdzenia”. Gdy „Do potwierdzenia” odznaczysz, zaznacza się sam po wpisaniu godziny. Godzina podpowiedziana przez program zostaje bez ptaszka. Zaznacz go, gdy klient od razu się na nią zgodził. Na liście propozycji w „Znajdź termin” każdy dzień ma swój ptaszek. Zapisuje się zawsze to, co widać w chwili zapisu.<br>
• <b>Żółty kafelek „Musisz wyjechać o…”:</b> Precyzyjnie wylicza godzinę wyjazdu z bazy lub od poprzedniego klienta z bezpiecznym zapasem. Gdy przed zleceniem masz blokadę, liczy wyjazd z domu. Przy zleceniach z minionych dni się nie pokazuje.<br>
• <b>Powrót do bazy w kalendarzu:</b> W rozwiniętym dniu ze zleceniami pod listą wyświetla się przypomnienie o powrocie do bazy. Przy II zmianie jest tam „Dojazd do pracy” z godziną dojazdu do zakładu.<br><br>

<b>🗓 Kalendarz:</b><br>
• <b>Wykonane zlecenia:</b> Znikają ze Startu i z Kalendarza. Zamiast nich jest jeden mały kafelek na dzień, np. „✔ Wykonane: 3 · 900 zł”. Same zlecenia są w Zleceniach, w grupie „Wykonane”. Kwoty i czas dnia liczą się dalej razem z nimi, na wydruku też są.<br>
• <b>„Idź do dnia”:</b> Wybierz datę, a program od razu pokaże ten tydzień i rozwinie ten dzień. „Dziś” wraca do bieżącego tygodnia.<br><br>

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
• W filtrze „Kontrahent” są tylko ci, którzy mają zlecenia. Wszystkich masz w Ustawieniach, „Lista zleceniodawców”.<br>
• Gdy nic nie pasuje, zobaczysz napis „Nic nie pasuje do wyszukiwania”. Przycisk „Pokaż wszystkie” czyści wyszukiwanie i filtry.<br>
• <b>Wykonane zlecenie:</b> musi mieć datę, inaczej program go nie zapisze. W „Edytuj” ma pole „Godzina zakończenia”. Po zmianie startu lub czasu pracy przesuwa się ono samo i możesz je poprawić.<br>
• „Zmień”: masowa edycja terminu, kwoty, statusu czy urządzeń z czytelnym podglądem. „Ceny z cennika” działają dla zleceń, które mają wybraną usługę z cennika.<br>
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
• <b>Synchronizacja sama:</b> Po otwarciu program sprawdza Dysk Google (folder „Petla”) i pobiera nowsze dane. Każdą zmianę wysyła sam po kilku sekundach. Gdy program jest otwarty, sprawdza Dysk co 5 minut i po powrocie do niego.<br>
• <b>Bez zasięgu:</b> Pracujesz normalnie. Zmiany zostają w urządzeniu, także po jego wyłączeniu, i wyślą się same, gdy wróci zasięg i program będzie otwarty. Przy otwarciu program porównuje dane z ostatnim wysłaniem i dosyła to, czego brakuje. Zamknięty program nic nie wysyła, więc po pracy bez zasięgu otwórz go na chwilę z zasięgiem.<br>
• <b>Mały kafelek na górze:</b> Zielony ON LINE: wszystko działa. „✔ wysłane” z godziną: wszystko jest na Dysku, „⏳ wysyłam zmiany”: zaraz pójdą. Czerwony OFF LINE: brak zasięgu. Szary ON LINE: zasięg jest, ale Google nie odpowiada, hasło do Dysku jest złe albo jest inny kłopot z Dyskiem, pełny opis jest w „Dane i synchronizacja”. Szary „⏳ sprawdzam Dysk…” widać chwilę po otwarciu.<br>
• <b>Duży żółty pasek:</b> Zmiany nie dały się wysłać albo trzeba coś wybrać. Stoi wtedy zamiast małego kafelka.<br>
• <b>Otwieranie bez zasięgu:</b> Program otwiera się także bez internetu, ze wszystkimi zleceniami i telefonami klientów. Każde urządzenie musi go najpierw raz otworzyć z zasięgiem. W „Dane i synchronizacja” widać wtedy „Otwieranie bez zasięgu: ✔ gotowe”. Bez zasięgu nie działają mapy, podpowiedzi adresów i nowe czasy przejazdów.<br>
• <b>Nowa wersja programu:</b> Wchodzi sama przy otwarciu z zasięgiem. Przy słabym zasięgu zobaczysz ją przy następnym otwarciu.<br>
• <b>Zmiany na telefonie i laptopie:</b> Program łączy je sam. Gdy to samo (np. jedno zlecenie) zmienisz w obu miejscach inaczej, pokaże obie wersje i zapyta, która ma zostać. „Później” odkłada wybór, nic nie ginie. Przed łączeniem program zapisuje kopię, znajdziesz ją w „Dane i synchronizacja”.<br>
• <b>Otwarte okno:</b> Gdy wpisujesz zlecenie albo coś w Ustawieniach, program czeka z wczytaniem nowszych danych, aż skończysz.<br>
• <b>„Wyślij na Dysk” i „Pobierz z Dysku”:</b> Pierwszy przycisk synchronizuje od razu. Drugi zastępuje dane na tym urządzeniu tymi z Dysku, ostrzega o niewysłanych zmianach i zapisuje kopię do pliku.<br>
• <b>Pusta baza:</b> Gdy usuniesz wszystkie zlecenia, program nie wyśle pustej bazy sam. Trzeba kliknąć pasek i potwierdzić.<br>
• <b>Kopie dzienne na Dysku:</b> Działają po wgraniu nowego skryptu Google. W folderze „Petla” są pliki „petla-kopia-” z datą, po jednym na dzień, 14 ostatnich dni, w których coś się zmieniło. Żeby wrócić do takiej kopii: pobierz plik z Dysku i użyj „Wczytaj kopię (plik)”.<br>
• <b>Podpowiedzi adresów:</b> Adres wybiera się po krótkim stuknięciu. Przewijanie listy palcem niczego nie wybiera. Gdy Google nic nie znajdzie albo zgłosi błąd, zobaczysz to pod polem.<br>
• <b>Dwie miejscowości o tej samej nazwie:</b> Lista pokazuje obie z powiatem i województwem. Wybierz właściwą. Druga zapisze się z dopiskiem, np. „Ślesin (nakielski)”, a czas dojazdu liczy się do jej punktu na mapie.<br>
• <b>Miejscowości bez zlecenia:</b> W Ustawieniach możesz usunąć z podpowiedzi urwane lub błędne nazwy. Zleceń to nie zmienia.<br>
• <b>Test Google:</b> Przycisk „Test” sprawdza połączenie, szukanie adresów, czasy przejazdu i kopie dzienne dla danych, które są teraz wpisane w polach.<br>
• <b>Kod pocztowy z podpowiedzi „z bazy”:</b> Gdy dopiszesz do niego ulicę ręcznie, program go nie zapisze, bo ulica może mieć inny kod.<br>
• <b>Brak odpowiedzi Google:</b> Program liczy wtedy ostatni zapamiętany czas dojazdu, a gdy go nie ma, szacuje go z odległości na mapie albo przyjmuje tymczasowo 45 min. Zapyta Google ponownie, gdy wróci zasięg.<br>
• <b>Wczytanie kopii:</b> Wczytanie pliku JSON aktualizuje bazę zleceń, ale zawsze chroni Twoje lokalne ustawienia tokenu Google, adresu firmy i etatu przed nadpisaniem. Na nowym urządzeniu połączenie z Google bierze z pliku.<br>
• <b>Nowy telefon albo laptop:</b> Kod QR i kroki po kolei są w Ustawieniach, „📱 Nowy telefon”.<br><br>

<b>⌨️ Skróty klawiszowe (laptop):</b><br>
• <b>N</b> – Nowe zlecenie · <b>F</b> – Szukaj terminu · <b>◀ / ▶</b> – Tydzień w kalendarzu · <b>Esc</b> – Zamyka aktywne okno na wierzchu
</div></details>
<details data-k=goog ${SO.goog?'open':''}><summary>🔒 Połączenie z Google (${S.cfg.url?'✔ skonfigurowane':'brak'})</summary><small>Nie zmieniaj bez potrzeby. Aby edytować, kliknij Odblokuj.</small><label>Adres skryptu (…/exec)</label><input id=gurl disabled value="${esc(S.cfg.url)}"><label>Token</label><input id=gtok type=text class=ukryte autocomplete=off autocapitalize=none autocorrect=off spellcheck=false disabled value="${esc(S.cfg.token)}"><div class=row><button data-a=gunlock>🔓 Odblokuj edycję</button><button class=p data-a=gsave disabled>Zapisz</button><button data-a=gtest>Test</button></div></details>
<details data-k=dane ${SO.dane?'open':''}><summary>Dane i synchronizacja</summary>
<small>Program sam sprawdza Twój Dysk Google (folder „Petla”) i sam wysyła zmiany. Przyciski są na wszelki wypadek:</small>
<div class=row style="margin:6px 0 10px"><button class=p data-a=csave>☁️ Wyślij na Dysk</button><button data-a=cload>☁️ Pobierz z Dysku</button></div>
<div id=chm_stan>${stanHtml()}</div>
${localStorage.getItem(K_KOPIA)?'<div class=row style="margin-bottom:10px"><button data-a=kprzed>⬇ Kopia sprzed łączenia (plik)</button></div>':''}
<hr style="border:0;border-top:1px solid #334155;margin:12px 0">
<small>Pliki ręczne na tym urządzeniu (folder Pobrane):</small>
<div class=row style="margin-top:6px"><button data-a=exp>⬇ Zapisz kopię (plik)</button><button data-a=imp>⬆ Wczytaj kopię (plik)</button></div>
<input id=file type=file accept=.json hidden></details>`;
 return h;
}

let POLA={}; // adresy wybrane z podpowiedzi w polach Ustawień

// Adres z pola Ustawień: null = pole nieruszone, inaczej miejscowość, ulica i punkt na mapie
async function adresZPola(id){
 const inp=$('#'+id),g=POLA[id];if(!g)return null;
 const x=zPola(inp,g);if(!x.city)return x;
 if(x.addr&&x.lat==null){await znajdzPunkt(x);const p=S.adr[adrKlucz(x)];if(p){x.lat=p.lat;x.lng=p.lng}}
 // sama miejscowość: punkt tylko przy nazwie z dopiskiem, bo zwykłą nazwę Google zna
 if(!x.addr&&bezDopisku(x.city)===x.city){x.lat=x.lng=null}
 return{...x,pt:x.lat!=null&&x.lng!=null?{lat:+x.lat,lng:+x.lng}:null};
}

AKCJE.baza_sv=async()=>{
 const x=await adresZPola('baza_adr');
 if(!x)return toast('Adres bez zmian');
 if(!x.city)return toast('Wpisz miejscowość');
 if(x.addr&&!x.pt&&!await askC('Google nie potwierdził tego adresu, więc czasy będą liczone od środka miejscowości '+x.city+'.\n\nNajlepiej wybierz adres z listy pod polem.','Zapisz mimo to','Popraw adres'))return;
 const stara=S.base,dawne=dom();
 S.base=x.city;S.baseAdr=x.addr;S.basePt=x.pt;
 const nowe=dom()!==dawne,czasy=nowe?czasyOdBazy(stara):null;
 save();render();toast(nowe?'Zapisano. Liczę czasy dojazdu z nowego adresu':'Zapisano adres firmy');
 if(czasy)await czasy;
};

// Kwota planu z pola: pełne złote, spacje i „zł” nie przeszkadzają. 0 = zły wpis
const kwotaPlanu=t=>{t=String(t).replace(/\s|zł/gi,'');return/^\d{1,6}$/.test(t)?+t:0};
AKCJE.plan_sv=async()=>{
 const d=kwotaPlanu($('#plan_d').value),m=kwotaPlanu($('#plan_m').value);
 if(!d||!m)return toast('Plan na '+(d?'miesiąc':'dzień')+': wpisz pełne złote, od 1 do 999 999');
 if(d===S.plan.d&&m===S.plan.m)return toast('Plan bez zmian');
 S.plan={d,m};save();render();toast('✔ Zapisano plan: dzień '+zlote(d)+' zł, miesiąc '+zlote(m)+' zł');
};

function ozywKier(w){
 const inp=w.querySelector('[data-km]');inp._geo=null;
 attachGeoBox(inp,null,g=>{inp._geo=g.city;inp.value=g.city},'',()=>{inp._geo=null});
 w.querySelector('[data-kx]').onclick=()=>{PISZE=true;w.remove()};
}
AKCJE.kier_plus=async()=>{
 PISZE=true;
 const l=$('#kier_l');l.insertAdjacentHTML('beforeend',wierszKier({d:1,m:''}));
 const w=[...l.querySelectorAll('[data-kier]')].pop();ozywKier(w);w.querySelector('[data-km]').focus();
};
AKCJE.kier_sv=async()=>{
 const l=[...document.querySelectorAll('[data-kier]')].map(w=>({d:+w.querySelector('[data-kd]').value,m:normCity(bezKodu((w.querySelector('[data-km]')._geo||w.querySelector('[data-km]').value).split(',')[0]))}));
 if(l.some(k=>!k.m))return toast('Wpisz miejscowość w każdym wierszu albo usuń pusty wiersz');
 S.kier=l.filter((k,i)=>l.findIndex(x=>x.d===k.d&&x.m===k.m)===i).sort((a,b)=>a.d-b.d);
 S.kier.forEach(k=>addCity(k.m));save();render();toast('✔ Zapisano stałe kierunki: '+S.kier.length);
};

// Okno z polami na PIN. Zwraca wpisane wartości albo null po „Anuluj”
function oknoPin(tytul,pola,sprawdz){
 return new Promise(r=>{
  const o=modal(`<h3>${tytul}</h3>${pola.map((p,i)=>`<label for=pin${i}>${p}</label><input id=pin${i} type=text class=ukryte autocomplete=off autocapitalize=none autocorrect=off spellcheck=false inputmode=numeric maxlength=6>`).join('')}<p id=pin_e aria-live=polite style="color:var(--r);font-weight:700;min-height:20px;margin:4px 0"></p><div class=row><button id=x>Anuluj</button><button class=p id=pin_ok>Dalej</button></div>`);
  let koniec=false;const done=w=>{if(koniec)return;koniec=true;o.close();r(w)};
  o.querySelector('#x').onclick=()=>done(null);o._onPop=()=>done(null);
  o.querySelector('#pin_ok').onclick=async()=>{const w=pola.map((_,i)=>v(o,'pin'+i)),e=await sprawdz(w);if(e)o.querySelector('#pin_e').textContent=e;else done(w)};
  o.querySelector('#pin0').focus();
 });
}
const nowyPinBlad=(a,b)=>!/^\d{6}$/.test(a)?'PIN musi mieć 6 cyfr.':a!==b?'Oba PIN-y muszą być takie same.':'';

AKCJE.kl_wlacz=async()=>{
 if(!window.crypto||!crypto.subtle)return toast('Ta przeglądarka nie pozwala włączyć blokady');
 if(!S.cfg.token&&!await askC('Na tym urządzeniu nie ma hasła (tokenu) Google. Gdy zapomnisz PIN-u, nie będzie jak wejść do programu.\n\nWłączyć mimo to?','Tak, włącz','Anuluj'))return;
 const w=await oknoPin('🔐 Nowy PIN',['PIN (6 cyfr)','Powtórz PIN'],([a,b])=>nowyPinBlad(a,b));if(!w)return;
 klZapisz({...await nowyPin(w[0]),min:5});OSTATNI_RUCH=Date.now();render();
 if(await odciskMozliwy()&&await askC('PIN zapisany.\n\nWłączyć też odblokowanie odciskiem palca?','Tak, włącz','Tylko PIN'))return AKCJE.kl_odc_wl();
 toast('✔ Blokada włączona');
};
AKCJE.kl_zmien=async()=>{
 const w=await oknoPin('🔐 Zmiana PIN-u',['Obecny PIN','Nowy PIN (6 cyfr)','Powtórz nowy PIN'],async([s,a,b])=>nowyPinBlad(a,b)||await sprawdzPin(s));if(!w)return;
 klZapisz({...kl(),...await nowyPin(w[1])});toast('✔ PIN zmieniony');
};
AKCJE.kl_wyl=async()=>{
 const w=await oknoPin('Wyłączenie blokady',['Obecny PIN'],([s])=>sprawdzPin(s));if(!w)return;
 klZapisz(null);render();toast('Blokada wyłączona');
};
AKCJE.kl_teraz=async()=>{zablokuj()};
AKCJE.kl_odc_wl=async()=>{
 try{const id=await odciskDodaj();klZapisz({...kl(),odcisk:id});render();toast('✔ Odcisk włączony')}
 catch(_){render();toast('Nie udało się włączyć odcisku. PIN działa.')}
};
AKCJE.kl_odc_wyl=async()=>{const x=kl();delete x.odcisk;klZapisz(x);render();toast('Odcisk wyłączony, zostaje PIN')};

function poUstawieniach(){
  $('#et_place')&&attachGeoBox($('#et_place'),$('#et_geostat'),g=>{POLA.et_place=g},S.etat.workPt?adresTekst(wp(),S.etat.workAdr):'',()=>{POLA.et_place={}});
  $('#baza_adr')&&attachGeoBox($('#baza_adr'),$('#baza_stat'),g=>{POLA.baza_adr=g},S.basePt?adresTekst(S.base,S.baseAdr):'',()=>{POLA.baza_adr={}});
  POLA={};
  document.querySelectorAll('[data-kier]').forEach(ozywKier);
  const km=$('#kl_min');if(km)km.onchange=()=>{klZapisz({...kl(),min:+km.value});toast('Zapisano: kłódka po '+km.value+' min')};
  const ob=$('#kl_odc_box');if(ob)odciskMozliwy().then(ok=>{if(ok||kl()?.odcisk)ob.innerHTML=kl()?.odcisk?'<button data-a=kl_odc_wyl>👆 Wyłącz odcisk</button>':'<button class=p data-a=kl_odc_wl>👆 Włącz odcisk palca</button>'});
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
  const wlacz=$('#et_act').checked,z=await adresZPola('et_place');
  if(wlacz&&!(z?z.city:wp()))return toast('Wpisz miejscowość zakładu pracy');
  if(z&&z.addr&&!z.pt&&!await askC('Google nie potwierdził adresu zakładu, więc czasy będą liczone od środka miejscowości '+z.city+'.\n\nNajlepiej wybierz adres z listy pod polem.','Zapisz mimo to','Popraw adres'))return;
  S.etat=S.etat||{};
  S.etat.active=wlacz;
  S.etat.mode=$('#et_mode').value||'cycle';
  if(z){S.etat.workplace=z.city;S.etat.workAdr=z.addr;S.etat.workPt=z.pt||null}
  S.etat.mornDepart=$('#et_mdep').value||'14:00';
  S.etat.satDepart=$('#et_sdep').value||'14:00';
  S.etat.targetArrival=$('#et_arr').value||'13:45';
  S.etat.cycleStart=$('#et_cstart').value||'2025-01-06';
  S.etat.cycleType=$('#et_ctype').value||'morn';
  save();render();toast('Zapisano ustawienia etatu');checkPlan();
 };

AKCJE.etclr=async({b,a,i,j})=>{if(await askC('Przywrócić wszystkie dni do domyślnego grafiku?','Tak, przywróć')){S.etat.days={};save();render();toast('Wyczyszczono ręczne zamiany')}};