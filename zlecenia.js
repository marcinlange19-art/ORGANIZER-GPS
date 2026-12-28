// Zakładka Zlecenia i kafelek zlecenia
const FILTR={ord:'',od:'',doo:'',min:'',max:''},ZAZN=new Set();let TRYB=false;
const filtrOn=()=>Object.values(FILTR).some(Boolean);
function pasujace(){const q=JQ.toLowerCase(),f=FILTR;return S.jobs.filter(j=>(!q||[j.ord,j.city,j.what,j.note,j.person,j.phone,j.person2,j.phone2,j.addr,j.formatted].join(' ').toLowerCase().includes(q))
 &&(!f.ord||j.ord===f.ord)&&(!f.od||(j.date&&j.date>=f.od))&&(!f.doo||(j.date&&j.date<=f.doo))&&(f.min===''||(+j.price||0)>=+f.min)&&(f.max===''||(+j.price||0)<=+f.max))}
const ptaszek=j=>TRYB?`<label style="display:flex;gap:8px;align-items:center;margin-top:8px;font-size:15px"><input type=checkbox data-zaz="${j.id}" ${ZAZN.has(j.id)?'checked':''} style="width:24px;height:24px;margin:0"> zaznacz</label>`:'';
function fmtDatePl(d){
 if(!d)return'';
 const m=String(d).match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(!m)return esc(String(d));
 const days=['nd','pn','wt','śr','cz','pt','so'];
 const obj=typeof dt==='function'?dt(d):new Date(+m[1],+m[2]-1,+m[3]);
 if(isNaN(obj))return esc(String(d));
 return `${days[obj.getDay()]} ${m[3]}.${m[2]}.${m[1]}`;
}
function jobsList(){const t=iso(new Date()),q=JQ||filtrOn(),L=pasujace(),dn=(a,b)=>(a.date||'').localeCompare(b.date||'');
 const age=j=>{if(!(j.created&&j.status==='Do umówienia'))return'';const n=Math.round((dt(t)-dt(j.created))/864e5);return`<small style="color:${n>14?'var(--y)':'var(--m)'}">⏱ czeka od ${n} dni</small>`};
 const G=[['wait','⏳ Do umówienia',L.filter(j=>j.status==='Do umówienia').sort((a,b)=>czekamy(a)-czekamy(b)||(czekamy(a)?a.cz.d.localeCompare(b.cz.d):(a.created||'').localeCompare(b.created||''))),1],['dop','☎ Umówione, do potwierdzenia',L.filter(doPotw).sort((a,b)=>dn(a,b)||(a.start||'').localeCompare(b.start||'')),1],['appr','❓ Zrobione? Kliknij',L.filter(j=>j.status==='Zaplanowane'&&!doPotw(j)&&j.date<t).sort(dn),1],['plan','📅 Zaplanowane',L.filter(j=>j.status==='Zaplanowane'&&!doPotw(j)&&j.date>=t).sort(dn),0],['done','✅ Wykonane',L.filter(j=>j.status==='Wykonane').sort((a,b)=>dn(b,a)),0],['canc','✖ Anulowane',L.filter(j=>j.status[0]==='A').sort(dn),0]];
 if(q&&!L.length)return`<div class=card><b>Nic nie pasuje do wyszukiwania</b><br><small>${S.jobs.length?'Twoje zlecenia są całe ('+S.jobs.length+'), tylko ukryte.':'Nie masz jeszcze żadnych zleceń.'}</small><div class=row><button class=p data-a=jall>Pokaż wszystkie</button></div></div>`;
 return G.map(([k,tt,l,def])=>{const sh=k==='done'&&!q?l.slice(0,40):l;return`<details data-k="g_${k}" ${(q?l.length>0:(SO['g_'+k]===undefined?def&&l.length:SO['g_'+k]))?'open':''}><summary>${tt} (${l.length})</summary>${k==='wait'&&l.length&&!q?'<div class=row style="margin-bottom:8px"><button class=p data-a=tydz style="width:100%;font-size:16px;padding:13px">🗓 Zaplanuj tydzień</button></div>':''}${k==='dop'&&l.length?'<small>Zadzwoń do klienta i kliknij „Potwierdzone” albo „Nie pasuje”.</small>':''}${sh.map(j=>ptaszek(j)+age(j)+card(j)).join('')||'<small>brak</small>'}${sh.length<l.length?'<small>Pokazuję 40 najnowszych – resztę znajdziesz wyszukiwarką.</small>':''}</details>`}).join('')}

function card(j){const i=` data-i="${j.id}"`,p=j.status==='Zaplanowane',dp=doPotw(j),dzis=iso(new Date()),isCanc=j.status[0]==='A';
 const navDest=(j.lat&&j.lng)?`${j.lat},${j.lng}`:encodeURIComponent(j.formatted||((j.addr?j.addr+', ':'')+j.city+', Polska'));
 const dateTxt=j.date?` · <b>${fmtDatePl(j.date)}</b>`:'';
 
 // Kafelek "Musisz wyjechać o..." przy najbliższym zaplanowanym zleceniu dnia
 let depInfo='';
 const prob=p?jobProblem(j):'';
 if(prob)depInfo=`<div style="background:var(--r);color:#fff;border-radius:10px;padding:8px 10px;margin:8px 0;font-weight:800">⚠️ Kolizja: ${esc(prob)}<div class=row><button data-a=konf data-i="${j.date}">Przelicz dzień</button></div></div>`;
 else if(p&&j.start&&j.date>=iso(new Date())){
  const all=jobsOf(j.date),next=all.filter(x=>x.status==='Zaplanowane').sort((a,b)=>(a.start||'99:99').localeCompare(b.start||'99:99'))[0];
  if(next&&next.id===j.id){
   const done=all.filter(x=>x.status==='Wykonane').sort((a,b)=>(b.end||b.start||'').localeCompare(a.end||a.start||''))[0];
   const sh=getShift(j.date),skad=done?mj(done):startLoc(j.date),cel=mj(j);
   const wolny=done?doneEnd(j.date):sh==='morn'?etMornDep():sh==='sat_morn'?etSatDep():null; // od kiedy możesz jechać do domu
   const zDomu=wolny!==null&&przezDom(j.date,wolny,tm(j.start)),from=zDomu?dom():skad;
   const mins=Math.round((done||zDomu?tv(from,cel):bt(cel,j.date))*60),buf=Math.round(TB*60);
   const est=from!==cel&&!isRealPair(from,cel);
   depInfo=`<div style="background:var(--y);color:#1c1100;border-radius:10px;padding:8px 10px;margin:8px 0;font-weight:800">🚗 Musisz wyjechać o ${hm(Math.max(tm(j.start)-mins/60,0))}<br><span style="font-weight:600;font-size:13px">z: ${esc(nazwaMiejsca(from))} · ${from===cel?'na miejscu, '+mins+' min zapasu':'dojazd '+(mins-buf)+' min + '+buf+' min zapasu'}${est?' (czas szacowany)':''}</span></div>`;
  }
 }
 return`<div class="card${dp?' dop':''}">${dp?`<span class=znak>☎ DO POTWIERDZENIA</span>${j.date<=dzis?`<div style="color:var(--r);font-weight:800;margin:4px 0">⚠️ Termin ${j.date===dzis?'jest dziś':'już minął'}, a klient nie potwierdził</div>`:zaIle(j.date)<=4?`<div style="color:${zaIle(j.date)===1?'#ff7b7b':'var(--y)'};font-weight:800;margin:4px 0">${kiedyDp(j.date)}, zadzwoń do klienta</div>`:'<br>'}`:''}<b>${esc(j.ord)}</b> · ${esc(j.city)}${dateTxt}${j.start?' · '+(j.fix===false?'':'🔒 ')+'<span class=m>'+j.start+'–'+hm(tm(j.start)+ +j.h)+'</span>':''}<br>${esc(j.what)} <small>(${fh(+j.h)}${j.price?' · '+j.price+' zł':''}${j.trav?' + dojazd '+j.trav+' zł':''})</small>${j.status==='Wykonane'?' ✔':''}${isCanc?' ✖':''}${j.sob&&j.status!=='Wykonane'?'<br><small style="color:var(--y)">📅 tylko soboty</small>':''}${j.zd&&j.status!=='Wykonane'&&!isCanc?`<br><small style="color:${poTerminie(j)||j.zd<dzis?'var(--r)':'var(--y)'};font-weight:700">⏰ Zrobić do: ${fmtDatePl(j.zd)}${poTerminie(j)?' (zaplanowane później)':j.zd<dzis?' (termin minął)':''}</small>`:''}${dp&&czasySzacowane(j.date)?'<br><small>~ czasy dojazdu szacowane</small>':''}
${j.np&&j.status==='Do umówienia'?`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px"><small>nie pasowało: ${lab(j.np.d)}, ${j.np.s}</small>${j.np.d>=dzis?`<button data-a=jednak${i} style="padding:6px 10px;font-size:13px">↩ Jednak pasuje</button>`:''}</div>`:''}
${opisCz(j)?'<div style="margin-top:6px">'+opisCz(j)+'</div>':''}
${depInfo}
${j.formatted||j.addr?'<br><small>📍 '+esc(j.formatted||(j.addr+', '+j.city))+'</small>':''}
${j.dev?'<br><small>📦 '+esc(j.dev)+' × '+(j.qty||1)+(short(j)?' ⚠ brak w magazynie':'')+'</small>':''}
${j.note?'<br><small>💬 '+esc(j.note)+'</small>':''}
${j.person||j.phone?`<br><small>👤 1: ${esc(j.person||'')}${j.person&&j.phone?' · ':''}${esc(j.phone||'')}</small>`:''}
${j.person2||j.phone2?`<br><small>👤 2: ${esc(j.person2||'')}${j.person2&&j.phone2?' · ':''}${esc(j.phone2||'')}</small>`:''}
${dp?`<div class=trzy>${j.phone?`<a href="tel:${esc(j.phone)}"><button class=p>☎ Zadzwoń</button></a>`:''}<button data-a=potw${i} style="background:var(--g);color:#04210f">✔ Potwierdzone</button><button class=d data-a=niep${i}>✖ Nie pasuje</button></div>`:''}
<div class=row>${j.phone&&!dp?`<a href="tel:${esc(j.phone)}"><button class=p>☎ ${esc(j.person||'Zadzwoń')}</button></a>`:''}
${j.phone2?`<a href="tel:${esc(j.phone2)}"><button class=p style="background:#0ea5e9">☎ 2: ${esc(j.person2||'Zadzwoń')}</button></a>`:''}
${p?`<a href="https://www.google.com/maps/dir/?api=1&destination=${navDest}" target=_blank rel=noopener><button>🧭 Nawiguj</button></a>`:''}
${p?`<button data-a=done${i}>✔ Wykonane</button><button class=mb data-a=more>⋯</button><span class=more><button data-a=meet${i}>⇄ Przesuń</button>${dp?'':`<button data-a=drop${i}>↩ Wypadło</button>`}<button data-a=canc${i}>✖ Anulowane</button><button data-a=edit${i}>✏ Edytuj</button><button class=d data-a=jdel${i}>🗑 Usuń</button></span>`:`${(j.status==='Do umówienia'||isCanc)?`<button class=p data-a=meet${i}>Umów</button>`:''}${j.status==='Do umówienia'?`<button data-a=czek${i}>⏸ ${czekamy(j)?'Zmień czekanie':'Czekamy'}</button>`:''}<button data-a=edit${i}>✏ Edytuj</button><button class=d data-a=jdel${i}>🗑 Usuń</button>`}</div></div>`}

function ekranZlecenia(t,w,old){
 const ords=[...new Set(S.jobs.map(j=>j.ord))].sort();
 return`<input id=jq type=search placeholder="🔍 Szukaj (zleceniodawca, miasto, ulica, co, telefon, kontakt…)" value="${esc(JQ)}">
<div id=brak>${ramki('jobs')}</div>
<details data-k=filtr ${SO.filtr?'open':''}><summary>⚙ Filtry${filtrOn()?' (włączone)':''}</summary>
<label>Kontrahent (tylko ze zleceniami)</label><select data-f=ord><option value="">wszyscy</option>${ords.map(n=>`<option${n===FILTR.ord?' selected':''}>${esc(n)}</option>`).join('')}</select>
<label>Termin od</label><input type=date data-f=od value="${FILTR.od}"><label>Termin do</label><input type=date data-f=doo value="${FILTR.doo}">
<label>Kwota od (zł)</label><input type=number data-f=min value="${FILTR.min}"><label>Kwota do (zł)</label><input type=number data-f=max value="${FILTR.max}">
<button data-a=fclr>Wyczyść filtry</button></details>
<div class=row><button data-a=ztryb>${TRYB?'✖ Koniec zaznaczania':'☑ Zaznacz'}</button>${TRYB?`<button data-a=zall>Wszystkie pasujące</button><button class=p data-a=zedit>✏ Zmień (<span class=zn>${ZAZN.size}</span>)</button><button class=d data-a=zdel>🗑 Usuń (<span class=zn>${ZAZN.size}</span>)</button>`:''}</div>
<div id=jl>${jobsList()}</div>`;
}
const wybrane=()=>{const pass=new Set(pasujace().map(j=>j.id));return S.jobs.filter(j=>ZAZN.has(j.id)&&pass.has(j.id))};
AKCJE.fclr=async()=>{Object.keys(FILTR).forEach(k=>FILTR[k]='');ZAZN.clear();render()};
AKCJE.jall=async()=>{clearTimeout(jqTimer);JQ='';await AKCJE.fclr()};
AKCJE.ztryb=async()=>{TRYB=!TRYB;ZAZN.clear();render()};
AKCJE.zall=async()=>{pasujace().forEach(j=>ZAZN.add(j.id));render()};
AKCJE.zdel=async()=>{
 const list=wybrane();if(!list.length)return toast('Najpierw zaznacz zlecenia');
 const done=list.filter(j=>j.status==='Wykonane').length;
 if(!await askC('Usunąć na stałe zaznaczone zlecenia: '+list.length+(done?' (w tym wykonane: '+done+')':'')+'?\nNajpierw pobiorę kopię do pliku.','Tak, usuń'))return;
 dl('petla-kopia-przed-usunieciem');
 const dni=list.filter(j=>j.status==='Zaplanowane'||j.status==='Wykonane').map(j=>j.date);
 list.forEach(j=>stk(j,{}));S.jobs=S.jobs.filter(j=>!ZAZN.has(j.id));ZAZN.clear();save();render();toast('Usunięto: '+list.length);
 await checkDaysRecalc(dni);
};
AKCJE.zedit=async()=>{
 const list=wybrane().sort((a,b)=>(a.date||'9').localeCompare(b.date||'9'));if(!list.length)return toast('Najpierw zaznacz zlecenia');
 const ords=S.ords.map(x=>x.n),devs=[...new Set(S.ords.flatMap(x=>Object.keys(x.stock||{})))];
 const opts=(l,sel)=>l.map(n=>`<option${n===sel?' selected':''}>${esc(n)}</option>`).join('');
 const o=modal(`<h3>✏ Zmiana: ${list.length} zleceń</h3><small>Na dole widzisz podgląd, który możesz poprawić. Zapis dopiero po „Zatwierdź”.</small>
<div class=card style="background:#0b1220"><b>Ustaw wszystkim</b> (puste = bez zmian)
<label>Termin</label><input type=date id=a_date><label>Kwota zł</label><input type=number id=a_price>
<label>Status</label><select id=a_st><option value="">—</option>${opcjeSt()}</select>
<label>Kontrahent</label><select id=a_ord><option value="">—</option>${opts(ords)}</select>
<label>Urządzenie z magazynu</label><select id=a_dev><option value="">—</option>${opts(devs)}</select>
<div class=row><button id=a_go>Wstaw do podglądu</button><button id=a_cen>Ceny z cennika</button></div></div>
${list.map((j,k)=>`<div class=card data-r=${k} style="background:#0b1220"><b>${esc(j.ord)} · ${esc(j.city)}</b> <small data-info></small><br><small>${esc(j.what||'')}</small>
<div class=row2 style="grid-template-columns:2fr 1fr 1fr"><input type=date data-p=date value="${j.date||''}"><input type=time data-p=start value="${j.start||''}"><input type=number data-p=price placeholder="zł" value="${j.price||''}"></div><select data-p=status>${opcjeSt(doPotw(j)?DP:j.status)}</select></div>`).join('')}
<div class=row><button id=x>Anuluj</button><button class=p id=zok>✔ Zatwierdź</button></div>`);
 const rows=[...o.querySelectorAll('[data-r]')],extra=list.map(()=>({})),el=(r,p)=>r.querySelector('[data-p='+p+']');
 const info=()=>rows.forEach((r,k)=>{const x=extra[k];r.querySelector('[data-info]').textContent=[x.ord&&'→ '+x.ord,x.dev&&'📦 '+x.dev].filter(Boolean).join(' · ')});
 // inny dzień: od razu „Do potwierdzenia”, widać to na liście statusów
 const poDacie=(r,k)=>{const s=el(r,'status'),d=el(r,'date').value;if(d&&d!==(list[k].date||'')&&['Zaplanowane','Do umówienia'].includes(s.value))s.value=DP};
 rows.forEach((r,k)=>el(r,'date').addEventListener('change',()=>poDacie(r,k)));
 o.querySelector('#a_go').onclick=()=>{rows.forEach((r,k)=>{
  if(v(o,'a_date'))el(r,'date').value=v(o,'a_date');if(v(o,'a_price'))el(r,'price').value=v(o,'a_price');if(v(o,'a_st'))el(r,'status').value=v(o,'a_st');else if(v(o,'a_date'))poDacie(r,k);
  if(v(o,'a_ord'))extra[k].ord=v(o,'a_ord');if(v(o,'a_dev'))extra[k].dev=v(o,'a_dev')});info();toast('Wstawiono do podglądu')};
 o.querySelector('#a_cen').onclick=()=>{let n=0;rows.forEach((r,k)=>{const c=list[k].usl&&pr(extra[k].ord||list[k].ord,list[k].usl);if(c){el(r,'price').value=c.p;n++}});toast('Ceny z cennika: '+n+' z '+rows.length+' (tylko zlecenia z wybraną usługą z cennika)')};
 o.querySelector('#zok').onclick=async()=>{
  const dates=[],zwolnione=[]; // dni, z których coś wypadło
  const bez=rows.map((r,k)=>el(r,'status').value==='Wykonane'&&!el(r,'date').value?(extra[k].ord||list[k].ord)+' · '+list[k].city:'').filter(Boolean);
  if(bez.length)return toast('Wykonane zlecenie musi mieć datę. Wpisz ją przy: '+bez.slice(0,3).join(', ')+(bez.length>3?' i '+(bez.length-3)+' innych':''));
  rows.forEach((r,k)=>{
   const j=list[k],prev={...j};
   let date=el(r,'date').value,start=el(r,'start').value,status=el(r,'status').value;
   const price=+el(r,'price').value||0;let potw=status===DP; // „Do potwierdzenia” to zaplanowane z polem dp
   if(potw)status='Zaplanowane';
   if(date&&status==='Do umówienia'&&date!==(prev.date||'')){status='Zaplanowane';potw=true}
   if(status==='Do umówienia'){date='';start='';delete j.fix;delete j.dp;if(prev.status!==status)j.created=iso(new Date())}
   if(status==='Zaplanowane'&&!date)status='Do umówienia';
   Object.assign(j,extra[k],{date,start,status,price});
   if(potw&&status==='Zaplanowane'){j.dp=true;j.fix=false}else delete j.dp;if(status!=='Do umówienia')delete j.np;
   if(status!=='Wykonane')delete j.end;
   else if(j.end&&start&&prev.start&&start!==prev.start)j.end=koniecOd(tm(j.end)+tm(start)-tm(prev.start));
   if(status==='Zaplanowane'&&!j.start)j.start=startOf(date,j.id,mj(j),j.h,j.price,{f:j.wf,t:j.wt});
   if(status!==prev.status||j.dev!==prev.dev||j.ord!==prev.ord)stk(prev,j);
   if(wGrafiku(prev)&&(!wGrafiku(j)||j.date!==prev.date))zwolnione.push(prev.date);
   if(status==='Zaplanowane'&&(date!==prev.date||j.start!==prev.start||status!==prev.status))dates.push(date);
  });
  save();o.close();render();toast('✔ Zapisano zmiany');
  if(await checkDaysRecalc(zwolnione)&&dates.length)dates.push(...zwolnione.filter(s=>s>=iso(new Date())));
  if(dates.length){dates.sort();checkPlan(dates[0],dates[dates.length-1])}
 };
};
document.addEventListener('change',e=>{
 const id=e.target.dataset?.zaz,f=e.target.dataset?.f;
 if(id){e.target.checked?ZAZN.add(id):ZAZN.delete(id);document.querySelectorAll('.zn').forEach(x=>x.textContent=ZAZN.size)}
 if(f){FILTR[f]=e.target.value;ZAZN.clear();SO.filtr=true;render()}
});

AKCJE.drop=AKCJE.canc=async({b,a,i,j})=>{const set={drop:'Do umówienia',canc:'Anulowane przez zleceniodawcę'};
  const pv={...j},oldD=j.date;
  j.status=set[a];delete j.dp;delete j.np;
  if(a==='drop'){delete j.fix;j.date='';j.start='';j.created=iso(new Date())}
  stk(pv,j);save();render();
  if(oldD&&(a==='drop'||a==='canc'))await checkDayRecalc(oldD);
 };

AKCJE.jdel=async({b,a,i,j})=>{
  if(await askC('Usunąć to zlecenie na stałe?\n\n'+opisZl(j),'Tak, usuń')){
   const oldD=j.date,wasInCal=!!oldD&&(j.status==='Zaplanowane'||j.status==='Wykonane');
   stk(j,{});S.jobs=S.jobs.filter(x=>x.id!==i);save();render();
   if(wasInCal)await checkDayRecalc(oldD);
  }
 };

AKCJE.more=async({b,a,i,j})=>{b.closest('.card').classList.toggle('open')};

document.addEventListener('input',e=>{
 if(e.target.id==='jq'){
  clearTimeout(jqTimer);
  jqTimer=setTimeout(()=>{
   JQ=e.target.value;
   const match=new Set(pasujace().map(j=>j.id));
   for(const id of [...ZAZN]){if(!match.has(id))ZAZN.delete(id)}
   document.querySelectorAll('.zn').forEach(x=>x.textContent=ZAZN.size);
   const el=$('#jl');if(el)el.innerHTML=jobsList();
  },220);
 }
});

/* ===== POWIADOMIENIA ON / OFF =====
   Które ramki są wyłączone i od kiedy, np. {dp:'2026-12-28'}. Osobno na każdym urządzeniu: poza danymi, kopią i Dyskiem. */
const K_POW='petla3-powiadomienia',POWIAD=[['dp','☎ Do potwierdzenia','na Starcie'],['bk','👤 Brak telefonu do klienta','w Zleceniach'],['um','⏳ Do umówienia','na Starcie i w Zleceniach, razem z linijką „Pilne do umówienia”']];
let POWOFF={};try{POWOFF=JSON.parse(localStorage.getItem(K_POW))||{}}catch(_){}
AKCJE.pow=async({i})=>{
 if(POWOFF[i])delete POWOFF[i];else POWOFF[i]=iso(new Date());
 try{localStorage.setItem(K_POW,JSON.stringify(POWOFF))}catch(_){}
 // włączona pokazuje się od razu, także gdy wcześniej schował ją krzyżyk
 const r={dp:DPR,bk:BKR,um:UMR}[i];if(r&&!POWOFF[i]){r.doKiedy=0;r.dzien=''}
 render();toast((POWOFF[i]?'OFF: ':'ON: ')+POWIAD.find(x=>x[0]===i)[1]);
};

/* ===== „DO POTWIERDZENIA” ===== */
const zaIle=d=>Math.round((dt(d)-dt(iso(new Date())))/864e5);
const kiedyDp=d=>{const n=zaIle(d);return n<0?'Termin minął':n===0?'DZIŚ':n===1?'Jutro':'Za '+n+' dni'};
// Ramka na Starcie: trzy kółka z liczbą klientów do obdzwonienia, kliknięte rozwija swoją listę.
// Schowana krzyżykiem wraca po 15 minutach albo po ponownym otwarciu programu (pamięta to tylko otwarty program), najpóźniej następnego dnia
const DPR={g:-1,doKiedy:0,dzien:'',html:''};
const GRUPY_DP=[['dziś i jutro','#b91c1c','#fff','#ff7b7b'],['za 2–4 dni','#f59e0b','#1c1100','#f59e0b'],['za 5 dni i dalej','#ec4899','#1a0010','#f9a8d4']];
function ramkaDp(){
 const L=S.jobs.filter(doPotw).sort((a,b)=>a.date.localeCompare(b.date)||(a.start||'').localeCompare(b.start||''));
 if(!L.length||POWOFF.dp||DPR.doKiedy>Date.now()||DPR.dzien===iso(new Date()))return DPR.html='';
 const G=[[],[],[]];L.forEach(j=>{const n=zaIle(j.date);G[n<=1?0:n<=4?1:2].push(j)});
 const lista=DPR.g>=0?G[DPR.g]:[];
 return DPR.html=`<div class=card style="padding:10px 12px"><div style="display:flex;justify-content:space-between;align-items:center"><b>☎ Do potwierdzenia (${L.length})</b><button data-a=dpx aria-label="Schowaj przypomnienie" style="background:none;padding:0 6px;min-width:44px;font-size:18px;color:var(--m)">✕</button></div>
<div style="display:flex;gap:4px">${GRUPY_DP.map(([n,tlo,kol],i)=>`<button data-a=dpg data-i="${i}" aria-pressed=${DPR.g===i&&!!G[i].length} style="flex:1 1 0;min-width:0;background:${DPR.g===i&&G[i].length?'#334155':'none'};padding:6px 2px;font-size:12px;font-weight:400"><span style="display:flex;width:52px;height:52px;border-radius:50%;margin:0 auto 5px;align-items:center;justify-content:center;font-size:22px;font-weight:800;background:${G[i].length?tlo:'#334155'};color:${G[i].length?kol:'var(--m)'}">${G[i].length}</span>${n}</button>`).join('')}</div>
${lista.map(j=>`<div style="background:#0b1220;border-radius:10px;padding:10px;margin-top:8px">${edRam(j)}<b style="color:${GRUPY_DP[DPR.g][3]}">${kiedyDp(j.date)}</b> <small>${lab(j.date)}${j.start?' · '+j.start:''}</small><br>${opisRam(j)}
<div class=trzy>${telRam(j)}<button data-a=potw data-i="${j.id}" style="background:var(--g);color:#04210f">✔ Potwierdzone</button><button class=d data-a=niep data-i="${j.id}">✖ Nie pasuje</button></div></div>`).join('')}${linijkaUm()}</div>`;
}
// Odświeża samą ramkę, bez ruszania reszty ekranu
const pokazDp=()=>pokazRamki('home');
const odswiezRamki=()=>{pokazDp();pokazBk()};
setInterval(odswiezRamki,20000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='hidden')odswiezRamki()});
AKCJE.dpg=async({i})=>{DPR.g=DPR.g===+i?-1:+i;pokazDp()};
// Krzyżyk w ramce: r to jej stan (DPR albo BKR)
function schowajRamke(r,opis,pokaz){
 const o=modal(`<h3>Schować przypomnienie?</h3><small>${opis}</small><div class=row style="flex-direction:column;gap:8px;margin-top:12px"><button class=p id=dp15>Na 15 minut</button><button class=p id=dpot>Do ponownego otwarcia aplikacji</button><button id=x>Anuluj</button></div>`);
 o.querySelector('#dp15').onclick=()=>{r.doKiedy=Date.now()+9e5;o.close();pokaz()};
 o.querySelector('#dpot').onclick=()=>{r.dzien=iso(new Date());o.close();pokaz()};
}
AKCJE.dpx=async()=>schowajRamke(DPR,'Zlecenia zostają w swoich dniach i w Zleceniach, w grupie „Umówione, do potwierdzenia”.',pokazDp);

/* ===== „BRAK TELEFONU DO KLIENTA” =====
   Ramka w Zleceniach. Kontakt wpisuje się od razu tutaj, do tych samych pól co w edycji. */
const BKR={g:-1,doKiedy:0,dzien:'',html:'',szkic:{}}; // szkic: wpisane, jeszcze niezapisane, żeby odświeżenie ekranu ich nie skasowało
const GRUPY_BK=[...GRUPY_DP.slice(0,2),['od 5 dni',...GRUPY_DP[2].slice(1)],['bez terminu','#0284c7','#fff','#7dd3fc']];
const brakTel=j=>!/\d/.test((j.phone||'')+(j.phone2||''))&&(j.status==='Do umówienia'&&!czekamy(j)||j.status==='Zaplanowane'&&j.date>=iso(new Date()));
const poleBk=(j,k,n,p)=>`<label style="min-width:0">${n}<input data-bf=${k} type=search ${k.startsWith('phone')?'inputmode=tel':''} autocomplete=off placeholder="${p}" value="${esc((BKR.szkic[j.id]||{})[k]??j[k]??'')}" style="margin:2px 0 0;padding:9px"></label>`;
function ramkaBk(){
 const L=S.jobs.filter(brakTel).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.start||'').localeCompare(b.start||'')||(a.created||'').localeCompare(b.created||''));
 if(!L.length||POWOFF.bk||BKR.doKiedy>Date.now()||BKR.dzien===iso(new Date()))return BKR.html='';
 const G=[[],[],[],[]];L.forEach(j=>{const n=j.date?zaIle(j.date):0;G[j.status==='Do umówienia'?3:n<=1?0:n<=4?1:2].push(j)});
 const lista=BKR.g>=0?[...G[BKR.g]].sort((a,b)=>doPotw(b)-doPotw(a)):[],dwa='display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px;max-width:460px';
 return BKR.html=`<div class=card style="padding:10px 12px"><div style="display:flex;justify-content:space-between;align-items:center"><b>👤 Brak telefonu do klienta (${L.length})</b><button data-a=bkx aria-label="Schowaj przypomnienie" style="background:none;padding:0 6px;min-width:44px;font-size:18px;color:var(--m)">✕</button></div>
<div style="display:flex;gap:3px">${GRUPY_BK.map(([n,tlo,kol],i)=>`<button data-a=bkg data-i="${i}" aria-pressed=${BKR.g===i&&!!G[i].length} style="flex:1 1 0;min-width:0;background:${BKR.g===i&&G[i].length?'#334155':'none'};padding:6px 1px;font-size:12px;font-weight:400"><span style="display:flex;width:46px;height:46px;border-radius:50%;margin:0 auto 5px;align-items:center;justify-content:center;font-size:20px;font-weight:800;background:${G[i].length?tlo:'#334155'};color:${G[i].length?kol:'var(--m)'}">${G[i].length}</span>${n}</button>`).join('')}</div>
${lista.map(j=>{const dwie=(BKR.szkic[j.id]||{}).dwie??!!j.person2;return`<div data-bk="${j.id}" style="background:#0b1220;border-radius:10px;padding:10px;margin-top:8px">${edRam(j)}${doPotw(j)?'<span class=znak>☎ DO POTWIERDZENIA</span><br>':''}<b style="color:${GRUPY_BK[BKR.g][3]}">${j.date?kiedyDp(j.date):'Do umówienia'}</b>${j.date?` <small>${lab(j.date)}${j.start?' · '+j.start:''}</small>`:''}<br><b>${esc(j.ord)}</b> · ${esc(j.city)}${j.addr?'<small>, '+esc(j.addr)+'</small>':''}${j.what?'<br><small>'+esc(j.what)+'</small>':''}
<div style="${dwa}">${poleBk(j,'person','Osoba 1','np. szef')}${poleBk(j,'phone','Telefon 1','')}</div>
<div data-dwie style="${dwa}${dwie?'':';display:none'}">${poleBk(j,'person2','Osoba 2','np. kierowca')}${poleBk(j,'phone2','Telefon 2','')}</div>
<div style="${dwa}"><button data-a=bk2 data-i="${j.id}" style="padding:10px 4px;font-size:13px">${dwie?'－ Schowaj drugą':'＋ Druga osoba'}</button><button class=p data-a=bks data-i="${j.id}" style="padding:10px 4px;font-size:13px">Zapisz kontakt</button></div></div>`}).join('')}${linijkaUm()}</div>`;
}
// W trakcie pisania ramka się nie odświeża
const pokazBk=()=>pokazRamki('jobs');
const szkicBk=i=>BKR.szkic[i]=BKR.szkic[i]||{};
document.addEventListener('input',e=>{const k=e.target.dataset?.bf,w=k&&e.target.closest('[data-bk]');if(w)szkicBk(w.dataset.bk)[k]=e.target.value});
AKCJE.bkg=async({i})=>{BKR.g=BKR.g===+i?-1:+i;pokazRamki('jobs',true)};
AKCJE.bk2=async({b,i})=>{const w=b.closest('[data-bk]').querySelector('[data-dwie]'),pokaz=w.style.display==='none';w.style.display=pokaz?'grid':'none';b.textContent=pokaz?'－ Schowaj drugą':'＋ Druga osoba';szkicBk(i).dwie=pokaz};
AKCJE.bks=async({b,i,j})=>{
 if(!j)return;
 const n={};b.closest('[data-bk]').querySelectorAll('[data-bf]').forEach(p=>n[p.dataset.bf]=p.value.trim());
 if(!Object.values(n).some(Boolean))return toast('Wpisz telefon albo osobę');
 Object.assign(j,n);delete BKR.szkic[i];save();render();
 toast(brakTel(j)?'Zapisano osobę. Dalej brakuje telefonu':'✔ Zapisano kontakt');
};
AKCJE.bkx=async()=>schowajRamke(BKR,'Telefon dopiszesz też w każdej chwili przez „Edytuj”.',pokazBk);

/* ===== „DO UMÓWIENIA” =====
   Druga w kolejce: pojawia się, gdy ważniejszej ramki (Start: „Do potwierdzenia”, Zlecenia: „Brak telefonu”) nie ma albo jest schowana.
   skok: zakładka, w której otwarto ją z czerwonej linijki „Pilne do umówienia” */
const UMR={g:-1,doKiedy:0,dzien:'',html:'',skok:''};
const GRUPY_UM=[['pilne','#b91c1c','#fff','#ff7b7b'],['7–14 dni','#f59e0b','#1c1100','#f59e0b'],['świeże','#0284c7','#fff','#7dd3fc']];
const lezy=j=>{const n=j.created?-zaIle(j.created.slice(0,10)):0;return n>0?n:0};
const ileDni=n=>n+(n===1?' dzień':' dni');
// 0 pilne: minęło „Czekamy”, do „Zrobić do” najwyżej 7 dni albo leży ponad 14 dni
const grupaUm=j=>j.cz||j.zd&&zaIle(j.zd)<=7||lezy(j)>14?0:lezy(j)>=7?1:2;
const listaUm=()=>S.jobs.filter(j=>j.status==='Do umówienia'&&!czekamy(j)).sort((a,b)=>(a.zd||'9').localeCompare(b.zd||'9')||(a.created||'').localeCompare(b.created||''));
const schowanaUm=()=>!!POWOFF.um||UMR.doKiedy>Date.now()||UMR.dzien===iso(new Date());
const opisCz=j=>!j.cz||j.status!=='Do umówienia'?'':czekamy(j)?`<b style="color:#7dd3fc;font-size:14px">⏸ czekamy do ${lab(j.cz.d)}</b>${j.cz.p?' <small>· '+esc(j.cz.p)+'</small>':''}`:`<b style="color:#ff7b7b;font-size:14px">⏰ Czekanie minęło ${lab(j.cz.d)}</b>${j.cz.p?' <small>· '+esc(j.cz.p)+'</small>':''}`;
// Wspólne dla ramek: „Edytuj” w rogu, opis zlecenia i telefon
const edRam=j=>`<button data-a=edit data-i="${j.id}" style="float:right;margin:0 0 4px 8px;padding:8px 10px;font-size:13px">✏ Edytuj</button>`;
const opisRam=j=>{const tel=[j.phone,j.phone2].filter(Boolean).join(', '),kto=[j.person,j.person2].filter(Boolean).join(', ');return`<b>${esc(j.ord)}</b> · ${esc(j.city)}${j.addr?'<small>, '+esc(j.addr)+'</small>':''}${j.what?'<br><small>'+esc(j.what)+'</small>':''}${kto||tel?'<br><small>👤 '+esc([kto,tel].filter(Boolean).join(' · '))+'</small>':''}${j.note?'<br><small>💬 '+esc(j.note)+'</small>':''}`};
const telRam=j=>{const nr=[j.phone,j.phone2].find(x=>/\d/.test(x||''));return nr?`<a href="tel:${esc(nr)}"><button class=p>☎ Zadzwoń</button></a>`:`<button data-a=edit data-i="${j.id}" style="background:none;border:2px solid var(--r);color:#ff7b7b;font-size:12px;padding:10px 0">Brak telefonu</button>`};
function linijkaUm(){
 const n=schowanaUm()?0:listaUm().filter(j=>grupaUm(j)===0).length;
 return n?`<button data-a=umpil style="display:block;width:100%;margin-top:10px;background:none;border:2px solid var(--r);color:#ff7b7b;text-align:left">⏳ Pilne do umówienia: ${n} ›</button>`:'';
}
function ramkaUm(wroc){
 const L=listaUm();
 if(!L.length||schowanaUm())return UMR.html='';
 const G=[[],[],[]];L.forEach(j=>G[grupaUm(j)].push(j));
 const lista=UMR.g>=0?G[UMR.g]:[];
 return UMR.html=`<div class=card style="padding:10px 12px">${wroc?`<button data-a=umwr style="padding:8px 12px;font-size:14px">← ${wroc}</button>`:''}<div style="display:flex;justify-content:space-between;align-items:center"><b>⏳ Do umówienia (${L.length})</b><button data-a=umx aria-label="Schowaj przypomnienie" style="background:none;padding:0 6px;min-width:44px;font-size:18px;color:var(--m)">✕</button></div>
<div style="display:flex;gap:4px">${GRUPY_UM.map(([n,tlo,kol],i)=>`<button data-a=umg data-i="${i}" aria-pressed=${UMR.g===i&&!!G[i].length} style="flex:1 1 0;min-width:0;background:${UMR.g===i&&G[i].length?'#334155':'none'};padding:6px 2px;font-size:12px;font-weight:400"><span style="display:flex;width:52px;height:52px;border-radius:50%;margin:0 auto 5px;align-items:center;justify-content:center;font-size:22px;font-weight:800;background:${G[i].length?tlo:'#334155'};color:${G[i].length?kol:'var(--m)'}">${G[i].length}</span>${n}</button>`).join('')}</div>
${lista.map(j=>{const n=j.zd?zaIle(j.zd):0;return`<div data-um-id="${j.id}" style="background:#0b1220;border-radius:10px;padding:10px;margin-top:8px">${edRam(j)}<b style="color:${GRUPY_UM[UMR.g][3]}">${lezy(j)?'Leży '+ileDni(lezy(j)):'Od dzisiaj'}</b>${j.zd?`<br><small style="color:${n<=7?'#ff7b7b':'var(--y)'};font-weight:700">⏰ Zrobić do: ${lab(j.zd)} (${n<0?'termin minął':n===0?'dziś':n===1?'jutro':'za '+n+' dni'})</small>`:''}${j.cz?'<br>'+opisCz(j):''}<br>${opisRam(j)}
<div class=trzy>${telRam(j)}<button class=p data-a=meet data-i="${j.id}">Umów</button><button data-a=czek data-i="${j.id}">⏸ Czekamy</button></div></div>`}).join('')}</div>`;
}
// Jedna ramka naraz
function ramki(w){
 const a=w==='home'?ramkaDp():ramkaBk(),skok=UMR.skok===w,u=ramkaUm(skok&&a?(w==='home'?'Do potwierdzenia':'Brak telefonu'):'');
 return RAMKI[w]=skok&&u?u:a||u;
}
const RAMKI={home:'',jobs:''};
// W trakcie pisania w ramce nic się nie odświeża (chyba że kliknięto kółko)
function pokazRamki(w,zawsze){
 const a=$(w==='home'?'#dopr':'#brak'),bylo=RAMKI[w];
 if(!a||!zawsze&&a.contains&&a.contains(document.activeElement)&&document.activeElement.dataset.bf)return;
 if(ramki(w)!==bylo||zawsze)a.innerHTML=RAMKI[w];
}
AKCJE.umg=async({i})=>{UMR.g=UMR.g===+i?-1:+i;odswiezRamki()};
AKCJE.umpil=async()=>{UMR.skok=V;UMR.g=0;pokazRamki(V,true)};
AKCJE.umwr=async()=>{UMR.skok='';UMR.g=-1;pokazRamki(V,true)};
AKCJE.umx=async()=>schowajRamke(UMR,'Zlecenia zostają w Zleceniach, w grupie „Do umówienia”. Schowasz też czerwoną linijkę „Pilne do umówienia”.',()=>{UMR.skok='';odswiezRamki()});
// „Czekamy”: odkłada zlecenie bez terminu do wybranego dnia
AKCJE.czek=async({j})=>{
 if(!j||j.status!=='Do umówienia')return;
 const dzis=iso(new Date()),t1=add(dzis,7),t2=add(dzis,14),trwa=czekamy(j);
 const o=modal(`<h3>⏸ Czekamy</h3><b>${esc(j.ord)} · ${esc(j.city)}</b><br><small>Do wybranego dnia zlecenie nie będzie się przypominać. Potem wróci na czerwono.</small>
<label for=cz_p style="display:block;margin-top:10px">Powód (nieobowiązkowy)</label><input id=cz_p type=search autocomplete=off placeholder="np. auto w naprawie" value="${esc(j.cz?j.cz.p:'')}">
<div style="display:flex;flex-direction:column;gap:8px"><button class=p id=cz_1>Tydzień, do ${lab(t1)}</button><button class=p id=cz_2>2 tygodnie, do ${lab(t2)}</button></div>
<label for=cz_d style="display:block;margin-top:12px">Albo do wybranego dnia</label><div style="display:flex;gap:8px;align-items:center"><input id=cz_d type=date style="margin:0;flex:1 1 auto;min-width:0;width:auto" value="${trwa?j.cz.d:''}"><button id=cz_ok>Zapisz datę</button></div>
<div class=row style="margin-top:14px"><button id=x>Anuluj</button>${j.cz?'<button id=cz_n>▶ Już nie czekamy</button>':''}</div>`);
 const zapis=async d=>{
  if(!d||d<=dzis)return toast('Wybierz dzień od jutra');
  if(j.zd&&d>j.zd&&!await askC('Czekanie skończy się po „Zrobić do” ('+lab(j.zd)+').\nZapisać mimo to?','Zapisz mimo to','Wróć'))return;
  j.cz={d,p:v(o,'cz_p')};save();o.close();render();toast('⏸ Czekamy do '+lab(d));
 };
 o.querySelector('#cz_1').onclick=()=>zapis(t1);o.querySelector('#cz_2').onclick=()=>zapis(t2);
 o.querySelector('#cz_ok').onclick=()=>zapis(v(o,'cz_d'));
 const n=o.querySelector('#cz_n');if(n)n.onclick=()=>{delete j.cz;save();o.close();render();toast('Zlecenie znowu się przypomina')};
};
AKCJE.potw=async({j})=>{delete j.dp;j.fix=true;save();render();toast('✔ Potwierdzone: '+lab(j.date)+' '+j.start)};
// Klientowi nie pasuje: wraca do „Do umówienia”. Termin zostaje jako notatka, niczego nie blokuje
AKCJE.niep=async({j})=>{
 const d=j.date;
 j.np={d,s:j.start};j.status='Do umówienia';j.date='';j.start='';delete j.dp;delete j.fix;j.created=iso(new Date()); // liczy się czas od powrotu
 save();render();toast('Wróciło do „Do umówienia”');
 if(d>=iso(new Date()))await checkDayRecalc(d);
};
// Klient oddzwonił, że tamten termin jednak pasuje
AKCJE.jednak=async({j})=>{
 const{d,s}=j.np,h=+j.h||1,okno={f:j.wf,t:j.wt};
 await znajdzPunkt(j);await ensureDayPairs(d,mj(j));
 const zapis=(start,pewne)=>{j.date=d;j.start=start;j.status='Zaplanowane';delete j.np;if(pewne)j.fix=true;else{j.fix=false;j.dp=true}save();render()};
 const cf=conflict(d,mj(j),h,j.id,j.price,s,okno);
 if(!cf){zapis(s,true);return toast('✔ Potwierdzone: '+lab(d)+' '+s)}
 const sl=slot(d,mj(j),h,j.id,j.price,okno,true);
 if(!sl){if(await askC(lab(d)+' '+s+' jest już niedostępne: '+cf+'.\nW tym dniu nie ma innej wolnej godziny.','Szukaj innego terminu','Zamknij'))findForm(j);return}
 if(await askC(lab(d)+' '+s+' jest już niedostępne: '+cf+'.\nW tym dniu pasuje godzina '+hm(sl.start)+'.\n\nZapisać ją jako „do potwierdzenia”?','Tak, '+hm(sl.start),'Anuluj')){zapis(hm(sl.start),false);toast('Zapisane do potwierdzenia: '+lab(d)+' '+hm(sl.start))}
};

/* ===== „ZAPLANUJ TYDZIEŃ” =====
   Liczy planujDni (reguly.js), tutaj jest tylko okno. Nic się nie zapisuje przed „Zatwierdź”. */
AKCJE.tydz=async()=>{
 const dzis=iso(new Date());
 const o=modal(`<h3>🗓 Zaplanuj tydzień</h3><small>To tylko propozycja. Nic się nie zapisze, dopóki nie klikniesz „Zatwierdź”.</small>
<div style="display:flex;gap:8px;margin-top:8px"><div style="flex:3 1 0;min-width:0"><label for=t_od>Od dnia</label><input id=t_od type=date value="${add(mon(dzis),7)}"></div><div style="flex:2 1 0;min-width:0"><label for=t_ile>Na ile</label><select id=t_ile><option value=1>1 tydzień</option><option value=2>2 tygodnie</option></select></div></div>
<div id=t_res></div><div class=row><button id=x>Anuluj</button><button class=p id=t_ok disabled>✔ Zatwierdź</button></div>`);
 const res=o.querySelector('#t_res'),ok=o.querySelector('#t_ok');
 let nr=0,plan=null;
 const wybrane=dz=>dz.nowe.filter(x=>x.tak).map(x=>x.j);
 const dzienHtml=(dz,k)=>{
  const w=wybrane(dz),u=ulozDzien(dz.s,w,dz.start),rz=[...u.jobs].sort(byStart),stare=rz.filter(j=>!dz.nowe.some(x=>x.j.id===j.id)),niet=dz.nowe.filter(x=>!x.tak);
  const kwota=rz.reduce((a,j)=>a+rvj(j),0),[b,f]=pcol(kwota),sh=getShift(dz.s);
  u.jobs.forEach(j=>{const x=dz.nowe.find(y=>y.j.id===j.id);if(x)x.start=j.start});
  const wiersz=(j,x)=>`<label class="pt${x&&!x.tak?' nie':''}">${x?`<input type=checkbox data-tz="${j.id}" data-dz=${k} ${x.tak?'checked':''}>`:'<span style="width:24px;flex:none;text-align:center">📌</span>'}<span><b>${x&&!x.tak?'':j.start+' '}${esc(j.city)}</b> · ${esc(j.ord)}${x?'':' <small>(już w grafiku)</small>'}<br><small>${esc(j.what||'')}${j.what?' · ':''}${fh(+j.h||1)} · ${rvj(j)?Math.round(rvj(j))+' zł':'<b style="color:var(--y)">brak kwoty</b>'}</small>${x?(j.zd?`<br><small style="color:${dz.s>j.zd?'var(--r)':'var(--y)'};font-weight:700">⏰ Zrobić do: ${lab(j.zd)}${dz.s>j.zd?' (termin minie wcześniej)':''}</small>`:'')+(j.np?`<br><small>nie pasowało: ${lab(j.np.d)}, ${j.np.s}</small>`:'')+(x.samotny?'<br><small style="color:var(--y)">🚗 daleki wyjazd do jednego zlecenia</small>':''):''}</span></label>`;
  return`<div class=card style="background:#0b1220"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><b style="font-size:17px">${lab(dz.s)}</b>${kwota?`<span style="background:${b};color:${f};padding:3px 9px;border-radius:8px;font-weight:800">${Math.round(kwota)} zł</span>`:''}</div>
<small>${stare.length?'dokładam do dnia, który już masz':'nowy dzień'}${sh==='morn'?' · po I zmianie':sh==='aft'?' · przed II zmianą':''}</small>
${rz.map(j=>wiersz(j,dz.nowe.find(x=>x.j.id===j.id))).join('')}${niet.map(x=>wiersz(x.j,x)).join('')}
${rz.length?`<small style="display:block;margin-top:6px;font-weight:700;color:${u.long?'var(--y)':'var(--g)'}">${sh==='aft'?'🏭 dojazd do pracy':'🏁 powrót'} ok. ${hm(u.ret)}${u.long?' (dłuższy dzień)':''} · jazda ok. ${fh(u.trav/60)}</small>`:''}</div>`};
 const pokaz=()=>{
  const dni=plan.dni.map(dzienHtml).join(''),ile=plan.dni.reduce((a,d)=>a+wybrane(d).length,0),zl=plan.dni.flatMap(wybrane).reduce((a,j)=>a+rvj(j),0),dn=plan.dni.filter(d=>wybrane(d).length).length;
  res.innerHTML=`<p style="margin:10px 0"><b>Wybrane zlecenia: ${ile}</b> · dni: ${dn} · ${zlote(zl)} zł</p>${plan.szac?'<p style="color:var(--y);font-weight:700;margin:8px 0">⚠️ Część czasów dojazdu jest szacowana (brak zasięgu albo odpowiedzi Google). Program sprawdzi je sam, gdy będzie zasięg.</p>':''}${dni||'<p>Nie znalazłem wolnego miejsca w tym okresie.</p>'}${S.jobs.some(czekamy)?'<small>⏸ Pominięte, bo czekamy: '+S.jobs.filter(czekamy).length+'</small>':''}
${plan.reszta.length?`<h3>Nie zmieściły się (${plan.reszta.length})</h3><small>Zostają w „Do umówienia”.</small>${plan.reszta.map(({j,powod})=>`<div class=pt><span><b>${esc(j.city)}</b> · ${esc(j.ord)}<br><small style="color:${j.zd?'var(--r)':'var(--y)'}">${esc(powod)}</small></span></div>`).join('')}`:''}`;
  ok.disabled=!ile;ok.textContent='✔ Zatwierdź'+(ile?' ('+ile+')':'');
  res.querySelectorAll('[data-tz]').forEach(c=>c.onchange=()=>{const x=plan.dni[+c.dataset.dz].nowe.find(y=>y.j.id===c.dataset.tz);x.tak=c.checked;pokaz()});
 };
 const licz=async()=>{
  const moje=++nr,od=v(o,'t_od');plan=null;ok.disabled=true;ok.textContent='✔ Zatwierdź';
  if(!/^20\d\d-\d\d-\d\d$/.test(od)){res.innerHTML='<p>Wybierz datę.</p>';return}
  if(add(od,7*+v(o,'t_ile')-1)<dzis){res.innerHTML='<p>Ta data już minęła. Wybierz późniejszą.</p>';return}
  res.innerHTML='<p>⏳ Układam dni, chwilę to potrwa…</p>';
  await czekaj(30);
  const p=await planujPewne(od,7*+v(o,'t_ile'),()=>moje===nr);
  if(moje!==nr||!p)return;
  plan=p;pokaz();
 };
 o.querySelector('#t_od').onchange=licz;o.querySelector('#t_ile').onchange=licz;
 ok.onclick=()=>{
  if(!plan)return;
  let n=0;
  plan.dni.forEach(d=>d.nowe.filter(x=>x.tak).forEach(x=>{
   const j=S.jobs.find(y=>y.id===x.j.id);if(!j||j.status!=='Do umówienia')return;
   Object.assign(j,{status:'Zaplanowane',date:d.s,start:x.start,fix:false,dp:true});delete j.np;n++;
  }));
  if(!n)return;
  save();o.close();SO.g_dop=true;render();toast('✔ W grafiku, do potwierdzenia: '+n);
  dokladneCzasy();
 };
 await licz();
};