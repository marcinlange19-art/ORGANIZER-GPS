async function gcall(b){const c=S.cfg;if(!c.url||!c.token)throw new Error('uzupełnij adres i token w Ustawieniach');const r=await fetch(c.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({token:c.token,...b})}),d=await r.json();if(!d.ok)throw new Error(d.error||'błąd');return d}

// K2: Obsługa błędów sieci bez trwałego cementowania 45 min jako faktu
async function gFetchPair(a,b){
 if(!S.cfg.url||!S.cfg.token||!a||!b||a===b)return null;
 const k=a+'>'+b;if(isRealPair(a,b))return S.pairs[k].min;
 try{
  const d=await gcall({action:'matrix',origins:[a],destinations:[b]}),it=d.items&&d.items[0];
  if(it&&it.status==='OK'){S.pairs[k]={min:+it.min,km:+it.km};if(a===S.base)S.cities[b]=+it.min;save(false);return +it.min}
 }catch(_){}
 S.pairs[k]={min:BASE,km:0,err:true};return null;
}

async function warmPairs(city,list){
 if(!S.cfg.url||!S.cfg.token)return;
 const U=new Set([S.base,wp(),city]);list.forEach(it=>jobsOf(it.s).forEach(j=>U.add(j.city)));const u=[...U].filter(Boolean),need={};
 u.forEach(a=>u.forEach(b=>{if(a<b&&!isRealPair(a,b))(need[a]=need[a]||[]).push(b)}));
 const keys=Object.keys(need);if(!keys.length)return;
 await Promise.all(keys.map(async a=>{
  try{
   const d=await gcall({action:'matrix',origins:[a],destinations:need[a]});
   d.items.forEach(it=>{const dest=need[a][it.d];if(it.status==='OK'){S.pairs[a+'>'+dest]={min:+it.min,km:+it.km};if(a===S.base)S.cities[dest]=+it.min}else{S.pairs[a+'>'+dest]={min:BASE,km:0,err:true}}});
  }catch(_){need[a].forEach(dest=>{if(!S.pairs[a+'>'+dest])S.pairs[a+'>'+dest]={min:BASE,km:0,err:true}})}
 }));save(false);
}

const WARMING={};
async function ensureDayPairs(s){
 if(!S.cfg.url||!S.cfg.token||!s)return;
 const js=jobsOf(s);
 const cs=[...new Set(js.map(j=>j.city).concat(startLoc(s),endLoc(s),S.base))].filter(Boolean);
 if(cs.length<2)return;
 const need={};
 cs.forEach(a=>cs.forEach(b=>{if(a<b&&!isRealPair(a,b))(need[a]=need[a]||[]).push(b)}));
 const keys=Object.keys(need);if(!keys.length)return;
 let changed=false;
 await Promise.all(keys.map(async a=>{
  try{
   const d=await gcall({action:'matrix',origins:[a],destinations:need[a]});
   if(d.ok&&d.items){
    d.items.forEach(it=>{
     const dest=need[a][it.d];
     if(it.status==='OK'){S.pairs[a+'>'+dest]={min:+it.min,km:+it.km};if(a===S.base)S.cities[dest]=+it.min;changed=true}
     else{S.pairs[a+'>'+dest]={min:BASE,km:0,err:true};changed=true}
    });
   }
  }catch(_){need[a].forEach(dest=>{if(!S.pairs[a+'>'+dest]){S.pairs[a+'>'+dest]={min:BASE,km:0,err:true};changed=true}})}
 }));
 if(changed){save(false);render()}
}

// --- Geokodowanie z pewnym dotykiem i czyszczeniem starych danych przy ręcznej edycji (K1) ---
function attachGeoBox(inp, statusEl, onSelect, initVal, onManualInput){
 let timer=null;const box=document.createElement('div');
 box.style.cssText='background:#0b1220;border:1px solid #475569;border-radius:10px;margin:-6px 0 8px;max-height:240px;overflow:auto;display:none;position:relative;z-index:50';
 inp.insertAdjacentElement('afterend',box);
 const setStat=(txt,ok)=>{if(!statusEl)return;if(!txt){statusEl.innerHTML='';return}statusEl.innerHTML=`<small style="color:${ok?'var(--g)':'var(--m)'};display:block;margin:-4px 0 6px">${esc(txt)}</small>`};
 if(initVal)setStat('✔ '+initVal,true);
 const search=async()=>{
  const raw=inp.value.trim();if(raw.length<2){box.style.display='none';return}
  const q=fold(raw),localCities=[...new Set([...Object.keys(S.cities),...S.jobs.map(j=>j.city)])].filter(Boolean).filter(c=>fold(c).includes(q)).slice(0,3);
  let html=localCities.map(c=>`<div data-t=local data-v="${esc(c)}" style="padding:10px 12px;border-bottom:1px solid #1e293b;cursor:pointer;font-size:14px">🏙️ <b>${esc(c)}</b> <small style="color:var(--m)">(z bazy)</small></div>`).join('');
  if(S.cfg.url&&S.cfg.token&&raw.length>=3){
   setStat('⏳ Szukam w Google…');
   try{
    const d=await gcall({action:'geocode',address:raw});
    setStat('');
    if(d.ok&&d.results&&d.results.length){
     html+=d.results.map((r,idx)=>`<div data-t=geo data-i="${idx}" style="padding:10px 12px;border-bottom:1px solid #1e293b;cursor:pointer;font-size:14px">📍 <b>${esc(r.city||r.formatted)}</b> ${r.postal?`<span style="background:#0284c7;color:#fff;padding:1px 6px;border-radius:5px;font-size:11px;font-weight:700">${esc(r.postal)}</span>`:''} ${r.street?`<br><small style="color:var(--t)">${esc(r.street+(r.number?' '+r.number:''))}</small>`:''}<br><small style="color:var(--m)">${esc(r.formatted)}</small></div>`).join('');
     box._g=d.results;
    }
   }catch(_){setStat('')}
  }
  if(html){box.innerHTML=html;box.style.display='block'}else box.style.display='none';
 };
 inp.addEventListener('input',()=>{
  setStat('');
  if(onManualInput)onManualInput();
  clearTimeout(timer);timer=setTimeout(search,350);
 });
 inp.addEventListener('focus',()=>{if(inp.value.trim().length>=2)search()});
 inp.addEventListener('blur',()=>setTimeout(()=>{box.style.display='none'},350));
 
 const selectItem=e=>{
  const row=e.target.closest('[data-t]');if(!row)return;
  e.preventDefault();
  if(row.dataset.t==='local'){
   const city=normCity(row.dataset.v);inp.value=city;box.style.display='none';setStat('✔ Miasto: '+city,true);
   onSelect({city,addr:'',formatted:city,lat:null,lng:null,postal:''});
  }else if(row.dataset.t==='geo'){
   const r=box._g&&box._g[+row.dataset.i];
   if(r){
    const st=(r.street?(r.street+(r.number?' '+r.number:'')):'').trim();
    const cleanCity=normCity(r.city||r.formatted.split(',')[0].trim());
    const disp=(cleanCity)+(st?', '+st:'');
    inp.value=disp||r.formatted;box.style.display='none';setStat('✔ Google: '+r.formatted,true);
    onSelect({city:cleanCity,addr:st,postal:r.postal||'',lat:r.lat,lng:r.lng,formatted:r.formatted});
   }
  }
  inp.dispatchEvent(new Event('change'));
 };
 box.addEventListener('pointerdown',selectItem);
}

// --- Obsługa okien i gestu Wstecz z buforem bezpieczeństwa i Strażnikiem Dysku (3, 4) ---
let isProgrammaticBack=false;
function askC(msg,yes='Tak',no='Anuluj'){
 return new Promise(r=>{
  const o=document.createElement('div');o.className='ov';o.style.zIndex=40;
  o.innerHTML=`<div class=bx><p style="white-space:pre-line;font-weight:700">${esc(msg)}</p><div class=row>${no?`<button id=n>${esc(no)}</button>`:''}<button class=p id=y>${esc(yes)}</button></div></div>`;
  document.body.appendChild(o);
  let resolved=false;
  const cleanup=val=>{if(resolved)return;resolved=true;o.remove();r(val)};
  o._onPop=()=>cleanup(false);
  const n=o.querySelector('#n');if(n)n.onclick=()=>cleanup(false);
  o.querySelector('#y').onclick=()=>cleanup(true);
 });
}
function modal(html){
 const o=document.createElement('div');o.className='ov';o.innerHTML='<div class=bx>'+html+'</div>';document.body.appendChild(o);
 history.pushState({modal:true},'');
 let closed=false;
 o.close=()=>{
  if(closed)return;closed=true;o.remove();
  if(history.state&&history.state.modal){isProgrammaticBack=true;history.back()}
 };
 const x=o.querySelector('#x');if(x)x.onclick=o.close;return o;
}

// Strażnik Dysku Google przy wyjściu i płynne zamykanie (Zadania 3 i 4)
async function promptExit(){
 if(isExiting)return;
 if(S.cloudDirty&&S.cfg?.url&&S.cfg?.token){
  const res=await new Promise(resolve=>{
   const o=document.createElement('div');o.className='ov';o.style.zIndex=45;
   o.innerHTML=`<div class=bx>
    <p style="font-weight:800;font-size:17px;margin:0 0 8px">☁️ Niezsynchronizowane zmiany</p>
    <p style="font-size:14px;color:var(--m);line-height:1.5;margin:0 0 14px">Wprowadziłeś zmiany w zleceniodawcach, godzinach lub kalendarzu, które nie są jeszcze wysłane na Dysk Google.<br><br>Czy wysłać kopię przed wyjściem?</p>
    <div class=row style="flex-direction:column;gap:8px">
      <button class=p id=c_send style="padding:14px;text-align:center;font-size:15px">☁️ Wyślij na Dysk i wyjdź</button>
      <button id=c_exit style="background:#475569;padding:12px;text-align:center">Wyjdź bez wysyłania</button>
      <button id=c_stay style="background:#1e293b;border:1px solid #475569;padding:12px;text-align:center">Zostań</button>
    </div>
   </div>`;
   document.body.appendChild(o);
   let resolved=false;
   const cleanup=v=>{if(resolved)return;resolved=true;o.remove();resolve(v)};
   o._onPop=()=>cleanup('stay');
   o.querySelector('#c_send').onclick=()=>cleanup('send');
   o.querySelector('#c_exit').onclick=()=>cleanup('exit');
   o.querySelector('#c_stay').onclick=()=>cleanup('stay');
  });

  if(res==='stay'){
   history.pushState({v:'home'},'');
   return;
  }
  if(res==='send'){
   toast('Wysyłanie na Dysk Google…');
   try{
    const d=await gcall({action:'save',baseVersion:S.cloudVer||'0',data:S});
    if(d.ok){S.cloudVer=d.version;S.cloudSyncedAt=new Date().toISOString();S.cloudDirty=false;save(false)}
   }catch(err){toast('Błąd zapisu: '+err.message)}
  }
  doImmediateExit();
 }else{
  const ok=await askC('Czy na pewno chcesz wyjść z aplikacji?','Tak, wyjdź','Zostań');
  if(!ok){
   history.pushState({v:'home'},'');
  }else{
   doImmediateExit();
  }
 }
}

function doImmediateExit(){
 isExiting=true;
 window.close();
 history.back();
 setTimeout(()=>{window.close()},120);
}

window.addEventListener('popstate',async e=>{
 if(isProgrammaticBack){isProgrammaticBack=false;return}
 const ovs=document.querySelectorAll('.ov');
 if(ovs.length>0){
  const topOv=ovs[ovs.length-1];
  if(topOv._onPop){topOv._onPop()}else{topOv.remove()}
  return;
 }
 if(V!=='home'){V='home';history.pushState({v:'home'},'');render();return}
 await promptExit();
});
history.replaceState({v:'home',root:true},'');
history.pushState({v:'home'},'');

const v=(o,id)=>{const el=o.querySelector('#'+id);return el?el.value.trim():''};
const addOrd=n=>{if(n&&!S.ords.some(o=>o.n===n))S.ords.push({n})},addCity=c=>{c=normCity(c);if(c&&c!==S.base&&!(c in S.cities)){S.cities[c]=BASE;if(S.cfg.url&&S.cfg.token)gFetchPair(S.base,c).then(()=>render()).catch(()=>{})}};
const ordIn=j=>{const L=S.ords.filter(x=>!x.arch).map(x=>x.n);if(j.ord&&!L.includes(j.ord))L.push(j.ord);return`<label>Zleceniodawca</label><select id=osel><option value="" ${j.ord?'':'selected'} disabled>– wybierz –</option>${L.map(n=>`<option${n===j.ord?' selected':''}>${esc(n)}</option>`).join('')}<option value="__new">＋ Nowy zleceniodawca…</option></select><input id=ord placeholder="Nazwa nowego zleceniodawcy" value="${esc(j.ord)}" style="display:none">`}

// --- Formularz Zlecenia (z ochroną przed dublami K8, resetem K1 i bezbłędnym cofaniem K4) ---
function jobForm(j){j=j||{};
 let curGeo={city:normCity(j.city||''),addr:j.addr||'',postal:j.postal||'',lat:j.lat??null,lng:j.lng??null,formatted:j.formatted||''};
 const initWhere=j.formatted||(j.city?(j.city+(j.addr?', '+j.addr:'')):'');
 const isTravPaid=(j.trav>0||j.travPaid);
 const o=modal(`<h3>${j.id?'Edytuj zlecenie':'Dodaj zlecenie'}</h3>
${ordIn(j)}
<label>Gdzie (miejscowość lub pełny adres)</label>
<input id=where autocomplete=off placeholder="np. Świecie lub Świecie, Wojska Polskiego 12" value="${esc(initWhere)}">
<div id=geostat></div>
<label>Co do zrobienia</label><input id=what list=wl value="${esc(j.what)}"><datalist id=wl></datalist>
<label>Czas pracy (np. 1:30, 90 min, 1,5)</label><input id=h value="${fhi(j.h||1)}">
<label>Termin (puste = do umówienia)</label><input id=date type=date value="${j.date||''}">
<label>Godzina rozpoczęcia (puste = podpowiem)</label><input id=start type=time value="${j.start||''}">
<div class=row><button id=sug>💡 Podpowiedz termin</button><span id=mk></span></div>
<div id=sres></div>
<details><summary>Więcej szczegółów (kwota, dojazd płatny, magazyn, kontakty)</summary>
<label>Kwota netto za całe zlecenie (zł)</label><input id=price type=number step=.01 value="${j.price||''}">
<label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:4px 0 6px"><input id=trav_paid type=checkbox ${isTravPaid?'checked':''} style="width:18px;height:18px;margin:0"><b style="font-size:14px">Klient płaci za dojazd</b></label>
<label>Dojazd płatny – kwota zł (opcjonalnie)</label><input id=trav type=number step=.01 value="${j.trav||''}">
<label>Urządzenie z magazynu</label><input id=dev list=dl value="${esc(j.dev)}"><datalist id=dl></datalist>
<label>Liczba urządzeń do zdjęcia z magazynu (szt.)</label><input id=qty type=number value="${j.qty||1}">
<label>Notatka</label><textarea id=note rows=2>${esc(j.note)}</textarea>
<label>Klient dostępny od (opcjonalnie)</label><input id=wf type=time value="${j.wf||''}">
<label>Klient dostępny do</label><input id=wt type=time value="${j.wt||''}">
<label>Osoba kontaktowa 1 (np. zlecający / szef)</label><input id=person value="${esc(j.person)}">
<label>Telefon 1</label><input id=phone type=tel value="${esc(j.phone)}">
<label>Osoba kontaktowa 2 (np. kierowca / montaż na miejscu)</label><input id=person2 value="${esc(j.person2)}">
<label>Telefon 2</label><input id=phone2 type=tel value="${esc(j.phone2)}">
${j.id?`<label>Status</label><select id=st>${ST.map(x=>`<option${x==j.status?' selected':''}>${x}</option>`).join('')}</select>`:''}
</details>
<div class=row><button id=x>Anuluj</button>${j.id?'<button class=d id=del>Usuń</button>':'<button id=ok2>Zapisz i dodaj następne</button>'}<button class=p id=ok>Zapisz</button></div>`);

 const wl=()=>{const od=S.ords.find(x=>x.n===v(o,'ord'));o.querySelector('#wl').innerHTML=((od&&od.prices)||[]).map(p=>`<option value="${esc(p.n)}">`).join('');o.querySelector('#dl').innerHTML=Object.keys((od&&od.stock)||{}).map(k=>`<option value="${esc(k)}">`).join('')};wl();
 bindOrd(o,()=>{wl();if(isSolid(v(o,'ord'))&&!j.id)o.querySelector('#trav_paid').checked=false;mark()});

 // K1: Ręczna zmiana w polu adresu resetuje stare współrzędne
 attachGeoBox(o.querySelector('#where'),o.querySelector('#geostat'),geo=>{curGeo=geo;curGeo.city=normCity(curGeo.city);mark()},initWhere,()=>{
  curGeo={city:'',addr:'',postal:'',lat:null,lng:null,formatted:''};
  mark();
 });

 o.querySelector('#what').onchange=()=>{const q=pr(v(o,'ord'),v(o,'what'));if(q){o.querySelector('#h').value=fhi(q.h);o.querySelector('#price').value=q.p}};
 const getCity=()=>{if(curGeo&&curGeo.city)return normCity(curGeo.city);const raw=v(o,'where'),sp=splitCity(raw);if(sp)return normCity(sp.city);return normCity(raw.split(',')[0].trim())};
 const mark=()=>{const d=v(o,'date'),c=getCity(),h=ph(v(o,'h')),pc=+v(o,'price')||0,m=o.querySelector('#mk');if(!d||!c){m.textContent='';return}
 const cf=conflict(d,c,h,j.id,pc,v(o,'start'),{f:v(o,'wf'),t:v(o,'wt')});if(cf){m.innerHTML='<b style="color:var(--r)">● '+esc(cf)+'</b>';return}
 const sl=slot(d,c,h,j.id,pc,{f:v(o,'wf'),t:v(o,'wt')},true),tp=o.querySelector('#trav_paid')?o.querySelector('#trav_paid').checked:(j.trav>0||j.travPaid),l=cands(c,h,j.id,'',pc,{f:v(o,'wf'),t:v(o,'wt')},tp,v(o,'ord')),mi=l.find(x=>x.s===d);
 if(sl&&sl.long){m.innerHTML='<b style="color:var(--y)">● dłuższy dzień (powrót ok. '+hm(sl.backHome)+')</b>'}
 else if(mi&&mi.sameCity){m.innerHTML='<b style="color:var(--g)">● super termin (to samo miasto)</b>'}
 else if(mi&&mi.isLoop){m.innerHTML='<b style="color:var(--g)">● korzystna pętla</b>'}
 else{m.innerHTML='<b style="color:var(--a)">● termin wolny</b>'}};
 ['date','start','where','h','price'].forEach(id=>o.querySelector('#'+id).addEventListener('change',mark));mark();
 
 o.querySelector('#sug').onclick=async()=>{const c=getCity(),h=ph(v(o,'h')),pc=+v(o,'price')||0,tp=o.querySelector('#trav_paid').checked,ord=v(o,'ord');if(!c)return toast('Wpisz miejscowość lub adres');const r=o.querySelector('#sres');r.innerHTML='<small>Liczenie propozycji…</small>';
  const baseList=cands(c,h,j.id,v(o,'date'),pc,{f:v(o,'wf'),t:v(o,'wt')},tp,ord);
  try{await warmPairs(c,baseList)}catch(_){}
  const l=cands(c,h,j.id,v(o,'date'),pc,{f:v(o,'wf'),t:v(o,'wt')},tp,ord);
  r.innerHTML=l.length?propHtml(l,c,'Wybierz'):'<p>Brak wolnych terminów w najbliższych 5 tygodniach.</p>';
  r.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{o.querySelector('#date').value=b.dataset.s;o.querySelector('#start').value=b.closest('.pc').querySelector('input').value;r.innerHTML='';mark()})};
 if(j.id)o.querySelector('#del').onclick=async()=>{if(await askC('Usunąć to zlecenie na stałe?','Tak, usuń')){const oldD=j.date;stk(j,{});S.jobs=S.jobs.filter(x=>x.id!==j.id);save();o.close();render();if(oldD)await checkDayRecalc(oldD)}};
 
 // K8: Ochrona przed dublami i K4: bezpieczne przesuwanie
 let savingNow=false;
 const sv=async(again)=>{
  if(savingNow)return;savingNow=true;
  const okBtn=o.querySelector('#ok'),ok2Btn=o.querySelector('#ok2');
  if(okBtn)okBtn.disabled=true;if(ok2Btn)ok2Btn.disabled=false;

  const unlock=()=>{savingNow=false;if(okBtn)okBtn.disabled=false;if(ok2Btn)ok2Btn.disabled=false};

  const rawWhere=v(o,'where');let finalCity=normCity(curGeo.city),finalAddr=curGeo.addr;
  if(!finalCity){const sp=splitCity(rawWhere);if(sp){finalCity=normCity(sp.city);finalAddr=finalAddr||sp.addr}else if(rawWhere.includes(',')){const p=rawWhere.split(',');finalCity=normCity(p[0].trim());finalAddr=p.slice(1).join(',').trim()}else{finalCity=normCity(rawWhere)}}
  if(!v(o,'ord')||!finalCity){toast('Wpisz zleceniodawcę i miejscowość/adres');unlock();return}
  const travPaid=o.querySelector('#trav_paid').checked;
  const n={...j,ord:v(o,'ord'),city:finalCity,addr:finalAddr||'',postal:curGeo.postal||'',lat:curGeo.lat??null,lng:curGeo.lng??null,formatted:curGeo.formatted||'',what:v(o,'what'),h:ph(v(o,'h')),price:+v(o,'price')||0,travPaid,trav:+v(o,'trav')||0,dev:v(o,'dev'),start:v(o,'start'),qty:+v(o,'qty')||1,date:v(o,'date'),note:v(o,'note'),person:v(o,'person'),phone:v(o,'phone'),person2:v(o,'person2'),phone2:v(o,'phone2'),wf:v(o,'wf'),wt:v(o,'wt')};
  n.status=j.id?o.querySelector('#st').value:(n.date?'Zaplanowane':'Do umówienia');if(!n.date&&n.status==='Zaplanowane')n.status='Do umówienia';

  if(n.date){await ensureDayPairs(n.date)}

  // K4: Zbieramy chęć przesunięcia kolejnych zleceń, ale wykonujemy ją dopiero PO braku konfliktów
  let pendingShift=null;
  if(j.id&&j.start&&n.start&&n.start!==j.start&&n.date===j.date){
   const diffMin=Math.round((tm(n.start)-tm(j.start))*60);
   if(diffMin!==0){
    const later=jobsOf(n.date,j.id).filter(x=>x.status==='Zaplanowane'&&x.start&&tm(x.start)>=tm(j.start));
    if(later.length&&await askC('Przesunąłeś start o '+(diffMin>0?'+':'')+diffMin+' min.\n\nCzy przesunąć kolejne zlecenia tego dnia ('+later.length+') o ten sam czas?','Tak, przesuń','Zostaw bez zmian')){
     pendingShift=()=>{later.forEach(x=>x.start=hm(Math.max(tm(x.start)+diffMin/60,0)))};
    }
   }
  }

  if(n.date&&n.status==='Zaplanowane'){const cf=conflict(n.date,n.city,n.h,n.id,n.price,n.start,{f:n.wf,t:n.wt});
   if(cf){if(!await askC('Konflikt: '+cf+'.\nZapisać mimo to?','Tak, zapisz','Wróć')){unlock();return}}
   else{const l=cands(n.city,n.h,n.id,'',n.price,{f:n.wf,t:n.wt},n.travPaid,n.ord),b=l[0];
    if(b&&b.s!==n.date&&b.sameCity&&await askC('W dniu '+lab(b.s)+' jesteś już w '+n.city+'!\nCzy wolisz zapisać ten termin?','Tak, zmień na '+lab(b.s),'Zostaw mój termin')){n.date=b.s;n.start=b.start}}
   if(!n.start)n.start=startOf(n.date,n.id,n.city,n.h,n.price,{f:n.wf,t:n.wt})}
  
  if(pendingShift)pendingShift(); // Zastosowanie przesunięcia dopiero po ostatecznej akceptacji

  const oldDate=j.date;
  addOrd(n.ord);addCity(n.city);learn(n);stk(j.id?j:null,n);
  if(n.id)S.jobs=S.jobs.map(x=>x.id===n.id?n:x);else{n.id='j'+Date.now();n.created=iso(new Date());S.jobs.push(n)}
  save();o.close();render();
  if(oldDate&&oldDate!==n.date)await checkDayRecalc(oldDate);
  if(again){jobForm({ord:n.ord});toast('Zapisano – dodaj następne')}};
 
 o.querySelector('#ok').onclick=()=>sv();if(o.querySelector('#ok2'))o.querySelector('#ok2').onclick=()=>sv(true);
}

function findForm(j){j=j||{};let w2pref=null,wantTimer=null;
 let curGeo={city:normCity(j.city||''),addr:j.addr||'',postal:j.postal||'',lat:j.lat??null,lng:j.lng??null,formatted:j.formatted||''};
 const initWhere=j.formatted||(j.city?(j.city+(j.addr?', '+j.addr:'')):'');
 const isTravPaid=(j.trav>0||j.travPaid)&&!isSolid(j.ord);
 const initDate=j.date||iso(new Date());
 const o=modal(`<h3>📞 Znajdź termin</h3>${ordIn(j)}
<label>Gdzie (miejscowość lub pełny adres)</label>
<input id=where autocomplete=off placeholder="np. Świecie lub Świecie, Wojska Polskiego 12" value="${esc(initWhere)}">
<div id=geostat></div>
<label>Co do zrobienia</label><input id=what value="${esc(j.what||'')}">
<label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:6px 0 10px"><input id=trav_paid type=checkbox ${isTravPaid?'checked':''} style="width:18px;height:18px;margin:0"><b style="font-size:14px">Klient płaci za dojazd</b> <small style="color:var(--m)">(odznacz, jeśli dojazd na Twój koszt)</small></label>
<label>Czas pracy (np. 1:30, 90 min, 1,5)</label><input id=h value="${fhi(j.h||1)}">
<label>Pora klienta (szybki wybór)</label>
<div class=row style="margin:0 0 10px">
  <button type=button id=b_morn style="padding:9px 12px;font-size:14px;border:1px solid #475569">☀️ Rano</button>
  <button type=button id=b_aft style="padding:9px 12px;font-size:14px;border:1px solid #475569">🌙 Po południu</button>
  <button type=button id=b_all class=p style="padding:9px 12px;font-size:14px;border:1px solid #475569">📅 Cały dzień</button>
</div>
<label>Klient proponuje datę (sprawdź i zapisz)</label>
<div style="display:flex;gap:6px;align-items:center;margin-bottom:8px">
  <input id=want type=date style="margin:0;flex:1" value="${initDate}">
  <button type=button id=b_check style="white-space:nowrap;padding:10px 12px">🔍 Sprawdź dzień</button>
</div>
<div id=want_res></div>
<div class=row style="margin-top:10px"><button id=x>Zamknij</button><button class=p id=go>Szukaj innych propozycji (pętli)</button></div><div id=res></div>`);
 
 const getOrd=()=>((o.querySelector('#ord')&&o.querySelector('#ord').value.trim())||(o.querySelector('#osel')&&o.querySelector('#osel').value.trim())||'').replace('__new','');
 bindOrd(o,()=>{if(isSolid(getOrd())&&!j.id)o.querySelector('#trav_paid').checked=false;checkWant()});
 attachGeoBox(o.querySelector('#where'),o.querySelector('#geostat'),geo=>{curGeo=geo;curGeo.city=normCity(curGeo.city);checkWant()},initWhere,()=>{
  curGeo={city:'',addr:'',postal:'',lat:null,lng:null,formatted:''};
  checkWant();
 });
 
 const bm=o.querySelector('#b_morn'),ba=o.querySelector('#b_aft'),ball=o.querySelector('#b_all');
 const setPref=p=>{
  w2pref=p;
  bm.classList.toggle('p',p==='morn');
  ba.classList.toggle('p',p==='aft');
  ball.classList.toggle('p',p===null);
  checkWant();
 };
 bm.onclick=()=>setPref(w2pref==='morn'?null:'morn');
 ba.onclick=()=>setPref(w2pref==='aft'?null:'aft');
 ball.onclick=()=>setPref(null);

 const getC=()=>{let city=normCity(curGeo.city);if(!city){const sp=splitCity(v(o,'where'));if(sp)city=normCity(sp.city);else if(v(o,'where').includes(','))city=normCity(v(o,'where').split(',')[0].trim());else city=normCity(v(o,'where'))}return city};
 const getW2=()=>w2pref==='morn'?{f:'',t:'12:00'}:w2pref==='aft'?{f:'14:00',t:''}:{f:j.wf||'',t:j.wt||''};

 const checkWant=async()=>{
  const s=v(o,'want');if(!s){o.querySelector('#want_res').innerHTML='';return}
  const city=getC(),ord=getOrd();
  if(!city||!ord){
   o.querySelector('#want_res').innerHTML='<small style="color:var(--m)">Wybierz zleceniodawcę i miejscowość, aby sprawdzić termin na ten dzień.</small>';
   return;
  }
  await ensureDayPairs(s);
  const h=ph(v(o,'h')),pc=+v(o,'price')||(j.price||0),w2=getW2(),travPaid=o.querySelector('#trav_paid')?o.querySelector('#trav_paid').checked:(j.trav>0||j.travPaid);
  const cf=conflict(s,city,h,j.id,pc,null,w2);
  const sl=slot(s,city,h,j.id,pc,w2,true);
  const js=jobsOf(s,j.id),bl=S.blocks.filter(b=>s>=b.from&&s<=b.to);
  const sh=getShift(s);
  const dayJobs=js.map(x=>x.start+' '+x.city+' ('+x.ord+')').join(' → ');
  const shTag=sh==='morn'?`<span style="background:var(--a);color:#04121f;padding:2px 6px;border-radius:6px;font-size:11px;font-weight:800">☀️ I ZMIANA (od ${S.etat?.mornDepart||'14:00'})</span>`:sh==='aft'?`<span style="background:var(--p);color:#fff;padding:2px 6px;border-radius:6px;font-size:11px;font-weight:800">🌙 II ZMIANA (do ${S.etat?.targetArrival||'13:45'})</span>`:'';
  const sameCity=js.some(x=>x.city===city);
  const statusBadge=cf?`<b style="color:var(--r)">⚠️ Kolizja: ${esc(cf)}</b>`:sameCity?`<b style="color:var(--g)">★ Już masz zlecenia w tym mieście!</b>`:sl&&sl.long?`<b style="color:var(--y)">⚡ Czas na styk – powrót ok. ${hm(sl.backHome)}</b>`:`<b style="color:var(--g)">✔ Dzień wolny / dostępny (powrót ok. ${hm(sl?sl.backHome:16)})</b>`;
  
  let html=`<div class="card" style="border-left:8px solid ${cf?'var(--r)':sameCity||(sl&&!sl.long)?'var(--g)':'var(--y)'};margin:8px 0;background:#0b1220">
   <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px">
    <b>${lab(s)}</b> ${shTag}
    <div>Start: <input id=w_start type=time value="${sl?hm(sl.start):(sh==='morn'?S.etat?.mornDepart||'14:00':'08:00')}" style="width:auto;display:inline-block;margin:0;padding:5px 8px"></div>
   </div>
   <small style="display:block;margin-top:4px">${statusBadge}</small>
   <small style="color:var(--m);display:block;margin-top:2px">📋 W tym dniu: ${dayJobs||(bl.length?'blokada czasu':'dzień wolny')}</small>
   <div class=row style="margin-top:8px"><button class=p id=w_save style="width:100%;font-size:15px;padding:12px">✔ Zapisz ten termin w grafiku</button></div>
  </div>`;
  const wr=o.querySelector('#want_res');wr.innerHTML=html;
  wr.querySelector('#w_save').onclick=async()=>{
   const st=wr.querySelector('#w_start').value;
   if(!ord||!city)return toast('Wpisz zleceniodawcę i miejscowość/adres');
   if(cf&&!await askC('W tym dniu występuje kolizja:\n'+cf+'\n\nCzy na pewno chcesz zapisać ten termin?','Tak, zapisz','Wróć'))return;
   const rawWhere=v(o,'where');let addr=curGeo.addr;if(!addr&&rawWhere.includes(','))addr=rawWhere.split(',').slice(1).join(',').trim();
   const n={...j,ord,city,addr:addr||'',postal:curGeo.postal||'',lat:curGeo.lat??null,lng:curGeo.lng??null,formatted:curGeo.formatted||'',what:v(o,'what'),h,price:pc,travPaid,trav:travPaid?(j.trav||0):0,date:s,start:st,status:'Zaplanowane',wf:w2.f,wt:w2.t};
   addOrd(ord);addCity(city);
   if(n.id)S.jobs=S.jobs.map(x=>x.id===n.id?n:x);else{n.id='j'+Date.now();n.created=iso(new Date());S.jobs.push(n)}
   save();o.close();render();toast('Zapisano w grafiku: '+lab(n.date)+' '+n.start);
  };
 };

 const debouncedCheckWant=()=>{clearTimeout(wantTimer);wantTimer=setTimeout(checkWant,300)};
 o.querySelector('#b_check').onclick=checkWant;
 o.querySelector('#want').addEventListener('input',debouncedCheckWant);
 o.querySelector('#want').addEventListener('change',checkWant);
 o.querySelector('#where').addEventListener('input',()=>{debouncedCheckWant()});
 o.querySelector('#where').addEventListener('change',checkWant);
 o.querySelector('#h').addEventListener('change',checkWant);
 o.querySelector('#trav_paid').onchange=checkWant;
 checkWant();

 o.querySelector('#go').onclick=async()=>{
  const ord=getOrd(),rawWhere=v(o,'where');
  let city=normCity(curGeo.city),addr=curGeo.addr;
  if(!city){const sp=splitCity(rawWhere);if(sp){city=normCity(sp.city);addr=addr||sp.addr}else if(rawWhere.includes(',')){const p=rawWhere.split(',');city=normCity(p[0].trim());addr=p.slice(1).join(',').trim()}else{city=normCity(rawWhere)}}
  if(!ord||!city)return toast('Wpisz zleceniodawcę i miejscowość/adres');
  const h=ph(v(o,'h'));
  const w2=getW2();
  const travPaid=o.querySelector('#trav_paid').checked;
  const pc=j.price||0,root=o.querySelector('#res');root.innerHTML='<small>Szukam najlepszych terminów…</small>';
  const draft=cands(city,h,j.id,v(o,'want'),pc,w2,travPaid,ord);
  try{await warmPairs(city,draft)}catch(_){}
  const l=cands(city,h,j.id,v(o,'want'),pc,w2,travPaid,ord),wn=S.jobs.filter(x=>x.status==='Do umówienia'&&x.id!==j.id&&(x.city===city||loopR([x.city],city,o.s)<=.6)).length;
  root.innerHTML=(wn?'<p>💡 W „Do umówienia” czeka jeszcze '+wn+' zleceń w tym kierunku – warto umówić razem.</p>':'')+(l.length?propHtml(l,city,'Zapisz w grafiku')+'<small>Zielony: to samo miasto / dobra pętla · Żółty: czas na styk / dłuższy dzień · Szary: wolny dzień. Godzinę możesz zmienić.</small>':'<p>Brak wolnych terminów w najbliższych 5 tygodniach.</p>');
  root.querySelectorAll('[data-s]').forEach(b=>b.onclick=async()=>{const c=l.find(x=>x.s===b.dataset.s),st=b.closest('.pc').querySelector('input').value||c.start;
   if(st!==c.start){const cf=conflict(c.s,city,h,j.id,pc,st,w2);if(cf&&!await askC('Konflikt: '+cf+'.\nZapisać mimo to?','Tak, zapisz','Wróć'))return}
   const n={...j,ord,city,addr:addr||'',postal:curGeo.postal||'',lat:curGeo.lat??null,lng:curGeo.lng??null,formatted:curGeo.formatted||'',what:v(o,'what'),h,price:pc,travPaid,trav:travPaid?(j.trav||0):0,date:c.s,start:st,status:'Zaplanowane',wf:w2.f,wt:w2.t};addOrd(ord);addCity(city);
   if(n.id)S.jobs=S.jobs.map(x=>x.id===n.id?n:x);else{n.id='j'+Date.now();n.created=iso(new Date());S.jobs.push(n)}save();o.close();render();toast('Zapisano: '+lab(n.date)+' '+n.start)})}}

function blockForm(b){b=b||{};const o=modal(`<h3>⛔ Blokada czasu</h3><label>Od dnia</label><input id=f type=date value="${b.from||iso(new Date())}"><label>Do dnia</label><input id=t type=date value="${b.to||''}">
<label>Od godziny (puste = cały dzień)</label><input id=s type=time value="${b.s||''}"><label>Do godziny</label><input id=e type=time value="${b.e||''}"><label>Opis</label><input id=n value="${esc(b.note)}">
<div class=row><button id=x>Anuluj</button><button class=p id=ok>Zapisz</button></div>`);
 o.querySelector('#ok').onclick=async()=>{const n={...b,from:v(o,'f'),to:v(o,'t'),s:v(o,'s'),e:v(o,'e'),note:v(o,'n')};if(!n.from)return toast('Wpisz datę');if(!n.to||n.to<n.from)n.to=n.from;if(!!n.s!==!!n.e)return toast('Wpisz obie godziny albo żadnej');
  const coll=S.jobs.filter(j=>j.status==='Zaplanowane'&&j.date>=n.from&&j.date<=n.to&&j.start);
  const hit=coll.filter(j=>{if(!n.s||!n.e)return true;const js=tm(j.start),je=js+(+j.h||1),bs=tm(n.s),be=tm(n.e);return js<be&&je>bs});
  if(hit.length){if(n.s&&n.e){
    const shiftMsg=`⚠️ Kolizja z blokadą: w tych godzinach masz zlecenia (${hit.length}):\n`+hit.map(j=>`• ${j.start} ${j.ord} (${j.city})`).join('\n')+`\n\nCzy przesunąć je na po zakończeniu blokady (od ${n.e})?`;
    if(await askC(shiftMsg,'Tak, przesuń','Nie, zostaw')){
      let curTime=tm(n.e);hit.sort((a,b)=>a.start.localeCompare(b.start));
      hit.forEach((j,idx)=>{if(idx>0)curTime+=tv(hit[idx-1].city,j.city);j.start=hm(curTime);curTime+=(+j.h||1)+0.25});
      toast('Przesunięto zlecenia na po blokadzie')}
   }else{await askC(`⚠️ W tym dniu masz zaplanowane zlecenia (${hit.length}):\n`+hit.map(j=>`• ${j.start||''} ${j.ord} (${j.city})`).join('\n')+`\nPamiętaj, aby przenieść je na inny dzień w kalendarzu.`,'Rozumiem','')}}
  if(n.id)S.blocks=S.blocks.map(x=>x.id===n.id?n:x);else{n.id='b'+Date.now();S.blocks.push(n)}save();o.close();render()}}

function shiftModal(s){
 const cur=getShift(s),isOv=S.etat.days&&S.etat.days[s];
 const mDep=S.etat.mornDepart||'14:00',sDep=S.etat.satDepart||'14:00',aArr=S.etat.targetArrival||'13:45';
 const o=modal(`<h3>⚙️ Zmiana w dniu ${lab(s)}</h3>
<small>Ustal, jak pracujesz w ten dzień:</small>
<div class=row style="flex-direction:column;gap:8px;margin-2:12px 0">
 <button data-v=morn style="background:${cur==='morn'?'var(--a)':'#334155'};text-align:left">☀️ I zmiana (rano · wyjazd po ${mDep})</button>
 <button data-v=aft style="background:${cur==='aft'?'var(--p)':'#334155'};text-align:left">🌙 II zmiana (popołudnie · zjazd na bramę na ${aArr})</button>
 <button data-v=off style="background:${!cur&&isOv?'var(--g)':'#334155'};text-align:left">🏖️ Wolne od etatu / urlop (cały dzień na montaże)</button>
 <button data-v=sat_morn style="background:${cur==='sat_morn'?'#d97706':'#334155'};text-align:left">💼 Pracująca sobota na etacie (wyjazd po ${sDep})</button>
 ${isOv?`<button data-v=reset style="background:#475569;text-align:left">🔄 Przywróć domyślny cykl</button>`:''}
</div>
<div class=row><button id=x>Anuluj</button></div>`);
 o.querySelectorAll('[data-v]').forEach(b=>{b.onclick=()=>{
  const mode=b.dataset.v;
  if(mode==='reset')delete S.etat.days[s];
  else S.etat.days[s]=mode;
  save();o.close();render();toast('Zaktualizowano grafik dla '+lab(s));
 }});
}

function priceForm(n){const od=S.ords.find(x=>x.n===n),row=p=>`<div class=row2><input placeholder="Usługa" value="${esc(p.n)}"><input type=number step=.01 placeholder="zł" value="${p.p??''}"><input type=number step=.25 placeholder="h" value="${p.h??''}"></div>`;
 const o=modal(`<h3>Cennik: ${esc(n)}</h3><label>Upust (%)</label><input id=disc type=number value="${od.disc||0}"><small>Usługa · cena netto bez upustu (zł) · czas (h)</small><div id=rows>${(od.prices||[]).map(row).join('')}${row({})}</div><div class=row><button id=more>＋ Nowa pozycja</button></div><div class=row><button id=x>Anuluj</button><button class=p id=ok>Zapisz</button></div>`);
 o.querySelector('#more').onclick=()=>o.querySelector('#rows').insertAdjacentHTML('beforeend',row({}));
 o.querySelector('#ok').onclick=()=>{od.disc=Math.min(+v(o,'disc')||0,99);od.prices=[...o.querySelectorAll('#rows .row2')].map(r=>{const i=r.querySelectorAll('input');return{n:i[0].value.trim(),p:+i[1].value||0,h:+i[2].value||1}}).filter(x=>x.n);save();o.close();render()}}

function stockForm(n){const od=S.ords.find(x=>x.n===n),row=(k,c)=>`<div class=row2 style="grid-template-columns:2fr 1fr"><input placeholder="Typ urządzenia" value="${esc(k)}"><input type=number placeholder="szt." value="${c??''}"></div>`;
 const o=modal(`<h3>Magazyn: ${esc(n)}</h3><small>Typ urządzenia · ile sztuk masz teraz. Po „Wykonane" liczba sama się zmniejsza.</small><div id=rows>${Object.entries(od.stock||{}).map(([k,c])=>row(k,c)).join('')}${row('','')}</div><div class=row><button id=more>＋ Nowy typ</button></div><div class=row><button id=x>Anuluj</button><button class=p id=ok>Zapisz</button></div>`);
 o.querySelector('#more').onclick=()=>o.querySelector('#rows').insertAdjacentHTML('beforeend',row('',''));
 o.querySelector('#ok').onclick=()=>{const st={};o.querySelectorAll('#rows .row2').forEach(r=>{const i=r.querySelectorAll('input'),k=i[0].value.trim();if(k)st[k]=+i[1].value||0});od.stock=st;save();o.close();render()}}

const rvj=j=>(+j.price||0)+(+j.trav||0);
function sumR(a,b){let d=0,p=0;S.jobs.forEach(j=>{if(j.date>=a&&j.date<=b){if(j.status==='Wykonane')d+=rvj(j);else if(j.status==='Zaplanowane')p+=rvj(j)}});return{d,p}}
const wdc=(a,b)=>{let n=0;for(let s=a;s<=b;s=add(s,1)){const w=dt(s).getDay();if(w>0&&w<6&&!hol1(s))n++}return n};
function jobsList(){const t=iso(new Date()),q=JQ.toLowerCase(),L=S.jobs.filter(j=>!q||[j.ord,j.city,j.what,j.note,j.person,j.phone,j.person2,j.phone2,j.addr,j.formatted].join(' ').toLowerCase().includes(q)),dn=(a,b)=>(a.date||'').localeCompare(b.date||'');
 const age=j=>{if(!(j.created&&j.status==='Do umówienia'))return'';const n=Math.round((dt(t)-dt(j.created))/864e5);return`<small style="color:${n>14?'var(--y)':'var(--m)'}">⏱ czeka od ${n} dni</small>`};
 const G=[['wait','⏳ Do umówienia',L.filter(j=>j.status==='Do umówienia').sort((a,b)=>(a.created||'').localeCompare(b.created||'')),1],['appr','❓ Do zatwierdzenia',L.filter(j=>j.status==='Zaplanowane'&&j.date<t).sort(dn),1],['plan','📅 Zaplanowane',L.filter(j=>j.status==='Zaplanowane'&&j.date>=t).sort(dn),0],['done','✅ Wykonane',L.filter(j=>j.status==='Wykonane').sort((a,b)=>dn(b,a)),0],['canc','✖ Anulowane',L.filter(j=>j.status[0]==='A').sort(dn),0]];
 return G.map(([k,tt,l,def])=>{const sh=k==='done'&&!q?l.slice(0,40):l;return`<details data-k="g_${k}" ${(q?l.length>0:(SO['g_'+k]===undefined?def&&l.length:SO['g_'+k]))?'open':''}><summary>${tt} (${l.length})</summary>${sh.map(j=>age(j)+card(j)).join('')||'<small>brak</small>'}${sh.length<l.length?'<small>Pokazuję 40 najnowszych – resztę znajdziesz wyszukiwarką.</small>':''}</details>`}).join('')}

function bub(lbl,r,th,pace){const tot=r.d+r.p,mx=th[2],col=tot<th[0]?'#be123c':tot<th[1]?'#f59e0b':tot<th[2]?'#059669':'#065f46',dp=Math.min(r.d/mx,1)*100,pp=Math.min(tot/mx,1)*100,ang=pace==null?null:Math.min(th[1]*pace/mx,1)*360;
 return`<div style="text-align:center;min-width:120px"><div style="position:relative;width:112px;height:112px;border-radius:50%;background:conic-gradient(${col} 0 ${dp}%,${col}88 ${dp}% ${pp}%,#334155 ${pp}% 100%);display:flex;align-items:center;justify-content:center;margin:auto"><div style="width:84px;height:84px;border-radius:50%;background:var(--bg);display:flex;flex-direction:column;align-items:center;justify-content:center"><b style="font-size:18px">${Math.round(tot)}</b><small>zł</small></div>${ang==null?'':`<div style="position:absolute;inset:0;transform:rotate(${ang}deg)"><i style="position:absolute;left:50%;top:-4px;width:4px;height:18px;margin-left:-2px;background:#fff;border-radius:2px"></i></div>`}</div><b>${lbl}</b></div>`}
function bubbles(t){const m0=t.slice(0,8)+'01',m1=iso(new Date(+t.slice(0,4),+t.slice(5,7),0,12)),w0=mon(t),w1=add(w0,6),k=Math.max(wdc(w0,w1),1)/Math.max(wdc(m0,m1),1),G=[10000,15000,20000];
 return`<div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin:10px 0">${bub('Dziś',sumR(t,t),[500,1000,1500])}${bub('Tydzień',sumR(w0,w1),G.map(x=>Math.round(x*k)),wdc(w0,t)/Math.max(wdc(w0,w1),1))}${bub('Miesiąc',sumR(m0,m1),G,wdc(m0,t)/Math.max(wdc(m0,m1),1))}</div>`}

function doneForm(j){const o=modal(`<h3>✔ Wykonane</h3><p>${esc(j.ord)} · ${esc(j.city)}</p><label>Godzina zakończenia (zmień, jeśli inna niż w planie)</label><input id=end type=time value="${j.start?hm(tm(j.start)+ +j.h):''}"><div class=row><button id=x>Anuluj</button><button class=p id=ok>Zatwierdź</button></div>`);
 o.querySelector('#ok').onclick=async()=>{const end=v(o,'end'),pv={...j};let sh=0;if(end&&j.start){const d=Math.round((tm(end)-(tm(j.start)+ +j.h))*60);if(d>0){const l=jobsOf(j.date,j.id).filter(x=>x.status==='Zaplanowane'&&x.start&&tm(x.start)>=tm(j.start));if(l.length&&await askC('Kolejne zlecenia tego dnia ('+l.length+') przesunąć o '+d+' min?','Tak, przesuń','Nie')){l.forEach(x=>x.start=hm(tm(x.start)+d/60));sh=1}}j.end=end}
  j.status='Wykonane';stk(pv,j);save();o.close();render();if(sh)toast('Kolejne zlecenia przesunięte')}}

// --- Widoki kart i dni kalendarza ---
function card(j){const i=` data-i="${j.id}"`,p=j.status==='Zaplanowane';
 const navDest=(j.lat&&j.lng)?`${j.lat},${j.lng}`:encodeURIComponent(j.formatted||((j.addr?j.addr+', ':'')+j.city+', Polska'));
 return`<div class=card><b>${esc(j.ord)}</b> · ${esc(j.city)}${j.start?' · <span class=m>'+j.start+'–'+hm(tm(j.start)+ +j.h)+'</span>':''}<br>${esc(j.what)} <small>(${fh(+j.h)}${j.price?' · '+j.price+' zł':''}${j.trav?' + dojazd '+j.trav+' zł':''})</small>${j.status==='Wykonane'?' ✔':''}${j.status[0]==='A'?' ✖':''}
${j.formatted||j.addr?'<br><small>📍 '+esc(j.formatted||(j.addr+', '+j.city))+'</small>':''}
${j.dev?'<br><small>📦 '+esc(j.dev)+' × '+(j.qty||1)+(short(j)?' ⚠ brak w magazynie':'')+'</small>':''}
${j.note?'<br><small>💬 '+esc(j.note)+'</small>':''}
${j.person||j.phone?`<br><small>👤 1: ${esc(j.person||'')}${j.person&&j.phone?' · ':''}${esc(j.phone||'')}</small>`:''}
${j.person2||j.phone2?`<br><small>👤 2: ${esc(j.person2||'')}${j.person2&&j.phone2?' · ':''}${esc(j.phone2||'')}</small>`:''}
<div class=row>${j.phone?`<a href="tel:${esc(j.phone)}"><button class=p>☎ ${esc(j.person||'Zadzwoń')}</button></a>`:''}
${j.phone2?`<a href="tel:${esc(j.phone2)}"><button class=p style="background:#0ea5e9">☎ 2: ${esc(j.person2||'Zadzwoń')}</button></a>`:''}
${p?`<a href="https://www.google.com/maps/dir/?api=1&destination=${navDest}" target=_blank rel=noopener><button>🧭 Nawiguj</button></a>`:''}
${p?`<button data-a=done${i}>✔ Wykonane</button><button class=mb data-a=more>⋯</button><span class=more><button data-a=meet${i}>⇄ Przesuń</button><button data-a=drop${i}>↩ Wypadło</button><button data-a=canc${i}>✖ Anulowane</button><button data-a=edit${i}>✏ Edytuj</button><button class=d data-a=jdel${i}>🗑 Usuń</button></span>`:`${j.status==='Do umówienia'?`<button class=p data-a=meet${i}>Umów</button>`:''}<button data-a=edit${i}>✏ Edytuj</button><button class=d data-a=jdel${i}>🗑 Usuń</button>`}</div></div>`}

function day(s,tag,cp){const c=cap(s),L=load(s),js=jobsOf(s).sort((a,b)=>(a.start||'').localeCompare(b.start||'')),bl=S.blocks.filter(b=>s>=b.from&&s<=b.to),hl=hol1(s),p=c?L.tot/c:0,col=!c?'#475569':p>1?'var(--r)':p>.7?'var(--y)':'var(--g)';
 const sh=getShift(s),isOv=S.etat.days&&S.etat.days[s];
 const shBadge=S.etat&&S.etat.active?`<button data-a=shov data-i="${s}" style="padding:2px 7px;font-size:11px;min-height:auto;line-height:1.2;background:${sh==='morn'?'#0284c7':sh==='aft'?'#8b5cf6':sh==='sat_morn'?'#d97706':'#10b981'};color:#fff;border-radius:6px;margin-left:4px">${sh==='morn'?'☀️ I zm':sh==='aft'?'🌙 II zm':sh==='sat_morn'?'💼 Sobota':'🏖️ Wolne'}${isOv?' ✏️':''}</button>`:'';
 const plJobs=js.filter(j=>j.status==='Zaplanowane');
 if(S.cfg.url&&S.cfg.token&&!WARMING[s]){
  const cs=[...new Set(js.map(j=>j.city))];
  if(cs.length>=2&&miss(cs).length){
   WARMING[s]=true;
   ensureDayPairs(s).finally(()=>{delete WARMING[s]});
  }
 }
 return`${cp?'<div data-a=opd data-i="'+s+'" style="cursor:pointer">':''}<h3>${tag?tag+' · ':''}${lab(s)} ${shBadge} ${hl?'<small>🎌 '+esc(hl)+'</small>':dt(s).getDay()==0?'<small>wolne</small>':''}</h3>${L.tot?`${rev(js,L)}<small>${fh(L.tot)} z ${fh(c)} (dojazd ${fh(L.trav)})</small><div class=bar><i style="width:${Math.min(p*100,100)}%;background:${col}"></i></div>`:''}
${cp?'':bl.map(b=>`<div class=card>⛔ <b>${esc(b.note||'Blokada')}</b> <small>${b.from===b.to?'':b.from.slice(5)+' – '+b.to.slice(5)+' · '}${b.s?b.s+'–'+b.e:'cały dzień'}</small><div class=row><button data-a=bed data-i="${b.id}">✏ Edytuj</button><button class=d data-a=bdel data-i="${b.id}">Usuń</button></div></div>`).join('')}${cp?bl.map(b=>'<div class=chip>⛔ '+esc(b.note||'Blokada')+'</div>').join('')+js.map(j=>'<div class=chip>'+(j.start||'')+' '+esc(j.city)+' · '+esc(j.ord)+(j.status==='Wykonane'?' ✔':'')+'</div>').join('')+'</div>':js.map(card).join('')+(js.length||bl.length?'':'<small>Wolny dzień</small>')+`<div class=row>${plJobs.length>=2?`<button class=p data-a=sched_day data-i="${s}">⚡ Ułóż godziny dnia</button>`:''}${grp(s).length?`<button data-a=ordd data-i="${s}">🧭 Ułóż kolejność w mieście</button>`:''}<button data-a=addd data-i="${s}">➕ Zlecenie na ten dzień</button><button data-a=blkd data-i="${s}">⛔ Blokada</button><button data-a=opd data-i="${s}">Zwiń</button></div>`}`}

const dl=p=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));a.download=p+'-'+iso(new Date())+'.json';a.click()};

function render(){const t=iso(new Date()),w=S.jobs.filter(j=>j.status==='Do umówienia');let h='';
 $('#nav').innerHTML=[['home','Start'],['cal','Kalendarz'],['jobs','Zlecenia'+(w.length?' <span style="background:var(--r);color:#fff;border-radius:10px;padding:1px 8px">'+w.length+'</span>':'')],['set','Ustawienia']].map(([k,n])=>`<button data-v=${k} class="${V==k?'on':''}">${n}</button>`).join('');
 const old=S.jobs.filter(j=>j.status==='Zaplanowane'&&j.date<t);
 if(V==='home')h=`<div class=big><button class=p data-a=find>📞 Znajdź termin</button><button data-a=add>➕ Dodaj zlecenie</button></div>${bubbles(t)}${old.length?`<h3 style="color:var(--y)">⏳ Do zatwierdzenia (${old.length})</h3><small>Minęła data – zatwierdź jako wykonane albo cofnij do umówienia.</small>${old.map(card).join('')}`:''}<div class=cols><div>${day(t,'Dziś')}${day(add(t,1),'Jutro')}</div><div class=lap><h3>Ten tydzień</h3>${wsum(mon(t))}<h3>Do umówienia (${w.length})</h3>${w.map(card).join('')||'<small>brak</small>'}<p><small>Skróty: N – nowe zlecenie, F – znajdź termin, ◀ ▶ – tydzień w kalendarzu, Esc – zamknij okno</small></p></div></div>`;
 if(V==='cal'){const m=add(mon(t),W*7);h=`<div class=row><button data-a=wprev>◀</button><button data-a=wnow>Dziś</button><button data-a=wnext>▶</button><button class=p data-a=badd>⛔ Blokada</button><button data-a=add>➕ Zlecenie</button></div><h3>${ml(m)}${ml(m)!==ml(add(m,6))?' / '+ml(add(m,6)):''}</h3><small>${lab(m)} – ${lab(add(m,6))}</small><br>${wsum(m)}<div class=wk>${[0,1,2,3,4,5,6].map(i=>{const d=add(m,i);return`<div class="${d===OPEN?'dx':''}" style="${d===t?'outline:2px solid var(--a);border-radius:12px;padding:3px':''}">${d===OPEN?'<div class=oc>'+day(d,'',true)+'</div><div class=of>'+day(d,'',false)+'</div>':day(d,'',true)}</div>`}).join('')}</div>${OPEN>=m&&OPEN<=add(m,6)?'<div class=opanel>'+day(OPEN,'',false)+'</div>':''}`}
 if(V==='jobs')h=`<input id=jq placeholder="🔍 Szukaj (zleceniodawca, miasto, ulica, co, telefon, kontakt…)" value="${esc(JQ)}"><div id=jl>${jobsList()}</div>`;
 if(V==='set')h=`<small>ORGANIZER GPS · wersja ${APP_VERSION} (index-v3.19.html)</small>
<h3>Zleceniodawcy</h3><div class=row style="margin:0 0 8px"><input id=newo placeholder="Nazwa nowego zleceniodawcy" style="flex:1;margin:0"><button class=p data-a=oadd>＋ Dodaj</button></div>
<details data-k=ords ${SO.ords?'open':''}><summary>Lista zleceniodawców (${S.ords.length})</summary>${S.ords.map(o=>`<div class=card>${esc(o.n)} ${o.arch?'<small>(ukryty)</small>':''}${stockSum(o)}<div class=row><button data-a=price data-i="${esc(o.n)}">💲 Cennik</button><button data-a=stock data-i="${esc(o.n)}">📦 Magazyn</button><button data-a=oarch data-i="${esc(o.n)}">${o.arch?'Pokaż':'Ukryj'}</button><button class=d data-a=odel data-i="${esc(o.n)}">Usuń</button></div></div>`).join('')||'<small>Pojawią się przy pierwszym zleceniu.</small>'}</details>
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
  <label>Cykl zmian – data poniedziałku odniesienia</label>
  <input id=et_cstart type=date value="${esc((S.etat&&S.etat.cycleStart)||'2025-01-06')}">
  <label>W tym tygodniu odniesienia mam zmianę</label>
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
<b>🏭 Praca na etacie / Dwie zmiany:</b><br>
• <b>I zmiana:</b> Zlecenia planowane po wyjeździe spod fabryki (domyślnie 14:00). Start spod bramy fabryki (np. Brzoza) → montaż → powrót do Bydgoszczy.<br>
• <b>II zmiana:</b> Zlecenia planowane rano ze startem z Bydgoszczy. Zjazd na bramę fabryki na ustaloną godzinę (domyślnie 13:45).<br>
• <b>Grafik z ręki / nieregularny:</b> Aplikacja nie narzuca sztywnego cyklu tygodniowego – sam klikasz plakietkę zmiany w kalendarzu.<br>
• <b>Szybka zamiana:</b> Kliknij plakietkę zmiany w nagłówku dnia, by ustawić urlop/wolne lub zamienić rano/popołudnie.<br><br>
<b>🧭 Jak działa Pętla i planowanie tras:</b><br>
• Baza wypadowa to Bydgoszcz (lub brama zakładu w dni pracy na rano).<br>
• <b>Poniedziałki:</b> Preferowane dla Bydgoszczy i bliskich okolic (dojazd do 20 min z bazy – dzień organizacyjny na miejscu).<br>
• <b>Środy:</b> Stały kierunek na Świecie i pętlę północną/powrotną (Chełmno, Grudziądz, Tuchola, Śliwice, Toruń).<br>
• <b>SOLID:</b> Domyślnie brak płatnego dojazdu. Promowane łączenie w pętlę bez pustych km. Osobny wyjazd sugerowany od 400 zł (do 50 km) lub 500 zł (> 50 km).<br>
• <b>⚡ Ułóż godziny dnia:</b> Układa zlecenia w pętlę, pozwala ręcznie przestawiać kolejność strzałkami ⬆️/⬇️, pilnuje widełek klienta oraz Twoich prywatnych blokad czasu, dodaje 10 min w tym samym mieście i podaje dokładny czas powrotu do domu.<br>
• Czasy przejazdów liczone są przez Google Maps (bez losowych korków, typowe minuty jazdy).<br><br>
<b>🏷️ Kolory propozycji przy szukaniu terminu:</b><br>
• <b style="color:var(--g)">Zielony:</b> Najbardziej opłacalny termin (to samo miasto lub dobra pętla).<br>
• <b style="color:var(--y)">Żółty:</b> Czas na styk / dłuższy dzień – powrót po 16:00, ale oszczędzasz osobny wyjazd.<br>
• <b style="color:var(--a)">Niebieski / Szary:</b> Czysty, wolny dzień na osobny wyjazd (gdy klientowi zależy na szybkiej dacie).<br><br>
<b>☀️ Pora klienta (szybki wybór):</b><br>
• <b>Rano:</b> Układa harmonogram tak, aby skończyć robotę do 12:00.<br>
• <b>Po południu:</b> Szuka terminów ze startem od 14:00 wzwyż.<br>
• <b>Cały dzień:</b> Szuka w całym oknie dnia roboczego bez ograniczeń.<br><br>
<b>💰 Wskaźniki zysku dnia (montaż + płatny dojazd):</b><br>
• <b style="color:#ef4444">Czerwony (&lt; 500 zł):</b> Dzień na granicy kosztów.<br>
• <b style="color:#f59e0b">Pomarańczowy (500–999 zł):</b> Przeciętny zarobek.<br>
• <b style="color:#22c55e">Zielony (1000–1499 zł):</b> Dobry, solidny dzień.<br>
• <b style="color:#059669">Ciemnozielony (1500+ zł):</b> Bardzo opłacalny dzień.<br><br>
<b>⛔ Blokady czasu (sprawy prywatne / lekarz):</b><br>
• Rezerwują czas w kalendarzu. Przy kolizji ze zleceniem program sam spyta o automatyczne przesunięcie robót na po blokadzie.<br><br>
<b>👥 Podwójne kontakty:</b><br>
• Możesz podać osobę i telefon do szefa/zlecenia oraz drugi kontakt do kierowcy na placu. Na karcie zlecenia masz osobne przyciski bezpośredniego dzwonienia.<br><br>
<b>⌨️ Skróty klawiszowe (na laptopie):</b><br>
• <b>N</b> – Nowe zlecenie · <b>F</b> – Szukaj terminu · <b>◀ / ▶</b> – Tydzień w kalendarzu · <b>Esc</b> – Zamknij okno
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
<div class=row style="margin-top:6px"><button data-a=exp>⬇ Zapisz kopię (plik)</button><button data-a=imp>⬆ Wczytaj kopię (plik)</button><button class=d data-a=reset>Wyzeruj bazę</button></div>
<input id=file type=file accept=.json hidden></details>`;
 $('#app').innerHTML=h;document.body.classList.toggle('h',V==='home'||V==='cal');
 if(V==='set'){
  $('#et_place')&&attachGeoBox($('#et_place'),$('#et_geostat'),g=>{if(g.city)$('#et_place').value=g.city},S.etat?.workplace||'Brzoza');
  const mSel=$('#et_mode');if(mSel)mSel.onchange=()=>{const cw=$('#et_cycle_wrap');if(cw)cw.style.display=mSel.value==='manual'?'none':''};
 }
}

// --- Obsługa kliknięć i zdarzeń ---
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a],[data-v]');if(!b)return;
 if(b.dataset.v){if(V!==b.dataset.v){V=b.dataset.v;history.pushState({v:V},'');render()}return}
 const a=b.dataset.a,i=b.dataset.i,j=S.jobs.find(x=>x.id===i),set={done:'Wykonane',drop:'Do umówienia',canc:'Anulowane przez zleceniodawcę'};
 if(a==='add')jobForm();else if(a==='find')findForm();else if(a==='badd')blockForm();else if(a==='edit')jobForm(j);else if(a==='meet')findForm(j);
 else if(a==='shov')shiftModal(i);
 else if(a==='done')doneForm(j);else if(a==='sched_day')orderDayFull(i);else if(a==='ordd'){try{await orderDay(i);render()}catch(x){toast('✖ '+x.message)}}
 else if(set[a]){
  const pv={...j},oldD=j.date;
  j.status=set[a];
  if(a==='drop'){j.date='';j.start='';j.created=iso(new Date())}
  stk(pv,j);save();render();
  if(oldD&&(a==='drop'||a==='canc'))await checkDayRecalc(oldD);
 }
 else if(a==='jdel'){
  if(await askC('Usunąć to zlecenie na stałe?','Tak, usuń')){
   const oldD=j.date;
   stk(j,{});S.jobs=S.jobs.filter(x=>x.id!==i);save();render();
   if(oldD)await checkDayRecalc(oldD);
  }
 }
 else if(a==='price')priceForm(i);else if(a==='stock')stockForm(i);else if(a==='more'){b.closest('.card').classList.toggle('open')}else if(a==='wprev'){W--;OPEN='';render()}else if(a==='wnext'){W++;OPEN='';render()}else if(a==='wnow'){W=0;OPEN=iso(new Date());render()}else if(a==='bed')blockForm(S.blocks.find(x=>x.id===i));
 else if(a==='bdel'){if(await askC('Usunąć tę blokadę?','Tak, usuń')){S.blocks=S.blocks.filter(x=>x.id!==i);save();render()}}
 else if(a==='opd'){OPEN=OPEN===i?'':i;render()}else if(a==='addd')jobForm({date:i});else if(a==='blkd')blockForm({from:i,to:i});
 else if(a==='etsv'){
  S.etat=S.etat||{};
  S.etat.active=$('#et_act').checked;
  S.etat.mode=$('#et_mode').value||'cycle';
  S.etat.workplace=normCity($('#et_place').value.trim()||'Brzoza');
  S.etat.mornDepart=$('#et_mdep').value||'14:00';
  S.etat.satDepart=$('#et_sdep').value||'14:00';
  S.etat.targetArrival=$('#et_arr').value||'13:45';
  S.etat.cycleStart=$('#et_cstart').value||'2025-01-06';
  S.etat.cycleType=$('#et_ctype').value||'morn';
  save();render();toast('Zapisano ustawienia etatu');
 }
 else if(a==='etclr'){if(await askC('Przywrócić wszystkie dni do domyślnego grafiku?','Tak, przywróć')){S.etat.days={};save();render();toast('Wyczyszczono ręczne zamiany')}}
 else if(a==='gunlock'){if(await askC('Zmiana adresu lub tokenu może zepsuć połączenie z Google.\nOdblokować edycję?','Tak, odblokuj')){['gurl','gtok','gbase'].forEach(x=>$('#'+x).disabled=false);document.querySelector('[data-a=gsave]').disabled=false}}
 else if(a==='gsave'){if(!await askC('Zapisać nowe dane połączenia z Google?','Tak, zapisz'))return;S.cfg={url:$('#gurl').value.trim(),token:$('#gtok').value.trim()};S.base=normCity($('#gbase').value.trim()||'Bydgoszcz');save();render();toast('Zapisano ustawienia Google')}
 else if(a==='gtest'){try{await gcall({action:'ping'});toast('✔ Połączenie z Google działa')}catch(x){toast('✖ '+x.message)}}
 else if(a==='csave'){
  if(!S.cfg.url||!S.cfg.token)return toast('Najpierw skonfiguruj połączenie z Google w Ustawieniach');
  if(!S.jobs.length&&!await askC('Twoja obecna baza nie ma żadnych zleceń.\nNa pewno chcesz wysłać pustą bazę na Dysk Google?','Tak, wyślij','Anuluj'))return;
  toast('Wysyłanie na Dysk Google…');
  try{
    const res=await gcall({action:'save',baseVersion:S.cloudVer||'0',data:S});
    if(res.ok){
      S.cloudVer=res.version;S.cloudSyncedAt=new Date().toISOString();S.cloudDirty=false;
      save(false);render();toast('✔ Wysłano bazę na Dysk Google');
    }
  }catch(err){
    if(err.message==='conflict'){
      try{
        const curCloud=await gcall({action:'load'});
        const cloudDate=curCloud.ok&&curCloud.version!=='0'?new Date(+curCloud.version).toLocaleString('pl-PL'):'inna wersja';
        const cModal=modal(`<h3>⚠️ Konflikt wersji na Dysku Google</h3>
<p style="font-size:14px;line-height:1.5">Na Twoim Dysku Google jest inna wersja bazy:<br><b>${esc(cloudDate)}</b>.<br><br>Wybierz, co chcesz zrobić:</p>
<div class=row style="flex-direction:column;gap:8px;margin-top:12px">
 <button id=c_load style="background:#0284c7;color:#fff;text-align:left;padding:12px">⬇️ <b>Pobierz z Dysku</b> (bezpieczne – wczyta dane z chmury do telefonu/laptopa)</button>
 <button id=c_save style="background:#be123c;color:#fff;text-align:left;padding:12px">⬆️ <b>Nadpisz Dysk</b> (zastąpi plik na Dysku danymi z tego urządzenia)</button>
 <button id=c_cancel style="background:#334155;color:#fff;text-align:left;padding:12px">❌ <b>Anuluj</b> (nie rób nic, zamknij okno)</button>
</div>`);
        cModal.querySelector('#c_cancel').onclick=cModal.close;
        cModal.querySelector('#c_load').onclick=()=>{
          cModal.close();
          if(curCloud.ok&&curCloud.data){
            dl('petla-kopia-przed-pobraniem');
            const curCfg=S.cfg,curBase=S.base,curEtat=S.etat;
            S=curCloud.data;S.cloudVer=curCloud.version;S.cloudSyncedAt=new Date().toISOString();S.cloudDirty=false;
            S.cfg=S.cfg&&S.cfg.token?S.cfg:curCfg;S.base=S.base||curBase;S.etat=S.etat||curEtat;
            save(false);render();toast('✔ Pobrano bazę z Dysku Google');
          }
        };
        cModal.querySelector('#c_save').onclick=async()=>{
          cModal.close();
          const fRes=await gcall({action:'save',baseVersion:curCloud.version||'0',data:S});
          if(fRes.ok){
            S.cloudVer=fRes.version;S.cloudSyncedAt=new Date().toISOString();S.cloudDirty=false;
            save(false);render();toast('✔ Nadpisano bazę na Dysku Google');
          }
        };
      }catch(e2){toast('✖ Błąd: '+e2.message)}
    }else{toast('✖ Błąd zapisu: '+err.message)}
  }
 }
 else if(a==='cload'){
  if(!S.cfg.url||!S.cfg.token)return toast('Najpierw skonfiguruj połączenie z Google w Ustawieniach');
  toast('Sprawdzanie Dysku Google…');
  try{
    const d=await gcall({action:'load'});
    if(!d.ok)throw new Error(d.error||'błąd');
    if(!d.data){return toast('Folder „Petla” na Dysku jest jeszcze pusty – najpierw kliknij „Wyślij na Dysk”')}
    const cloudDate=d.version!=='0'?new Date(+d.version).toLocaleString('pl-PL'):'nieznana data';
    const numJobs=d.data.jobs?d.data.jobs.length:0;
    const msg='Pobranie danych z Dysku Google ZASTĄPI obecne zlecenia i kalendarz.\n\nWersja na Dysku: '+cloudDate+'\nLiczba zleceń w chmurze: '+numJobs+'\n\nPrzed pobraniem automatycznie pobiorę plik kopii obecnych danych.\nKontynuować?';
    if(await askC(msg,'Tak, pobierz','Anuluj')){
      dl('petla-kopia-przed-pobraniem');
      const curCfg=S.cfg,curBase=S.base,curEtat=S.etat;
      S=d.data;S.cloudVer=d.version;S.cloudSyncedAt=new Date().toISOString();S.cloudDirty=false;
      S.cfg=S.cfg&&S.cfg.token?S.cfg:curCfg;S.base=S.base||curBase;S.etat=S.etat||curEtat;
      save(false);render();toast('✔ Pobrano bazę z Dysku Google');
    }
  }catch(err){toast('✖ Błąd pobierania: '+err.message)}
 }
 else if(a==='oadd'){const nm=$('#newo').value.trim();if(!nm)return toast('Wpisz nazwę');if(S.ords.some(x=>x.n===nm))return toast('Taki zleceniodawca już jest');S.ords.push({n:nm});save();render();toast('Dodano: '+nm)}else if(a==='oarch'){const o=S.ords.find(x=>x.n===i);o.arch=!o.arch;save();render()}
 else if(a==='odel'){if(S.jobs.some(x=>x.ord===i))return toast('Ma zlecenia – użyj „Ukryj", wtedy historia zachowa nazwę');if(await askC('Usunąć zleceniodawcę '+i+'?','Tak, usuń')){S.ords=S.ords.filter(x=>x.n!==i);save();render()}}
 else if(a==='exp')dl('petla-kopia');else if(a==='imp')$('#file').click();
 // K3: Bezpieczny reset bazy bez kasowania tokenu, bazy ani konfiguracji etatu
 else if(a==='reset'){if(await askC('Skasować zlecenia i blokady?\nKonfiguracja Google, bazy i etatu zostanie zachowana.\nNajpierw pobiorę kopię bazy do pliku.','Tak, wyzeruj')){dl('petla-kopia-przed-resetem');S.jobs=[];S.blocks=[];S.ords=[];S.cities={'Świecie':75};save();render();toast('Wyzerowano zlecenia i blokady')}}});

document.addEventListener('change',e=>{const c=e.target.dataset?.c;if(c){S.cities[c]=+e.target.value||BASE;save()}
 // K3: Bezpieczny import starszych kopii
 if(e.target.id==='file'&&e.target.files[0]){const r=new FileReader();r.onload=async()=>{try{const d=JSON.parse(r.result);if(!Array.isArray(d.jobs)||!Array.isArray(d.blocks))throw 0;
  if(await askC('Wczytanie ZASTĄPI obecne zlecenia i kalendarz.\nUstawienia Google i etatu zostaną zachowane.\nNajpierw pobiorę kopię obecnych danych.','Tak, wczytaj')){
   dl('petla-kopia-przed-importem');
   const curCfg=S.cfg,curBase=S.base,curEtat=S.etat;
   S=d;S.ords=S.ords||[];S.cities=S.cities||{};
   S.cfg=S.cfg&&S.cfg.token?S.cfg:curCfg;S.base=S.base||curBase;S.etat=S.etat||curEtat;
   save();render();toast('Wczytano bazę');
  }}catch(x){askC('To nie jest prawidłowy plik kopii Pętli.','OK','')}e.target.value=''};r.readAsText(e.target.files[0])}});

// Płynna wyszukiwarka z debounce min. 200ms
document.addEventListener('input',e=>{if(e.target.id==='jq'){clearTimeout(jqTimer);jqTimer=setTimeout(()=>{JQ=e.target.value;const el=$('#jl');if(el)el.innerHTML=jobsList()},220)}});
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.k;if(k)SO[k]=e.target.open},true);
document.addEventListener('keydown',e=>{if(e.target.matches&&e.target.matches('input,textarea,select'))return;const o=document.querySelector('.ov');if(e.key==='Escape'&&o){if(o._onPop)o._onPop();else o.remove();return}if(o)return;
 if(e.key==='n')jobForm();else if(e.key==='f')findForm();else if(V==='cal'&&e.key==='ArrowRight'){W++;OPEN='';render()}else if(V==='cal'&&e.key==='ArrowLeft'){W--;OPEN='';render()}});
render();