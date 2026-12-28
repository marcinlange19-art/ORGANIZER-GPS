// Zakładka Kalendarz: dni, blokady, zmiany, wykonanie
const dniOd=(a,b)=>{const l=[];for(let s=a;s<=b&&l.length<370;s=add(s,1))l.push(s);return l};

function blockForm(b){b=b||{};const o=modal(`<h3>⛔ Blokada czasu</h3><label>Od dnia</label><input id=f type=date value="${b.from||iso(new Date())}"><label>Do dnia</label><input id=t type=date value="${b.to||''}">
<label>Od godziny (puste = cały dzień)</label><input id=s type=time value="${b.s||''}"><label>Do godziny</label><input id=e type=time value="${b.e||''}"><label>Opis</label><input id=n type=search value="${esc(b.note)}">
<div class=row><button id=x>Anuluj</button><button class=p id=ok>Zapisz</button></div>`);
 o.querySelector('#ok').onclick=async()=>{
  const n={...b,from:v(o,'f'),to:v(o,'t'),s:v(o,'s'),e:v(o,'e'),note:v(o,'n')};
  if(!n.from)return toast('Wpisz datę');
  if(n.to&&n.to<n.from)return toast('„Do dnia” jest wcześniej niż „Od dnia”. Popraw datę');
  if(!n.to)n.to=n.from;
  if(!!n.s!==!!n.e)return toast('Wpisz obie godziny albo żadnej');
  if(n.s&&n.e&&n.e<=n.s)return toast('Godzina zakończenia musi być późniejsza niż rozpoczęcia');
  const pozno=dniOd(n.from,n.to).map(s=>[s,poPracyBlokada(s,n)]).find(x=>x[1]);
  if(pozno&&!await askC('⚠️ '+lab(pozno[0])+': '+pozno[1]+'.\n\nZapisać mimo to?','Zapisz mimo to','Popraw godziny'))return;
  if(n.id)S.blocks=S.blocks.map(x=>x.id===n.id?n:x);
  else{n.id='b'+Date.now();S.blocks.push(n)}
  save();o.close();render();checkPlan(n.from,n.to);
 };
}

// Naprawa białego ekranu przy zmianach: data-zm zamiast data-v
function shiftModal(s){
 S.etat.days=S.etat.days||{}; // stara kopia może nie mieć listy klikniętych dni
 const cur=getShift(s),isOv=S.etat.days&&S.etat.days[s];
 const mDep=S.etat.mornDepart||'14:00',sDep=S.etat.satDepart||'14:00',aArr=S.etat.targetArrival||'13:45';
 const o=modal(`<h3>⚙️ Zmiana w dniu ${lab(s)}</h3>
<small>Ustal, jak pracujesz w ten dzień:</small>
<div class=row style="flex-direction:column;gap:8px;margin-top:12px">
 <button type=button data-zm=morn style="background:${cur==='morn'?'var(--a)':'#334155'};text-align:left">☀️ I zmiana (rano · wyjazd po ${mDep})</button>
 <button type=button data-zm=aft style="background:${cur==='aft'?'var(--p)':'#334155'};text-align:left">🌙 II zmiana (popołudnie · zjazd na bramę na ${aArr})</button>
 <button type=button data-zm=off style="background:${!cur&&isOv?'var(--g)':'#334155'};text-align:left">🏖️ Wolne od etatu / urlop (cały dzień na montaże)</button>
 <button type=button data-zm=sat_morn style="background:${cur==='sat_morn'?'#d97706':'#334155'};text-align:left">💼 Pracująca sobota na etacie (wyjazd po ${sDep})</button>
 ${isOv?`<button type=button data-zm=reset style="background:#475569;text-align:left">🔄 Przywróć domyślny cykl</button>`:''}
</div>
<div class=row><button id=x>Anuluj</button></div>`);
 o.querySelectorAll('[data-zm]').forEach(b=>{b.onclick=()=>{
  const mode=b.dataset.zm;
  if(mode==='reset')delete S.etat.days[s];
  else S.etat.days[s]=mode;
  save();o.close();render();toast('Zaktualizowano grafik dla '+lab(s));checkPlan(s,s);
 }});
}

function doneForm(j){const o=modal(`<h3>✔ Wykonane</h3><p>${esc(opisZl(j))}</p><label>Godzina zakończenia (zmień, jeśli inna niż w planie)</label><input id=end type=time value="${j.start?hm(tm(j.start)+ +j.h):''}"><div class=row><button id=x>Anuluj</button><button class=p id=ok>Zatwierdź</button></div>`);
 o.querySelector('#ok').onclick=async()=>{const end=v(o,'end'),pv={...j};let sh=0;if(end&&j.start){const d=Math.round((tm(end)-(tm(j.start)+ +j.h))*60);if(d>0){const l=jobsOf(j.date,j.id).filter(x=>x.status==='Zaplanowane'&&!isFix(x)&&x.start&&tm(x.start)>=tm(j.start));if(l.length&&await askC('Kolejne zlecenia tego dnia ('+l.length+') przesunąć o '+d+' min?','Tak, przesuń','Nie')){l.forEach(x=>x.start=hm(tm(x.start)+d/60));sh=1}}j.end=end}
  j.status='Wykonane';delete j.dp;stk(pv,j);save();o.close();render();if(sh)toast('Kolejne zlecenia przesunięte');checkPlan(j.date,j.date)}}

const rvj=j=>(+j.price||0)+(+j.trav||0);

function sumR(a,b){let d=0,p=0;S.jobs.forEach(j=>{if(j.date>=a&&j.date<=b){if(j.status==='Wykonane')d+=rvj(j);else if(j.status==='Zaplanowane')p+=rvj(j)}});return{d,p}}

const wdc=(a,b)=>{let n=0;for(let s=a;s<=b;s=add(s,1)){const w=dt(s).getDay();if(w>0&&w<6&&!hol1(s))n++}return n};

const zlote=x=>String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g,'\u00a0');

// Kółko: pełne = plan, jasne = wykonane, ciemniejsze = zaplanowane. „ma” to kwota, która powinna już być, od niej zależy kolor
function bub(lbl,r,plan,ma,malo){
 const suma=r.d+r.p,col=suma>=ma?'#22c55e':suma>=ma*malo?'#f59e0b':'#ef4444',dp=Math.min(r.d/plan,1)*100,pp=Math.min(suma/plan,1)*100;
 return`<div style="text-align:center;flex:1 1 0;min-width:0;max-width:124px"><div style="aspect-ratio:1;border-radius:50%;background:conic-gradient(${col} 0 ${dp}%,${col}77 ${dp}% ${pp}%,#334155 ${pp}% 100%);display:flex;align-items:center;justify-content:center"><div style="width:78%;height:78%;border-radius:50%;background:var(--bg);display:flex;flex-direction:column;align-items:center;justify-content:center;white-space:nowrap"><b style="font-size:18px;line-height:1.2">${zlote(suma)}</b><small style="font-size:11px">z ${zlote(plan)} zł</small></div></div><b>${lbl}</b></div>`}

function bubbles(t){const m0=t.slice(0,8)+'01',m1=iso(new Date(+t.slice(0,4),+t.slice(5,7),0,12)),w0=mon(t),w1=add(w0,6),
 dniT=Math.max(wdc(w0,w1),1),dniM=Math.max(wdc(m0,m1),1),planT=Math.max(Math.round(S.plan.m*dniT/dniM/10)*10,10),
 opis=(c,n)=>`<span style="white-space:nowrap"><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:${c};margin-right:5px"></i>${n}</span>`;
 return`<div style="display:flex;gap:10px;justify-content:center;margin:10px 0 4px">${bub('Dziś',sumR(t,t),S.plan.d,S.plan.d,.5)}${bub('Tydzień',sumR(w0,w1),planT,planT*Math.min(wdc(w0,t)/dniT,1),.7)}${bub('Miesiąc',sumR(m0,m1),S.plan.m,S.plan.m*Math.min(wdc(m0,t)/dniM,1),.7)}</div><small style="display:flex;gap:16px;justify-content:center;margin-bottom:10px">${opis('#22c55e','wykonane')}${opis('#22c55e77','zaplanowane')}</small>`}

function returnInfo(s,js,baseName){
 if(!js.length)return'';
 const last=js[js.length-1],cel=getShift(s)==='aft'?`🏭 Dojazd do pracy (${esc(wp())})`:`🏠 Powrót do ${esc(baseName)}`;
 const hasEnd=last.status==='Wykonane'&&last.end;
 if(!last.start&&!hasEnd)return cel;
 try{
  const endH=hasEnd?tm(last.end):tm(last.start)+(+last.h||1)+.25;
  const backH=last.city?(+bb(mj(last),s)||0):0;
  if(!Number.isFinite(endH))return cel;
  return`${cel} ok. ${hm(endH+backH)}`;
 }catch(_){
  return cel;
 }
}

// Wykonane nie zajmują miejsca na Starcie i w Kalendarzu: jeden mały kafelek na dzień. W liczeniu czasu i kwot nic się nie zmienia
function kafelekWyk(js,cp){
 const w=js.filter(j=>j.status==='Wykonane'),zl=w.reduce((a,j)=>a+rvj(j),0);
 return w.length?`<div class=chip style="border-left:4px solid var(--g);${cp?'':'padding:8px 10px;font-size:14px;'}"><b style="color:var(--g)">✔ Wykonane: ${w.length}</b>${zl?' · '+zlote(zl)+' zł':''}</div>`:'';
}
function day(s,tag,cp){const c=cap(s),L=load(s),js=jobsOf(s).sort((a,b)=>(a.start||'').localeCompare(b.start||'')),bl=S.blocks.filter(b=>s>=b.from&&s<=b.to),hl=hol1(s),p=c?L.tot/c:0,col=!c?'#475569':p>1?'var(--r)':p>.7?'var(--y)':'var(--g)';
 const sh=getShift(s),isOv=S.etat.days&&S.etat.days[s];
 const shBadge=etatDziala(s)?`<button data-a=shov data-i="${s}" style="padding:2px 7px;font-size:11px;min-height:auto;line-height:1.2;background:${sh==='morn'?'#0284c7':sh==='aft'?'#8b5cf6':sh==='sat_morn'?'#d97706':'#10b981'};color:#fff;border-radius:6px;margin-left:4px">${sh==='morn'?'☀️ I zm':sh==='aft'?'🌙 II zm':sh==='sat_morn'?'💼 Sobota':'🏖️ Wolne'}${isOv?' ✏️':''}</button>`:'';
 const plJobs=js.filter(j=>j.status==='Zaplanowane');
 const baseName=S.base||'Bydgoszcz';
 // brakujące adresy i czasy na dziś i dalej: pytamy Google w tle, o to samo najwyżej raz na 10 minut
 if(S.cfg.url&&S.cfg.token&&js.length&&s>=iso(new Date())){
  const m=miejscaDnia(s),k=s+m.join('|')+js.filter(bezPunktu).map(adrKlucz).join('|');
  if(!(WARMING[k]>Date.now()-6e5)&&(js.some(bezPunktu)||paryZ(m).some(([a,b])=>!isRealPair(a,b)))){WARMING[k]=Date.now();ensureDayPairs(s)}
 }
 return`${cp?'<div data-a=opd data-i="'+s+'" style="cursor:pointer">':''}<h3>${tag?tag+' · ':''}${lab(s)} ${shBadge} ${js.length?`<button data-a=druk data-i="${s}" style="padding:2px 9px;font-size:13px;min-height:32px">🖨 Drukuj</button> `:''}${hl?'<small>🎌 '+esc(hl)+'</small>':dt(s).getDay()==0?'<small>wolne</small>':''}</h3>${L.tot?`${rev(js,L)}<small>${fh(L.tot)}${c?' z '+fh(c):''} (dojazd ${fh(L.trav)})</small><div class=bar><i style="width:${Math.min(p*100,100)}%;background:${col}"></i></div>`:''}
${cp?'':bl.map(b=>`<div class=card>⛔ <b>${esc(b.note||'Blokada')}</b> <small>${b.from===b.to?'':b.from.slice(5)+' – '+b.to.slice(5)+' · '}${b.s?b.s+'–'+b.e:'cały dzień'}</small>${poPracyBlokada(s,b)?'<br><small style="color:var(--r);font-weight:700">⚠️ '+esc(poPracyBlokada(s,b))+'</small>':''}<div class=row><button data-a=bed data-i="${b.id}">✏ Edytuj</button><button class=d data-a=bdel data-i="${b.id}">Usuń</button></div></div>`).join('')}${cp?bl.map(b=>'<div class=chip>⛔ '+esc(b.note||'Blokada')+'</div>').join('')+js.filter(j=>j.status!=='Wykonane').map(j=>'<div class="chip'+(doPotw(j)?' dop':'')+'">'+(doPotw(j)?'☎ ':'')+(j.start||'')+' '+esc(j.city)+' · '+esc(j.ord)+'</div>').join('')+kafelekWyk(js,true)+'</div>':js.filter(j=>j.status!=='Wykonane').map(card).join('')+kafelekWyk(js)+(js.length?`<small style="color:var(--m);display:block;margin:4px 0 6px">${returnInfo(s,js,baseName)}</small>`:'')+(js.length||bl.length?'':'<small>Wolny dzień</small>')+`<div class=row>${plJobs.length>=2?`<button class=p data-a=sched_day data-i="${s}">⚡ Ułóż godziny dnia</button>`:''}${grp(s).length?`<button class=p data-a=ordd data-i="${s}">🧭 Ułóż kolejność w mieście</button>`:''}<button class=p data-a=addd data-i="${s}">➕ Zlecenie na ten dzień</button><button class=p data-a=blkd data-i="${s}">⛔ Blokada</button><button data-a=opd data-i="${s}">Zwiń</button></div>`}`}

function ekranKalendarz(t,w,old){let h='';
 {const m=add(mon(t),W*7);h=`<div class=row><button data-a=wprev>◀</button><button data-a=wnow>Dziś</button><button data-a=wnext>▶</button><button class=p data-a=badd>⛔ Blokada</button><button class=p data-a=add>➕ Zlecenie</button><label style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700;color:var(--t)">📅 Idź do dnia<input type=date id=kal_d style="width:auto;margin:0;padding:8px 10px"></label></div><h3>${ml(m)}${ml(m)!==ml(add(m,6))?' / '+ml(add(m,6)):''}</h3><small>${lab(m)} – ${lab(add(m,6))}</small><br>${wsum(m)}<div class=wk>${[0,1,2,3,4,5,6].map(i=>{const d=add(m,i);return`<div class="${d===OPEN?'dx':''}" style="${d===t?'outline:2px solid var(--a);border-radius:12px;padding:3px':''}">${d===OPEN?'<div class=oc>'+day(d,'',true)+'</div><div class=of>'+day(d,'',false)+'</div>':day(d,'',true)}</div>`}).join('')}</div>${OPEN>=m&&OPEN<=add(m,6)?'<div class=opanel>'+day(OPEN,'',false)+'</div>':''}`}
 return h;
}

AKCJE.badd=async({b,a,i,j})=>{blockForm();};

AKCJE.shov=async({b,a,i,j})=>{shiftModal(i);};

AKCJE.done=async({b,a,i,j})=>{doneForm(j);};

// „Idź do dnia”: pokazuje tydzień z wybraną datą i rozwija ten dzień
function idzDoDnia(d){
 if(!/^20\d\d-\d\d-\d\d$/.test(d))return; // rok jeszcze w trakcie pisania
 W=Math.round((dt(mon(d))-dt(mon(iso(new Date()))))/6048e5);OPEN=d;render();
 const p=$('.dx');if(p&&p.scrollIntoView)p.scrollIntoView({block:'start'});
}
document.addEventListener('change',e=>{if(e.target.id==='kal_d')idzDoDnia(e.target.value)});

AKCJE.wprev=async({b,a,i,j})=>{W--;OPEN='';render()};

AKCJE.wnext=async({b,a,i,j})=>{W++;OPEN='';render()};

AKCJE.wnow=async({b,a,i,j})=>{W=0;OPEN=iso(new Date());render()};

AKCJE.bed=async({b,a,i,j})=>{blockForm(S.blocks.find(x=>x.id===i));};

AKCJE.bdel=async({b,a,i,j})=>{const x=S.blocks.find(k=>k.id===i);if(x&&await askC('Usunąć tę blokadę?\n\n'+opisBl(x),'Tak, usuń')){S.blocks=S.blocks.filter(x=>x.id!==i);save();render()}};

AKCJE.opd=async({b,a,i,j})=>{OPEN=OPEN===i?'':i;render()};

AKCJE.blkd=async({b,a,i,j})=>{blockForm({from:i,to:i});};

// Wydruk listy zleceń z jednego dnia
AKCJE.druk=async({i})=>{
 let box=$('#wydruk');if(!box){box=document.createElement('div');box.id='wydruk';document.body.appendChild(box)}
 const js=jobsOf(i).sort((a,b)=>(a.start||'').localeCompare(b.start||''));
 const sum=js.reduce((a,j)=>a+(+j.price||0)+(+j.trav||0),0);
 box.innerHTML=`<h2>Zlecenia: ${lab(i)}.${i.slice(0,4)}</h2><table><tr><th>Godzina</th><th>Kontrahent, adres</th><th>Co zrobić</th><th>Kontakt</th><th>Kwota</th></tr>${js.map(j=>`<tr><td><b>${j.start||''}</b>${j.status==='Wykonane'?' ✔':''}${doPotw(j)?'<br>do potwierdzenia':''}</td><td><b>${esc(j.ord)}</b><br>${esc(j.formatted||[j.city,j.addr].filter(Boolean).join(', '))}</td><td>${esc(j.what||'')}${j.dev?'<br>📦 '+esc(j.dev)+' × '+(j.qty||1):''}${j.note?'<br>'+esc(j.note):''}</td><td>${[[j.person,j.phone],[j.person2,j.phone2]].map(p=>esc(p.filter(Boolean).join(' '))).filter(Boolean).join('<br>')}</td><td>${(+j.price||0)+(+j.trav||0)||''}</td></tr>`).join('')}</table><p>Razem: ${Math.round(sum)} zł</p>`;
 window.print();
};