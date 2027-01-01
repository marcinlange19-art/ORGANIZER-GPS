// Zakładka Zlecenia i kafelek zlecenia
const FILTR={ord:[],od:'',doo:'',min:'',max:''},ZAZN=new Set();let TRYB=false,WYBF=false,LISTAZ=false; // WYBF: rozwinięte kafelki firm, LISTAZ: rozwinięta lista „Zafakturowane”
const filtrDK=()=>!!(FILTR.od||FILTR.doo||FILTR.min||FILTR.max),filtrOn=()=>FILTR.ord.length>0||filtrDK();
const filtruj=(l,bezFirm)=>{const f=FILTR;return l.filter(j=>(bezFirm||!f.ord.length||f.ord.includes(j.ord))&&(!f.od||(j.date&&j.date>=f.od))&&(!f.doo||(j.date&&j.date<=f.doo))&&(f.min===''||cenaJ(j)>=+f.min)&&(f.max===''||cenaJ(j)<=+f.max))};
// Szukanie: bez wielkości i polskich liter, słowa w dowolnej kolejności, cyfry bez względu na spacje i kreski między nimi
const bezOg=t=>String(t||'').toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,''),zwarte=t=>t.replace(/(\d)[\s-]+(?=\d)/g,'$1');
function szukacz(q){
 const s=bezOg(q).trim(),cyfry=/^\+?[\d\s-]+$/.test(s),sl=(cyfry?[zwarte(s)]:s.split(/\s+/)).filter(Boolean);
 return pola=>{const p=pola.map(bezOg),t=p.join('\n')+'\n'+p.map(zwarte).join('\n');return sl.every(x=>t.includes(x)||t.includes(zwarte(x)))};
}
const znajdz=(l,q)=>{const f=szukacz(q);return l.filter(j=>f([j.ord,j.nr,j.city,j.what,j.note,j.person,j.phone,j.person2,j.phone2,j.addr,j.formatted]))};
// Szukanie przegląda wszystkie zlecenia i nie patrzy na filtry
const pasujace=()=>JQ.trim()?znajdz(S.jobs,JQ):filtruj(S.jobs);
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
// Grupy w Zleceniach: kafelki z liczbą, widać jedną grupę naraz
let GRUPA='';
function grupyZl(L){
 const t=iso(new Date()),dn=(a,b)=>(a.date||'').localeCompare(b.date||'')||(a.start||'').localeCompare(b.start||'');
 return{um:L.filter(j=>j.status==='Do umówienia').sort((a,b)=>czekamy(a)-czekamy(b)||(czekamy(a)?a.cz.d.localeCompare(b.cz.d):(a.created||'').localeCompare(b.created||''))),
  dp:L.filter(doPotw).sort(dn),plan:L.filter(j=>j.status==='Zaplanowane'&&!doPotw(j)&&j.date>=t).sort(dn),appr:L.filter(j=>j.status==='Zaplanowane'&&!doPotw(j)&&j.date<t).sort(dn),
  fak:L.filter(doFakt).sort(dn),done:L.filter(j=>j.status==='Wykonane'&&!doFakt(j)).sort((a,b)=>dn(b,a)),bt:L.filter(brakTel).sort(dn),an:L.filter(j=>j.status[0]==='A').sort(dn)};
}
const KOLEJ_GR=['um','dp','plan','appr','fak','done','bt','an'],nazwaGr=k=>STANY.find(x=>x[0]===k)[1];
// Bez wyboru otwiera się pierwsza niepusta z tych, które na coś czekają
const ktoraGr=G=>GRUPA||['dp','um','appr','fak','plan'].find(k=>G[k].length)||'um';
function jobsList(){
 const q=JQ.trim(),L=pasujace(),G=grupyZl(L);
 if(q&&!L.length)return`<div class=card><b>Nic nie pasuje do wyszukiwania</b><br><small>${S.jobs.length?'Twoje zlecenia są całe ('+S.jobs.length+'), tylko ukryte.':'Nie masz jeszcze żadnych zleceń.'}</small><div class=row><button class=p data-a=jall>Pokaż wszystkie</button></div></div>`;
 const byly=new Set(); // ta sama kolizja raz, także gdy zlecenia są w różnych grupach
 if(q)return`<h3>🔍 Znalezione we wszystkich zleceniach (${L.length})</h3><div class=row><button data-a=jall>Pokaż wszystkie</button></div>`+KOLEJ_GR.filter(k=>k!=='bt'&&G[k].length).map(k=>`<h4 style="color:var(--m);margin:12px 0 0">${nazwaGr(k)} (${G[k].length})</h4>${kafle(G[k],false,null,byly)}`).join('');
 const k=ktoraGr(G),l=G[k],sh=k==='done'?l.slice(0,40):l,duzy=(a,t)=>`<button class="p duzy" data-a=${a}>${t}</button>`;
 return`<div class=grk>${KOLEJ_GR.map(x=>`<button data-a=grz data-i=${x} aria-pressed=${x===k} style="border-left-color:${kolSt(x)}"><span>${nazwaGr(x)}</span><b>${G[x].length}</b></button>`).join('')}</div>
<h3>${nazwaGr(k)} (${l.length})</h3>${k==='done'?plikHtml():''}${l.length?`${k==='um'?duzy('tydz','🗓 Zaplanuj tydzień'):''}${k==='dp'?'<small>Zadzwoń do klienta, stuknij zlecenie i kliknij „Potwierdzone” albo „Nie pasuje”.</small>':''}${k==='appr'?'<small>Data już minęła. Stuknij i kliknij „Wykonane”, „Przesuń” albo „Wypadło”.</small>':''}
${k==='fak'?fakturyHtml(l)+'<button class=duzy data-a=fvdruk data-i=zl>🖨 Drukuj zestawienie</button><h4 style="color:var(--m);margin:14px 0 0">Pojedyncze zlecenia</h4>':''}${k==='done'?`<button class="duzy lz" data-a=listaz aria-expanded=${LISTAZ}>${LISTAZ?'▾':'▸'} Lista zleceń (${l.length})</button>`:''}${k==='done'&&!LISTAZ?'':k==='bt'&&!TRYB?sh.map(wierszBk).join(''):kafle(sh)}`:`<small>${filtrOn()?'W tej grupie nic nie pasuje do filtra':'pusto'}</small>`}${sh.length<l.length&&LISTAZ?'<small>Pokazuję 40 najnowszych. Resztę znajdziesz wyszukiwarką.</small>':''}`;
}
AKCJE.grz=async({i})=>{GRUPA=i;render()};
AKCJE.listaz=async()=>{LISTAZ=!LISTAZ;render()};
// Przed zmianą filtra: zostajemy w grupie, która jest otwarta
const trzymajGr=()=>{GRUPA=ktoraGr(grupyZl(filtruj(S.jobs)))};
const zmianaF=()=>{ZAZN.clear();render()};
AKCJE.fwsz=async()=>{trzymajGr();FILTR.ord=[];WYBF=false;zmianaF()};
AKCJE.fwyb=async()=>{WYBF=!WYBF;render()};
AKCJE.ffir=async({i})=>{trzymajGr();FILTR.ord=FILTR.ord.includes(i)?FILTR.ord.filter(x=>x!==i):[...FILTR.ord,i];zmianaF()};
AKCJE.fdk=async()=>{trzymajGr();['od','doo','min','max'].forEach(k=>FILTR[k]='');zmianaF()};
// Kafelki firm: te, które mają zlecenia w otwartej grupie, i te już zaznaczone
function firmyHtml(){
 FILTR.ord=FILTR.ord.filter(n=>S.jobs.some(j=>j.ord===n));
 const n=FILTR.ord.length,l=WYBF?grupyZl(filtruj(S.jobs,true))[ktoraGr(grupyZl(filtruj(S.jobs)))]:[],F=[...new Set([...l.map(j=>j.ord),...FILTR.ord])].sort((a,b)=>a.localeCompare(b,'pl'));
 return`<div class=wyb style="margin:0 0 10px"><button data-a=fwsz class="${n?'':'p'}" style="flex:1 1 0;min-height:48px">Wszyscy</button><button data-a=fwyb class="${n?'p':''}" aria-expanded=${WYBF} style="flex:1 1 0;min-height:48px">Wybierz firmy${n?' ('+n+')':''} ${WYBF?'▾':'▸'}</button></div>`
 +(WYBF?F.length?`<div class=wyb style="margin:0 0 10px">${F.map(x=>{const t=FILTR.ord.includes(x);return`<button data-a=ffir data-i="${esc(x)}" class="${t?'p':''}" aria-pressed=${t} style="flex:0 1 auto;min-height:44px;padding:9px 14px;overflow-wrap:anywhere">${esc(x)} <b>${l.filter(j=>j.ord===x).length}</b></button>`}).join('')}</div>`:'<small style="display:block;margin:0 0 10px">W tej grupie nie ma żadnej firmy</small>':'');
}
const opisDK=()=>[FILTR.od&&'od '+lab(FILTR.od),FILTR.doo&&'do '+lab(FILTR.doo),FILTR.min&&'od '+FILTR.min+' zł',FILTR.max&&'do '+FILTR.max+' zł'].filter(Boolean).join(', ');

function ekranZlecenia(t,w,old){
 const dz=(k,n)=>`<div><label for=f_${k}>${n}</label><input type=date id=f_${k} data-f=${k} value="${FILTR[k]}"></div>`,kw=(k,n)=>`<div><label for=f_${k}>${n}</label><input type=number inputmode=decimal id=f_${k} data-f=${k} value="${FILTR[k]}"></div>`;
 return`${firmyHtml()}<input id=jq type=search autocomplete=off placeholder="🔍 Szukaj (zleceniodawca, miasto, ulica, co, telefon, kontakt…)" value="${esc(JQ)}">
<details data-k=filtr ${SO.filtr?'open':''}><summary>⚙ Daty i kwoty${filtrDK()?': '+opisDK():''}</summary>
<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 8px">${dz('od','Termin od')}${dz('doo','Termin do')}${kw('min','Kwota od (zł)')}${kw('max','Kwota do (zł)')}</div>
<button data-a=fdk>Wyczyść daty i kwoty</button></details>
<div class=row><button data-a=ztryb>${TRYB?'✖ Koniec zaznaczania':'☑ Zmień kilka'}</button>${TRYB?`<button data-a=zall>Wszystkie pasujące</button><button class=p data-a=zedit>✏ Zmień (<span class=zn>${ZAZN.size}</span>)</button><button class=d data-a=zdel>🗑 Usuń (<span class=zn>${ZAZN.size}</span>)</button>`:''}</div>
<div id=jl>${jobsList()}</div>`;
}
const wybrane=()=>{const pass=new Set(pasujace().map(j=>j.id));return S.jobs.filter(j=>ZAZN.has(j.id)&&pass.has(j.id))};
AKCJE.fclr=async()=>{Object.keys(FILTR).forEach(k=>FILTR[k]=k==='ord'?[]:'');ZAZN.clear();render()};
AKCJE.jall=async()=>{clearTimeout(jqTimer);JQ='';await AKCJE.fclr()};
AKCJE.ztryb=async()=>{TRYB=!TRYB;ZAZN.clear();render()};
// Przy szukaniu wszystkie znalezione, bez szukania tylko zlecenia z otwartej grupy
AKCJE.zall=async()=>{const G=grupyZl(pasujace());(JQ.trim()?pasujace():G[ktoraGr(G)]).forEach(j=>ZAZN.add(j.id));render()};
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
<label>Termin</label><input type=date id=a_date><label>Kwota zł</label><input type=number inputmode=decimal id=a_price>
<label>Status</label><select id=a_st><option value="">—</option>${opcjeSt()}</select>
<label>Kontrahent</label><select id=a_ord><option value="">—</option>${opts(ords)}</select>
<label>Urządzenie z magazynu</label><select id=a_dev><option value="">—</option>${opts(devs)}</select>
<div class=row><button id=a_go>Wstaw do podglądu</button><button id=a_cen>Ceny z cennika</button></div></div>
${list.map((j,k)=>`<div class=card data-r=${k} style="background:#0b1220"><b>${esc(j.ord)} · ${esc(j.city)}</b> <small data-info></small><br><small>${esc(j.what||'')}</small>
<div class=row2 style="grid-template-columns:2fr 1fr 1fr"><input type=date data-p=date value="${j.date||''}"><input type=time data-p=start value="${j.start||''}"><input type=number inputmode=decimal data-p=price placeholder="zł" value="${j.price||''}"></div>${zKafelkow(j)}<select data-p=status>${opcjeSt(doPotw(j)?DP:j.status)}</select></div>`).join('')}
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
  // „Zostaw”: w podglądzie wracają poprzednie kwoty tych zleceń, reszta wpisanego zostaje
  const poFv=rows.map((r,k)=>k).filter(k=>kwotaPoFv(list[k],{...list[k],status:el(rows[k],'status').value,price:+el(rows[k],'price').value||0}));
  if(poFv.length&&!await askC(poFv.length>1?'Faktury za te zlecenia są już wystawione:\n'+poFv.map(k=>list[k].ord+' · '+list[k].city+' · '+lab(list[k].date)).join('\n')+'\n\nZmienić kwoty mimo to?':'Faktura za to zlecenie jest już wystawiona: '+list[poFv[0]].ord+' · '+list[poFv[0]].city+' · '+lab(list[poFv[0]].date)+'.\nZmienić kwotę mimo to?','Tak, zmień','Zostaw')){poFv.forEach(k=>el(rows[k],'price').value=list[k].price||'');return}
  rows.forEach((r,k)=>{
   const j=list[k],prev={...j};
   let date=el(r,'date').value,start=el(r,'start').value,status=el(r,'status').value;
   const price=+el(r,'price').value||0;let potw=status===DP; // „Do potwierdzenia” to zaplanowane z polem dp
   if(potw)status='Zaplanowane';
   if(date&&status==='Do umówienia'&&date!==(prev.date||'')){status='Zaplanowane';potw=true}
   if(status==='Do umówienia'){date='';start='';delete j.fix;delete j.dp}
   if(status==='Zaplanowane'&&!date)status='Do umówienia';
   if(status==='Do umówienia'&&prev.status!==status){j.created=iso(new Date());bezGodzin(j)}
   Object.assign(j,extra[k],{date,start,status,price});
   if(potw&&status==='Zaplanowane'){j.dp=true;j.fix=false}else delete j.dp;if(status!=='Do umówienia')delete j.np;
   if(status!=='Wykonane')delete j.end;
   else if(j.end&&start&&prev.start&&start!==prev.start)j.end=koniecOd(tm(j.end)+tm(start)-tm(prev.start));
   if(status==='Zaplanowane'&&!j.start)j.start=startOf(date,j.id,mj(j),j.h,j.price,oknoKl(j));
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
 if(f){trzymajGr();FILTR[f]=e.target.value;ZAZN.clear();SO.filtr=true;render()}
});

AKCJE.drop=AKCJE.canc=async({b,a,i,j})=>{const set={drop:'Do umówienia',canc:'Anulowane przez zleceniodawcę'};
  const pv={...j},oldD=j.date,m=zapamietaj();
  j.status=set[a];delete j.dp;delete j.np;
  if(a==='drop'){delete j.fix;j.date='';j.start='';j.created=iso(new Date());bezGodzin(j);dojazdOdNowa(j)}
  stk(pv,j);save();render();
  if(oldD)await checkDayRecalc(oldD);
  cofka(m,(a==='drop'?'↩ Wypadło: ':'✖ Anulowane: ')+j.city);
 };
// „Wypadło” i „Przesuń”: dojazd znowu zaznaczony, wpisana kwota zostaje. Wyjątek: firma, która nie płaci za dojazd
// Zlecenie, które wraca do „Do umówienia”, nie ma już godzin klienta: nowy termin to nowa rozmowa
const bezGodzin=j=>{j.wf='';j.wt='';delete j.rn};
const godzKl=j=>j.rn?'klient rano':j.wf||j.wt?'klient '+(j.wf&&j.wt?j.wf+'–'+j.wt:j.wf?'od '+j.wf:'do '+j.wt):'';
const dojazdOdNowa=j=>{if(placiDojazd(j.ord))j.travPaid=true};

AKCJE.jdel=async({b,a,i,j})=>{
  if(await askC('Usunąć to zlecenie na stałe?\n\n'+opisZl(j),'Tak, usuń')){
   const oldD=j.date,wasInCal=!!oldD&&(j.status==='Zaplanowane'||j.status==='Wykonane'),m=zapamietaj();
   stk(j,{});S.jobs=S.jobs.filter(x=>x.id!==i);save();render();
   if(wasInCal)await checkDayRecalc(oldD);
   cofka(m,'🗑 Usunięte: '+j.city);
  }
 };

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
const K_POW='petla3-powiadomienia',POWIAD=[['fv','🧾 Do faktury','na Starcie, razem z oknem po ostatnim „Wykonane” w dniu'],['dp','☎ Do potwierdzenia','na Starcie'],['bk','👤 Brak telefonu do klienta','na Starcie'],['um','⏳ Do umówienia','na Starcie, razem z linijką „Pilne do umówienia”']];
let POWOFF={};try{POWOFF=JSON.parse(localStorage.getItem(K_POW))||{}}catch(_){}
AKCJE.pow=async({i})=>{
 if(POWOFF[i])delete POWOFF[i];else POWOFF[i]=iso(new Date());
 try{localStorage.setItem(K_POW,JSON.stringify(POWOFF))}catch(_){}
 // włączona pokazuje się od razu, także gdy wcześniej schował ją krzyżyk
 const r={fv:FVR,dp:DPR,bk:BKR,um:UMR}[i];if(r&&!POWOFF[i]){r.doKiedy=0;r.dzien=''}
 render();toast((POWOFF[i]?'OFF: ':'ON: ')+POWIAD.find(x=>x[0]===i)[1]);
};

/* ===== „DO POTWIERDZENIA” ===== */
const zaIle=d=>Math.round((dt(d)-dt(iso(new Date())))/864e5);
const kiedyDp=d=>{const n=zaIle(d);return n<0?'Termin minął':n===0?'DZIŚ':n===1?'Jutro':'Za '+n+' dni'};
// Ramka na Starcie: trzy guziki z liczbą klientów do obdzwonienia, kliknięty rozwija swoją listę.
// Schowana krzyżykiem wraca po 15 minutach albo po ponownym otwarciu programu (pamięta to tylko otwarty program), najpóźniej następnego dnia
const DPR={g:-1,doKiedy:0,dzien:'',html:''};
const schowanaDp=()=>!!POWOFF.dp||DPR.doKiedy>Date.now()||DPR.dzien===iso(new Date());
const GRUPY_DP=[['dziś i jutro','#b91c1c','#fff','#ff7b7b'],['za 2–4 dni','#f59e0b','#1c1100','#f59e0b'],['za 5 dni i dalej','#ec4899','#1a0010','#f9a8d4']];
const gora=(t,k,wroc)=>`${wroc?`<button data-a=rwr style="padding:8px 12px;font-size:14px">← ${wroc}</button>`:''}<div class=ram_g><button data-a=ramx data-i=${k} class=ram_t>${t}</button><button data-a=ramx data-i=${k} aria-label="Schowaj przypomnienie" class=krz>✕</button></div>`;
const pigulki=(GR,G,g,a)=>`<div class=pig>${GR.map(([n,tlo],i)=>`<button data-a=${a} data-i="${i}" aria-pressed=${g===i&&!!G[i].length} style="border-color:${G[i].length?tlo:'#334155'}"><b>${G[i].length}</b> ${n}</button>`).join('')}</div>`;
function ramkaDp(wroc){
 const L=S.jobs.filter(doPotw).sort((a,b)=>a.date.localeCompare(b.date)||(a.start||'').localeCompare(b.start||''));
 if(!L.length||schowanaDp())return DPR.html='';
 const G=[[],[],[]];L.forEach(j=>{const n=zaIle(j.date);G[n<=1?0:n<=4?1:2].push(j)});
 return DPR.html=`<div class="card ram">${gora(`☎ Do potwierdzenia (${L.length})`,'dp',wroc)}${pigulki(GRUPY_DP,G,DPR.g,'dpg')}${kafle(DPR.g>=0?G[DPR.g]:[])}${linijkaUm()}</div>`;
}
// Odświeża samą ramkę, bez ruszania reszty ekranu
const pokazDp=()=>pokazRamki('home');
const odswiezRamki=pokazDp;
setInterval(odswiezRamki,20000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='hidden')odswiezRamki()});
AKCJE.dpg=async({i})=>{DPR.g=DPR.g===+i?-1:+i;pokazDp()};
/* Krzyżyk albo tytuł ramki: tylko ta albo wszystkie naraz, na 15 minut albo do ponownego otwarcia.
   Pyta tylko za pierwszym razem. JAKSCH pamięta wybór do zamknięcia programu, r.zw: ta ramka była już chowana.
   Następne stuknięcie chowa od razu tę ramkę i wszystkie, które były już chowane, więc po „pokaż” zwija się znowu do małej linijki */
let JAKSCH='';
const schowajRam=l=>{l.forEach(k=>{const r=RAMY()[k];r.zw=true;if(JAKSCH==='15')r.doKiedy=Date.now()+9e5;else r.dzien=iso(new Date())});SKOK='';pokazRamki('home',true)};
const RAMY=()=>({fv:FVR,dp:DPR,bk:BKR,um:UMR}),KOL_RAM=['fv','dp','bk','um'];
const ileRam={fv:()=>grupyF(listaFv()).length,dp:()=>S.jobs.filter(doPotw).length,bk:()=>S.jobs.filter(brakTel).length,um:()=>listaUm().length};
const schowana=k=>{const r=RAMY()[k];return r.doKiedy>Date.now()||r.dzien===iso(new Date())};
const widoczneRam=()=>KOL_RAM.filter(k=>!POWOFF[k]&&!schowana(k)&&ileRam[k]());
AKCJE.ramx=async({i})=>{
 const w=widoczneRam();
 if(JAKSCH)return schowajRam([...new Set([i,...w.filter(k=>RAMY()[k].zw)])]);
 const n=w.length,para=k=>`<div class=siat><button data-r=${k} data-c=15 class=p>15 minut</button><button data-r=${k} data-c=otw class=p>Do ponownego otwarcia</button></div>`;
 const o=modal(`<h3>Schować przypomnienie?</h3><small>Zlecenia zostają na swoich miejscach w Zleceniach. Do zamknięcia programu już o to nie zapyta.</small>${n>1?'<h4 style="margin:14px 0 0">Tylko to</h4>':''}${para('to')}${n>1?`<h4 style="margin:16px 0 0">Wszystkie (${n})</h4>${para('wsz')}`:''}<div class=row style="margin-top:14px"><button id=x>Anuluj</button></div>`);
 o.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{
  JAKSCH=b.dataset.c;o.close();schowajRam(b.dataset.r==='wsz'?w:[i])});
};
AKCJE.rampok=async()=>{KOL_RAM.forEach(k=>{const r=RAMY()[k];r.doKiedy=0;r.dzien=''});pokazRamki('home',true)};
// Gdy wszystko jest schowane, zostaje mała szara linijka
const linijkaSchow=()=>{const n=KOL_RAM.filter(k=>!POWOFF[k]&&schowana(k)).reduce((a,k)=>a+ileRam[k](),0);return n?`<button data-a=rampok class=schow>🔔 Przypomnienia: ${n} · <u>pokaż</u></button>`:''};

/* ===== „BRAK TELEFONU DO KLIENTA” =====
   Ramka na Starcie i grupa w Zleceniach. Kontakt wpisuje się od razu tutaj, do tych samych pól co w edycji. */
const BKR={g:-1,doKiedy:0,dzien:'',html:'',szkic:{}}; // szkic: wpisane, jeszcze niezapisane, żeby odświeżenie ekranu ich nie skasowało
const GRUPY_BK=[...GRUPY_DP.slice(0,2),['od 5 dni',...GRUPY_DP[2].slice(1)],['bez terminu','#0284c7','#fff','#7dd3fc']];
const brakTel=j=>!/\d/.test((j.phone||'')+(j.phone2||''))&&(j.status==='Do umówienia'&&!czekamy(j)||j.status==='Zaplanowane'&&j.date>=iso(new Date()));
const poleBk=(j,k,n,p)=>`<label style="min-width:0">${n}<input data-bf=${k} type=search ${k.startsWith('phone')?'inputmode=tel':''} autocomplete=off placeholder="${p}" value="${esc((BKR.szkic[j.id]||{})[k]??j[k]??'')}" style="margin:2px 0 0;padding:9px"></label>`;
const DWA='display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px;max-width:460px';
const wierszBk=j=>{const dwie=(BKR.szkic[j.id]||{}).dwie??!!j.person2;return`<div data-bk="${j.id}" class=bk style="border-left-color:${kolZl(j)}">${edRam(j)}${doPotw(j)?'<span class=znak>☎ DO POTWIERDZENIA</span><br>':''}<b>${j.date?kiedyDp(j.date):'Do umówienia'}</b>${j.date?` <small>${lab(j.date)}${j.start?' · '+j.start:''}</small>`:''}<br><b>${esc(j.ord)}</b>${j.nr?' · nr '+esc(j.nr):''} · ${esc(j.city)}${j.addr?'<small>, '+esc(j.addr)+'</small>':''}${j.what?'<br><small>'+esc(j.what)+'</small>':''}
<div style="${DWA}">${poleBk(j,'person','Osoba 1','np. szef')}${poleBk(j,'phone','Telefon 1','')}</div>
<div data-dwie style="${DWA}${dwie?'':';display:none'}">${poleBk(j,'person2','Osoba 2','np. kierowca')}${poleBk(j,'phone2','Telefon 2','')}</div>
<div style="${DWA}"><button data-a=bk2 data-i="${j.id}" style="padding:10px 4px;font-size:13px">${dwie?'－ Schowaj drugą':'＋ Druga osoba'}</button><button class=p data-a=bks data-i="${j.id}" style="padding:10px 4px;font-size:13px">Zapisz kontakt</button></div></div>`};
function ramkaBk(wroc){
 const L=S.jobs.filter(brakTel).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.start||'').localeCompare(b.start||'')||(a.created||'').localeCompare(b.created||''));
 if(!L.length||POWOFF.bk||schowana('bk'))return BKR.html='';
 const G=[[],[],[],[]];L.forEach(j=>{const n=j.date?zaIle(j.date):0;G[j.status==='Do umówienia'?3:n<=1?0:n<=4?1:2].push(j)});
 const lista=BKR.g>=0?[...G[BKR.g]].sort((a,b)=>doPotw(b)-doPotw(a)):[];
 return BKR.html=`<div class="card ram">${gora(`👤 Brak telefonu do klienta (${L.length})`,'bk',wroc)}${pigulki(GRUPY_BK,G,BKR.g,'bkg')}${lista.map(wierszBk).join('')}${linijkaUm()}</div>`;
}
const szkicBk=i=>BKR.szkic[i]=BKR.szkic[i]||{};
document.addEventListener('input',e=>{const k=e.target.dataset?.bf,w=k&&e.target.closest('[data-bk]');if(w)szkicBk(w.dataset.bk)[k]=e.target.value});
AKCJE.bkg=async({i})=>{BKR.g=BKR.g===+i?-1:+i;pokazRamki('home',true)};
AKCJE.bk2=async({b,i})=>{const w=b.closest('[data-bk]').querySelector('[data-dwie]'),pokaz=w.style.display==='none';w.style.display=pokaz?'grid':'none';b.textContent=pokaz?'－ Schowaj drugą':'＋ Druga osoba';szkicBk(i).dwie=pokaz};
AKCJE.bks=async({b,i,j})=>{
 if(!j)return;
 const n={};b.closest('[data-bk]').querySelectorAll('[data-bf]').forEach(p=>n[p.dataset.bf]=p.value.trim());
 if(!Object.values(n).some(Boolean))return toast('Wpisz telefon albo osobę');
 Object.assign(j,n);delete BKR.szkic[i];save();render();
 toast(brakTel(j)?'Zapisano osobę. Dalej brakuje telefonu':'✔ Zapisano kontakt');
};

/* ===== „DO UMÓWIENIA” =====
   Ostatnia w kolejce: pojawia się, gdy ważniejszych ramek nie ma albo są schowane. */
const UMR={g:-1,doKiedy:0,dzien:'',html:''};
const GRUPY_UM=[['pilne','#b91c1c','#fff','#ff7b7b'],['7–14 dni','#f59e0b','#1c1100','#f59e0b'],['świeże','#0284c7','#fff','#7dd3fc']];
const lezy=j=>{const n=j.created?-zaIle(j.created.slice(0,10)):0;return n>0?n:0};
const ileDni=n=>n+(n===1?' dzień':' dni');
// 0 pilne: minęło „Czekamy”, do „Zrobić do” najwyżej 7 dni albo leży ponad 14 dni
const grupaUm=j=>j.cz||j.zd&&zaIle(j.zd)<=7||lezy(j)>14?0:lezy(j)>=7?1:2;
const listaUm=()=>S.jobs.filter(j=>j.status==='Do umówienia'&&!czekamy(j)).sort((a,b)=>(a.zd||'9').localeCompare(b.zd||'9')||(a.created||'').localeCompare(b.created||''));
const schowanaUm=()=>!!POWOFF.um||UMR.doKiedy>Date.now()||UMR.dzien===iso(new Date());
const opisCz=j=>!j.cz||j.status!=='Do umówienia'?'':czekamy(j)?`<b style="color:#7dd3fc;font-size:14px">⏸ czekamy do ${lab(j.cz.d)}</b>${j.cz.p?' <small>· '+esc(j.cz.p)+'</small>':''}`:`<b style="color:#ff7b7b;font-size:14px">⏰ Czekanie minęło ${lab(j.cz.d)}</b>${j.cz.p?' <small>· '+esc(j.cz.p)+'</small>':''}`;
// „Edytuj” w rogu wiersza
const edRam=j=>`<button data-a=edit data-i="${j.id}" style="float:right;margin:0 0 4px 8px;padding:8px 10px;font-size:13px">✏ Edytuj</button>`;
function linijkaUm(){
 const n=schowanaUm()?0:listaUm().filter(j=>grupaUm(j)===0).length;
 return n?`<button data-a=umpil style="display:block;width:100%;margin-top:10px;background:none;border:2px solid var(--r);color:#ff7b7b;text-align:left">⏳ Pilne do umówienia: ${n} ›</button>`:'';
}
function ramkaUm(wroc){
 const L=listaUm();
 if(!L.length||schowanaUm())return UMR.html='';
 const G=[[],[],[]];L.forEach(j=>G[grupaUm(j)].push(j));
 return UMR.html=`<div class="card ram">${gora(`⏳ Do umówienia (${L.length})`,'um',wroc)}${pigulki(GRUPY_UM,G,UMR.g,'umg')}${(UMR.g>=0?G[UMR.g]:[]).map(j=>kaf(j)).join('')}</div>`;
}
// Jedna ramka naraz: faktury, do potwierdzenia, brak telefonu, do umówienia.
// SKOK: ramka otwarta z czerwonej linijki w innej ramce, ma wtedy strzałkę ←
let SKOK='';
const NAZWA_RAM={fv:'Wystaw faktury',dp:'Do potwierdzenia',bk:'Brak telefonu',um:'Do umówienia'};
function ramki(w){
 const f={fv:ramkaFv,dp:ramkaDp,bk:ramkaBk,um:ramkaUm},h={};KOL_RAM.forEach(k=>h[k]=f[k]());
 const p=KOL_RAM.find(k=>h[k]);
 return RAMKI[w]=SKOK&&h[SKOK]?(SKOK===p?h[p]:f[SKOK](NAZWA_RAM[p])):p?h[p]:linijkaSchow();
}
const RAMKI={home:''};
// W trakcie pisania w ramce nic się nie odświeża (chyba że coś w niej kliknięto)
function pokazRamki(w,zawsze){
 const a=$('#dopr'),bylo=RAMKI[w];
 if(!a||!zawsze&&a.contains&&a.contains(document.activeElement)&&(document.activeElement.dataset.bf||document.activeElement.dataset.uf))return;
 if(ramki(w)!==bylo||zawsze)a.innerHTML=RAMKI[w];
}
AKCJE.umg=async({i})=>{UMR.g=UMR.g===+i?-1:+i;pokazRamki('home',true)};
AKCJE.umpil=async()=>{SKOK='um';UMR.g=0;pokazRamki('home',true)};
AKCJE.dppil=async()=>{SKOK='dp';DPR.g=0;pokazRamki('home',true)};
AKCJE.rwr=async()=>{const r=RAMY()[SKOK];if(r)r.g=-1;SKOK='';pokazRamki('home',true)};
/* ===== FAKTURY =====
   j.fv: 'nie' = do wystawienia, data = wystawiona. Ustawia to stk() (kontrahenci.js) przy przejściu na „Wykonane”.
   Jedna faktura = jeden zleceniodawca z jednego dnia. Klucz grupy: dzień|zleceniodawca */
const doFakt=j=>j.status==='Wykonane'&&j.fv==='nie';
const FVR={doKiedy:0,dzien:'',html:'',otw:{}}; // otw: które grupy są rozwinięte, bez wpisu: laptop tak, telefon nie
const kwF=x=>{const g=Math.round(x*100),c=g%100;return zlote((g-c)/100)+(c?','+pad(c):'')+' zł'};
const sumaF=l=>l.reduce((a,j)=>a+Math.round(rvj(j)*100),0)/100;
const szeroki=()=>!!(window.matchMedia&&window.matchMedia('(min-width:900px)').matches);
function grupyF(L){const M=new Map();[...L].sort((a,b)=>(a.date||'').localeCompare(b.date||'')||a.ord.localeCompare(b.ord)||(a.start||'').localeCompare(b.start||'')).forEach(j=>{const k=j.date+'|'+j.ord;M.has(k)?M.get(k).push(j):M.set(k,[j])});return[...M]}
// Na Starcie dzień pojawia się dopiero, gdy nie ma w nim już nic do zrobienia
const listaFv=()=>S.jobs.filter(j=>doFakt(j)&&(j.date<iso(new Date())||!jobsOf(j.date).some(x=>x.status==='Zaplanowane')));
// Numer zlecenia stoi w kafelku swojego zlecenia, żeby od razu było widać, które jest które
const nrF=(j,czerw)=>{const n=String(j.nr||'').trim();return n?'nr '+esc(n):czerw('brak nr zlecenia')};
// Dojazd zaznaczony, a kwoty nie ma. Wpisane zero (pole tz) znaczy, że tak ma być
const brakDoj=j=>!!j.travPaid&&!+j.trav&&!j.tz;
const brakiF=l=>[['brak kwoty',j=>!cenaJ(j)||brakDoj(j)],['brak nr zlecenia',j=>!String(j.nr||'').trim()]].map(([t,f])=>{const n=l.filter(f).length;return n&&(l.length>1?t+' w '+n+' z '+l.length:t)}).filter(Boolean).join(' · ');
// Ten sam numer w kilku zleceniach tej samej firmy, które czekają na fakturę, także z różnych dni. Tylko uwaga na ekranie, niczego nie blokuje.
// Firma, która daje jeden numer na wiele miejsc, ma pole wn („Edytuj” przy zleceniodawcy) i uwagi nie dostaje
const nrKl=j=>String(j.nr||'').replace(/\s/g,'').toLowerCase();
const powtNr=l=>{
 if((S.ords.find(o=>o.n===l[0].ord)||{}).wn)return'';
 return[...new Set(l.map(nrKl).filter(Boolean))].map(n=>S.jobs.filter(j=>doFakt(j)&&j.ord===l[0].ord&&nrKl(j)===n).sort((a,b)=>a.date.localeCompare(b.date)||(a.start||'').localeCompare(b.start||''))).filter(x=>x.length>1)
  .map(x=>`<br><small style="color:var(--y);font-weight:800;overflow-wrap:anywhere">Sprawdź: nr ${esc(String(x[0].nr).trim())} jest w ${x.length} zleceniach: ${x.map(j=>lab(j.date)+' '+esc(j.city)).join(', ')}</small>`).join('')};
// Zmiana kwoty (z dojazdem) w zleceniu, które ma już wystawioną fakturę
const kwotaPoFv=(p,n)=>p.status==='Wykonane'&&n.status==='Wykonane'&&!!p.fv&&p.fv!=='nie'&&Math.round(rvj(p)*100)!==Math.round(rvj(n)*100);
/* Usługi przy fakturach. j.us = [{k: usługa, c: cena, n: ilość, t: znacznik kolejności}], bez pozycji pola nie ma.
   Wyklikane usługi zastępują kwotę wpisaną w zleceniu (cenaJ w dane.js), ona sama zostaje w j.price */
const USL=[['LOK','LOK'],['CAN','CAN'],['TACHO','CAN/TACHO'],['SERWIS','SERWIS'],['DEM','DEM'],['PRZEK','PRZEKŁADKA']],nazU=k=>(USL.find(x=>x[0]===k)||[k,k])[1];
let EU=null; // otwarte pole usługi: {id zlecenia, k usługa, t poprawianej pozycji albo 0 = nowa, c i n wpisane}
let NRE=null; // otwarte pole numeru: {id, x wpisane}
const pozU=(j,t)=>(j.us||[]).find(u=>u.t===t);
const ostU=()=>S.jobs.reduce((a,x)=>(x.us||[]).reduce((b,u)=>Math.max(b,u.t||0),a),0);
// Ostatnio wpisana cena tej usługi u tego zleceniodawcy
const ostCena=(ord,k)=>S.jobs.filter(x=>x.ord===ord).flatMap(x=>x.us||[]).reduce((a,u)=>u.k===k&&(!a||u.t>a.t)?u:a,null)?.c??'';
const zKafelkow=j=>j.us?`<small data-zk style="color:var(--g);font-weight:700">z kafelków: ${kwF(sumaUs(j))}</small>`:'';
const uslHtml=j=>{
 const us=j.us||[],e=EU&&EU.id===j.id?EU:null,mam=e&&e.t?pozU(j,e.t):null;
 return`<div class=usl>${USL.map(([k,n])=>`<button data-a=us data-i="${j.id}" data-k=${k} class="${e&&!e.t&&e.k===k?'ot':''}">${n}</button>`).join('')}</div>
${e?`<div class=usp><b>${mam?'Popraw: ':''}${nazU(e.k)}</b><button data-a=usz aria-label="Zamknij">✕</button><label>Cena<input id=us_c data-uf=c type=search inputmode=decimal enterkeyhint=next autocomplete=off value="${esc(String(e.c))}"></label><label>Ilość<input id=us_n data-uf=n type=search inputmode=numeric enterkeyhint=done autocomplete=off value="${esc(String(e.n))}"></label><button class=p data-a=usok data-i="${j.id}">OK</button>${mam?`<button data-a=usx data-i="${j.id}">Usuń pozycję</button>`:''}</div>`:''}
${us.map(u=>`<button class="usw${mam===u?' ot':''}" data-a=use data-i="${j.id}" data-t=${u.t}><span>✏ ${nazU(u.k)}: ${kwF(u.c)} × ${u.n}</span><b>${kwF(u.c*u.n)}</b></button>`).join('')}${us.length?`<div class=uss><span>Montaże razem</span><b>${kwF(sumaUs(j))}</b></div>`:''}`};
const fvRys=()=>{if(V==='jobs'){const e=$('#jl');if(e)e.innerHTML=jobsList()}else pokazRamki('home',true);odswiezOkno()};
// Pole w oknie leży nad tym samym polem na ekranie, dlatego ostatnie. Cała treść zaznaczona: pisanie od razu ją zastępuje
const wPole=id=>{const l=[...document.querySelectorAll(id)],e=l[l.length-1];if(e&&e.select){e.focus({preventScroll:true});e.select();e.scrollIntoView({block:'center'})}};
const cenaPole=c=>String(c).replace('.',',');
AKCJE.us=async({b,j})=>{NRE=null;EU={id:j.id,k:b.dataset.k,t:0,c:cenaPole(ostCena(j.ord,b.dataset.k)),n:1};fvRys();wPole('#us_c')};
AKCJE.use=async({b,j})=>{const u=pozU(j,+b.dataset.t);if(!u)return;NRE=null;EU={id:j.id,k:u.k,t:u.t,c:cenaPole(u.c),n:u.n};fvRys();wPole('#us_c')};
AKCJE.usz=async()=>{EU=null;fvRys()};
AKCJE.usok=async({j})=>{
 if(!EU||!j)return;
 const c=Math.round(+String(EU.c).replace(/\s|zł/g,'').replace(',','.')*100)/100,n=+String(EU.n).trim();
 if(!(c>0)){wPole('#us_c');return toast('Wpisz cenę')}
 if(!(n>0)||n%1){wPole('#us_n');return toast('Wpisz ilość')}
 const m=zapamietaj(),u=EU.t&&pozU(j,EU.t),t=Math.max(Date.now(),ostU()+1),k=EU.k;
 if(u)Object.assign(u,{c,n,t});else j.us=[...j.us||[],{k,c,n,t}];
 EU=null;save();render();cofka(m,(u?'Poprawione: ':'Dodane: ')+nazU(k)+' '+kwF(c)+' × '+n);
};
AKCJE.usx=async({j})=>{
 const u=EU&&j&&pozU(j,EU.t);if(!u)return;
 const m=zapamietaj();j.us=j.us.filter(x=>x!==u);if(!j.us.length)delete j.us;
 EU=null;save();render();cofka(m,'Usunięte: '+nazU(u.k)+' '+kwF(u.c)+' × '+u.n);
};
// Brak numeru: czerwona ramka otwiera pole. Wpisany numer poprawia się w „Edytuj”
const nrHtml=j=>String(j.nr||'').trim()?`<span style="display:inline-block;border:2px solid var(--a);border-radius:8px;padding:2px 8px;margin-bottom:4px;font-weight:800;overflow-wrap:anywhere">${nrF(j,x=>x)}</span><br>`:NRE&&NRE.id===j.id?`<div class=nrp><input id=nr_f data-uf=nr type=search autocapitalize=none autocorrect=off spellcheck=false enterkeyhint=done autocomplete=off placeholder="Nr zlecenia" aria-label="Nr zlecenia" value="${esc(NRE.x)}"><button class=p data-a=nrok data-i="${j.id}">OK</button><button data-a=nrz aria-label="Zamknij">✕</button></div>`:`<button class=nrb data-a=nrw data-i="${j.id}">brak nr zlecenia</button><br>`;
AKCJE.nrw=async({i})=>{EU=null;NRE={id:i,x:''};fvRys();wPole('#nr_f')};
AKCJE.nrz=async()=>{NRE=null;fvRys()};
AKCJE.nrok=async({j})=>{
 if(!NRE||!j)return;
 const x=NRE.x.trim();if(!x){wPole('#nr_f');return toast('Wpisz numer')}
 const m=zapamietaj();j.nr=x;NRE=null;save();render();cofka(m,'Nr zlecenia: '+x);
};
// Wpisane trzymamy osobno, żeby odświeżenie ekranu go nie skasowało
document.addEventListener('input',e=>{const k=e.target.dataset?.uf;if(k==='nr'){if(NRE)NRE.x=e.target.value}else if(k&&EU)EU[k]=e.target.value});
document.addEventListener('keydown',e=>{
 const k=e.target.dataset?.uf;if(!k||e.key!=='Enter')return;
 e.preventDefault();
 if(k==='c')wPole('#us_n');else e.target.closest('.usp,.nrp').querySelector('[data-a=usok],[data-a=nrok]').click();
});
const fakturyHtml=L=>grupyF(L).map(([k,l])=>{
 const otw=!!FVR.otw[k],[d]=k.split('|');
 return`<div class=fgr><button class=fgt data-a=fvg data-i="${esc(k)}" aria-expanded=${otw}><span>${otw?'▾':'▸'} <b>${esc(l[0].ord)}</b><br><small style="font-weight:400">${lab(d)} · zleceń: ${l.length}</small>${brakiF(l)?`<br><small style="color:#ff7b7b;font-weight:800">${brakiF(l)}</small>`:''}${powtNr(l)}</span><b style="color:var(--g);white-space:nowrap">${kwF(sumaF(l))}</b></button>
${otw?l.map(j=>`<div style="border-top:1px solid #334155;padding:8px 0;overflow:hidden">${edRam(j)}${nrHtml(j)}<b>${j.what?esc(j.what):'<span style="color:#ff7b7b">brak opisu</span>'}</b>${uslHtml(j)}<div>${j.us?'':+j.price?'Wpisane w zleceniu: '+kwF(+j.price):'<b style="color:#ff7b7b">brak kwoty</b>'}</div>${+j.trav?'Dojazd: '+kwF(+j.trav)+'<br>':brakDoj(j)?'Dojazd: <b style="color:#ff7b7b">brak kwoty</b><br>':''}<small>${esc(j.city)}${j.addr?', '+esc(j.addr):''}</small></div>`).join('')+`<div style="border-top:1px solid #334155;padding:8px 0"><b>Razem: ${kwF(sumaF(l))}</b></div>`:''}
<button data-a=fvok data-i="${esc(k)}" style="width:100%;margin-top:6px;background:var(--g);color:#04210f">✔ Faktura wystawiona</button></div>`}).join('');
function ramkaFv(){
 const L=listaFv();
 if(!L.length||POWOFF.fv||FVR.doKiedy>Date.now()||FVR.dzien===iso(new Date()))return FVR.html='';
 const n=schowanaDp()?0:S.jobs.filter(j=>doPotw(j)&&zaIle(j.date)<=1).length;
 return FVR.html=`<div class="card ram">${gora(`🧾 Wystaw faktury (${grupyF(L).length})`,'fv')}${fakturyHtml(L)}
<button data-a=fvdruk data-i=start style="width:100%;margin-top:10px">🖨 Drukuj zestawienie</button>${n?`<button data-a=dppil style="display:block;width:100%;margin-top:10px;background:none;border:2px solid var(--r);color:#ff7b7b;text-align:left">☎ Dziś i jutro do potwierdzenia: ${n} ›</button>`:linijkaUm()}</div>`;
}
// Okno: po ostatnim „Wykonane” w dniu (dzien = to, co na Starcie) i z Zakładki Zlecenia (wszystkie bez faktury)
let OKNOF=null;
const listaOkna=()=>OKNOF&&OKNOF.dzien?listaFv():S.jobs.filter(doFakt);
const trescOkna=()=>{const L=listaOkna();return`<b>Razem: ${kwF(sumaF(L))}</b>${fakturyHtml(L)}`};
function oknoFaktur(dzien){
 OKNOF={dzien};if(!listaOkna().length){OKNOF=null;return}
 const o=modal(`<h3>🧾 ${dzien?'Dzień zrobiony, wystaw faktury':'Wystaw faktury'}</h3><div id=fv_t>${trescOkna()}</div><div class=row style="margin-top:12px"><button id=x>Później</button><button data-a=fvdruk data-i=okno>🖨 Drukuj zestawienie</button></div>`);
 OKNOF.o=o;
}
// Po każdej zmianie (edycja, odhaczenie) okno pokazuje aktualne kwoty, a puste samo się zamyka
function odswiezOkno(){
 const o=OKNOF&&OKNOF.o;if(!o)return;
 if(o.isConnected===false){OKNOF=null;return}
 if(!listaOkna().length){OKNOF=null;o.close();return}
 o.querySelector('#fv_t').innerHTML=trescOkna();
}
AKCJE.fvokno=async()=>oknoFaktur(false);
AKCJE.fvg=async({i})=>{FVR.otw[i]=!FVR.otw[i];EU=null;NRE=null;fvRys()};
AKCJE.fvok=async({i,b})=>{
 // odhacza dokładnie to, co widać w tym miejscu
 const L=(b&&b.closest&&b.closest('.ov')?listaOkna():V==='jobs'?pasujace().filter(doFakt):listaFv()).filter(j=>j.date+'|'+j.ord===i);if(!L.length)return;
 const m=zapamietaj();EU=null;NRE=null;L.forEach(j=>j.fv=iso(new Date()));save();render();
 cofka(m,'✔ '+L[0].ord+': faktura wystawiona'+(S.jobs.some(doFakt)?'':'. Wszystko zafakturowane'));
};
AKCJE.fvj=async({j})=>{const m=zapamietaj();j.fv=iso(new Date());save();render();cofka(m,'🧾 Faktura wystawiona: '+j.city)};
AKCJE.fvcof=async({j})=>{const m=zapamietaj();j.fv='nie';save();render();cofka(m,'Wróciło do „do faktury”: '+j.city)};
// Wydruk: każda faktura osobno, z sumą
AKCJE.fvdruk=async({i})=>{
 const L=i==='start'?listaFv():i==='zl'?pasujace().filter(doFakt):listaOkna();if(!L.length)return;
 let box=$('#wydruk');if(!box){box=document.createElement('div');box.id='wydruk';document.body.appendChild(box)}
 box.innerHTML=`<h2>Zestawienie do faktur, ${lab(iso(new Date()))}.${iso(new Date()).slice(0,4)}</h2>${grupyF(L).map(([k,l])=>`<div style="break-inside:avoid"><h3>${esc(l[0].ord)}, ${lab(l[0].date)}.${l[0].date.slice(0,4)}</h3><table><tr><th style="width:16%">Nr zlecenia</th><th style="width:32%">Co zrobione</th><th style="width:14%">Kwota netto</th><th style="width:14%">Dojazd</th><th>Miejsce</th></tr>${l.map(j=>{const m=esc(j.formatted||[j.city,j.addr].filter(Boolean).join(', '));return`<tr><td><b>${nrF(j,x=>x)}</b></td><td>${j.us?j.us.map(u=>nazU(u.k)+': '+kwF(u.c)+' × '+u.n).join('<br>')+(j.what?'<br><small>'+esc(j.what)+'</small>':''):esc(j.what||'brak opisu')}${j.note?'<br><small>'+esc(j.note)+'</small>':''}</td><td>${cenaJ(j)?kwF(cenaJ(j)):'brak kwoty'}</td><td>${+j.trav?kwF(+j.trav):brakDoj(j)?'<b>brak kwoty</b>':j.travPaid?'0 zł':'–'}</td><td>${m}</td></tr>`}).join('')}</table><p><b>Razem netto: ${kwF(sumaF(l))}</b></p></div>`).join('')}<p>Wszystko razem: ${kwF(sumaF(L))}</p>`;
 window.print();
};
/* Plik dla Budżetu na laptopie: jeden, zaszyfrowany hasłem do szyfrowania, zawsze od nowa w całości.
   Folder wybiera się raz, potem plik zapisuje się sam po każdej zmianie. Nazwę i pola zna Budżet (z_organizer.js): bez niego ich nie zmieniać.
   poz: st fv = zafakturowane, bez = czeka na fakturę, um = umówione; z = które zlecenie; co, n, c = usługa, ilość, cena */
const plikNazwa=()=>'Organizer_do_budzetu'+(TESTUJE?'_TEST':'')+'.organizer';
const plikDane=()=>{
 const poz=[];
 S.jobs.filter(j=>j.date&&(j.status==='Wykonane'||j.status==='Zaplanowane')).sort((a,b)=>a.date.localeCompare(b.date)||(a.start||'').localeCompare(b.start||'')||a.ord.localeCompare(b.ord)).forEach(j=>{
  const st=j.status==='Zaplanowane'?'um':doFakt(j)?'bez':'fv',w=(co,n,c)=>poz.push({st,z:j.id,data:j.date,firma:j.ord,nr:String(j.nr||'').trim(),gdzie:j.city||'',co,n,c});
  if((j.us||[]).length)j.us.forEach(u=>w(nazU(u.k),u.n,u.c));else w('bez podziału',1,+j.price||0);
  if(+j.trav)w('DOJAZD',1,+j.trav);
 });
 return{v:1,test:TESTUJE?1:0,plan:S.plan.m,poz,...AutoLicz.kmDane(S),auto:S.auto||null}};
const plikUmie=()=>LAPTOP&&'showDirectoryPicker'in window;
const K_FOL='petla3-folder'; // sama nazwa folderu, do napisu na ekranie
const PLB={ost:'',stan:'',kiedy:'',trwa:null,jeszcze:false,pytal:false,mowil:''}; // ost: co leży w pliku, stan: '' | ok | zgoda | haslo | folder | blad
const PLB_T={zgoda:'Chrome nie dostał zgody na folder. Kliknij „Zapisz do folderu” i zezwól',haslo:'Najpierw ustaw hasło do szyfrowania w Ustawieniach',folder:'Nie ma już tego folderu. Kliknij „Zmień folder”',blad:'Nie udało się zapisać pliku. Kliknij „Zapisz do folderu”'};
const plikStan=()=>PLB.stan==='ok'?`<small style="color:var(--g);font-weight:700">✔ Dla Budżetu zapisuje się samo, ostatnio o ${PLB.kiedy.slice(11)}</small>`:`${PLB.stan?`<small style="color:#ff7b7b;font-weight:800">${PLB_T[PLB.stan]}</small>`:''}<button class=duzy data-a=plik>📁 Zapisz do folderu</button>`;
const plikHtml=()=>{if(!plikUmie())return'';const n=localStorage.getItem(K_FOL);return`<div id=plb>${plikStan()}</div>${n?`<div style="display:flex;align-items:center;gap:8px"><small style="overflow-wrap:anywhere">Folder: ${esc(n)}</small><button data-a=plikf style="margin:4px 0;padding:6px 10px;font-size:13px">Zmień folder</button></div>`:''}`};
const plikNowyStan=(s,klik)=>{
 PLB.stan=s;const e=$('#plb');if(e)e.innerHTML=plikStan();
 if(s==='ok')PLB.mowil='';else if(klik||s!=='zgoda'&&PLB.mowil!==s){PLB.mowil=s;toast('✖ '+(klik?'':'Plik dla Budżetu: ')+PLB_T[s])} // sam z siebie mówi raz, nie po każdej zmianie
};
const nowyFolder=async()=>{const f=await window.showDirectoryPicker({mode:'readwrite',startIn:'documents'});await skrytka.zapisz([['folder',f]]);localStorage.setItem(K_FOL,f.name);return f};
// klik: użytkownik nacisnął, więc wolno pytać Chrome o zgodę. nowy: ma wybrać folder
async function plikZapisz(klik,nowy){
 if(!plikUmie()||!GOTOWE)return;
 if(!hasloKopii()){if(klik||localStorage.getItem(K_FOL))plikNowyStan('haslo',klik);return}
 let f=nowy?null:(await skrytka.czytaj(['folder'])).folder;
 if(!f){if(!klik)return;f=await nowyFolder()}
 else if(await f.queryPermission({mode:'readwrite'})!=='granted'&&!(klik&&await f.requestPermission({mode:'readwrite'})==='granted'))return plikNowyStan('zgoda',klik===true);
 if(!TESTUJE)await f.removeEntry('Organizer_do_budzetu_TEST.organizer').catch(()=>{}); // po teście nie zostaje w folderze nic, także gdy skończył go telefon. Schowany test zapisze plik od nowa
 const n=plikNazwa(),d=plikDane(),ost=n+hasloKopii()+JSON.stringify(d);
 if(!klik&&ost===PLB.ost&&PLB.stan==='ok')return;
 const t=new Date(),kiedy=iso(t)+' '+pad(t.getHours())+':'+pad(t.getMinutes()),x=await zaszyfruj({...d,kiedy});
 if(!zaszyfrowane(x))return plikNowyStan('haslo',klik); // zwykłym tekstem nigdy
 const w=await(await f.getFileHandle(n,{create:true})).createWritable();await w.write(JSON.stringify(x));await w.close();
 PLB.ost=ost;PLB.kiedy=kiedy;plikNowyStan('ok');
 if(klik===true){if(V==='jobs')render();toast('✔ Zapisane w folderze „'+f.name+'”. Dalej zapisuje się samo')}
}
// Jeden zapis naraz. Zmiana w trakcie zapisu idzie zaraz po nim
const doBudzetu=(klik,nowy)=>{
 if(PLB.trwa&&!klik){PLB.jeszcze=true;return PLB.trwa}
 const p=(PLB.trwa||Promise.resolve()).then(()=>plikZapisz(klik,nowy)).catch(e=>{if(e.name!=='AbortError')plikNowyStan({NotAllowedError:'zgoda',SecurityError:'zgoda',NotFoundError:'folder'}[e.name]||'blad',klik)});
 const c=p.then(()=>{if(PLB.trwa!==c)return;PLB.trwa=null;if(PLB.jeszcze){PLB.jeszcze=false;return doBudzetu()}});
 return PLB.trwa=c;
};
let plbCzas=null;
poZapisie=()=>{if(plikUmie()&&localStorage.getItem(K_FOL)){clearTimeout(plbCzas);plbCzas=setTimeout(doBudzetu,1500)}};
AKCJE.plik=()=>doBudzetu(true);
AKCJE.plikf=()=>doBudzetu(true,true);
// Chrome po otwarciu programu czasem chce zgody na folder, a zapytać wolno mu dopiero po kliknięciu. Program pyta wtedy sam, raz na otwarcie
document.addEventListener('click',e=>{if(PLB.stan==='zgoda'&&!PLB.pytal&&!ZAMK&&!e.target.closest('[data-a=plik],[data-a=plikf]')){PLB.pytal=true;doBudzetu('pierwsze')}});
// „Czekamy”: odkłada zlecenie bez terminu do wybranego dnia
AKCJE.czkon=async({j})=>{const m=zapamietaj();delete j.cz;save();render();cofka(m,'▶ Już nie czekamy: '+j.city)};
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
  const m=zapamietaj();j.cz={d,p:v(o,'cz_p')};save();o.close();render();cofka(m,'⏸ Czekamy do '+lab(d)+': '+j.city);
 };
 o.querySelector('#cz_1').onclick=()=>zapis(t1);o.querySelector('#cz_2').onclick=()=>zapis(t2);
 o.querySelector('#cz_ok').onclick=()=>zapis(v(o,'cz_d'));
 const n=o.querySelector('#cz_n');if(n)n.onclick=()=>{delete j.cz;save();o.close();render();toast('Zlecenie znowu się przypomina')};
};
// Drugie kliknięcie cofa: zlecenie znowu czeka na telefon do klienta
AKCJE.potw=async({j})=>{
 const m=zapamietaj(),tak=doPotw(j);
 if(tak){delete j.dp;j.fix=true}else{j.dp=true;j.fix=false}
 save();render();cofka(m,tak?'✔ Potwierdzone: '+lab(j.date)+' '+j.start:'☎ Znowu do potwierdzenia: '+j.city);
};
// Klientowi nie pasuje: wraca do „Do umówienia”. Termin zostaje jako notatka, niczego nie blokuje
AKCJE.niep=async({j})=>{
 const d=j.date,m=zapamietaj();dojazdOdNowa(j);bezGodzin(j);
 j.np={d,s:j.start};j.status='Do umówienia';j.date='';j.start='';delete j.dp;delete j.fix;j.created=iso(new Date()); // liczy się czas od powrotu
 save();render();
 if(d>=iso(new Date()))await checkDayRecalc(d);
 cofka(m,'✖ Nie pasuje, wróciło do „Do umówienia”: '+j.city);
};
// Klient oddzwonił, że tamten termin jednak pasuje
AKCJE.jednak=async({j})=>{
 const{d,s}=j.np,h=+j.h||1,okno=oknoKl(j);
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
<div id=t_res></div><div class=dolny><button id=x>Anuluj</button><button class=p id=t_ok disabled>✔ Zatwierdź</button></div>`);
 const res=o.querySelector('#t_res'),ok=o.querySelector('#t_ok');
 const ruszone=new Set(); // niepotwierdzone z kalendarza, które użytkownik przesunął: od tej chwili układają się jak nowe
 const stojace=s=>zDnia(s).filter(j=>!ruszone.has(j.id));
 const zmienione=(d,x)=>x.tak&&(!x.graf||d.s!==x.graf.d||x.start!==x.graf.s);
 let nr=0,plan=null,zam=''; // zam: przy którym zleceniu otwarta jest lista „Zamień”
 const wybrane=dz=>dz.nowe.filter(x=>x.tak).map(x=>x.j);
 // Dzień po zmianach. Dopóki nic nie przeciągnięto, kolejność dobiera program, potem zostaje ta z ekranu
 const uloz=dz=>{
  const w=wybrane(dz);if(!dz.kolej)return{zle:{},...ulozDzien(dz.s,w,dz.start)};
  const st=stojace(dz.s),id=new Map([...st,...w].map(j=>[j.id,j]));
  return ulozRecznie(dz.s,dz.kolej.map(i=>id.get(i)).filter(Boolean),st);
 };
 const poKol=(dz,u)=>dz.kolej?dz.kolej.map(i=>u.jobs.find(j=>j.id===i)).filter(Boolean):[...u.jobs].sort(byStart);
 // Od pierwszej ręcznej zmiany dzień pamięta swoją kolejność
 const reczny=dz=>{if(!dz.kolej)dz.kolej=poKol(dz,uloz(dz)).map(j=>j.id);return dz};
 const wPuli=()=>[...plan.reszta.map(x=>x.j),...plan.dni.flatMap(d=>d.nowe.filter(x=>!x.tak).map(x=>x.j))];
 const zabierz=id=>{ // zlecenie z dnia albo z listy niezmieszczonych
  for(const d of plan.dni){const k=d.nowe.findIndex(x=>x.j.id===id);if(k>=0){const j=d.nowe[k].j;reczny(d);d.nowe.splice(k,1);d.kolej=d.kolej.filter(x=>x!==id);return j}}
  const k=plan.reszta.findIndex(x=>x.j.id===id);return k>=0?plan.reszta.splice(k,1)[0].j:null;
 };
 const doDnia=(dz,j,przed)=>{reczny(dz);dz.nowe.push(nowyW(j));dz.kolej=wstawId(dz.kolej,j.id,przed)};
 const nowyW=j=>j.status==='Zaplanowane'?{j,tak:true,graf:{d:j.date,s:j.start}}:{j,tak:true};
 const uwolnij=(d,j)=>{reczny(d);ruszone.add(j.id);d.nowe.push(nowyW(j))};
 // Dzień się nie układa: niepotwierdzone z kalendarza mogą się przesunąć. Potwierdzone stoją zawsze
 const dopasuj=d=>{
  const ile=()=>Object.keys(uloz(d).zle).length,p=stojace(d.s).filter(doPotw),bylo=d.kolej&&p.length?ile():0;if(!bylo)return;
  const n0=d.nowe.slice();p.forEach(j=>uwolnij(d,j));if(ile()>=bylo){p.forEach(j=>ruszone.delete(j.id));d.nowe=n0}
 };
 // Czy zlecenie wolno dać na ten dzień i czy cały dzień się wtedy układa
 const bylbyDzien=(dz,zamiast,j)=>{
  const st=stojace(dz.s),id=new Map([...st,...wybrane(dz),j].map(x=>[x.id,x])),kol=dz.kolej||poKol(dz,uloz(dz)).map(x=>x.id);
  return ulozRecznie(dz.s,kol.map(i=>id.get(i===zamiast?j.id:i)).filter(Boolean),st);
 };
 const listaZam=(dz,j)=>{
  const u0=bylbyDzien(dz,'',j),L=wPuli().filter(x=>x.id!==j.id&&!!x.sob===(dt(dz.s).getDay()===6)&&(!x.zd||dz.s<=x.zd)).map(x=>({x,u:bylbyDzien(dz,j.id,x)})).filter(({x,u})=>!Object.keys(u.zle).length&&!poKlient(tm(u.jobs.find(y=>y.id===x.id).start),+x.h||1,x.wt)).map(q=>({...q,r:Math.round(q.u.trav-u0.trav)})).sort((a,b)=>a.r-b.r);
  return`<div class=zam_l><small>${L.length?'Pasują w to miejsce, od najmniejszej jazdy:':'Nic innego z „Do umówienia” się tu nie zmieści.'}</small>${L.slice(0,8).map(({x,r})=>`<button data-wez="${x.id}"><b>${esc(x.city)}</b> · ${esc(x.ord)}<br><small>${r>0?'+':''}${r} min jazdy · ${fh(+x.h||1)} · ${rvj(x)?Math.round(rvj(x))+' zł':'brak kwoty'}</small></button>`).join('')}<button data-wyjmij>↩ Tylko zabierz z tego dnia</button></div>`;
 };
 const zOryg=j=>S.jobs.find(x=>x.id===j.id)||j;
 // Święto albo blokada na cały dzień: szary wiersz z powodem, żeby było widać, czemu dnia nie ma
 const szaryDzien=s=>{const h=hol1(s),b=S.blocks.find(b=>s>=b.from&&s<=b.to&&!(b.s&&b.e));return dt(s).getDay()===0||!h&&!b?'':`<div class=card style="background:none;border:1px dashed #475569;color:var(--m)"><b>${lab(s)}</b>, ${h?'święto: '+esc(h):'blokada: '+esc(b.note||'cały dzień')}</div>`};
 const dzienHtml=(dz,k)=>{
  const u=uloz(dz),rz=poKol(dz,u),niet=dz.nowe.filter(x=>!x.tak),nowy=j=>dz.nowe.find(x=>x.j.id===j.id),stare=rz.filter(j=>!nowy(j));
  dz.zle=Object.keys(u.zle).length>0;
  const zGraf=rz.some(j=>!nowy(j)||nowy(j).graf);
  const kwota=rz.reduce((a,j)=>a+rvj(j),0),[b,f]=pcol(kwota),sh=getShift(dz.s),tr=trasaDnia(dz.s,rz);
  u.jobs.forEach(j=>{const x=nowy(j);if(x)x.start=j.start});
  const wcz=j=>withJobs(u.jobs,()=>wczesnyWyjazd(dz.s,mj(j),tm(j.start),j.id));
  const wiersz=(j,x)=>{const wl=x&&x.tak,zle=u.zle[j.id];return`<div class="pt prz${x&&!x.tak?' nie':''}${zle?' zle':''}" data-prz="${j.id}">${x&&!x.graf?`<input type=checkbox data-tz="${j.id}" data-dz_k=${k} aria-label="Planuj ${esc(j.city)}" ${x.tak?'checked':''}>`:`<span style="width:24px;flex:none;text-align:center">${doPotw(j)||x?'☎':'📌'}</span>`}<div class=pt_t>${wl||!x?liniaTrasy(tr.id[j.id]):''}<b>${x&&!x.tak?'':j.start+' '}${esc(j.city)}</b> · ${esc(j.ord)}${x&&!x.graf?'':x&&zmienione(dz,x)?` <small style="color:var(--y)">(było ${dz.s!==x.graf.d?lab(x.graf.d)+' ':''}${x.graf.s})</small>`:` <small>(już w grafiku${j.fix===false?', niepotwierdzone':', umówione'})</small>`}${godzKl(j)?`<br><small style="color:var(--y);font-weight:700">🕐 ${godzKl(j)}</small>`:''}<br><small>${esc(j.what||'')}${j.what?' · ':''}${fh(+j.h||1)} · ${rvj(j)?Math.round(rvj(j))+' zł':'<b style="color:var(--y)">brak kwoty</b>'}</small>${zle?`<br><b style="color:#ff7b7b">⚠️ ${esc(zle)}</b>`:''}${(wl||!x)&&!zle&&uwagaKl(tm(j.start),+j.h||1,j.wt)?`<br><b style="color:var(--y)">⚠️ ${uwagaKl(tm(j.start),+j.h||1,j.wt)}</b>`:''}${wl&&wcz(j)?`<br><b style="color:var(--y)">⚠️ ${wcz(j)}</b>`:''}${x?(j.zd?`<br><small style="color:${dz.s>j.zd?'var(--r)':'var(--y)'};font-weight:700">⏰ Zrobić do: ${lab(j.zd)}${dz.s>j.zd?' (termin minie wcześniej)':''}</small>`:'')+(j.np?`<br><small>nie pasowało: ${lab(j.np.d)}, ${j.np.s}</small>`:'')+(x.samotny?'<br><small style="color:var(--y)">🚗 daleki wyjazd do jednego zlecenia</small>':''):''}${wl&&!x.graf?`<br><button class=zam data-zam="${j.id}" data-dz_k=${k} aria-expanded=${zam===j.id}>🔄 Zamień</button>${zam===j.id?listaZam(dz,j):''}`:''}</div>${wl||!x&&doPotw(zOryg(j))?uchwyt(j):''}</div>`};
  return`<div class=card data-dz=${k} style="background:#0b1220${dz.zle?';outline:2px solid var(--r)':''}"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><b style="font-size:17px">${lab(dz.s)}</b>${kwota?`<span style="background:${b};color:${f};padding:3px 9px;border-radius:8px;font-weight:800">${Math.round(kwota)} zł</span>`:rz.length||niet.length?'':'<small>pusty, przeciągnij tu zlecenie</small>'}</div>
${rz.length?`<small>${zGraf?'dzień, który już masz':'nowy dzień'}${sh==='morn'?' · po I zmianie':sh==='aft'?' · przed II zmianą':''}</small>`:''}
${rz.map(j=>wiersz(j,nowy(j))).join('')}${niet.map(x=>wiersz(x.j,x)).join('')}
${rz.length?`<div class=trasa style="margin-top:6px">🚗 ${opisTrasy(tr.powrot)}</div><small style="display:block;font-weight:700;color:${u.long?'var(--y)':'var(--g)'}">${sh==='aft'?'🏭 dojazd do pracy':'🏁 powrót'} ok. ${hm(u.ret)}${u.long?' (dłuższy dzień)':''} · jazda ok. ${fh(u.trav/60)}</small>`:''}</div>`};
 const pokaz=()=>{
  const dni=[...plan.dni.map((d,k)=>[d.s,dzienHtml(d,k)]),...dniOd(plan.od,plan.do).filter(s=>!plan.dni.some(d=>d.s===s)).map(s=>[s,szaryDzien(s)])].sort((a,b)=>a[0].localeCompare(b[0])).map(x=>x[1]).join(''),szare=dniOd(plan.od,plan.do).map(szaryDzien).join(''),wyb=plan.dni.map(d=>d.nowe.filter(x=>x.tak&&!x.graf)),ile=plan.dni.reduce((a,d)=>a+d.nowe.filter(x=>zmienione(d,x)).length,0),nowych=wyb.flat().length,zl=wyb.flat().reduce((a,x)=>a+rvj(x.j),0),dn=wyb.filter(l=>l.length).length,sa=plan.dni.some(d=>d.nowe.length||zDnia(d.s).some(doPotw)),zle=plan.dni.some(d=>d.zle);
  res.innerHTML=`<p style="margin:10px 0"><b>Wybrane zlecenia: ${nowych}</b> · dni: ${dn} · ${zlote(zl)} zł${ile>nowych?' · przesunięte: '+(ile-nowych):''}</p>${plan.szac?'<p style="color:var(--y);font-weight:700;margin:8px 0">⚠️ Część czasów dojazdu jest szacowana (brak zasięgu albo odpowiedzi Google). Program sprawdzi je sam, gdy będzie zasięg.</p>':''}${sa?'<small>Złap za <b>≡</b> i przeciągnij wyżej, niżej albo na inny dzień. 📌 potwierdzone stoją. „Zamień” pokaże, co jeszcze pasuje w to miejsce.</small>':'<p>Nie znalazłem wolnego miejsca w tym okresie.</p>'}${sa?dni:szare}${S.jobs.some(czekamy)?'<small>⏸ Pominięte, bo czekamy: '+S.jobs.filter(czekamy).length+'</small>':''}
${plan.reszta.length?`<h3>Zostają w „Do umówienia” (${plan.reszta.length})</h3>${plan.reszta.map(({j,powod})=>`<div class=pt><span><b>${esc(j.city)}</b> · ${esc(j.ord)}<br><small style="color:${j.zd?'var(--r)':'var(--y)'}">${esc(powod)}</small></span></div>`).join('')}`:''}${zle?'<p style="color:#ff7b7b;font-weight:700">Popraw dzień na czerwono, wtedy da się zatwierdzić.</p>':''}`;
  ok.disabled=!ile||zle;ok.textContent='✔ Zatwierdź'+(ile?' ('+ile+')':'');
  res.querySelectorAll('[data-tz]').forEach(c=>c.onchange=()=>{const d=plan.dni[+c.dataset.dz_k],x=d.nowe.find(y=>y.j.id===c.dataset.tz);x.tak=c.checked;if(d.kolej&&x.tak&&!d.kolej.includes(x.j.id))d.kolej.push(x.j.id);pokaz()});
  res.querySelectorAll('[data-zam]').forEach(c=>c.onclick=()=>{zam=zam===c.dataset.zam?'':c.dataset.zam;pokaz()});
  const w=res.querySelector('.zam_l');if(w){
   const id=zam,d=plan.dni.find(x=>x.nowe.some(y=>y.j.id===id)),wroc=j=>plan.reszta.push({j,powod:'wyjęte przez Ciebie'});
   w.querySelectorAll('[data-wez]').forEach(c=>c.onclick=async()=>{
    const n=zabierz(c.dataset.wez);if(!n)return;
    reczny(d);const k=d.kolej.indexOf(id),st=zabierz(id);d.nowe.push({j:n,tak:true});d.kolej.splice(k<0?d.kolej.length:k,0,n.id);wroc(st);zam='';await poczasy(d)});
   w.querySelector('[data-wyjmij]').onclick=()=>{wroc(zabierz(id));zam='';pokaz()};
  }
 };
 // Nowe sąsiedztwo zleceń: brakujące czasy przejazdu dociąga z Google i liczy jeszcze raz
 const poczasy=async(...D)=>{
  D.forEach(dopasuj);pokaz();const p=plan;
  if(S.cfg.url&&S.cfg.token&&navigator.onLine!==false&&await pobierzPary(D.flatMap(d=>paryZ(miejscaDnia(d.s,wybrane(d).map(mj)))))&&p===plan){D.forEach(dopasuj);pokaz()}
 };
 przeciaganie(o,(id,k,przed)=>{
  if(!plan)return;const d=plan.dni[+k];let z=plan.dni.find(x=>x.nowe.some(y=>y.j.id===id));
  if(!z){const j=S.jobs.find(x=>x.id===id);z=j&&doPotw(j)&&plan.dni.find(x=>x.s===j.date);if(z&&d)uwolnij(z,j)}
  if(!d||!z)return;
  zam='';
  if(d===z){reczny(d);d.kolej=wstawId(d.kolej,id,przed)}else{const j=zabierz(id);reczny(d);doDnia(d,j,przed)}
  poczasy(z,d);
 });
 const licz=async()=>{
  const moje=++nr,od=v(o,'t_od');plan=null;ruszone.clear();ok.disabled=true;ok.textContent='✔ Zatwierdź';
  if(!/^20\d\d-\d\d-\d\d$/.test(od)){res.innerHTML='<p>Wybierz datę.</p>';return}
  if(add(od,7*+v(o,'t_ile')-1)<dzis){res.innerHTML='<p>Ta data już minęła. Wybierz późniejszą.</p>';return}
  res.innerHTML='<p>⏳ Układam dni, chwilę to potrwa…</p>';
  await czekaj(30);
  const p=await planujPewne(od,7*+v(o,'t_ile'),()=>moje===nr);
  if(moje!==nr||!p)return;
  // wolne dni też są na ekranie, żeby było gdzie przeciągnąć. Soboty tylko z „Tylko soboty”
  const bylo=new Map(p.dni.map(d=>[d.s,d]));p.dni=(p.otwarte||[]).filter(s=>bylo.has(s)||dt(s).getDay()!==6).map(s=>bylo.get(s)||{s,start:{},nowe:[]});
  p.od=od<dzis?dzis:od;p.do=add(od,7*+v(o,'t_ile')-1);
  zam='';plan=p;pokaz();
 };
 o.querySelector('#t_od').onchange=licz;o.querySelector('#t_ile').onchange=licz;
 ok.onclick=()=>{
  if(!plan)return;
  if(plan.dni.some(d=>d.zle))return;
  let n=0;const m0=zapamietaj();
  plan.dni.forEach(d=>d.nowe.filter(x=>zmienione(d,x)).forEach(x=>{
   const j=S.jobs.find(y=>y.id===x.j.id);if(!j)return;
   if(x.graf){if(doPotw(j)){j.date=d.s;j.start=x.start;n++}return}
   if(j.status!=='Do umówienia')return;
   Object.assign(j,{status:'Zaplanowane',date:d.s,start:x.start,fix:false,dp:true});delete j.np;n++;
  }));
  if(!n)return;
  save();o.close();GRUPA='dp';if(V!=='cal')V='jobs';render();cofka(m0,'✔ W grafiku, do potwierdzenia: '+n);
  dokladneCzasy();
 };
 await licz();
};