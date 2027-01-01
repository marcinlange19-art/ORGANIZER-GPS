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
  <span style="font-size:14px;line-height:1.4"><b>${d||'bez daty'}</b> ${tmTxt?`<span class=m>${tmTxt}</span>`:''}<br><small>${desc}${b.s?' · 📍 '+(b.city?esc(b.city+(b.addr?', '+b.addr:'')):'w domu'):''}</small></span>
 </label>`;
}
// Miejscowości z pamięci programu, których nie ma w żadnym zleceniu
function wolneMiasta(){
 const uz=new Set([S.base,S.dom,wp(),...kierunki().map(k=>k.m),...S.jobs.map(j=>normCity(j.city))]);
 return Object.keys(S.cities||{}).filter(c=>!uz.has(normCity(c))).sort((a,b)=>a.localeCompare(b,'pl'));
}
// Pełny tekst adresu do pola: miejscowość i ulica
const adresTekst=(m,ul)=>[m,ul].filter(Boolean).join(', ');
const wierszKier=k=>`<div data-kier style="display:flex;gap:6px;align-items:flex-start;margin-bottom:8px"><select data-kd style="margin:0;flex:0 0 42%">${[1,2,3,4,5,6].map(d=>`<option value=${d}${d===k.d?' selected':''}>${DNI[d]}</option>`).join('')}</select><div style="flex:1;min-width:0"><input data-km type=search placeholder="np. Toruń" autocomplete=off value="${esc(k.m)}" style="margin:0"></div><button class=d data-kx aria-label="Usuń kierunek" style="padding:11px 13px">✖</button></div>`;

function sekcjaBlokady(){
 const x=kl();
 return`<div style="margin-top:8px">
${x?`<small>Kłódka pojawia się przy każdym uruchomieniu i po czasie bez dotykania albo poza aplikacją. Dotyczy tylko tego urządzenia.${LAPTOP?' Na czas pracy kliknij na górze „Blokada ON”: zmieni się na OFF i program nie będzie się zamykał.':''}</small>
<label for=kl_min style="display:block;margin-top:10px">Zamykaj po</label><select id=kl_min>${[1,5,15].map(m=>`<option value=${m}${m===(x.min||5)?' selected':''}>${m===1?'1 minucie':m+' minutach'}</option>`).join('')}</select>
<div class=row><button data-a=kl_teraz>🔒 Zamknij teraz</button><span id=kl_odc_box></span><button data-a=kl_zmien>Zmień PIN</button></div>
<small style="display:block;margin-top:10px;font-weight:700;color:var(--${SEJF?'g':'y'})">${SEJF?'✔ Dane w tym urządzeniu są zaszyfrowane.':'Dane w tym urządzeniu nie są jeszcze zaszyfrowane. Zamknij program i otwórz go jeszcze raz.'}</small>`:''}</div>`;
}

// Kod QR z adresem aplikacji. Jest w nim tylko adres, bez hasła i danych
const ADRES_APKI='https://marcinlange19-art.github.io/ORGANIZER-GPS/';
const KOD_QR='<svg viewBox="0 0 41 41" role="img" aria-label="Kod QR z adresem aplikacji" style="display:block;width:220px;max-width:100%;background:#fff;border-radius:8px;margin:10px 0"><path stroke="#000" d="M4 4.5h7m2 0h1m2 0h1m3 0h1m1 0h2m1 0h1m1 0h1m2 0h7m-33 1h1m5 0h1m2 0h4m2 0h1m2 0h1m1 0h1m5 0h1m5 0h1m-33 1h1m1 0h3m1 0h1m1 0h1m1 0h3m1 0h3m4 0h1m2 0h1m1 0h1m1 0h3m1 0h1m-33 1h1m1 0h3m1 0h1m1 0h2m5 0h1m2 0h2m3 0h1m2 0h1m1 0h3m1 0h1m-33 1h1m1 0h3m1 0h1m1 0h1m1 0h1m2 0h5m2 0h1m5 0h1m1 0h3m1 0h1m-33 1h1m5 0h1m1 0h1m2 0h1m7 0h1m2 0h1m3 0h1m5 0h1m-33 1h7m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h7m-25 1h3m5 0h1m2 0h3m-22 1h1m1 0h5m3 0h5m1 0h2m1 0h2m1 0h1m1 0h1m1 0h5m-31 1h1m1 0h1m4 0h3m1 0h1m1 0h2m1 0h4m3 0h1m2 0h2m1 0h2m1 0h1m-31 1h5m2 0h9m2 0h3m2 0h1m2 0h1m1 0h2m-30 1h4m1 0h1m3 0h1m1 0h1m1 0h1m1 0h2m2 0h6m1 0h3m1 0h1m-33 1h1m1 0h1m1 0h3m2 0h3m2 0h1m1 0h1m4 0h2m1 0h2m1 0h1m1 0h1m1 0h2m-33 1h1m3 0h1m2 0h1m1 0h1m1 0h1m1 0h1m1 0h1m2 0h1m12 0h2m-33 1h1m1 0h5m1 0h1m1 0h2m1 0h1m1 0h2m1 0h1m2 0h2m1 0h8m-31 1h1m1 0h3m1 0h4m4 0h1m5 0h1m1 0h5m1 0h2m-31 1h1m2 0h1m1 0h2m2 0h1m1 0h5m1 0h1m2 0h1m1 0h4m1 0h2m3 0h1m-33 1h4m1 0h1m2 0h3m2 0h1m2 0h1m2 0h1m1 0h1m1 0h1m2 0h2m1 0h2m1 0h1m-32 1h2m3 0h1m1 0h1m3 0h1m2 0h2m1 0h1m1 0h1m1 0h1m1 0h1m2 0h2m1 0h1m-29 1h3m2 0h1m5 0h2m1 0h1m3 0h6m1 0h4m1 0h1m-33 1h1m1 0h5m4 0h3m1 0h1m2 0h1m2 0h2m2 0h1m3 0h1m-30 1h2m1 0h3m1 0h1m1 0h1m2 0h1m2 0h2m4 0h2m6 0h1m2 0h1m-33 1h1m2 0h1m2 0h1m1 0h1m1 0h1m1 0h1m1 0h1m2 0h2m1 0h2m3 0h2m1 0h2m1 0h1m-32 1h1m1 0h1m4 0h1m2 0h1m1 0h1m3 0h1m1 0h5m1 0h2m2 0h1m1 0h1m1 0h1m-33 1h1m1 0h3m1 0h1m4 0h2m4 0h1m1 0h1m2 0h7m-21 1h1m2 0h1m1 0h2m1 0h2m1 0h3m1 0h2m3 0h1m1 0h1m1 0h1m-33 1h7m2 0h2m4 0h1m1 0h1m2 0h2m1 0h2m1 0h1m1 0h1m1 0h2m-32 1h1m5 0h1m1 0h1m2 0h2m1 0h1m1 0h6m1 0h2m3 0h4m-32 1h1m1 0h3m1 0h1m1 0h1m3 0h2m2 0h1m4 0h2m1 0h6m1 0h1m-32 1h1m1 0h3m1 0h1m1 0h1m1 0h1m2 0h3m2 0h2m2 0h4m2 0h2m1 0h2m-33 1h1m1 0h3m1 0h1m1 0h1m3 0h1m2 0h2m3 0h1m1 0h1m1 0h1m1 0h2m1 0h1m-30 1h1m5 0h1m2 0h2m1 0h4m2 0h2m1 0h1m2 0h3m1 0h3m-31 1h7m1 0h1m1 0h2m3 0h1m1 0h2m3 0h3m1 0h2m2 0h2"/></svg>';
function sekcjaPowiadomienia(){
 return`<div style="margin-top:8px"><small>Ramki z przypomnieniami. OFF działa, dopóki sam nie włączysz ON. Dotyczy tylko tego urządzenia.</small>
${POWIAD.map(([k,n,gdzie])=>{const o=POWOFF[k];return`<div class=card style="display:flex;justify-content:space-between;align-items:center;gap:10px;background:#0b1220"><span><b>${n}</b><br><small>${gdzie}</small>${o?`<br><small style="color:var(--y);font-weight:700">wyłączone od ${lab(o)}</small>`:''}</span><button data-a=pow data-i=${k} aria-pressed=${!o} aria-label="${n}: ${o?'OFF, włącz':'ON, wyłącz'}" style="flex:none;min-width:72px;${o?'':'background:var(--g);color:#04210f'}">${o?'OFF':'ON'}</button></div>`}).join('')}</div>`;
}
function sekcjaNowyTelefon(){
 return`<div style="margin-top:8px;font-size:14px;line-height:1.6">
Zeskanuj ten kod aparatem nowego telefonu. Kliknij go, żeby powiększyć:<div data-a=qr role=button aria-label="Powiększ kod QR" style="cursor:pointer">${KOD_QR}</div><small style="overflow-wrap:anywhere">${ADRES_APKI}</small><br><br>
<b>Na starym telefonie</b> (albo na laptopie)<br>
1. Poczekaj, aż kafelek na górze będzie zielony i zniknie z niego „wysyłam zmiany”.<br>
2. Ustawienia, „Dane i bezpieczeństwo”, „Dane i synchronizacja”, „Zapisz kopię (plik)”. Przenieś plik na nowy telefon. Jest w nim hasło do Google, nie dawaj go nikomu.<br>
3. Gdy masz ustawione hasło do szyfrowania, przygotuj je. Podejrzysz je w „Połączenie z Google i szyfrowanie”.<br><br>
<b>Na nowym telefonie</b><br>
1. Zeskanuj kod i otwórz stronę w Chrome. Po chwili na górze pojawi się „📲 Zainstaluj aplikację”. Kliknij i potwierdź. Gdy przycisku nie ma: trzy kropki w Chrome i „Zainstaluj aplikację” albo „Dodaj do ekranu głównego”.<br>
2. Otwórz program z nowej ikony i ustaw PIN. Potem Ustawienia, „Dane i bezpieczeństwo”, „Dane i synchronizacja”, „Wczytaj kopię (plik)”. Program zapyta o hasło do szyfrowania, jeśli je masz.<br>
3. Przejdź na Start. Gdy wyskoczy okno „Inne dane tutaj i na Dysku”, kliknij <b>„Pobierz z Dysku”</b>. Nie klikaj „Nadpisz Dysk”, bo z Dysku zginą adres firmy i etat.<br>
4. Poczekaj, aż kafelek u góry będzie zielony.<br><br>
<b>Nowy laptop:</b> otwórz ten adres w Chrome i zrób kroki 2-4. Ikonę na pulpit daje Chrome: mały znak instalacji na końcu paska adresu.</div>`;
}

AKCJE.qr=async()=>{
 const o=modal(KOD_QR.replace('width:220px','width:100%').replace('margin:10px 0','margin:0')+'<p style="text-align:center;color:#334155;font-weight:700;margin:10px 0 0">Kliknij, żeby zamknąć</p>');
 o.style.alignItems='center';o.querySelector('.bx').style.cssText='background:#fff;padding:10px;width:min(94vw,82vh);max-width:none;cursor:pointer';
 o.onclick=()=>o.close();
};

let UST='',KAF=''; // UST: otwarta część Ustawień, KAF: otwarty kafel, który ma w środku kilka części
// Ustawienia: części. Które są razem w jednym kaflu, mówi KAFLE. [klucz, nazwa, stan obok nazwy, treść]
const SEKCJE=()=>{const blocks=getBlocksList(),miasta=wolneMiasta(),off=POWIAD.filter(x=>POWOFF[x[0]]).length;return[
['baza','🏢 Adres firmy (powrót z trasy)',adresTekst(S.base,S.baseAdr),()=>`
<label for=baza_adr>Miejscowość albo pełny adres z ulicą i numerem</label>
<input id=baza_adr type=search autocomplete=off placeholder="np. Bydgoszcz, Przykładowa 117" value="${esc(adresTekst(S.base,S.baseAdr))}"><div id=baza_stat></div>
${S.basePt?'':'<small style="color:var(--y)">Nie ma jeszcze dokładnego adresu, więc czasy liczą się od środka miejscowości. Wpisz ulicę, wybierz adres z listy i zapisz.</small>'}
<div class=row><button class=p data-a=baza_sv>Zapisz adres firmy</button></div>`],
['dom','🏠 Adres domu (start rano)',adresTekst(S.dom,S.domAdr)||'brak',()=>`
<label for=dom_adr>Miejscowość albo pełny adres z ulicą i numerem</label>
<input id=dom_adr type=search autocomplete=off placeholder="np. Bydgoszcz, Gdańska 10" value="${esc(adresTekst(S.dom,S.domAdr))}"><div id=dom_stat></div>
<small>Rano trasa liczy się z domu. W czasie blokady bez adresu też jesteś w domu. Puste pole: rano ruszasz z adresu firmy.</small>
<div class=row><button class=p data-a=dom_sv>Zapisz adres domu</button></div>`],
['powiad','🔔 Powiadomienia',off?'wyłączone: '+off:'ON',sekcjaPowiadomienia],
['zarob','📊 Wygląd zarobków',WZORY.find(x=>x[0]===wyg('bil'))[1],sekcjaZarob],
['plan','🎯 Plany','dzień '+zlote(S.plan.d)+' zł, miesiąc '+zlote(S.plan.m)+' zł',sekcjaPlany],
['kolz','🎨 Kolory zarobków','',sekcjaKolZar],
['kols','🎨 Kolory zleceń','',sekcjaKolZl],
['ords','🏢 Zleceniodawcy, cenniki, magazyn','firmy: '+S.ords.length,()=>`<small>„Płaci dojazd” ustawia, czy w nowym zleceniu dojazd jest od razu zaznaczony.</small><div class=row style="margin:0 0 8px"><input id=newo type=search placeholder="Nazwa nowego zleceniodawcy" style="flex:1;margin:0"><button class=p data-a=oadd>＋ Dodaj</button></div>
${S.ords.map(o=>`<div class=pod><button class=tyt data-a=firma data-i="${esc(o.n)}" aria-expanded=${FIRMA===o.n}>${FIRMA===o.n?'▾':'▸'} ${esc(o.n)}${o.arch?'<small>(ukryty)</small>':''}</button>${FIRMA!==o.n?'':`<div class=ust_t>${o.disc?`<small style="color:var(--a)">(rabat ${o.disc}\%)</small>`:''}${stockSum(o).replace(/^<br>/,o.disc?'<br>':'')}<div class=row><button data-a=oedit data-i="${esc(o.n)}">✏ Edytuj</button><button data-a=price data-i="${esc(o.n)}">💲 Cennik</button><button data-a=stock data-i="${esc(o.n)}">📦 Magazyn</button><button class="${placiDojazd(o.n)?'on-g':''}" aria-pressed=${placiDojazd(o.n)} data-a=odoj data-i="${esc(o.n)}">🚗 ${placiDojazd(o.n)?'Płaci dojazd':'Nie płaci dojazdu'}</button><button data-a=oarch data-i="${esc(o.n)}">${o.arch?'Pokaż':'Ukryj'}</button><button class=d data-a=odel data-i="${esc(o.n)}">Usuń</button></div></div>`}</div>`).join('')||'<small>Pojawią się przy pierwszym zleceniu.</small>'}`],
['kier','🧭 Stałe kierunki',kierunki().length,()=>`<div style="margin-top:8px"><small>Luźna sugestia: w wybrany dzień program chętniej podpowiada zlecenia w tę stronę. Niczego nie blokuje. Pusta lista wyłącza tę zasadę.</small>
<div id=kier_l style="margin-top:10px">${kierunki().map(wierszKier).join('')}</div>
<div class=row><button data-a=kier_plus>＋ Dodaj kierunek</button><button class=p data-a=kier_sv>Zapisz kierunki</button></div></div>`],
['blocks','⛔ Blokady czasu',blocks.length,()=>`<div style="margin-top:8px">
 ${blocks.length?`<div id=blk_list>${blocks.map((b,idx)=>fmtBlockItem(b,idx)).join('')}</div>
 <div class=row style="margin-top:10px">
  <button data-a=blk_all>Zaznacz wszystkie</button>
  <button class=d data-a=blk_del>🗑 Usuń zaznaczone (<span id=blk_cnt>0</span>)</button>
 </div>`:'<small>Brak zapisanych blokad czasu.</small>'}
</div>`],
['etat','🏭 Praca na etacie / Dwie zmiany',S.etat&&S.etat.active?'WŁĄCZONE':'wyłączone',()=>`<div style="margin-top:8px">
 <label style="display:flex;align-items:center;gap:8px;font-size:15px;cursor:pointer;margin-bottom:10px">
  <input type=checkbox id=et_act ${S.etat&&S.etat.active?'checked':''} style="width:20px;height:20px;margin:0">
  <b>Włącz tryb pracy na etacie</b>
 </label>
 <div id=et_pola style="${S.etat&&S.etat.active?'':'display:none'}"><label>Tryb planowania zmian</label>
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
 </div></div>
 <div class=row id=et_zap style="margin-top:10px${S.etat&&S.etat.active?'':';display:none'}">
  <button class=p data-a=etsv>Zapisz ustawienia etatu</button>
  ${Object.keys(S.etat.days||{}).length?`<button data-a=etclr>Wyczyść zamiany dni (${Object.keys(S.etat.days).length})</button>`:''}
 </div>
</div>`],
['klodka','🔐 PIN i odcisk',kl()?.odcisk?'odcisk i PIN':'PIN',sekcjaBlokady],
['dane','💾 Dane i synchronizacja','',()=>`<small>Program sam sprawdza Twój Dysk Google (folder „Petla”) i sam wysyła zmiany. Przyciski są na wszelki wypadek:</small>
<div class=row style="margin:6px 0 10px"><button class=p data-a=csave>☁️ Wyślij na Dysk</button><button data-a=cload>☁️ Pobierz z Dysku</button></div>
<div id=chm_stan>${stanHtml()}</div>
${pam.get(K_KOPIA)?'<div class=row style="margin-bottom:10px"><button data-a=kprzed>⬇ Kopia sprzed łączenia (plik)</button></div>':''}
<hr style="border:0;border-top:1px solid #334155;margin:12px 0">
<small>Pliki ręczne na tym urządzeniu (folder Pobrane):</small>
<div class=row style="margin-top:6px"><button data-a=exp>⬇ Zapisz kopię (plik)</button><button data-a=imp>⬆ Wczytaj kopię (plik)</button></div>
<input id=file type=file accept=.json hidden>`],
['goog','🔒 Połączenie z Google i szyfrowanie',(S.cfg.url?'✔ skonfigurowane':'brak')+(hasloKopii()?' · 🔑':''),()=>`<small style="display:block;margin-bottom:6px">Nie zmieniaj bez potrzeby. Aby edytować, kliknij Odblokuj.</small><label>Adres skryptu (…/exec)</label><input id=gurl disabled value="${esc(S.cfg.url)}"><label>Token</label>${poleUkryte('gtok',S.cfg.token||'',true)}<div class=row><button data-a=gunlock>🔓 Odblokuj edycję</button><button class=p data-a=gsave disabled>Zapisz</button><button data-a=gtest>Test</button></div>
<hr style="border:0;border-top:1px solid #334155;margin:14px 0">
<h3 style="margin:0 0 4px">🔑 Hasło do szyfrowania</h3><small style="color:${hasloKopii()?'var(--g)':'var(--y)'};font-weight:700;display:block;margin-bottom:6px">${hasloKopii()?'✔ Pliki na Dysku i kopie do pliku są szyfrowane.':'Brak hasła. Pliki na Dysku i kopie do pliku nie są szyfrowane.'}</small>
<label for=shas>Hasło, to samo na telefonie i laptopie</label>${poleUkryte('shas',hasloKopii(),true)}
<div class=row><button data-a=szunlock>🔓 Odblokuj edycję</button><button class=p data-a=szsave disabled>Zapisz</button></div>`],
['miasta','🏙️ Miejscowości bez zlecenia',miasta.length,()=>`<div style="margin-top:8px"><small>Tych nazw nie ma w żadnym zleceniu. Zaznacz urwane albo błędne i usuń, żeby nie pojawiały się w podpowiedziach. Zleceń to nie rusza.</small>
 ${miasta.length?miasta.map(c=>`<label style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #1e293b;cursor:pointer"><input type=checkbox class=cit_chk data-cit="${esc(c)}" style="width:20px;height:20px;margin:0;flex:0 0 auto"><b style="font-size:14px;color:var(--t)">${esc(c)}</b></label>`).join('')+'<div class=row style="margin-top:10px"><button class=d data-a=cit_del>🗑 Usuń zaznaczone</button></div>':'<br><small>Brak.</small>'}
</div>`],
['nowytel','📱 Nowy telefon','',sekcjaNowyTelefon],
['test','🧪 Tryb testowy',TESTUJE?'WŁĄCZONY':maTest()?'wyłączony, test schowany':'wyłączony',sekcjaTest],
['help','📖 Instrukcja obsługi','',sekcjaInstrukcja]]};
// Kafle: [klucz, części, nazwa i dopisek, gdy części jest kilka]. Kolejność użytkownika jest w WYG.ust, osobno na każdym urządzeniu
const KAFLE=[['adr',['baza','dom','miasta'],'📍 Adresy','firma, dom, miejscowości'],['ords',['ords']],['planow',['kier','blocks','etat'],'🗓 Planowanie','kierunki, blokady czasu, etat'],['plan',['powiad','zarob','plan','kolz','kols'],'🏠 Start i kolory','powiadomienia, zarobki, plany, kolory'],['bezp',['dane','goog','klodka','nowytel','test'],'🔐 Dane i bezpieczeństwo','Dysk i kopie, Google, PIN, nowy telefon, test'],['help',['help']]];
// Kolejność użytkownika: najpierw zapamiętane klucze, które dalej istnieją, potem reszta. kl(x) = klucz pozycji
const wKolejnosci=(zap,l,kl=x=>x[0])=>{const k=(zap||[]).map(i=>l.find(x=>kl(x)===i)).filter(Boolean);return[...k,...l.filter(x=>!k.includes(x))]};
const kafleKol=()=>wKolejnosci(WYG.ust,KAFLE);
function ekranUstawienia(){
 const l=SEKCJE(),cz=i=>l.find(y=>y[0]===i),otw=(KAFLE.find(k=>k[1].includes(UST))||[KAF])[0];
 const czesc=([k,t,st,f])=>`<div class=pod><button class=tyt data-a=ust data-i=${k} aria-expanded=${UST===k}>${UST===k?'▾':'▸'} ${t}${st!==''?`<small>${esc(st)}</small>`:''}</button>${UST===k?`<div class=ust_t>${f()}</div>`:''}</div>`;
 return`<h2 style="font-size:20px;margin:6px 0">Ustawienia</h2><input id=uq type=search autocomplete=off placeholder="🔍 Szukaj w Ustawieniach" aria-label="Szukaj w Ustawieniach" value="${esc(SZU)}"><div id=uw>${wynikiUst()}</div><div id=kafle><div data-dz=ust>${kafleKol().map(([k,c,n,d])=>{
  const o=otw===k,jedna=c.length===1&&cz(c[0]),t=jedna?jedna[1]:n,st=jedna?jedna[2]:d+(k==='planow'?' '+cz('etat')[2]:k==='plan'&&cz('powiad')[2]!=='ON'?' · powiadomienia '+cz('powiad')[2]:k==='bezp'&&TESTUJE?' WŁĄCZONY':'');
  return`<div class="kf prz${o?' otw':''}" data-prz=${k}><div class=gl><button class=tyt data-a=${jedna?'ust':'kafel'} data-i=${jedna?c[0]:k} aria-expanded=${o}>${o?'▾':'▸'} ${t}${st!==''?`<small>${esc(st)}</small>`:''}</button><button type=button class=uch data-u=${k} data-n="${t}" aria-label="Przesuń ${t}">≡</button></div>${o?`<div class=ust_t>${jedna?jedna[3]():c.map(i=>czesc(cz(i))).join('')}</div>`:''}</div>`}).join('')}</div></div><div id=kafel_auta>${kafelAuta()}</div><small style="display:block;margin-top:10px">ORGANIZER GPS · wersja ${APP_VERSION}</small>`;
}
// Otwarty kafel ma być widoczny od góry, gdy zamknięcie poprzedniego go przesunęło
const pokazKafel=()=>{const e=[...document.querySelectorAll('.kf.otw')].pop();if(e&&e.scrollIntoView&&e.getBoundingClientRect().top<120)e.scrollIntoView({block:'start'})};
AKCJE.ust=async({i})=>{const o=UST===i;KAF=(KAFLE.find(k=>k[1].length>1&&k[1].includes(i))||[''])[0];UST=o?'':i;DZI=INS=FIRMA='';render();if(!o)pokazKafel()};
AKCJE.kafel=async({i})=>{const o=KAF===i||UST&&KAFLE.find(k=>k[0]===i)[1].includes(UST);KAF=o?'':i;UST='';DZI=INS=FIRMA='';render();if(!o)pokazKafel()};
let FIRMA=''; // rozwinięty zleceniodawca
AKCJE.firma=async({i})=>{FIRMA=FIRMA===i?'':i;render()};
/* Instrukcja: dział, w nim tematy. Kolejność przestawia się przez ≡, osobno na każdym urządzeniu: WYG.ins = działy, WYG.inst = {dział: tematy} */
let DZI='',INS=''; // otwarty dział i otwarty temat
const dzialyKol=()=>wKolejnosci(WYG.ins,INSTRUKCJA),tematyKol=d=>wKolejnosci((WYG.inst||{})[d[0]],d[3].filter(Array.isArray));
// Nagłówek między tematami ma sens tylko w kolejności z programu
const tematyZNagl=d=>(WYG.inst||{})[d[0]]?tematyKol(d):d[3];
const glIns=(a,k,o,n,d='')=>`<div class=gl><button class=tyt data-a=${a} data-i=${k} aria-expanded=${o}>${o?'▾':'▸'} ${n}${d?`<small>${d}</small>`:''}</button><button type=button class=uch data-u=${k} data-n="${n}" aria-label="Przesuń ${n}">≡</button></div>`;
const sekcjaInstrukcja=()=>`<small>Stuknij dział, potem temat. Otwarte jest zawsze jedno.</small><div id=ins_d><div data-dz=ins>${dzialyKol().map(d=>{const o=DZI===d[0];return`<div class="pod prz" data-prz=${d[0]}>${glIns('dzi',d[0],o,d[1],d[2])}${o?`<div class=ust_t id=ins_t><div data-dz=tem>${tematyZNagl(d).map(t=>typeof t==='string'?`<small class=nagl>${t}</small>`:`<div class="ins prz" data-prz=${t[0]}>${glIns('ins',t[0],INS===t[0],t[1])}${INS===t[0]?`<div>${t[2]()}</div>`:''}</div>`).join('')}</div></div>`:''}</div>`}).join('')}</div></div>`;
// Otwarty dział albo temat ma być widoczny od góry
const pokazIns=s=>{const e=document.querySelector(s+' .gl>[aria-expanded=true]');if(e&&e.scrollIntoView&&e.getBoundingClientRect().top<120)e.scrollIntoView({block:'start'})};
AKCJE.dzi=async({i})=>{DZI=DZI===i?'':i;INS='';render();pokazIns('.pod')};
AKCJE.ins=async({i})=>{INS=INS===i?'':i;render();pokazIns('.ins')};
/* Szukanie w Ustawieniach: nazwy i treść instrukcji oraz części Ustawień. Dwie grupy, otwarta jedna naraz, stuknięta podpowiedź otwiera swój kafel */
let SZU='',SZUG=''; // wpisane słowa, otwarta grupa wyników: 'ins' albo 'ust'
// Sam tekst z ekranu, bez znaczników. Wartości pól (hasło, token) są w znacznikach, więc nie są przeszukiwane
const samTekst=h=>h.replace(/<svg[\s\S]*?<\/svg>/g,' ').replace(/<[^>]*>/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
const nazwaKafla=k=>{const x=KAFLE.find(x=>x[1].includes(k));return x[1].length>1?x[2]:''};
// Najpierw te, które pasują samą nazwą, potem nazwą razem z działem albo kaflem, na końcu treścią
function trafienia(q){
 const f=szukacz(q),szukaj=l=>{const a=l.filter(x=>f([x.n[1]])),b=l.filter(x=>!a.includes(x)&&f(x.n)),n=[...a,...b];return[...n,...l.filter(x=>!n.includes(x)&&f([...x.n,x.t()]))]};
 return{ins:szukaj(dzialyKol().flatMap(d=>tematyKol(d).map(t=>({i:d[0]+'|'+t[0],n:[d[1],t[1]],t:()=>samTekst(t[2]())})))),
  ust:szukaj(SEKCJE().filter(x=>x[0]!=='help').map(x=>({i:x[0],n:[nazwaKafla(x[0]),x[1]],t:()=>x[2]+' '+samTekst(x[3]())})).concat({i:'samochod',n:['','🚗 Samochód'],t:()=>'spalanie paliwo cena diesel benzyna gaz kilometry dojazdy na plus '+((S.auto||{}).n||'')}))};
}
function wynikiUst(){
 if(!SZU.trim())return'';
 const W=trafienia(SZU);if(!W.ins.length&&!W.ust.length)return'<div class=card><b>Nic nie pasuje do wyszukiwania</b></div>';
 return[['ins','W instrukcji'],['ust','W ustawieniach']].map(([k,n])=>{const l=W[k],o=SZUG===k&&l.length>0;
  return`<div class="kf${o?' otw':''}"><div class=gl><button class=tyt data-a=szug data-i=${k} aria-expanded=${o}${l.length?'':' disabled'}>${o?'▾':'▸'} ${n} (${l.length})</button></div>${o?`<div class=ust_t>${l.map(x=>`<button class=traf data-a=szus data-i="${x.i}" data-k=${k}>${x.n[0]?`<small>${x.n[0]}</small>`:''}${x.n[1]}</button>`).join('')}</div>`:''}</div>`}).join('');
}
const pokazWyniki=()=>{const e=$('#uw');if(e)e.innerHTML=wynikiUst()};
document.addEventListener('input',e=>{if(e.target.id!=='uq')return;clearTimeout(pokazWyniki.t);pokazWyniki.t=setTimeout(()=>{SZU=e.target.value;pokazWyniki()},220)});
AKCJE.szug=async({i})=>{SZUG=SZUG===i?'':i;pokazWyniki()};
AKCJE.szus=async({b,i})=>{
 if(i==='samochod')return AKCJE.auto();
 const ins=b.dataset.k==='ins',[d,t]=ins?i.split('|'):['',''];
 UST=ins?'help':i;KAF=(KAFLE.find(k=>k[1].length>1&&k[1].includes(UST))||[''])[0];DZI=d;INS=t;FIRMA='';
 (ins?[['ust','help'],['dzi',d],['ins',t]]:[['kafel',KAF],['ust',i]]).forEach(x=>notuj(x.join('|')));
 render();const e=[...document.querySelectorAll('#kafle [aria-expanded=true]')].pop();if(e&&e.scrollIntoView)e.scrollIntoView({block:'start'});
};
/* „Start i kolory”: wygląd zarobków, plany, kolory. Każda część osobno */
const WZORY=[['l','Linijka'],['p','Paski'],['k','Kółka']];
const sekcjaZarob=()=>WZORY.map(([k,n])=>`<button class=wzor data-a=wygl data-i=${k} aria-pressed=${wyg('bil')===k}><b>${wyg('bil')===k?'✔ ':''}${n}</b>${bilans(iso(new Date()),k)}</button>`).join('')+'<small>Wygląd ustawiasz osobno na każdym urządzeniu.</small>';
const kolory=(k,n,v)=>`<div class=ins><button data-a=kolo data-i=${k} aria-expanded=${KOLO===k}><i class=kr style="background:${v};width:22px;height:22px;vertical-align:-5px;margin-right:10px"></i>${n}</button>${KOLO!==k?'':`<div class=pal>${PALETA.map(([c,nz])=>`<button data-a=kol data-i="${k}|${c}" aria-pressed=${v===c} aria-label="${n}: ${nz}" style="background:${c};border-color:${v===c?'var(--a)':'transparent'}">${v===c?'✔':''}</button>`).join('')}</div>`}</div>`;
const sekcjaPlany=()=>{const t=iso(new Date());return`<small>Od nich zależą paski na Starcie i kolory kwot przy dniach. Zleceń i kwot to nie zmienia.</small>
<label for=plan_d style="display:block;margin-top:10px">Plan na dzień (zł)</label><input id=plan_d type=search inputmode=numeric autocomplete=off value="${zlote(S.plan.d)}">
<label for=plan_t>Plan na tydzień (zł), puste = liczy się sam z miesięcznego</label><input id=plan_t type=search inputmode=numeric autocomplete=off placeholder="${zlote(okresy(t)[1].plan)}" value="${S.plan.t?zlote(S.plan.t):''}">
<label for=plan_m>Plan na miesiąc (zł)</label><input id=plan_m type=search inputmode=numeric autocomplete=off value="${zlote(S.plan.m)}">
<div class=row><button class=p data-a=plan_sv>Zapisz plany</button></div><small>Plany idą na Dysk.</small>`};
const sekcjaKolZar=()=>`<small>Kolor paska na Starcie pokazuje, czy zarobione nadąża za planem. Mocny odcień to zarobione, jaśniejszy to prognoza, czyli umówione. Jaśniejszy robi się sam z koloru, który wybierzesz. Stuknij nazwę i wybierz kolor.</small>${PASKI.map(([p,n])=>`<p style="margin:14px 0 2px"><b>${n}</b><br><small>${p==='d'?'Zarobione dzisiaj, porównane z planem na dzień.':'Zarobione w tym '+(p==='t'?'tygodniu':'miesiącu')+', porównane z tym, ile powinno być do dziś.'}</small></p>${WYNIKI.map(([w,t])=>kolory('zk:'+p+w,t,kolZar(p,w))).join('')}`).join('')}
<div class=row><button data-a=kolr>Przywróć wszystkie kolory</button></div><small>Kolory zarobków i zleceń. Ustawiasz je osobno na każdym urządzeniu.</small>`;
const sekcjaKolZl=()=>`<small>Ten sam kolor ma kafelek grupy w Zleceniach, pasek przy zleceniu i kropka w Kalendarzu.</small>${STANY.map(([k,n])=>kolory(k,n,kolSt(k))).join('')}
<div class=row><button data-a=kolr>Przywróć wszystkie kolory</button></div><small>Kolory zarobków i zleceń. Ustawiasz je osobno na każdym urządzeniu.</small>`;
let KOLO=''; // przy której nazwie otwarta jest paleta
AKCJE.kolo=async({i})=>{KOLO=KOLO===i?'':i;render()};
AKCJE.wygl=async({i})=>{WYG.bil=i;zapiszWyg()};
AKCJE.kol=async({i})=>{const[k,c]=i.split('|');if(k.startsWith('zk:'))WYG.zk={...(WYG.zk||{}),[k.slice(3)]:c};else WYG.zl={...(WYG.zl||{}),[k]:c};zapiszWyg()};
AKCJE.kolr=async()=>{delete WYG.kw;delete WYG.kp;delete WYG.zk;delete WYG.zl;zapiszWyg();toast('Kolory jak na początku')};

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
 const stara=S.base,dawne=baza();
 S.base=x.city;S.baseAdr=x.addr;S.basePt=x.pt;
 const nowe=baza()!==dawne,czasy=nowe?czasyOdBazy(stara):null;
 save();render();toast(nowe?'Zapisano. Liczę czasy dojazdu z nowego adresu':'Zapisano adres firmy');
 if(czasy)await czasy;
};

AKCJE.dom_sv=async()=>{
 const x=await adresZPola('dom_adr');
 if(!x)return toast('Adres bez zmian');
 if(!x.city&&$('#dom_adr').value.trim())return toast('Wpisz miejscowość');
 if(x.addr&&!x.pt&&!await askC('Google nie potwierdził tego adresu, więc czasy będą liczone od środka miejscowości '+x.city+'.\n\nNajlepiej wybierz adres z listy pod polem.','Zapisz mimo to','Popraw adres'))return;
 S.dom=x.city||'';S.domAdr=x.city?x.addr||'':'';S.domPt=x.city?x.pt:null;
 save();render();toast(S.dom?'✔ Zapisano adres domu':'✔ Bez adresu domu, rano ruszasz z firmy');
 await dokladneCzasy(true);
};

// Kwota planu z pola: pełne złote, spacje i „zł” nie przeszkadzają. 0 = zły wpis
const kwotaPlanu=t=>{t=String(t).replace(/\s|zł/gi,'');return/^\d{1,6}$/.test(t)?+t:0};
AKCJE.plan_sv=async()=>{
 const d=kwotaPlanu($('#plan_d').value),m=kwotaPlanu($('#plan_m').value),tt=$('#plan_t').value.trim(),t=tt?kwotaPlanu(tt):0;
 if(!d||!m)return toast('Plan na '+(d?'miesiąc':'dzień')+': wpisz pełne złote, od 1 do 999 999');
 if(tt&&!t)return toast('Plan na tydzień: wpisz pełne złote albo zostaw puste');
 if(d===S.plan.d&&m===S.plan.m&&t===S.plan.t)return toast('Plan bez zmian');
 S.plan={d,t,m};save();render();toast('✔ Zapisano plan: dzień '+zlote(d)+' zł, miesiąc '+zlote(m)+' zł');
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

AKCJE.kl_zmien=async()=>{
 const w=await oknoPin('🔐 Zmiana PIN-u',['Obecny PIN','Nowy PIN (6 cyfr)','Powtórz nowy PIN'],async([s,a,b])=>nowyPinBlad(a,b)||await sprawdzPin(s));if(!w)return;
 try{await ustawPin(w[1]);toast('✔ PIN zmieniony')}catch(_){toast('✖ PIN bez zmian, spróbuj jeszcze raz')}
};
AKCJE.kl_teraz=async()=>{zablokuj()};
AKCJE.kl_odc_wl=async()=>{
 try{const id=await odciskDodaj();klZapisz({...kl(),odcisk:id});render();toast('✔ Odcisk włączony')}
 catch(_){render();toast('Nie udało się włączyć odcisku. PIN działa.')}
};
AKCJE.kl_odc_wyl=async()=>{const x=kl();delete x.odcisk;klZapisz(x);render();toast('Odcisk wyłączony, zostaje PIN')};

function poUstawieniach(){
  const kf=$('#kafle');if(kf)przeciaganie(kf,(id,_,przed)=>{WYG.ust=wstawId(kafleKol().map(k=>k[0]),id,przed);zapiszWyg()},window);
  // instrukcja: osobno działy, osobno tematy otwartego działu
  const id=$('#ins_d');if(id)przeciaganie(id,(x,_,przed)=>{WYG.ins=wstawId(dzialyKol().map(d=>d[0]),x,przed);zapiszWyg()},window);
  const it=$('#ins_t');if(it){const d=INSTRUKCJA.find(d=>d[0]===DZI);przeciaganie(it,(x,_,przed)=>{WYG.inst={...(WYG.inst||{}),[d[0]]:wstawId(tematyKol(d).map(t=>t[0]),x,przed)};zapiszWyg()},window)}
  $('#et_place')&&attachGeoBox($('#et_place'),$('#et_geostat'),g=>{POLA.et_place=g},S.etat.workPt?adresTekst(wp(),S.etat.workAdr):'',()=>{POLA.et_place={}});
  $('#baza_adr')&&attachGeoBox($('#baza_adr'),$('#baza_stat'),g=>{POLA.baza_adr=g},S.basePt?adresTekst(S.base,S.baseAdr):'',()=>{POLA.baza_adr={}});
  $('#dom_adr')&&attachGeoBox($('#dom_adr'),$('#dom_stat'),g=>{POLA.dom_adr=g},S.domPt?adresTekst(S.dom,S.domAdr):'',()=>{POLA.dom_adr={}});
  POLA={};
  document.querySelectorAll('[data-kier]').forEach(ozywKier);
  const km=$('#kl_min');if(km)km.onchange=()=>{klZapisz({...kl(),min:+km.value});toast('Zapisano: kłódka po '+km.value+' min')};
  const ob=$('#kl_odc_box');if(ob)odciskMozliwy().then(ok=>{if(ok||kl()?.odcisk)ob.innerHTML=kl()?.odcisk?'<button data-a=kl_odc_wyl>👆 Wyłącz odcisk</button>':'<button class=p data-a=kl_odc_wl>👆 Włącz odcisk palca</button>'});
  // wyłączony etat: sam włącznik. „Zapisz” zostaje, gdy trzeba zapisać wyłączenie
  const ea=$('#et_act');if(ea)ea.onchange=()=>{$('#et_pola').style.display=ea.checked?'':'none';$('#et_zap').style.display=ea.checked||S.etat&&S.etat.active?'':'none'};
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