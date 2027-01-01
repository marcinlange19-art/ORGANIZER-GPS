// Zakładka Kalendarz: dni, blokady, zmiany, wykonanie
const dniOd=(a,b)=>{const l=[];for(let s=a;s<=b&&l.length<370;s=add(s,1))l.push(s);return l};

function blockForm(b){b=b||{};const o=modal(`<h3>⛔ Blokada czasu</h3><label>Od dnia</label><input id=f type=date value="${b.from||iso(new Date())}"><label>Do dnia</label><input id=t type=date value="${b.to||''}">
<label>Od godziny (puste = cały dzień)</label><input id=s type=time value="${b.s||''}"><label>Do godziny</label><input id=e type=time value="${b.e||''}"><label>Opis</label><input id=n type=search value="${esc(b.note)}">
<label for=gdzie>Gdzie będę (puste = w domu)</label><input id=gdzie type=search autocomplete=off placeholder="np. Toruń, Szosa Chełmińska 17" value="${esc(b.city?(b.formatted||b.city+(b.addr?', '+b.addr:'')):'')}"><div id=geostat></div>
<div class=row><button id=x>Anuluj</button><button class=p id=ok>Zapisz</button></div>`);
 const puste={city:'',addr:'',postal:'',lat:null,lng:null,formatted:''},pg=o.querySelector('#gdzie');
 let geo=b.city?{city:b.city,addr:b.addr||'',postal:b.postal||'',lat:b.lat??null,lng:b.lng??null,formatted:b.formatted||''}:puste;
 attachGeoBox(pg,o.querySelector('#geostat'),g=>{geo={...g,city:normCity(g.city)}},pg.value,()=>{geo=puste});
 o.querySelector('#ok').onclick=async()=>{
  const n={...b,from:v(o,'f'),to:v(o,'t'),s:v(o,'s'),e:v(o,'e'),note:v(o,'n')};
  if(!n.from)return toast('Wpisz datę');
  if(n.to&&n.to<n.from)return toast('„Do dnia” jest wcześniej niż „Od dnia”. Popraw datę');
  if(!n.to)n.to=n.from;
  if(!!n.s!==!!n.e)return toast('Wpisz obie godziny albo żadnej');
  if(n.s&&n.e&&n.e<=n.s)return toast('Godzina zakończenia musi być późniejsza niż rozpoczęcia');
  ['city','addr','postal','lat','lng','formatted'].forEach(k=>delete n[k]);
  if(pg.value.trim()){const g=zPola(pg,geo);if(!g.city)return toast('Nie rozpoznaję miejsca. Wybierz adres z listy albo wyczyść pole');Object.assign(n,g,{formatted:geo.formatted||''});await znajdzPunkt(n)}
  const pozno=dniOd(n.from,n.to).map(s=>[s,poPracyBlokada(s,n)]).find(x=>x[1]);
  if(pozno&&!await askC('⚠️ '+lab(pozno[0])+': '+pozno[1]+'.\n\nZapisać mimo to?','Zapisz mimo to','Popraw godziny'))return;
  if(n.id)S.blocks=S.blocks.map(x=>x.id===n.id?n:x);
  else{n.id='b'+Date.now();S.blocks.push(n)}
  save();o.close();render();if(n.city)for(const s of dniOd(n.from,n.to).filter(s=>jobsOf(s).length))await ensureDayPairs(s);checkPlan(n.from,n.to);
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

// „Wykonane” jednym kliknięciem, bez pytań. Koniec według planu, poprawia się go w „Edytuj”.
// Kolejność klikania zapisuje stk() w polu kl: od ostatnio klikniętego zlecenia liczy się dalsza trasa
function wykonane(j){
 const pv={...j},m=zapamietaj();
 if(j.start)j.end=koniecOd(tm(j.start)+ +j.h);
 j.pw={dp:!!j.dp,fix:j.fix!==false}; // do cofnięcia drugim kliknięciem
 j.status='Wykonane';delete j.dp;stk(pv,j);save();render();cofka(m,'✔ Wykonane: '+j.city);checkPlan(j.date,j.date);
 // ostatnie zlecenie dnia
 if(!POWOFF.fv&&!jobsOf(j.date).some(x=>x.status==='Zaplanowane'))oknoFaktur(true);
}
// Drugie kliknięcie „Wykonane”: zlecenie wraca do tego, co było przed nim
async function cofnijWyk(j){
 if(j.fv&&j.fv!=='nie'&&!await askC('Faktura za to zlecenie jest już odhaczona jako wystawiona.\nCofnąć „Wykonane” mimo to?','Tak, cofnij','Zostaw'))return;
 const m=zapamietaj(),pv={...j},p=j.pw;
 j.status='Zaplanowane';delete j.end;if(p){j.fix=p.fix;if(p.dp){j.dp=true;j.fix=false}}
 stk(pv,j);save();render();cofka(m,'Cofnięte „Wykonane”: '+j.city);
}

function sumR(a,b){let d=0,p=0;S.jobs.forEach(j=>{if(j.date>=a&&j.date<=b){if(j.status==='Wykonane')d+=rvj(j);else if(j.status==='Zaplanowane')p+=rvj(j)}});return{d,p}}

const wdc=(a,b)=>{let n=0;for(let s=a;s<=b;s=add(s,1)){const w=dt(s).getDay();if(w>0&&w<6&&!hol1(s))n++}return n};

const zlote=x=>String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g,'\u00a0');

function returnInfo(s,js,baseName,dokad){
 if(!js.length)return'';
 const last=kolejDnia(s).pop()||js[js.length-1],cel=dokad?'':getShift(s)==='aft'?`🏭 Dojazd do pracy (${esc(wp())})`:`🏠 Powrót do ${esc(baseName)}`;
 const hasEnd=last.status==='Wykonane'&&last.end;
 if(!last.start&&!hasEnd)return cel;
 try{
  let endH=last.status==='Wykonane'?doneEnd(s):tm(last.start)+(+last.h||1)+.25,skad=last.city?mj(last):'';
  blokiPoza(s).forEach(b=>{if(tm(b.e)>endH){endH=tm(b.e);skad=mjB(b)}}); // dzień kończy się na blokadzie poza domem
  const backH=skad?(dokad?odM(dokad,skad)/60+TB:+bb(skad,s)||0):0;
  if(!Number.isFinite(endH))return cel;
  return`${cel?cel+' ':''}ok. ${hm(endH+backH)}`;
 }catch(_){
  return cel;
 }
}

// Wykonane nie zajmują miejsca na Starcie i w Kalendarzu: jeden mały kafelek na dzień, stuknięty rozwija listę. W liczeniu czasu i kwot nic się nie zmienia
const ROZW={};
function kafelekWyk(js,s){
 const w=js.filter(j=>j.status==='Wykonane').sort((a,b)=>koniecZl(a)-koniecZl(b)),zl=w.reduce((a,j)=>a+rvj(j),0);
 return w.length?`<button class=wyk data-a=wykr data-i="${s}" aria-expanded=${!!ROZW[s]} style="border-left-color:${kolSt('fak')}">${ROZW[s]?'▾':'▸'} <b style="color:var(--g)">✔ Wykonane: ${w.length}</b>${zl?' · '+zlote(zl)+' zł':''}</button>${ROZW[s]?kafle(w,true):''}`:'';
}
AKCJE.wykr=async({i})=>{ROZW[i]=!ROZW[i];render()};
// Powrót na koniec dnia. Stuknięcie włącza nawigację pod adres firmy (na II zmianie do zakładu). Gdy jest wpisany dom, są dwa kafelki: do firmy i do domu
const punktAdr=k=>{const p=punkt(k);return p?p.lat+','+p.lng:encodeURIComponent((k===baza()?[S.base,S.baseAdr]:k===dom()?[S.dom,S.domAdr]:[miasto(k)]).filter(Boolean).join(', ')+', Polska')};
const urlDo=k=>'https://www.google.com/maps/dir/?api=1&destination='+punktAdr(k);
function liniaPowrotu(s,js,tr){
 if(!js.length||!tr.powrot)return'';
 const k=tr.powrot.do,z=tr.powrot.z,koniec=s===iso(new Date())&&js.every(j=>j.status==='Wykonane');
 if(maDom()&&k===baza()){
  const kaf=(t,m)=>{const e=z!==m&&!isRealPair(z,m);return`<a class=powr href="${urlDo(m)}" target=_blank rel=noopener><b>${t}</b><b>${returnInfo(s,js,'',m)}</b><small>${z===m?'na miejscu':'🧭 '+fh(minJ(z,m)/60)+kmT(z,m)+(e?' (szacowany)':'')}</small></a>`};
  return`<div class=trasa>${koniec?'🏁 Koniec na dziś. ':''}🚗 Powrót z: ${esc(nazwaMiejsca(z))}</div><div class=powr2>${kaf('🏢 Do firmy',k)}${kaf('🏠 Do domu',dom())}</div>`;
 }
 return`<a class=powr href="${urlDo(k)}" target=_blank rel=noopener><b>${koniec?'🏁 Koniec na dziś. ':''}${returnInfo(s,js,S.base||'Bydgoszcz')}</b><br><small>🚗 ${opisTrasy(tr.powrot)} · 🧭 nawiguj</small></a>`;
}
// Jazda na blokadę poza domem: od poprzedniego zlecenia albo z początku dnia
function dojazdBl(s,b){
 if(!b.s||!b.city)return'';
 const x=ivs(s).filter(x=>x.b<=tm(b.s)+.25+1e-9&&x.a<tm(b.s)).pop(),z=x?x.city:startLoc(s),k=mjB(b);
 return liniaTrasy({z,do:k,min:minJ(z,k),est:z!==k&&!isRealPair(z,k)});
}
// „Dziś” na Starcie jest rozwijane, na początku zwinięte. Zwinięte też mówi, co zostało, o której wyjechać i czy jest kolizja
let DZISO=false;
AKCJE.dzis=async()=>{DZISO=!DZISO;render()};
const skrotDnia=(s,pl,bl)=>`<small>${pl.length?'do zrobienia: '+pl.length+' · '+[...new Set(pl.map(j=>j.city))].map(esc).join(', '):jobsOf(s).length?'wszystko wykonane':''}</small>${bl.map(b=>`<br><small>⛔ ${esc(b.note||'Blokada')} ${godzBl(b)}</small>`).join('')}${dayProblems(s).length?'<br><b style="color:#ff7b7b">⚠️ kolizja</b>':''}${pl.map(wyjazd).join('')}`;
// Jeden dzień. pelny: osobny ekran dnia z dużymi guzikami, inaczej skrót na Starcie
function day(s,tag,pelny){const c=cap(s),L=load(s),js=jobsOf(s).sort((a,b)=>(a.start||'').localeCompare(b.start||'')),bl=S.blocks.filter(b=>s>=b.from&&s<=b.to),hl=hol1(s),p=c?L.tot/c:0,col=!c?'#475569':p>1?'var(--r)':p>.7?'var(--y)':'var(--g)';
 const plJobs=js.filter(j=>j.status==='Zaplanowane');
 // brakujące adresy i czasy na dziś i dalej: pytamy Google w tle, o to samo najwyżej raz na 10 minut
 if(S.cfg.url&&S.cfg.token&&js.length&&s>=iso(new Date())){
  const m=miejscaDnia(s),k=s+m.join('|')+js.filter(bezPunktu).map(adrKlucz).join('|');
  if(!(WARMING[k]>Date.now()-6e5)&&(js.some(bezPunktu)||paryZ(m).some(([a,b])=>!isRealPair(a,b)))){WARMING[k]=Date.now();ensureDayPairs(s)}
 }
 const tr=trasaDnia(s),guz=(a,t,kl='')=>`<button${kl?` class=${kl}`:''} data-a=${a} data-i="${s}">${t}</button>`;
 const tyt=`${tag?tag+' · ':''}${lab(s)}`;
 // Na Starcie dzień jest kaflem. Góra „Dziś” (data, święto, kwota, pasek) rozwija i zwija, góra „Jutra” i pustego dnia otwiera dzień
 const wolny=js.length||bl.length?'':'<small>Wolny dzień</small>';
 const roz=!pelny&&tag==='Dziś'&&!!(js.length||bl.length);
 const gora_=`${pelny?'':`<div class="card dzs${roz&&DZISO?' otw':''}"><div class=dzs_g data-a=${roz?'dzis':'opd'} data-i="${s}">`}<h3 class=dn_h>${pelny?`<span>${tyt}</span>`:roz?`<button class=dn data-a=dzis data-i="${s}" aria-expanded=${DZISO}>${DZISO?'▾':'▸'} ${tyt}</button>`:`<button class=dn data-a=opd data-i="${s}">${tyt} <small>›</small></button>`} ${plakZm(s)} ${hl?'<small>🎌 '+esc(hl)+'</small>':dt(s).getDay()==0?'<small>wolne</small>':''}</h3>${L.tot?`${rev(js,L)}<small>${fh(L.tot)}${c?' z '+fh(c):''} (dojazd ${fh(L.trav)})</small><div class=bar><i style="width:${Math.min(p*100,100)}%;background:${col}"></i></div>`:''}${pelny?'':wolny+(roz&&!DZISO?skrotDnia(s,plJobs,bl)+'</div></div>':'</div>')}`;
 if(roz&&!DZISO)return gora_;
 return gora_+`${bl.map(b=>`<div class=card>⛔ <b>${esc(b.note||'Blokada')}</b> <small>${b.from===b.to?'':b.from.slice(5)+' – '+b.to.slice(5)+' · '}${b.s?b.s+'–'+b.e:'cały dzień'}</small>${b.s?`<br><small>📍 ${b.city?esc(b.city+(b.addr?', '+b.addr:'')):'w domu'}</small>`:''}${dojazdBl(s,b)}${poPracyBlokada(s,b)?'<br><small style="color:var(--r);font-weight:700">⚠️ '+esc(poPracyBlokada(s,b))+'</small>':''}${pelny?`<div class=row><button data-a=bed data-i="${b.id}">✏ Edytuj</button><button class=d data-a=bdel data-i="${b.id}">Usuń</button></div>`:''}</div>`).join('')}${kafelekWyk(js,s)}${kafle(plJobs,true,j=>wyjazd(j)||liniaTrasy(tr.id[j.id]))}${liniaPowrotu(s,js,tr)}${pelny?`${wolny}
<div class=siat style="margin-top:12px">${guz('addd','➕ Dodaj zlecenie','p')}${guz('findd','📞 Znajdź termin')}${plJobs.length>=2?guz('sched_day','⚡ Ułóż godziny dnia'):''}${grp(s).length?guz('ordd','🧭 Ułóż kolejność w mieście'):''}${plJobs.length?`<a href="${urlTrasy(plJobs)}" target=_blank rel=noopener><button>🧭 Nawiguj trasę</button></a>`:''}${js.length?guz('druk','🖨 Drukuj'):''}${guz('blkd','⛔ Zablokuj dzień')}</div>`:(roz?`<button class=dalej data-a=opd data-i="${s}">Cały dzień ›</button>`:'')+'</div>'}`}
const plakZm=s=>{if(!etatDziala(s))return'';const sh=getShift(s),isOv=S.etat.days&&S.etat.days[s];return`<button data-a=shov data-i="${s}" style="padding:2px 7px;font-size:11px;min-height:auto;line-height:1.2;background:${sh==='morn'?'#0284c7':sh==='aft'?'#8b5cf6':sh==='sat_morn'?'#d97706':'#10b981'};color:#fff;border-radius:6px;margin-left:4px">${sh==='morn'?'☀️ I zm':sh==='aft'?'🌙 II zm':sh==='sat_morn'?'💼 Sobota':'🏖️ Wolne'}${isOv?' ✏️':''}</button>`};
// Cała trasa w Mapach: od miejsca, gdzie stoisz, przez kolejne zlecenia. Mapy na telefonie przyjmują 3 punkty po drodze i cel
function urlTrasy(l){
 const r=l.slice().sort(byStart).slice(0,szeroki()?10:4),k=r.pop();
 return urlNaw(k)+'&travelmode=driving'+(r.length?'&waypoints='+r.map(cel).join('%7C'):'');
}

/* ===== KALENDARZ =====
   Telefon: 7 dni jako kafelki, stuknięty otwiera ekran dnia (DZ). Laptop: 7 kolumn, wybrany dzień (OPEN) pod spodem. */
let DZ='',SKAD='cal',PRZEW=0;
function kafelDnia(s){
 const js=jobsOf(s).sort((a,b)=>(a.start||'').localeCompare(b.start||'')),bl=S.blocks.filter(b=>s>=b.from&&s<=b.to),hl=hol1(s),dzis=s===iso(new Date()),zl=js.reduce((a,j)=>a+rvj(j),0),[b,f]=pcol(zl),w=js.filter(j=>j.status==='Wykonane').length,zle=dayProblems(s).length,wolne=dt(s).getDay()===0||!!hl;
 const sh=getShift(s),zm=etatDziala(s)&&sh?`<small>${{morn:'☀️ I zm',aft:'🌙 II zm',sat_morn:'💼 sobota'}[sh]}</small>`:'';
 return`<button class="dzk${dzis?' dzis':''}${s===OPEN?' otw':''}" data-a=opd data-i="${s}"${wolne&&!js.length?' style="opacity:.6"':''}><span class=dzk_d><b>${lab(s)}</b>${dzis?'<small>dziś</small>':''}${zm}</span><span class=dzk_t>${bl.map(x=>`<span style="color:#ff7b7b">⛔ ${esc(x.note||'Blokada')}${x.s?' '+x.s+'–'+x.e:''}</span><br>`).join('')}${hl?`<small>🎌 ${esc(hl)}</small>${js.length?'<br>':''}`:''}${zle?'<b style="color:#ff7b7b">⚠️ kolizja</b><br>':''}${js.length?`${[...new Set(js.map(j=>j.city))].map(esc).join(', ')}<br>${js.map(j=>`<i class=kr style="background:${kolZl(j)}"></i>`).join('')}<small>${w===js.length?'wszystko wykonane':'zleceń: '+js.length}</small>`:bl.length||hl?'':`<small>${wolne?'niedziela':'wolny'}</small>`}</span>${zl?`<span class=dzk_z style="background:${b};color:${f}">${zlote(zl)} zł</span>`:''}</button>`;
}
function ekranDnia(s){
 const t=iso(new Date());
 return`<div class=wroc><button data-a=zdnia>← ${SKAD==='home'?'Start':'Kalendarz'}</button><span>${s===t?'':ml(s)}</span></div>${day(s,s===t?'Dziś':s===add(t,1)?'Jutro':'',true)}`;
}
function ekranKalendarz(t){
 if(DZ&&!szeroki())return ekranDnia(DZ);
 const m=add(mon(t),W*7),k=add(m,6);
 return`<div class=tyg><button data-a=wprev aria-label="Poprzedni tydzień">◀</button><span><b>${lab(m).slice(3)} – ${lab(k).slice(3)}.${k.slice(0,4)}</b><br>${wsum(m)}</span><button data-a=wnext aria-label="Następny tydzień">▶</button></div>
<div class=siat style="margin-top:8px"><button data-a=wnow${W?' class=p':''}>Dziś</button><button data-a=tydz>🗓 Zaplanuj tydzień</button></div>
<div class=wk>${[0,1,2,3,4,5,6].map(i=>kafelDnia(add(m,i))).join('')}</div>${szeroki()&&OPEN>=m&&OPEN<=k?'<div class=opanel>'+day(OPEN,'',true)+'</div>':''}
<div class=row style="align-items:center;margin-top:14px"><label style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700;color:var(--t)">📅 Idź do dnia<input type=date id=kal_d style="width:auto;margin:0;padding:8px 10px"></label><button data-a=add>➕ Zlecenie</button><button data-a=badd>⛔ Blokada</button></div>`;
}

AKCJE.badd=async({b,a,i,j})=>{blockForm();};

AKCJE.shov=async({b,a,i,j})=>{shiftModal(i);};

AKCJE.done=async({b,a,i,j})=>{if(j.status==='Wykonane')await cofnijWyk(j);else wykonane(j)};

// Otwiera dzień: na telefonie jego ekran, na laptopie pod tygodniem
const tydzZ=d=>Math.round((dt(mon(d))-dt(mon(iso(new Date()))))/6048e5);
function otworzDzien(d,skad){SKAD=skad;V='cal';W=tydzZ(d);OPEN=d;DZ=d;render()}
function zDnia_(){DZ='';if(SKAD==='home')V='home';SKAD='cal';render();if(window.scrollTo)window.scrollTo(0,PRZEW)}
function idzDoDnia(d){
 if(!/^20\d\d-\d\d-\d\d$/.test(d))return; // rok jeszcze w trakcie pisania
 otworzDzien(d,'cal');if(!szeroki())naGore();
}
AKCJE.zdnia=async()=>zDnia_();
document.addEventListener('change',e=>{if(e.target.id==='kal_d')idzDoDnia(e.target.value)});

AKCJE.wprev=async()=>{W--;DZ='';render()};

AKCJE.wnext=async()=>{W++;DZ='';render()};

AKCJE.wnow=async()=>{W=0;DZ='';OPEN=iso(new Date());render()};

AKCJE.bed=async({b,a,i,j})=>{blockForm(S.blocks.find(x=>x.id===i));};

AKCJE.bdel=async({b,a,i,j})=>{const x=S.blocks.find(k=>k.id===i);if(x&&await askC('Usunąć tę blokadę?\n\n'+opisBl(x),'Tak, usuń')){S.blocks=S.blocks.filter(x=>x.id!==i);save();render()}};

AKCJE.opd=async({i})=>{
 if(szeroki()&&V==='cal'){OPEN=OPEN===i?'':i;SKAD='cal';return render()}
 if(window.scrollY!==undefined)PRZEW=window.scrollY;
 otworzDzien(i,V==='home'?'home':'cal');
 if(!szeroki())naGore();else{const p=$('.opanel');if(p&&p.scrollIntoView)p.scrollIntoView({block:'start'})}
};
// Obrócony telefon albo zmienione okno: przełącza układ, gdy nic nie jest otwarte
let BYL_SZER=szeroki();
window.addEventListener('resize',()=>{if(szeroki()===BYL_SZER)return;BYL_SZER=szeroki();if(!document.querySelector('.ov')&&V==='cal')render()});

AKCJE.blkd=async({b,a,i,j})=>{blockForm({from:i,to:i});};

// Wydruk listy zleceń z jednego dnia
AKCJE.druk=async({i})=>{
 let box=$('#wydruk');if(!box){box=document.createElement('div');box.id='wydruk';document.body.appendChild(box)}
 const js=jobsOf(i).sort((a,b)=>(a.start||'').localeCompare(b.start||''));
 const sum=js.reduce((a,j)=>a+rvj(j),0);
 box.innerHTML=`<h2>Zlecenia: ${lab(i)}.${i.slice(0,4)}</h2><table><tr><th>Godzina</th><th>Kontrahent, adres</th><th>Co zrobić</th><th>Kontakt</th><th>Kwota</th></tr>${js.map(j=>`<tr><td><b>${j.start||''}</b>${j.status==='Wykonane'?' ✔':''}${doPotw(j)?'<br>do potwierdzenia':''}</td><td><b>${esc(j.ord)}</b><br>${esc(j.formatted||[j.city,j.addr].filter(Boolean).join(', '))}</td><td>${esc(j.what||'')}${j.dev?'<br>📦 '+esc(j.dev)+' × '+(j.qty||1):''}${j.note?'<br>'+esc(j.note):''}</td><td>${[[j.person,j.phone],[j.person2,j.phone2]].map(p=>esc(p.filter(Boolean).join(' '))).filter(Boolean).join('<br>')}</td><td>${rvj(j)||''}</td></tr>`).join('')}</table><p>Razem: ${Math.round(sum)} zł</p>`;
 window.print();
};