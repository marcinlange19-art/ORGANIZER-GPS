// Zakładka Start: znajdź termin, dodaj i edytuj zlecenie
// Ile zł jest już w tym dniu i ile będzie razem z nowym zleceniem. Tylko informacja, kolejności propozycji nie zmienia
const kwotaDnia=(jest,nowa)=>{const p=x=>{const[b,f]=pcol(x);return`<span style="background:${b};color:${f};padding:1px 7px;border-radius:6px;font-weight:800;white-space:nowrap">${zlote(x)} zł</span>`};return`<small style="display:block;margin-top:5px;line-height:1.7">💰 W tym dniu: ${jest?p(jest):'0 zł'}${nowa?' · z tym zleceniem: '+p(jest+nowa):''}</small>`};
function propHtml(l,city,lbl,zd,nowa,um){ // um: propozycja ma swoje ptaszki „Godzina umówiona” i „Do potwierdzenia” ('dp' = ten drugi od razu zaznaczony)
 return l.map(c=>{
  const bc=c.sameCity?'var(--g)':c.long?'var(--y)':c.isLoop?'var(--g)':'var(--a)';
  const tag=c.sameCity?`<span style="background:var(--g);color:#020617;padding:2px 7px;border-radius:6px;font-size:12px;font-weight:800">★ JUŻ TAM JESTEŚ</span>`:c.long?`<span style="background:var(--y);color:#1c1100;padding:2px 7px;border-radius:6px;font-size:12px;font-weight:800">⚡ CZAS NA STYK · POWRÓT OK. ${c.backHome}</span>`:c.isSolo?`<span style="background:#334155;color:#f1f5f9;padding:2px 7px;border-radius:6px;font-size:12px;font-weight:700">WOLNY DZIEŃ</span>`:`<span style="background:#0284c7;color:#fff;padding:2px 7px;border-radius:6px;font-size:12px;font-weight:700">DOBRA PĘTLA</span>`;
  const shTag=c.sh==='morn'?`<span style="background:var(--a);color:#04121f;padding:2px 6px;border-radius:6px;font-size:11px;font-weight:800">☀️ I ZM (od ${S.etat?.mornDepart||'14:00'})</span>`:c.sh==='aft'?`<span style="background:var(--p);color:#fff;padding:2px 6px;border-radius:6px;font-size:11px;font-weight:800">🌙 II ZM (do ${S.etat?.targetArrival||'13:45'})</span>`:'';
  return`<div class="card pc" style="border-left:8px solid ${bc};margin:10px 0">
   <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px">
    <div><b>${lab(c.s)}</b> ${shTag} ${tag}</div>
    <div>Start: <input type=time value="${c.start}" style="width:auto;display:inline-block;margin:0;padding:6px 8px"></div>
   </div>
   <small style="display:block;margin-top:4px">${esc(c.why)}</small>
   ${zd&&c.s>zd?'<small style="color:var(--r);font-weight:700">⚠️ po terminie „Zrobić do” ('+lab(zd)+')</small><br>':''}
   ${c.est?'<small style="color:var(--m)">~ czasy z pamięci / szacowane</small><br>':''}
   <small style="color:var(--m)">📋 ${c.dayInfo?esc(c.dayInfo):'dzień wolny'}</small>
   ${kwotaDnia(c.kw,nowa)}
   ${um?'<label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-top:8px"><input data-um type=checkbox style="width:22px;height:22px;margin:0"><b style="font-size:14px">🔒 Godzina umówiona</b></label>'+poleDp(um==='dp','data-dpp'):''}
   <div class=row style="margin-top:8px"><button class=p data-s="${c.s}">${lbl}</button></div>
  </div>`}).join('')}

// czy zlecenie zajmuje miejsce w dniu (anulowane i nieumówione nie zajmują)
const wGrafiku=j=>!!j.date&&(j.status==='Zaplanowane'||j.status==='Wykonane');
const koniecOd=h=>hm(Math.min(Math.max(h,0),23+59/60));

// podpowiedź, ile nieumówionych zleceń czeka w tym samym kierunku
const czekaObok=(city,ex)=>{const n=S.jobs.filter(x=>x.status==='Do umówienia'&&!czekamy(x)&&x.id!==ex&&(x.city===miasto(city)||loopR([mj(x)],city,'')<=.6)).length;return n?'<p>💡 W „Do umówienia” czeka jeszcze '+n+' zleceń w tym kierunku – warto umówić razem.</p>':''};

function jobForm(j){j=j||{};
 let curGeo={city:normCity(j.city||''),addr:j.addr||'',postal:j.postal||'',lat:j.lat??null,lng:j.lng??null,formatted:j.formatted||''};
 const initWhere=j.formatted||(j.city?(j.city+(j.addr?', '+j.addr:'')):'');
 const isTravPaid=(j.trav>0||j.travPaid);
 const dpNa=!j.id||j.status==='Do umówienia'||doPotw(j); // nowe i nieumówione: od razu „Do potwierdzenia”
 const o=modal(`<h3>${j.id?'Edytuj zlecenie':'Dodaj zlecenie'}</h3>
${ordIn(j)}
<label>Gdzie (miejscowość lub pełny adres)</label>
<input id=where type=search autocomplete=off placeholder="np. Świecie lub Świecie, Wojska Polskiego 12" value="${esc(initWhere)}">
<div id=geostat></div>
<label>Co do zrobienia</label><textarea id=what class=rosnie rows=1>${esc(j.what)}</textarea>
<label>Kwota netto za całe zlecenie (zł)</label><input id=price type=number step=.01 placeholder="np. 450" value="${j.price||''}">
<label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:4px 0 6px"><input id=trav_paid type=checkbox ${isTravPaid?'checked':''} style="width:18px;height:18px;margin:0"><b style="font-size:14px">Klient płaci za dojazd</b></label>
<div id=trav_wrap style="${isTravPaid?'':'display:none'}"><label>Dojazd płatny – kwota zł (opcjonalnie)</label><input id=trav type=number step=.01 placeholder="np. 80" value="${j.trav||''}"></div>
<label>Czas pracy (np. 1:30, 90 min, 1,5)</label><input id=h type=search value="${fhi(j.h||1)}">
<label>Termin (puste = do umówienia)</label><input id=date type=date value="${j.date||''}">
<label>Zrobić do (nieobowiązkowe, termin od zleceniodawcy)</label><input id=zd type=date value="${j.zd||''}">
<label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:2px 0 8px"><input id=sob type=checkbox ${j.sob?'checked':''} style="width:18px;height:18px;margin:0"><b style="font-size:14px">Tylko soboty</b> <small>(podpowiadaj same soboty)</small></label>
<label>Godzina rozpoczęcia (puste = podpowiem)</label><input id=start type=time value="${j.start||''}">
${j.id?`<div id=end_wrap style="${j.status==='Wykonane'?'':'display:none'}"><label>Godzina zakończenia</label><input id=end type=time value="${j.end||''}"></div>`:''}
<label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:2px 0 8px"><input id=fix type=checkbox ${j.start&&j.fix!==false&&!dpNa?'checked':''} style="width:18px;height:18px;margin:0"><b style="font-size:14px">🔒 Godzina umówiona – nie ruszać</b></label>
<div id=dp_wrap style="${j.status==='Wykonane'?'display:none':''}">${poleDp(dpNa)}</div>
<div class=row><button id=sug>💡 Podpowiedz termin</button><span id=mk></span></div>
<div id=sres></div>
<label>Osoba kontaktowa 1 (np. zlecający / szef)</label><input id=person type=search value="${esc(j.person)}">
<label>Telefon 1</label><input id=phone type=search inputmode=tel value="${esc(j.phone)}">
<details><summary>Więcej szczegółów (cennik, magazyn, notatka, drugi kontakt)</summary>
<label for=usl>Usługa z cennika (opcjonalnie)</label><select id=usl></select><div id=usl_info></div>
<label for=dsel>Urządzenie z magazynu (opcjonalnie)</label><select id=dsel></select><input id=dev type=search placeholder="Wpisz nazwę urządzenia" value="${esc(j.dev)}" style="display:none">
<label>Liczba urządzeń do zdjęcia z magazynu (szt.)</label><input id=qty type=number value="${j.qty||1}">
<label>Notatka</label><textarea id=note rows=2>${esc(j.note)}</textarea>
<label>Klient dostępny od (opcjonalnie)</label><input id=wf type=time value="${j.wf||''}">
<label>Klient dostępny do</label><input id=wt type=time value="${j.wt||''}">
<label>Osoba kontaktowa 2 (np. kierowca / montaż na miejscu)</label><input id=person2 type=search value="${esc(j.person2)}">
<label>Telefon 2</label><input id=phone2 type=search inputmode=tel value="${esc(j.phone2)}">
${j.id?`<label>Status</label><select id=st>${opcjeSt(doPotw(j)?DP:j.status)}</select>`:''}
</details>
<div class=row><button id=x>Anuluj</button>${j.id?'<button class=d id=del>Usuń</button>':'<button id=ok2>Zapisz i dodaj następne</button>'}<button class=p id=ok>Zapisz</button></div>`);

 // Listy w „Więcej szczegółów”: usługi z cennika i urządzenia z magazynu wybranego kontrahenta
 const uSel=o.querySelector('#usl'),dSel=o.querySelector('#dsel'),dInp=o.querySelector('#dev'),uInfo=o.querySelector('#usl_info');
 let wpisane=false,listyDla=null; // wpisane: nazwa urządzenia wpisana z ręki
 const opcja=(w,n,s)=>`<option value="${esc(w)}"${s?' selected':''}>${esc(n)}</option>`;
 const listy=()=>{
  const ord=v(o,'ord'),pierwszy=listyDla===null;if(ord===listyDla)return;listyDla=ord;
  const od=S.ords.find(x=>x.n===ord)||{},us=(od.prices||[]).map(p=>p.n),st=od.stock||{};
  const u=pierwszy?j.usl||'':us.includes(uSel.value)?uSel.value:'';
  uSel.innerHTML=opcja('',us.length?'– bez usługi –':'– brak usług w cenniku –',!u)+us.map(n=>{const c=pr(ord,n);return opcja(n,n+(c.p?' · '+c.p+' zł':'')+(c.h?' · '+fhi(c.h):''),n===u)}).join('')+(u&&!us.includes(u)?opcja(u,u,true):'');
  uSel.value=u;uInfo.innerHTML='';
  if(!pierwszy&&!wpisane&&!(dInp.value in st))dInp.value='';
  const d=dInp.value.trim();
  dSel.innerHTML=opcja('','– bez urządzenia –',!d)+Object.entries(st).map(([k,n])=>opcja(k,k+' (na stanie: '+n+')',k===d)).join('')+(d&&!(d in st)?opcja(d,d,true):'')+opcja('__inne','＋ Inne, wpiszę nazwę…');
  dSel.value=d;dInp.style.display='none';
 };
 dSel.onchange=()=>{wpisane=dSel.value==='__inne';dInp.style.display=wpisane?'block':'none';dInp.value=wpisane?'':dSel.value;if(wpisane)dInp.focus()};
 // Usługa wstawia kwotę i czas tylko przy pustej kwocie. Wpisanej z ręki sama nie rusza
 const wstawUsl=c=>{if(c.p)o.querySelector('#price').value=c.p;if(c.h)o.querySelector('#h').value=fhi(c.h);uInfo.innerHTML='';syncEnd();mark()};
 uSel.onchange=()=>{
  uInfo.innerHTML='';const c=uSel.value&&pr(v(o,'ord'),uSel.value);if(!c||!c.p&&!c.h)return;
  if(!+v(o,'price'))return wstawUsl(c);
  if((!c.p||+v(o,'price')===c.p)&&(!c.h||ph(v(o,'h'))===c.h))return;
  uInfo.innerHTML=`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 10px"><small>Z cennika: <b>${[c.p&&c.p+' zł',c.h&&'czas '+fhi(c.h)].filter(Boolean).join(', ')}</b>. Twoja kwota zostaje.</small><button type=button id=usl_w>Wstaw</button></div>`;
  o.querySelector('#usl_w').onclick=()=>wstawUsl(c);
 };
 listy();

 // propozycje są ważne tylko dla danych, z których je policzono (tak samo jak w „Znajdź termin”)
 const sob=()=>o.querySelector('#sob').checked;
 let szukNr=0,kluczListy='';
 const klucz=()=>JSON.stringify([v(o,'ord'),v(o,'where'),curGeo.city,curGeo.lat,ph(v(o,'h')),+v(o,'price')||0,o.querySelector('#trav_paid').checked&&+v(o,'trav')||0,o.querySelector('#trav_paid').checked,v(o,'wf'),v(o,'wt'),v(o,'date'),v(o,'zd'),sob()]);
 const sprawdzListe=()=>{if(!kluczListy||kluczListy===klucz())return true;kluczListy='';szukNr++;o.querySelector('#sres').innerHTML='<p>Zmieniłeś dane, szukaj jeszcze raz.</p>';return false};
 ['where','h','price','trav','date','zd','wf','wt'].forEach(id=>o.querySelector('#'+id).addEventListener('input',sprawdzListe));
 ['wf','wt','trav_paid','sob'].forEach(id=>o.querySelector('#'+id).addEventListener('change',sprawdzListe));

 const pokazTrav=()=>{o.querySelector('#trav_wrap').style.display=o.querySelector('#trav_paid').checked?'':'none'};
 o.querySelector('#trav_paid').addEventListener('change',pokazTrav);
 bindOrd(o,()=>{listy();if(isSolid(v(o,'ord'))&&!j.id)o.querySelector('#trav_paid').checked=false;pokazTrav();mark()});

 attachGeoBox(o.querySelector('#where'),o.querySelector('#geostat'),geo=>{curGeo=geo;curGeo.city=normCity(curGeo.city);mark();pewne()},initWhere,()=>{
  curGeo={city:'',addr:'',postal:'',lat:null,lng:null,formatted:''};
  mark();
 });

 kodZInnego(o.querySelector('#where'),j);
 const adres=()=>zPola(o.querySelector('#where'),curGeo),getP=()=>mj(adres());
 // dociąga z Google punkt adresu i dokładne czasy na wybrany dzień
 const pewne=async()=>{const d=v(o,'date'),x=adres();if(!d||!x.city)return;await znajdzPunkt(x);await ensureDayPairs(d,mj(x));mark()};
 const mark=()=>{sprawdzListe();const d=v(o,'date'),c=getP(),h=ph(v(o,'h'))||1,pc=+v(o,'price')||0,m=o.querySelector('#mk');if(!d||!c){m.textContent='';return}
 const cf=conflict(d,c,h,j.id,pc,v(o,'start'),{f:v(o,'wf'),t:v(o,'wt')});if(cf){m.innerHTML='<b style="color:var(--r)">● '+esc(cf)+'</b>';return}
 const sl=slot(d,c,h,j.id,pc,{f:v(o,'wf'),t:v(o,'wt')},true),tp=o.querySelector('#trav_paid')?o.querySelector('#trav_paid').checked:(j.trav>0||j.travPaid),l=cands(c,h,j.id,'',pc,{f:v(o,'wf'),t:v(o,'wt')},tp,v(o,'ord')),mi=l.find(x=>x.s===d);
    // przy wpisanej godzinie powrót liczymy od niej
   const own=v(o,'start'),sh=getShift(d),std=sh==='morn'?etMornDep()+4.5:sh==='sat_morn'?etSatDep()+4.5:sh==='aft'?etAftArr():dt(d).getDay()===6?14:16;
   const dl=own?tm(own)+h+.25+bb(c,d)>std+1e-9:!!(sl&&sl.long),back=own?powrotDnia(d,j.id,c,tm(own)+h+.25):(sl?sl.backHome:0);
   if(v(o,'zd')&&d>v(o,'zd')){m.innerHTML='<b style="color:var(--r)">● po terminie „Zrobić do” ('+lab(v(o,'zd'))+')</b>'}
   else if(dl){m.innerHTML='<b style="color:var(--y)">● dłuższy dzień (powrót ok. '+hm(back)+')</b>'}
 else if(mi&&mi.sameCity){m.innerHTML='<b style="color:var(--g)">● super termin (to samo miasto)</b>'}
 else if(mi&&mi.isLoop){m.innerHTML='<b style="color:var(--g)">● korzystna pętla</b>'}
 else{m.innerHTML='<b style="color:var(--a)">● termin wolny</b>'}};
 ['date','zd','start','where','h','price'].forEach(id=>o.querySelector('#'+id).addEventListener('change',mark));mark();
 ['date','where'].forEach(id=>o.querySelector('#'+id).addEventListener('change',pewne));
 // Godzina wpisana z ręki to godzina umówiona. Podpowiedziana przez program: ptaszek zostaje pusty
 const ptaszekF=o.querySelector('#fix');
 // Przy „Do potwierdzenia” wpisana godzina niczego nie potwierdza: robi to dopiero klient
 const dpF=o.querySelector('#dp'),stF=o.querySelector('#st');
 o.querySelector('#start').addEventListener('input',()=>{if(!dpF.checked)ptaszekF.checked=!!v(o,'start')});
 // oba ptaszki i status mówią zawsze to samo
 const dpNaSt=()=>{if(stF)stF.value=dpF.checked?DP:stF.value===DP?'Zaplanowane':stF.value};
 dpF.addEventListener('change',()=>{if(dpF.checked)ptaszekF.checked=false;dpNaSt();syncEnd()});
 ptaszekF.addEventListener('change',()=>{if(ptaszekF.checked&&dpF.checked){dpF.checked=false;dpNaSt()}});
 if(stF)stF.addEventListener('change',()=>{dpF.checked=stF.value===DP;if(dpF.checked)ptaszekF.checked=false;o.querySelector('#dp_wrap').style.display=stF.value==='Wykonane'?'none':''});
 // Inny dzień umówionego zlecenia: klient musi potwierdzić od nowa. Powrót do dawnej daty przywraca ptaszki
 const fix0=ptaszekF.checked,st0=stF?stF.value:'';let inny=false;
 const poDacie=()=>{
  if(!j.id||!j.date||doPotw(j)||!['Zaplanowane','Anulowane przez zleceniodawcę'].includes(j.status)||stF.value==='Wykonane')return;
  const d=v(o,'date');
  if(d&&d!==j.date){if(!inny){inny=true;dpF.checked=true;ptaszekF.checked=false;stF.value=DP}}
  else if(d&&inny){inny=false;dpF.checked=false;ptaszekF.checked=fix0;stF.value=st0}
 };
 o.querySelector('#date').addEventListener('change',poDacie);
 // wykonane: po zmianie startu lub czasu pracy koniec przesuwa się sam
 let byl={start:j.start||'',h:+j.h||1};
 const syncEnd=()=>{
  const e=o.querySelector('#end'),st=o.querySelector('#st');if(!e||!st)return;
  const wyk=st.value==='Wykonane',start=v(o,'start'),h=ph(v(o,'h'))||byl.h;
  o.querySelector('#end_wrap').style.display=wyk?'':'none';
  if(wyk&&start){
   if(!e.value){if(j.status!=='Wykonane'||start!==byl.start||h!==byl.h)e.value=koniecOd(tm(start)+h)}
   else if(h!==byl.h||!byl.start)e.value=koniecOd(tm(start)+h);
   else if(start!==byl.start)e.value=koniecOd(tm(e.value)+tm(start)-tm(byl.start));
  }
  byl={start,h};
 };
 ['start','h','st'].forEach(id=>o.querySelector('#'+id)?.addEventListener('change',syncEnd));
 
 o.querySelector('#sug').onclick=async()=>{
  const x=adres(),workH=ph(v(o,'h')),pc=+v(o,'price')||0,tp=o.querySelector('#trav_paid').checked,ord=v(o,'ord');
  if(!x.city)return toast('Wpisz miejscowość lub adres');
  if(!workH)return toast('Wpisz poprawny czas pracy (np. 1:30, 45 min, 1.5)');
  const r=o.querySelector('#sres');r.innerHTML='<small>Liczenie propozycji…</small>';
  const moje=++szukNr;kluczListy=klucz();
  await znajdzPunkt(x);
  const c=mj(x),l=await candsPewne(c,workH,j.id,v(o,'date'),pc,{f:v(o,'wf'),t:v(o,'wt')},tp,ord,sob());
  if(!sprawdzListe()||moje!==szukNr)return;
  r.innerHTML=czekaObok(c,j.id)+(l.length?propHtml(l,c,'Wybierz',v(o,'zd'),pc+(tp?+v(o,'trav')||0:0)):'<p>Brak wolnych '+(sob()?'sobót':'terminów')+' w najbliższych 5 tygodniach.</p>');
  r.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{if(!sprawdzListe())return;kluczListy='';const g=b.closest('.pc').querySelector('input').value,ta=j.start&&j.fix!==false&&j.date===b.dataset.s&&j.start===g;o.querySelector('#date').value=b.dataset.s;o.querySelector('#start').value=g;poDacie();if(!dpF.checked)ptaszekF.checked=!!g&&(ta||g!==l.find(x=>x.s===b.dataset.s).start);r.innerHTML='';syncEnd();mark()})};
 if(j.id)o.querySelector('#del').onclick=async()=>{if(await askC('Usunąć to zlecenie na stałe?\n\n'+opisZl(j),'Tak, usuń')){const oldD=j.date;stk(j,{});S.jobs=S.jobs.filter(x=>x.id!==j.id);save();o.close();render();if(wGrafiku(j))await checkDayRecalc(oldD)}};
 
 let savingNow=false;
 const sv=async(again)=>{
  if(savingNow)return;savingNow=true;
  const okBtn=o.querySelector('#ok'),ok2Btn=o.querySelector('#ok2');
  if(okBtn)okBtn.disabled=true;if(ok2Btn)ok2Btn.disabled=false;
  const unlock=()=>{savingNow=false;if(okBtn)okBtn.disabled=false;if(ok2Btn)ok2Btn.disabled=false};

  const gdzie=adres(),finalCity=gdzie.city,finalAddr=gdzie.addr;
  if(!v(o,'ord')||!finalCity){toast('Wpisz zleceniodawcę i miejscowość/adres');unlock();return}
  const workH=ph(v(o,'h'));
  if(!workH){toast('Wpisz poprawny czas pracy (np. 1:30, 45 min, 1.5)');unlock();return}
  if(j.id&&v(o,'st')==='Wykonane'&&!v(o,'date')){toast('Wykonane zlecenie musi mieć datę. Wpisz ją w polu „Termin”.');unlock();return}
  syncEnd();

  const travPaid=o.querySelector('#trav_paid').checked;
  const n={...j,ord:ordName(v(o,'ord')),city:finalCity,addr:finalAddr||'',postal:curGeo.postal||kodWpisany(o.querySelector('#where'),finalAddr),lat:curGeo.lat??null,lng:curGeo.lng??null,formatted:curGeo.formatted||'',what:v(o,'what'),h:workH,price:+v(o,'price')||0,travPaid,trav:travPaid?+v(o,'trav')||0:0,dev:v(o,'dev'),usl:uSel.value,start:v(o,'start'),sob:sob(),fix:o.querySelector('#fix').checked,qty:+v(o,'qty')||1,date:v(o,'date'),zd:v(o,'zd'),note:v(o,'note'),person:v(o,'person'),phone:v(o,'phone'),person2:v(o,'person2'),phone2:v(o,'phone2'),wf:v(o,'wf'),wt:v(o,'wt')};
  if(dpF.checked){n.dp=true;n.fix=false}else delete n.dp;
  
  // Automatyczne ustawienie statusu na Zaplanowane po dodaniu daty (również przy przywracaniu z Anulowanych)
  const stEl=j.id?o.querySelector('#st'):null;
  let curSt=stEl?stEl.value:(n.date?'Zaplanowane':'Do umówienia');
  if(curSt===DP)curSt='Zaplanowane';
  const wasCanc=!!(j.status&&j.status[0]==='A');
  const dateChangedFromCanc=wasCanc&&n.date&&n.date!==(j.date||'');
  if(n.date&&curSt==='Do umówienia'){
   if(j.id&&j.status!=='Do umówienia'){n.date='';n.start='';n.created=iso(new Date())}
   else curSt='Zaplanowane';
  }
  if(wasCanc&&n.date&&(!stEl||dateChangedFromCanc))curSt='Zaplanowane';
  if(!n.date&&curSt==='Zaplanowane')curSt='Do umówienia';
  n.status=curSt;
  if(n.status==='Do umówienia'){if(j.dp)delete n.fix;if(j.id&&j.status!==n.status)n.created=iso(new Date())}else delete n.np;
  if(n.status!=='Zaplanowane')delete n.dp;
  if(n.status==='Wykonane'){if(v(o,'end'))n.end=v(o,'end');else delete n.end}else delete n.end;

  await znajdzPunkt(n);
  if(n.date){await ensureDayPairs(n.date, mj(n))}

  if(n.date&&n.status==='Zaplanowane'){
   const cf=conflict(n.date,mj(n),n.h,n.id,n.price,n.start,{f:n.wf,t:n.wt});
   const isSchedulingNew=!j.id||!j.date||j.city!==n.city||wasCanc;
   if(!cf&&isSchedulingNew){
    const l=cands(mj(n),n.h,n.id,'',n.price,{f:n.wf,t:n.wt},n.travPaid,n.ord,n.sob),b=l[0];
    if(b&&b.s!==n.date&&b.sameCity&&await askC('W dniu '+lab(b.s)+' jesteś już w '+n.city+'!\nCzy wolisz zapisać ten termin?','Tak, zmień na '+lab(b.s),'Zostaw mój termin')){n.date=b.s;n.start=b.start;n.fix=false}
   }
   if(!n.start)n.start=startOf(n.date,n.id,mj(n),n.h,n.price,{f:n.wf,t:n.wt})
  }
  
  if((!j.id||j.date!==n.date||j.start!==n.start||j.h!==n.h||mj(j)!==mj(n)||wasCanc)&&!await planForSave(n)){unlock();return}

  const oldDate=j.date,bylWGrafiku=wGrafiku(j);
  addOrd(n.ord);addCity(n.city);stk(j.id?j:null,n);
  if(n.id)S.jobs=S.jobs.map(x=>x.id===n.id?n:x);else{n.id='j'+Date.now();n.created=iso(new Date());S.jobs.push(n)}
  save();o.close();render();
  if(bylWGrafiku&&(oldDate!==n.date||!wGrafiku(n)))await checkDayRecalc(oldDate);
  if(again){jobForm({ord:n.ord});toast('Zapisano – dodaj następne')}};
 
 o.querySelector('#ok').onclick=()=>sv();if(o.querySelector('#ok2'))o.querySelector('#ok2').onclick=()=>sv(true);
}

function findForm(j){j=j||{};let w2pref=(j.wf||j.wt)?'own':null,wantTimer=null,wantNr=0,zapisuje=false;
 let curGeo={city:normCity(j.city||''),addr:j.addr||'',postal:j.postal||'',lat:j.lat??null,lng:j.lng??null,formatted:j.formatted||''};
 const initWhere=j.formatted||(j.city?(j.city+(j.addr?', '+j.addr:'')):'');
 const isTravPaid=(j.trav>0||j.travPaid)&&(!!j.id||!isSolid(j.ord));
 // anulowane ze starą datą otwiera się z dzisiejszą i bez godziny
 const dzis=iso(new Date()),stare=!!(j.status&&j.status[0]==='A'&&j.date&&j.date<dzis);
 const initDate=stare?dzis:j.date||dzis;
 const initTime=stare?'':j.start||'';
 const godzKl=[j.wf&&(j.wt?j.wf:'od '+j.wf),j.wt&&(j.wf?j.wt:'do '+j.wt)].filter(Boolean).join('–');
 const o=modal(`<h3>📞 Znajdź termin</h3>${ordIn(j)}
<label>Gdzie (miejscowość lub pełny adres)</label>
<input id=where type=search autocomplete=off placeholder="np. Świecie lub Świecie, Wojska Polskiego 12" value="${esc(initWhere)}">
<div id=geostat></div>
<label>Co do zrobienia</label><textarea id=what class=rosnie rows=1>${esc(j.what||'')}</textarea>
<label>Kwota netto za całe zlecenie (zł)</label><input id=price type=number step=.01 placeholder="np. 450" value="${j.price||''}">
<label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:6px 0 6px"><input id=trav_paid type=checkbox ${isTravPaid?'checked':''} style="width:18px;height:18px;margin:0"><b style="font-size:14px">Klient płaci za dojazd</b> <small style="color:var(--m)">(odznacz, jeśli dojazd na Twój koszt)</small></label>
<div id=trav_wrap style="${isTravPaid?'':'display:none'};margin-bottom:8px">
 <label>Dojazd płatny – kwota zł (opcjonalnie)</label><input id=trav type=number step=.01 placeholder="np. 80" value="${j.trav||''}">
</div>
<label>Czas pracy (np. 1:30, 90 min, 1,5)</label><input id=h type=search value="${fhi(j.h||1)}">
<label>Pora klienta (szybki wybór)</label>
<div class=row style="margin:0 0 10px">
  ${godzKl?`<button type=button id=b_own class=p style="padding:9px 12px;font-size:14px;border:1px solid #475569">🔒 Godziny klienta ${esc(godzKl)}</button>`:''}
  <button type=button id=b_morn style="padding:9px 12px;font-size:14px;border:1px solid #475569">☀️ Rano</button>
  <button type=button id=b_aft style="padding:9px 12px;font-size:14px;border:1px solid #475569">🌙 Po południu</button>
  <button type=button id=b_all${godzKl?'':' class=p'} style="padding:9px 12px;font-size:14px;border:1px solid #475569">📅 Cały dzień</button>
</div>
<label>Klient proponuje datę i godzinę (godzina opcjonalna)</label>
<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px">
  <input id=want type=date style="margin:0;width:auto;min-width:0;flex:1 1 150px" value="${initDate}">
  <input id=want_time type=time style="margin:0;width:auto;min-width:0;flex:1 1 110px" value="${initTime}">
  <button type=button id=b_check style="flex:1 1 auto;white-space:nowrap;padding:10px 12px">🔍 Sprawdź</button>
</div>
<label>Zrobić do (nieobowiązkowe, termin od zleceniodawcy)</label><input id=zd type=date value="${j.zd||''}">
<label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:2px 0 8px"><input id=sob type=checkbox ${j.sob?'checked':''} style="width:18px;height:18px;margin:0"><b style="font-size:14px">Tylko soboty</b> <small>(podpowiadaj same soboty)</small></label>
<label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:2px 0 8px"><input id=fix type=checkbox style="width:18px;height:18px;margin:0"><b style="font-size:14px">🔒 Godzina umówiona – nie ruszać</b></label>
${poleDp(true)}
<div id=want_res></div>
<div class=row style="margin-top:10px"><button id=x>Zamknij</button><button class=p id=go>Szukaj innych propozycji (pętli)</button></div><div id=res></div>`);
 
 const getOrd=()=>ordName(((o.querySelector('#ord')&&o.querySelector('#ord').value.trim())||(o.querySelector('#osel')&&o.querySelector('#osel').value.trim())||'').replace('__new',''));
 const syncTravWrap=()=>{
  const chk=o.querySelector('#trav_paid'),wrap=o.querySelector('#trav_wrap');
  if(chk&&wrap)wrap.style.display=chk.checked?'':'none';
 };
 bindOrd(o,()=>{if(isSolid(getOrd())&&!j.id)o.querySelector('#trav_paid').checked=false;syncTravWrap();checkWant()});
 attachGeoBox(o.querySelector('#where'),o.querySelector('#geostat'),geo=>{curGeo=geo;curGeo.city=normCity(curGeo.city);checkWant()},initWhere,()=>{
  curGeo={city:'',addr:'',postal:'',lat:null,lng:null,formatted:''};
  checkWant(true);
 });
 
 kodZInnego(o.querySelector('#where'),j);
 const bm=o.querySelector('#b_morn'),ba=o.querySelector('#b_aft'),ball=o.querySelector('#b_all'),bo=o.querySelector('#b_own');
 const setPref=p=>{
  w2pref=p;
  bm.classList.toggle('p',p==='morn');
  ba.classList.toggle('p',p==='aft');
  ball.classList.toggle('p',p===null);
  if(bo)bo.classList.toggle('p',p==='own');
  checkWant();
 };
 const bazaPref=w2pref;
 bm.onclick=()=>setPref(w2pref==='morn'?bazaPref:'morn');
 ba.onclick=()=>setPref(w2pref==='aft'?bazaPref:'aft');
 if(bo)bo.onclick=()=>setPref('own');
 ball.onclick=()=>setPref(null);

 const adres=()=>zPola(o.querySelector('#where'),curGeo),getC=()=>adres().city;
 const getW2=()=>w2pref==='morn'?{f:'',t:'12:00'}:w2pref==='aft'?{f:'14:00',t:''}:w2pref==='own'?{f:j.wf||'',t:j.wt||''}:{f:'',t:''};
 const getTravVal=tp=>tp?(+v(o,'trav')||0):0;
 // Ptaszek „Godzina umówiona”: zapisuje się zawsze to, co widać. Godzina wpisana z ręki zaznacza go sama.
 // Górny dotyczy karty z datą, każda propozycja na liście ma swój
 const fixEl=o.querySelector('#fix');
 // Przy „Do potwierdzenia” wpisana godzina niczego nie potwierdza. Zaznaczony może być tylko jeden ptaszek z pary
 const dpEl=o.querySelector('#dp');
 const para=(f,d)=>{f.addEventListener('change',()=>{if(f.checked)d.checked=false});d.addEventListener('change',()=>{if(d.checked)f.checked=false})};
 para(fixEl,dpEl);
 o.querySelector('#want_time').addEventListener('input',()=>{if(!dpEl.checked)fixEl.checked=!!v(o,'want_time')});
 const zPtaszkiem=(n,um,dp)=>{n.fix=um&&!dp;if(dp)n.dp=true;else delete n.dp;return n};
 // jeden zapis naraz: drugie szybkie stuknięcie nic nie robi, po zapisie zostaje zamknięte
 const razem=f=>async()=>{if(zapisuje)return;zapisuje=true;let ok=false;try{ok=await f()}finally{if(!ok)zapisuje=false}};
 // propozycje są ważne tylko dla danych, z których je policzono
 const sob=()=>o.querySelector('#sob').checked;
 o.querySelector('#sob').onchange=()=>sprawdzListe();
 let szukNr=0,kluczListy='';
 const klucz=()=>JSON.stringify([getOrd(),v(o,'where'),curGeo.city,curGeo.lat,ph(v(o,'h')),+v(o,'price')||0,o.querySelector('#trav_paid').checked&&+v(o,'trav')||0,o.querySelector('#trav_paid').checked,w2pref,v(o,'want'),v(o,'zd'),sob()]);
 const sprawdzListe=()=>{if(!kluczListy||kluczListy===klucz())return true;kluczListy='';szukNr++;o.querySelector('#res').innerHTML='<p>Zmieniłeś dane, szukaj jeszcze raz.</p>';return false};

 // pisze=true: nazwa jeszcze niedokończona, więc bez pytania Google o czasy
 const checkWant=async pisze=>{
  sprawdzListe();
  const moje=++wantNr;
  const s=v(o,'want');if(!s){o.querySelector('#want_res').innerHTML='';return}
  const city=getC(),ord=getOrd();
  if(!city||!ord){
   o.querySelector('#want_res').innerHTML='<small style="color:var(--m)">Wybierz zleceniodawcę i miejscowość, aby sprawdzić termin na ten dzień.</small>';
   return;
  }
  const gdzie=adres();
  if(pisze!==true){await znajdzPunkt(gdzie);await ensureDayPairs(s, mj(gdzie))}
  if(moje!==wantNr)return;
  const m=mj(gdzie);
  const h=ph(v(o,'h'))||1,pc=+v(o,'price')||0,w2=getW2(),travPaid=o.querySelector('#trav_paid')?o.querySelector('#trav_paid').checked:(j.trav>0||j.travPaid);
  
  const userTime=v(o,'want_time');
  const cf=conflict(s,m,h,j.id,pc,userTime||null,w2);
  const sl=slot(s,m,h,j.id,pc,w2,true);
  const js=jobsOf(s,j.id),bl=S.blocks.filter(b=>s>=b.from&&s<=b.to);
  const sh=getShift(s);
  const dayJobs=js.map(x=>x.start+' '+x.city+' ('+x.ord+')').join(' → ');
  const shTag=sh==='morn'?`<span style="background:var(--a);color:#04121f;padding:2px 6px;border-radius:6px;font-size:11px;font-weight:800">☀️ I ZMIANA (od ${S.etat?.mornDepart||'14:00'})</span>`:sh==='aft'?`<span style="background:var(--p);color:#fff;padding:2px 6px;border-radius:6px;font-size:11px;font-weight:800">🌙 II ZMIANA (do ${S.etat?.targetArrival||'13:45'})</span>`:'';
  const sameCity=js.some(x=>x.city===city);

  const defaultStart=sl?hm(sl.start):(sh==='morn'?(S.etat?.mornDepart||'14:00'):'08:00');
  const proposedStart=userTime||defaultStart;

  const cel=sh==='aft'?'dojazd do pracy':'powrót'; // na II zmianie z ostatniej roboty jedziesz do zakładu
  let statusBadge='';
  if(cf){
   statusBadge=`<b style="color:var(--r)">⚠️ Kolizja: ${esc(cf)}</b>`;
  }else if(userTime){
   statusBadge=`<b style="color:var(--g)">✔ Godzina ${userTime} dostępna! (${cel} ok. ${hm(powrotDnia(s,j.id,m,tm(userTime)+h+.25))})</b>`;
  }else if(sameCity){
   statusBadge=`<b style="color:var(--g)">★ Już masz zlecenia w tym mieście!</b>`;
  }else if(sl&&sl.long){
   statusBadge=`<b style="color:var(--y)">⚡ Czas na styk – powrót ok. ${hm(sl.backHome)}</b>`;
  }else{
   statusBadge=`<b style="color:var(--g)">✔ Dzień wolny / dostępny ${sl?'('+cel+' ok. '+hm(sl.backHome)+')':''}</b>`;
  }
  
  let html=`<div class="card" style="border-left:8px solid ${cf?'var(--r)':userTime||sameCity||(sl&&!sl.long)?'var(--g)':'var(--y)'};margin:8px 0;background:#0b1220">
   <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px">
    <b>${lab(s)}</b> ${shTag}
    <div>Start: <input id=w_start type=time value="${proposedStart}" style="width:auto;display:inline-block;margin:0;padding:5px 8px"></div>
   </div>
   <small style="display:block;margin-top:4px">${statusBadge}</small>
   ${v(o,'zd')&&s>v(o,'zd')?'<small style="color:var(--r);font-weight:700;display:block">⚠️ po terminie „Zrobić do” ('+lab(v(o,'zd'))+')</small>':''}
   <small style="color:var(--m);display:block;margin-top:2px">📋 W tym dniu: ${dayJobs||(bl.length?'blokada czasu':'dzień wolny')}</small>
   ${kwotaDnia(dayRev(s,j.id),pc+getTravVal(travPaid))}
   <div class=row style="margin-top:8px"><button class=p id=w_save style="width:100%;font-size:15px;padding:12px">✔ Zapisz ten termin w grafiku</button></div>
  </div>`;
  const wr=o.querySelector('#want_res');
  // ta sama karta zostaje na miejscu, inaczej stuknięcie w „Zapisz” trafia w próżnię
  if(wr._karta!==html||!wr.querySelector('#w_save')){wr.innerHTML=html;wr._karta=html}
  wr.querySelector('#w_start').oninput=e=>{o.querySelector('#want_time').value=e.target.value;if(!dpEl.checked)fixEl.checked=!!e.target.value}; // to ta sama godzina co w polu wyżej
  wr.querySelector('#w_save').onclick=razem(async()=>{
   // karta mogła zostać narysowana przed ostatnią zmianą, więc dane bierzemy prosto z pól
   if(v(o,'want')!==s||getC()!==city||getOrd()!==ord){toast('Dane się zmieniły. Sprawdź termin i zapisz jeszcze raz.');await checkWant();return}
   const pc=+v(o,'price')||0,w2=getW2(),travPaid=o.querySelector('#trav_paid').checked;
   let st=wr.querySelector('#w_start').value;
   if(!ord||!city)return toast('Wpisz zleceniodawcę i miejscowość/adres');
   const workH=ph(v(o,'h'));
   if(!workH)return toast('Wpisz poprawny czas pracy (np. 1:30, 45 min, 1.5)');
   if(s<iso(new Date())&&!await askC('Popraw datę, wpisana jest wstecz: '+fmtDatePl(s)+'.\nZapisać mimo to?','Zapisz mimo to','Popraw datę'))return;
   if(!st)st=startOf(s,j.id,m,workH,pc,w2)||'08:00';
   const addr=adres().addr;
   const n={...j,ord,city,addr:addr||'',postal:curGeo.postal||kodWpisany(o.querySelector('#where'),addr),lat:curGeo.lat??null,lng:curGeo.lng??null,formatted:curGeo.formatted||'',what:v(o,'what'),h:workH,price:pc,travPaid,trav:getTravVal(travPaid),date:s,start:st,sob:sob(),status:'Zaplanowane',wf:w2.f,wt:w2.t,zd:v(o,'zd')};delete n.np;zPtaszkiem(n,fixEl.checked,dpEl.checked);
   await znajdzPunkt(n);await ensureDayPairs(n.date, mj(n));
   if(!await planForSave(n))return;
   const oldDate=j.date,bylWGrafiku=wGrafiku(j);
   addOrd(ord);addCity(city);
   if(n.id)S.jobs=S.jobs.map(x=>x.id===n.id?n:x);else{n.id='j'+Date.now();n.created=iso(new Date());S.jobs.push(n)}
   save();o.close();render();toast('Zapisano w grafiku: '+lab(n.date)+' '+n.start);
   if(bylWGrafiku&&oldDate!==n.date)await checkDayRecalc(oldDate);
   return true;
  });
 };

 const debouncedCheckWant=()=>{clearTimeout(wantTimer);wantTimer=setTimeout(checkWant,300)};
 o.querySelector('#b_check').onclick=checkWant;
 o.querySelector('#want').addEventListener('input',debouncedCheckWant);
 o.querySelector('#want').addEventListener('change',checkWant);
 o.querySelector('#want_time').addEventListener('input',debouncedCheckWant);
 o.querySelector('#want_time').addEventListener('change',checkWant);
 o.querySelector('#where').addEventListener('change',checkWant);
 o.querySelector('#h').addEventListener('change',checkWant);
 o.querySelector('#price').addEventListener('change',checkWant);
 ['zd','trav'].forEach(id=>o.querySelector('#'+id).addEventListener('change',checkWant));
 ['h','price','trav','want'].forEach(id=>o.querySelector('#'+id).addEventListener('input',sprawdzListe));
 o.querySelector('#trav_paid').onchange=()=>{syncTravWrap();checkWant()};
 syncTravWrap();
 checkWant();

 o.querySelector('#go').onclick=async()=>{
  const ord=getOrd(),gdzie=adres(),city=gdzie.city,addr=gdzie.addr;
  if(!ord||!city)return toast('Wpisz zleceniodawcę i miejscowość/adres');
  const h=ph(v(o,'h'));
  if(!h)return toast('Wpisz poprawny czas pracy (np. 1:30, 45 min, 1.5)');
  const w2=getW2();
  const travPaid=o.querySelector('#trav_paid').checked;
  const pc=+v(o,'price')||0,root=o.querySelector('#res');root.innerHTML='<small>Szukam najlepszych terminów…</small>';
  const moje=++szukNr;kluczListy=klucz();
  await znajdzPunkt(gdzie);
  const m=mj(gdzie),l=await candsPewne(m,h,j.id,v(o,'want'),pc,w2,travPaid,ord,sob());
  if(!sprawdzListe()||moje!==szukNr)return;
  root.innerHTML=czekaObok(m,j.id)+(l.length?'<small>Od razu zaznaczone jest „Do potwierdzenia”. Klient już się zgodził? Zaznacz przy tym dniu „Godzina umówiona”.</small>'+propHtml(l,city,'Zapisz w grafiku',v(o,'zd'),pc+getTravVal(travPaid),dpEl.checked?'dp':true)+'<small>Zielony: to samo miasto / dobra pętla · Żółty: czas na styk / dłuższy dzień · Szary: wolny dzień. Godzinę możesz zmienić.</small>':'<p>Brak wolnych '+(sob()?'sobót':'terminów')+' w najbliższych 5 tygodniach.</p>');
  root.querySelectorAll('.pc').forEach(k=>{const g=k.querySelector('input'),f=k.querySelector('[data-um]'),d=k.querySelector('[data-dpp]');para(f,d);g.oninput=()=>{if(!d.checked)f.checked=!!g.value}});
  root.querySelectorAll('[data-s]').forEach(b=>b.onclick=razem(async()=>{
   if(!sprawdzListe())return;
   const c=l.find(x=>x.s===b.dataset.s),st=b.closest('.pc').querySelector('input').value||c.start;
   const n={...j,ord,city,addr:addr||'',postal:curGeo.postal||kodWpisany(o.querySelector('#where'),addr),lat:curGeo.lat??null,lng:curGeo.lng??null,formatted:curGeo.formatted||'',what:v(o,'what'),h,price:pc,travPaid,trav:getTravVal(travPaid),date:c.s,start:st,sob:sob(),status:'Zaplanowane',wf:w2.f,wt:w2.t,zd:v(o,'zd')};delete n.np;zPtaszkiem(n,b.closest('.pc').querySelector('[data-um]').checked,b.closest('.pc').querySelector('[data-dpp]').checked);
   await znajdzPunkt(n);await ensureDayPairs(n.date, mj(n));
   if(!await planForSave(n))return;
   const oldDate=j.date,bylWGrafiku=wGrafiku(j);
   addOrd(ord);addCity(city);
   if(n.id)S.jobs=S.jobs.map(x=>x.id===n.id?n:x);else{n.id='j'+Date.now();n.created=iso(new Date());S.jobs.push(n)}
   save();o.close();render();toast('Zapisano: '+lab(n.date)+' '+n.start);
   if(bylWGrafiku&&oldDate!==n.date)await checkDayRecalc(oldDate);
   return true;
  }));
 };
}

function ekranStart(t,w,old){let h='';
 h=`<div class=big><button class=p data-a=find>📞 Znajdź termin</button><button data-a=add>➕ Dodaj zlecenie</button></div><div id=dopr>${ramki('home')}</div>${bubbles(t)}${old.length?`<h3 style="color:var(--y)">⏳ Zrobione? Kliknij (${old.length})</h3><small>Minęła data – zatwierdź jako wykonane albo cofnij do umówienia.</small>${old.map(card).join('')}`:''}<div class=cols><div>${day(t,'Dziś')}${day(add(t,1),'Jutro')}</div><div class=lap><h3>Ten tydzień</h3>${wsum(mon(t))}<h3>Do umówienia (${w.length})</h3>${w.map(card).join('')||'<small>brak</small>'}<p><small>Skróty: N – nowe zlecenie, F – znajdź termin, ◀ ▶ – tydzień w kalendarzu, Esc – zamknij okno</small></p></div></div>`;
 return h;
}

AKCJE.add=async({b,a,i,j})=>{jobForm();};

AKCJE.find=async({b,a,i,j})=>{findForm();};

AKCJE.edit=async({b,a,i,j})=>{jobForm(j);};

AKCJE.meet=async({b,a,i,j})=>{findForm(j);};

AKCJE.addd=async({b,a,i,j})=>{jobForm({date:i});};