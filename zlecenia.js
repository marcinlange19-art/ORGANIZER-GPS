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
 const G=[['wait','⏳ Do umówienia',L.filter(j=>j.status==='Do umówienia').sort((a,b)=>(a.created||'').localeCompare(b.created||'')),1],['appr','❓ Do zatwierdzenia',L.filter(j=>j.status==='Zaplanowane'&&j.date<t).sort(dn),1],['plan','📅 Zaplanowane',L.filter(j=>j.status==='Zaplanowane'&&j.date>=t).sort(dn),0],['done','✅ Wykonane',L.filter(j=>j.status==='Wykonane').sort((a,b)=>dn(b,a)),0],['canc','✖ Anulowane',L.filter(j=>j.status[0]==='A').sort(dn),0]];
 if(q&&!L.length)return`<div class=card><b>Nic nie pasuje do wyszukiwania</b><br><small>${S.jobs.length?'Twoje zlecenia są całe ('+S.jobs.length+'), tylko ukryte.':'Nie masz jeszcze żadnych zleceń.'}</small><div class=row><button class=p data-a=jall>Pokaż wszystkie</button></div></div>`;
 return G.map(([k,tt,l,def])=>{const sh=k==='done'&&!q?l.slice(0,40):l;return`<details data-k="g_${k}" ${(q?l.length>0:(SO['g_'+k]===undefined?def&&l.length:SO['g_'+k]))?'open':''}><summary>${tt} (${l.length})</summary>${sh.map(j=>ptaszek(j)+age(j)+card(j)).join('')||'<small>brak</small>'}${sh.length<l.length?'<small>Pokazuję 40 najnowszych – resztę znajdziesz wyszukiwarką.</small>':''}</details>`}).join('')}

function card(j){const i=` data-i="${j.id}"`,p=j.status==='Zaplanowane',isCanc=j.status[0]==='A';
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
 return`<div class=card><b>${esc(j.ord)}</b> · ${esc(j.city)}${dateTxt}${j.start?' · '+(j.fix===false?'':'🔒 ')+'<span class=m>'+j.start+'–'+hm(tm(j.start)+ +j.h)+'</span>':''}<br>${esc(j.what)} <small>(${fh(+j.h)}${j.price?' · '+j.price+' zł':''}${j.trav?' + dojazd '+j.trav+' zł':''})</small>${j.status==='Wykonane'?' ✔':''}${isCanc?' ✖':''}${j.sob&&j.status!=='Wykonane'?'<br><small style="color:var(--y)">📅 tylko soboty</small>':''}
${depInfo}
${j.formatted||j.addr?'<br><small>📍 '+esc(j.formatted||(j.addr+', '+j.city))+'</small>':''}
${j.dev?'<br><small>📦 '+esc(j.dev)+' × '+(j.qty||1)+(short(j)?' ⚠ brak w magazynie':'')+'</small>':''}
${j.note?'<br><small>💬 '+esc(j.note)+'</small>':''}
${j.person||j.phone?`<br><small>👤 1: ${esc(j.person||'')}${j.person&&j.phone?' · ':''}${esc(j.phone||'')}</small>`:''}
${j.person2||j.phone2?`<br><small>👤 2: ${esc(j.person2||'')}${j.person2&&j.phone2?' · ':''}${esc(j.phone2||'')}</small>`:''}
<div class=row>${j.phone?`<a href="tel:${esc(j.phone)}"><button class=p>☎ ${esc(j.person||'Zadzwoń')}</button></a>`:''}
${j.phone2?`<a href="tel:${esc(j.phone2)}"><button class=p style="background:#0ea5e9">☎ 2: ${esc(j.person2||'Zadzwoń')}</button></a>`:''}
${p?`<a href="https://www.google.com/maps/dir/?api=1&destination=${navDest}" target=_blank rel=noopener><button>🧭 Nawiguj</button></a>`:''}
${p?`<button data-a=done${i}>✔ Wykonane</button><button class=mb data-a=more>⋯</button><span class=more><button data-a=meet${i}>⇄ Przesuń</button><button data-a=drop${i}>↩ Wypadło</button><button data-a=canc${i}>✖ Anulowane</button><button data-a=edit${i}>✏ Edytuj</button><button class=d data-a=jdel${i}>🗑 Usuń</button></span>`:`${(j.status==='Do umówienia'||isCanc)?`<button class=p data-a=meet${i}>Umów</button>`:''}<button data-a=edit${i}>✏ Edytuj</button><button class=d data-a=jdel${i}>🗑 Usuń</button>`}</div></div>`}

function ekranZlecenia(t,w,old){
 const ords=[...new Set(S.jobs.map(j=>j.ord))].sort();
 return`<input id=jq type=search placeholder="🔍 Szukaj (zleceniodawca, miasto, ulica, co, telefon, kontakt…)" value="${esc(JQ)}">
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
<label>Status</label><select id=a_st><option value="">—</option>${opts(ST)}</select>
<label>Kontrahent</label><select id=a_ord><option value="">—</option>${opts(ords)}</select>
<label>Urządzenie z magazynu</label><select id=a_dev><option value="">—</option>${opts(devs)}</select>
<div class=row><button id=a_go>Wstaw do podglądu</button><button id=a_cen>Ceny z cennika</button></div></div>
${list.map((j,k)=>`<div class=card data-r=${k} style="background:#0b1220"><b>${esc(j.ord)} · ${esc(j.city)}</b> <small data-info></small><br><small>${esc(j.what||'')}</small>
<div class=row2 style="grid-template-columns:2fr 1fr 1fr"><input type=date data-p=date value="${j.date||''}"><input type=time data-p=start value="${j.start||''}"><input type=number data-p=price placeholder="zł" value="${j.price||''}"></div><select data-p=status>${opts(ST,j.status)}</select></div>`).join('')}
<div class=row><button id=x>Anuluj</button><button class=p id=zok>✔ Zatwierdź</button></div>`);
 const rows=[...o.querySelectorAll('[data-r]')],extra=list.map(()=>({})),el=(r,p)=>r.querySelector('[data-p='+p+']');
 const info=()=>rows.forEach((r,k)=>{const x=extra[k];r.querySelector('[data-info]').textContent=[x.ord&&'→ '+x.ord,x.dev&&'📦 '+x.dev].filter(Boolean).join(' · ')});
 o.querySelector('#a_go').onclick=()=>{rows.forEach((r,k)=>{
  if(v(o,'a_date'))el(r,'date').value=v(o,'a_date');if(v(o,'a_price'))el(r,'price').value=v(o,'a_price');if(v(o,'a_st'))el(r,'status').value=v(o,'a_st');
  if(v(o,'a_ord'))extra[k].ord=v(o,'a_ord');if(v(o,'a_dev'))extra[k].dev=v(o,'a_dev')});info();toast('Wstawiono do podglądu')};
 o.querySelector('#a_cen').onclick=()=>{let n=0;rows.forEach((r,k)=>{const c=list[k].usl&&pr(extra[k].ord||list[k].ord,list[k].usl);if(c){el(r,'price').value=c.p;n++}});toast('Ceny z cennika: '+n+' z '+rows.length+' (tylko zlecenia z wybraną usługą z cennika)')};
 o.querySelector('#zok').onclick=async()=>{
  const dates=[],zwolnione=[]; // dni, z których coś wypadło
  const bez=rows.map((r,k)=>el(r,'status').value==='Wykonane'&&!el(r,'date').value?(extra[k].ord||list[k].ord)+' · '+list[k].city:'').filter(Boolean);
  if(bez.length)return toast('Wykonane zlecenie musi mieć datę. Wpisz ją przy: '+bez.slice(0,3).join(', ')+(bez.length>3?' i '+(bez.length-3)+' innych':''));
  rows.forEach((r,k)=>{
   const j=list[k],prev={...j};
   let date=el(r,'date').value,start=el(r,'start').value,status=el(r,'status').value;
   const price=+el(r,'price').value||0;
   if(date&&status==='Do umówienia'&&date!==(prev.date||''))status='Zaplanowane';
   if(status==='Do umówienia'){date='';start='';delete j.fix;if(prev.status!==status)j.created=iso(new Date())}
   if(status==='Zaplanowane'&&!date)status='Do umówienia';
   Object.assign(j,extra[k],{date,start,status,price});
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
  j.status=set[a];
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