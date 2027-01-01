// Zapis danych, pomocniki, kopie do pliku
const APP_VERSION='v3.92',K='petla3',BASE=45,ST=['Do umówienia','Zaplanowane','Wykonane','Anulowane przez zleceniodawcę'];
const pusteDane=()=>({jobs:[],blocks:[],ords:[],cities:{'Świecie':75}});
let S=pusteDane(); // prawdziwe dane wczytuje wczytajDane(), po odblokowaniu
let V='home',W=0,OPEN='',SO={},JQ='',jqTimer=null,isExiting=false;

/* ===== SEJF: SZYFROWANIE DANYCH W URZĄDZENIU =====
   Zlecenia, stan z Dysku, kopia sprzed łączenia i hasło do szyfrowania leżą w urządzeniu tylko zaszyfrowane (AES-GCM, IndexedDB).
   Laptop: losowy klucz jest zawinięty PIN-em i osobno hasłem awaryjnym, bez jednego z nich danych nie ma czym otworzyć.
   Telefon: klucza nie da się wyjąć z przeglądarki, a wejścia pilnuje kłódka (odcisk albo PIN).
   W pracy program ma dane w pamięci (PAM), zapis idzie w tle. Bez SEJF (nieudane szyfrowanie) działa po staremu, w localStorage */
const TAJNE=[K,'petla3-wspolne','petla3-przed-laczeniem','petla3-szyfr','petla3-test','petla3-test-wspolne','petla3-test-przed-laczeniem','petla3-tryb'],K_AW='petla3-awaryjne',K_ZNAK='petla3-zapis';
let SEJF=null,STAN=null,SUROWY=null,GOTOWE=false,ZAPIS=null; // SUROWY: klucz laptopa, tylko w pamięci otwartego programu
let PAM={};const DO_ZAPISU=new Set();
// Tryb testowy (tryb-testowy.js): przy włączonym teście te same nazwy prowadzą do osobnych zapisów
const K_TST='petla3-tryb',W_TESCIE={[K]:'petla3-test','petla3-wspolne':'petla3-test-wspolne','petla3-przed-laczeniem':'petla3-test-przed-laczeniem'};
let TESTUJE=false,TST={t:0,id:'',zm:[]};
const nk=k=>TESTUJE&&W_TESCIE[k]||k;
const pam={
 get:k=>{k=nk(k);return SEJF?PAM[k]??null:localStorage.getItem(k)},
 set:(k,t)=>{k=nk(k);if(!SEJF)return localStorage.setItem(k,t);PAM[k]=t;DO_ZAPISU.add(k);zapiszSejf()},
 del:k=>{k=nk(k);if(!SEJF)return localStorage.removeItem(k);delete PAM[k];DO_ZAPISU.add(k);zapiszSejf()}};
const skrytka={
 baza:(tryb,f)=>new Promise((ok,nie)=>{
  const r=indexedDB.open('petla3-sejf',1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onerror=()=>nie(r.error);
  r.onsuccess=()=>{const b=r.result,t=b.transaction('d',tryb),w=f(t.objectStore('d'));t.oncomplete=()=>{b.close();ok(w)};t.onerror=t.onabort=()=>{b.close();nie(t.error||new Error('zapis przerwany'))}}}),
 czytaj:async kl=>{const q=await skrytka.baza('readonly',s=>kl.map(k=>s.get(k)));return Object.fromEntries(kl.map((k,i)=>[k,q[i].result]))},
 zapisz:pary=>skrytka.baza('readwrite',s=>{pary.forEach(([k,w])=>w===undefined?s.delete(k):s.put(w,k))})}; // wszystko albo nic
const losB=n=>crypto.getRandomValues(new Uint8Array(n));
const zamknij=async(klucz,b)=>{const iv=losB(12);return{iv,c:await crypto.subtle.encrypt({name:'AES-GCM',iv},klucz,b)}};
const otworzB=(klucz,o)=>crypto.subtle.decrypt({name:'AES-GCM',iv:o.iv},klucz,o.c);
const zamknijT=(klucz,t)=>zamknij(klucz,new TextEncoder().encode(t)),otworzT=async(klucz,o)=>new TextDecoder().decode(await otworzB(klucz,o));
const kluczPin=async(t,sol)=>crypto.subtle.deriveKey({name:'PBKDF2',salt:sol,iterations:600000,hash:'SHA-256'},await crypto.subtle.importKey('raw',new TextEncoder().encode(t),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const owin=async(t,b)=>{const sol=losB(16);return{sol,...await zamknij(await kluczPin(t,sol),b)}};
const odwin=async(t,o)=>{try{return new Uint8Array(await otworzB(await kluczPin(t,o.sol),o))}catch(_){return null}};
const zSurowego=b=>crypto.subtle.importKey('raw',b,'AES-GCM',false,['encrypt','decrypt']);
const naLaptopie=()=>!!STAN&&STAN.typ==='pin';

// Czym odblokować, gdy PIN zapomniany: hasło do szyfrowania, a gdy go nie ma, token Google
function awaryjne(){
 const cz=k=>{try{return JSON.parse(pam.get(k)||'null')||{}}catch(_){return{}}},h=cz('petla3-szyfr').h,t=((GOTOWE?S:cz(K)).cfg||{}).token;
 return h?{co:'haslo',t:h}:t?{co:'token',t:String(t).trim()}:{co:'',t:''}}
const coAwaryjne=()=>naLaptopie()&&!SEJF?STAN.hasCo:awaryjne().co;
async function sprawdzAwaryjne(t){
 if(!naLaptopie())return!!t&&t===awaryjne().t;
 const b=t&&STAN.has?await odwin(t,STAN.has):null;if(b)SUROWY=b;return!!b}
const swiezyStan=async()=>(await skrytka.czytaj(['stan'])).stan||STAN; // druga karta mogła zmienić PIN albo hasło

function zapiszSejf(){
 if(ZAPIS)return ZAPIS;
 return ZAPIS=(async()=>{
  await null; // kilka zmian z jednego kliknięcia idzie jednym zapisem
  for(let nieudane=0;DO_ZAPISU.size;){
   const l=[...DO_ZAPISU];DO_ZAPISU.clear();
   try{
    const pary=[],a=naLaptopie()?awaryjne():null;let stan=null;
    if(a&&a.t!==(PAM[K_AW]||'')){stan={...await swiezyStan(),has:a.t?await owin(a.t,SUROWY):null,hasCo:a.co};pary.push(['stan',stan],[K_AW,await zamknijT(SEJF,a.t)])}
    for(const k of l)pary.push([k,PAM[k]==null?undefined:await zamknijT(SEJF,PAM[k])]);
    await skrytka.zapisz(pary);
    if(stan){STAN=stan;PAM[K_AW]=a.t}
    nieudane=0;if([K,'petla3-test',K_TST].some(k=>l.includes(k)))try{localStorage.setItem(K_ZNAK,Date.now()+'-'+Math.random())}catch(_){} // znak dla drugiej karty
   }catch(_){
    l.forEach(k=>DO_ZAPISU.add(k));if(++nieudane===2)toast('✖ Zmiany nie zapisały się w urządzeniu. Nie zamykaj programu, próbuję dalej');
    await new Promise(r=>setTimeout(r,2000));
   }
  }
  ZAPIS=null;
 })()}

async function wczytajSejf(){
 const d=await skrytka.czytaj([...TAJNE,K_AW]),p={};
 for(const k in d)if(d[k])p[k]=await otworzT(SEJF,d[k]);
 return p}

// Pierwsze otwarcie: szyfruje to, co leży zwykłym tekstem. Stary zapis usuwa dopiero, gdy nowy da się otworzyć i jest taki sam
async function zalozSejf(pin,laptop){
 const stare=()=>{const d={};TAJNE.forEach(k=>{const t=localStorage.getItem(k);if(t!=null)d[k]=t});return d};
 const surowy=laptop?losB(32):null,klucz=laptop?await zSurowego(surowy):await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const a=awaryjne(),stan=laptop?{v:1,typ:'pin',pin:await owin(pin,surowy),has:a.t?await owin(a.t,surowy):null,hasCo:a.co}:{v:1,typ:'telefon',klucz};
 for(let i=0;i<5;i++){
  const d=stare(),pary=[['stan',{...stan,gotowe:false}]];
  for(const k of TAJNE)pary.push([k,d[k]==null?undefined:await zamknijT(klucz,d[k])]);
  pary.push([K_AW,laptop?await zamknijT(klucz,a.t):undefined]);
  await skrytka.zapisz(pary);
  const z=await skrytka.czytaj(['stan',...TAJNE]),b=laptop?await odwin(pin,z.stan.pin):null,k2=laptop?b&&await zSurowego(b):z.stan.klucz;
  if(!k2)throw new Error('klucz się nie otwiera');
  for(const k of TAJNE)if((z[k]?await otworzT(k2,z[k]):null)!==(d[k]??null))throw new Error('zapis się nie zgadza');
  if(JSON.stringify(stare())!==JSON.stringify(d))continue; // druga karta coś dopisała, jeszcze raz
  await skrytka.zapisz([['stan',{...stan,gotowe:true}]]);
  localStorage.setItem(K_ZNAK,Date.now()+'-0');TAJNE.forEach(k=>localStorage.removeItem(k));
  STAN={...stan,gotowe:true};SUROWY=surowy;PAM=laptop?{...d,[K_AW]:a.t}:d;SEJF=klucz;return}
 throw new Error('dane ciągle się zmieniają')}

// Otwarcie zaszyfrowanych danych. Laptop: SUROWY jest już po PIN-ie
async function otworzSejf(){
 SEJF=naLaptopie()?await zSurowego(SUROWY):STAN.klucz;
 try{PAM=await wczytajSejf()}catch(e){SEJF=null;throw e}
 // zwykły tekst obok sejfu: zostawiła go stara wersja otwarta w drugiej karcie. Nie ginie, idzie zaszyfrowany na bok
 const t=localStorage.getItem(K);if(t!=null)await skrytka.zapisz([['petla3-obok',await zamknijT(SEJF,t)]]);
 TAJNE.forEach(k=>localStorage.removeItem(k))}

async function ustawPin(pin){
 if(naLaptopie()&&SUROWY){const stan={...await swiezyStan(),pin:await owin(pin,SUROWY)};await skrytka.zapisz([['stan',stan]]);STAN=stan;klZapisz({min:5,...kl(),sol:undefined,pin:undefined,zle:undefined,stop:undefined})}
 else klZapisz({min:5,...kl(),zle:undefined,stop:undefined,...await nowyPin(pin)})}

let nrZmiany=0; // rośnie przy każdej zmianie, po tym widać zmiany zrobione w trakcie wysyłania
let poZmianie=()=>{}; // google.js wstawia tu wysyłanie na Dysk
let poZapisie=()=>{}; // zlecenia.js wstawia tu plik dla Budżetu
let przedZapisem=()=>false; // samochod.js liczy tu kilometry dni
const save=(dirty=true)=>{
 if(!GOTOWE)return; // przed odblokowaniem w S nie ma jeszcze danych użytkownika
 if(przedZapisem())dirty=true;
 if(dirty){S.cloudDirty=true;nrZmiany++;(S.jobs||[]).forEach(j=>{if(j.cz&&j.status!=='Do umówienia')delete j.cz})} // zlecenie z terminem już na nic nie czeka
 const t=JSON.stringify(S);
 try{pam.set(K,t)}catch(_){['petla3-przed-laczeniem','petla3-wspolne'].forEach(k=>pam.del(k));pam.set(K,t)} // brak miejsca: najważniejsze są dane
 if(dirty)poZmianie();
 poZapisie();
};
const $=s=>document.querySelector(s);
const esc=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fh=h=>{const m=Math.round(h*60),a=m/60|0,b=m%60;return a?a+' h'+(b?' '+b+' min':''):b+' min'},fhi=h=>{const m=Math.round(h*60);return(m/60|0)+':'+String(m%60).padStart(2,'0')};

const ph=t=>{
 t=String(t||'').trim().toLowerCase().replace(',','.');
 if(!t)return null;
 let m;
 if(m=t.match(/^(\d+):(\d{1,2})$/)){const val=+m[1]+ +m[2]/60;return val>0?val:null}
 if(m=t.match(/^(\d+(?:\.\d+)?)\s*(?:h|godz\w*)\s*(\d+)?\s*(?:m|min\w*)?$/)){const val=+m[1]+(+m[2]||0)/60;return val>0?val:null}
 if(m=t.match(/^(\d+(?:\.\d+)?)\s*(?:m|min\w*)$/)){const val=+m[1]/60;return val>0?val:null}
 if(/^\d+(\.\d+)?$/.test(t)){const x=+t;if(x<=0)return null;return x>12?x/60:x}
 return null;
};

const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
OPEN=iso(new Date());

// Braki w starszych danych: punkty adresów, stałe kierunki i plan zarobku. Pusta lista kierunków zostaje pusta
function uzupelnij(){S.adr=S.adr||{};if(!Array.isArray(S.kier))S.kier=[{d:3,m:'Świecie'}];
 const p=S.plan||{};S.plan={d:+p.d>0?+p.d:1000,t:+p.t>0?+p.t:0,m:+p.m>0?+p.m:15000}} // plan: d = dzień, t = tydzień (0 = liczy się sam z miesiąca), m = miesiąc
function braki(){
S.pairs=S.pairs||{};S.cfg=S.cfg||{};S.base=S.base||'Bydgoszcz';
uzupelnij();
S.etat=S.etat||{};
S.etat.active=!!S.etat.active;
S.etat.mode=S.etat.mode||'cycle';
S.etat.workplace=S.etat.workplace||'';
S.etat.mornDepart=S.etat.mornDepart||'14:00';
S.etat.satDepart=S.etat.satDepart||'14:00';
S.etat.targetArrival=S.etat.targetArrival||'13:45';
S.etat.cycleStart=S.etat.cycleStart||'2025-01-06';
S.etat.cycleType=S.etat.cycleType||'morn';
S.etat.days=S.etat.days||{};
}
braki();
function wczytajTst(){let x=null;try{x=JSON.parse(pam.get(K_TST)||'null')}catch(_){}TST={t:0,id:'',...x,zm:x&&x.zm||[]};TESTUJE=!!TST.t;
 if(TESTUJE&&!pam.get(K)){TESTUJE=false;TST.t=0;TST.id=''}} // test bez danych: zostają prawdziwe
function wczytajDane(){wczytajTst();S=JSON.parse(pam.get(K)||'null')||pusteDane();braki();GOTOWE=true}

const dt=s=>new Date(s+'T12:00:00'),add=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return iso(d)};
const DN=['Nd','Pn','Wt','Śr','Cz','Pt','So'],lab=s=>DN[dt(s).getDay()]+' '+s.slice(8)+'.'+s.slice(5,7);
const hm=h=>{const m=Math.round(h*60);return pad(m/60|0)+':'+pad(m%60)},tm=x=>{const[h,m]=x.split(':');return +h+m/60};
const ceil5=h=>Math.ceil((Math.round(h*60)-1e-5)/5)*5/60;

function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',3500)}
const HC={};function hol(y){if(HC[y])return HC[y];const a=y%19,b=y/100|0,c=y%100,d=b/4|0,e=b%4,f=(b+8)/25|0,g=(b-f+1)/3|0,h=(19*a+b-d-g+15)%30,i=c/4|0,k=c%4,l=(32+2*e+2*i-h-k)%7,m=(a+11*h+22*l)/451|0,mo=(h+l-7*m+114)/31|0,da=(h+l-7*m+114)%31+1,E=iso(new Date(y,mo-1,da,12)),o={};
[[y+'-01-01','Nowy Rok'],[y+'-01-06','Trzech Króli'],[E,'Wielkanoc'],[add(E,1),'Poniedziałek Wielkanocny'],[y+'-05-01','1 maja'],[y+'-05-03','3 maja'],[add(E,49),'Zielone Świątki'],[add(E,60),'Boże Ciało'],[y+'-08-15','15 sierpnia'],[y+'-11-01','Wszystkich Świętych'],[y+'-11-11','11 listopada'],[y>=2025?y+'-12-24':'','Wigilia'],[y+'-12-25','Boże Narodzenie'],[y+'-12-26','Drugi dzień świąt']].forEach(([k,v])=>{if(k)o[k]=v});return HC[y]=o}
const hol1=s=>hol(+s.slice(0,4))[s];
const pr=(ord,what)=>{const od=S.ords.find(x=>x.n===ord),it=od&&(od.prices||[]).find(p=>p.n===what);return it?{h:it.h,p:Math.round(it.p*(1-(od.disc||0)/100)*100)/100}:null};

// Kwota za robotę: suma usług wyklikanych przy fakturach (j.us, zlecenia.js). Dopóki ich nie ma, kwota wpisana w zleceniu
const sumaUs=j=>(j.us||[]).reduce((a,u)=>a+Math.round(u.c*u.n*100),0)/100,cenaJ=j=>(j.us||[]).length?sumaUs(j):+j.price||0;
const rvj=j=>cenaJ(j)+(+j.trav||0);
const dayRev=(s,ex)=>jobsOf(s,ex).reduce((a,j)=>a+rvj(j),0);
const ml=s=>dt(s).toLocaleDateString('pl-PL',{month:'long',year:'numeric'}),mon=s=>add(s,-((dt(s).getDay()+6)%7));
function wsum(m){let z=0,h=0,d=0;for(let i=0;i<7;i++){const s=add(m,i),js=jobsOf(s);if(js.length){d++;z+=js.reduce((a,j)=>a+rvj(j),0);h+=load(s).tot}}return`<small>Tydzień: <b>${Math.round(z)} zł</b> · ${fh(h)} · dni z pracą: ${d}${h?' · '+Math.round(z/h)+' zł/h':''}</small>`}
// Kolor kwoty dnia według planu dnia: poniżej połowy, od połowy, od planu, od półtora planu
const pcol=x=>x<S.plan.d/2?['#be123c','#fff']:x<S.plan.d?['#f59e0b','#1c1100']:x<S.plan.d*1.5?['#059669','#fff']:['#065f46','#fff'];
function rev(js,L){const m=js.reduce((a,j)=>a+rvj(j),0);if(!m)return'';const[b,f]=pcol(m);return`<span style="background:${b};color:${f};padding:3px 9px;border-radius:8px;font-weight:800">${Math.round(m)} zł · ${L.tot?Math.round(m/L.tot):0} zł/h</span> `}

function normCity(t){
 if(!t)return'';
 let s=String(t).trim();
 s=s.replace(/\bn[\/\.]\s*/gi,'nad ').replace(/\bnad[\/\.]\s*/gi,'nad ')
    .replace(/\bp[\/\.]\s*/gi,'pod ').replace(/\bpod[\/\.]\s*/gi,'pod ')
    .replace(/[\/\\_]/g,' ').replace(/\s+/g,' ').trim();
 const prep=new Set(['nad','pod','na','w','i','z']);
 return s.split(' ').map((w,i)=>{
  const lw=w.toLowerCase();if(i>0&&prep.has(lw))return lw;
  return w.charAt(0).toUpperCase()+w.slice(1);
 }).join(' ');
}

// Osobny wyjazd (pusty dzień, niepłatny dojazd): od jakiej kwoty się opłaca u tej firmy. ow = do 50 km, owd = dalej. Wpisywane w Ustawieniach, puste = firma bez swoich kwot
const progiWyj=n=>{const o=S.ords.find(x=>x.n===n)||{};return o.ow>0||o.owd>0?{b:+o.ow||0,d:+o.owd||0}:null};
const fold=t=>String(t).toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const bezKodu=t=>t.replace(/^[\s,]+/,'').replace(/^\d{2}-\d{3}(?!\d)[\s,]*/,''),kodZ=t=>(String(t).match(/(?:^|[\s,])(\d{2}-\d{3})(?!\d)/)||[])[1]||'';
const splitCity=t=>{t=String(t||'').trim();const f=fold(t),L=[...new Set([S.base,S.dom,wp(),...Object.keys(S.cities),...S.jobs.map(j=>j.city)])].filter(Boolean).sort((a,b)=>b.length-a.length);for(const c of L){const fc=fold(c);if(f.length>fc.length&&f.startsWith(fc)&&/[\s,]/.test(f[fc.length]))return{city:c,addr:bezKodu(t.slice(c.length))}}
 // miejscowość jeszcze nieznana: korzystamy z tego, co Google odpowiedział na ten sam tekst
 if(OSTATNIE.tekst===t){const w=OSTATNIE.wyniki,r=w[0],fc=r&&r.city?fold(r.city):'';
  if(fc&&f.startsWith(fc)&&/[\s,]/.test(f[fc.length]||'')&&!w.some(x=>x.city===r.city&&kmMiedzy(x,r)>4)){const k=kluczMiasta(r,w);zapamietajMiejsce(k,r);return{city:k,addr:bezKodu(t.slice(r.city.length))}}}
 return null};

// Kod pocztowy z pola adresu. Kod podpowiedziany z innego zlecenia w tym mieście nie pasuje do dopisanej ulicy
const kodWpisany=(inp,ulica)=>{const k=kodZ(inp.value);return ulica&&k&&k===inp._kodZInnego?'':k};
const kodZInnego=(inp,j)=>{if(j.postal&&!j.addr&&S.jobs.some(x=>x.id!==j.id&&x.city===j.city&&x.postal===j.postal))inp._kodZInnego=j.postal};

// Co jest w polu adresu: wybrane z podpowiedzi (geo) albo wpisane ręcznie
function zPola(inp,geo){
 const raw=inp.value.trim();let city=normCity(geo.city),addr=geo.addr||'';
 if(!city){const sp=splitCity(raw);if(sp){city=normCity(sp.city);addr=sp.addr}else if(raw.includes(',')){const p=raw.split(',');city=normCity(p[0].trim());addr=p.slice(1).join(',').trim()}else city=normCity(raw)}
 return{city,addr:addr||'',postal:geo.postal||kodWpisany(inp,addr),lat:geo.lat??null,lng:geo.lng??null};
}

const v=(o,id)=>{const el=o.querySelector('#'+id);return el?el.value.trim():''};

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
 let closed=false;
 o.close=()=>{
  if(closed)return;closed=true;o.remove();
 };
 const x=o.querySelector('#x');if(x)x.onclick=o.close;return o;
}

// Krótki opis do okien i pytań: które to zlecenie albo która blokada
const godzZl=j=>j.start?j.start+(+j.h?'–'+hm(tm(j.start)+ +j.h):''):'';
const opisZl=j=>[j.ord,j.city,j.date?lab(j.date)+'.'+j.date.slice(0,4):'do umówienia',j.date?godzZl(j):''].filter(Boolean).join(' · ');
const godzBl=b=>b.s?b.s+'–'+b.e:'cały dzień';
const opisBl=b=>[b.note||'Blokada',lab(b.from)+(b.to&&b.to!==b.from?' – '+lab(b.to):'')+'.'+(b.to||b.from).slice(0,4),godzBl(b),b.city&&'📍 '+b.city+(b.addr?', '+b.addr:'')].filter(Boolean).join(' · ');

// „Do potwierdzenia”: zlecenie ma termin i zajmuje dzień, ale klient jeszcze go nie potwierdził (dp).
// np = termin, który klientowi nie pasował, zd = „Zrobić do” od zleceniodawcy
const doPotw=j=>!!j.dp&&j.status==='Zaplanowane';
// Listy statusów w oknach. „Do potwierdzenia” to zaplanowane z polem dp, w danych nie ma osobnego statusu
const DP='Do potwierdzenia',opcjeSt=sel=>[ST[0],DP,...ST.slice(1)].map(x=>`<option value="${x}"${x===sel?' selected':''}>${x}${x===ST[0]?' (usuwa termin z dnia)':''}</option>`).join('');
// „Czekamy” (cz = {d: do kiedy, p: powód}): do tego dnia zlecenie bez terminu nie przypomina się i „Zaplanuj tydzień” je pomija
const czekamy=j=>j.status==='Do umówienia'&&!!j.cz&&j.cz.d>iso(new Date());
const poTerminie=j=>!!(j.zd&&j.date&&j.date>j.zd);

const AKCJE={}; // każdy plik dopisuje tu obsługę swoich przycisków

const dl=(p,dane=S)=>{
 const t=JSON.stringify(dane,null,1),zapisz=x=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([x],{type:'application/json'}));a.download=(TESTUJE?'TEST-':'')+p+'-'+iso(new Date())+'.json';a.click()};
 // z hasłem kopia jest zaszyfrowana. Dane są już skopiowane do t, więc późniejsze zmiany jej nie ruszą
 if(hasloKopii())return zaszyfruj(JSON.parse(t)).then(x=>zapisz(JSON.stringify(x))).catch(()=>toast('✖ Nie udało się zapisać kopii'));
 zapisz(t)};

AKCJE.exp=async({b,a,i,j})=>{dl('petla-kopia');};

AKCJE.imp=async({b,a,i,j})=>{$('#file').click();};

AKCJE.reset=async({b,a,i,j})=>{
  if(await askC('Wyczyścić wszystkie zlecenia i blokady?\n\nTwoi kontrahenci, cenniki, magazyn i połączenie z Google zostaną nienaruszone.\nPrzed czyszczeniem automatycznie pobiorę plik kopii zapasowej.','Tak, wyczyść')){
    dl('petla-kopia-przed-czyszczeniem');
    S.jobs=[];S.blocks=[];save();render();toast('✔ Wyczyszczono zlecenia i blokady');
  }
 };

document.addEventListener('change',e=>{
 const c=e.target.dataset?.c;if(c){S.cities[c]=+e.target.value||BASE;save()}
 if(e.target.id==='file'&&e.target.files[0]){
  const r=new FileReader();
  r.onload=async()=>{
   try{
    const d=await otworzKopie(JSON.parse(r.result));if(!d)return;
    if(!Array.isArray(d.jobs)||!Array.isArray(d.blocks))throw 0;
    if(d.prawda)return askC('To kopia z trybu testowego. Nie wczytuję jej do prawdziwych zleceń.','OK','');
    if(await askC('Wczytanie ZASTĄPI obecne zlecenia i kalendarz.\nUstawienia Google i etatu zostaną zachowane.\nNajpierw pobiorę kopię obecnych danych.'+(S.cfg.url&&S.cfg.token?'\nPotem program wyśle wczytane dane na Dysk i trafią też na drugie urządzenie.':''),'Tak, wczytaj')){
     dl('petla-kopia-przed-importem');
     const curCfg=S.cfg,curEtat=S.etat,curBaza={base:S.base,baseAdr:S.baseAdr,basePt:S.basePt,...(S.dom?{dom:S.dom,domAdr:S.domAdr,domPt:S.domPt}:{})};
     const chmura={cloudVer:S.cloudVer,cloudSyncedAt:S.cloudSyncedAt,wyslId:S.wyslId,wyslTrwa:S.wyslTrwa};
     S=d;Object.assign(S,chmura); // na Dysku dalej jest to samo co przed wczytaniem pliku
     S.ords=S.ords||[];
     S.cities=S.cities||{};
     S.pairs=S.pairs||{};
     S.blocks=S.blocks||[];
     S.jobs=S.jobs||[];
     S.cfg=(curCfg&&(curCfg.url||curCfg.token))?curCfg:(d.cfg||curCfg||{});
     const bazaPliku=d.base;Object.assign(S,curBaza);uzupelnij();
     S.etat=curEtat||d.etat||{};
     if(bazaPliku&&bazaPliku!==S.base)czasyOdBazy(bazaPliku);
     sprzatnijPary();save();render();toast('Wczytano bazę');
    }
   }catch(x){askC('To nie jest prawidłowy plik kopii Pętli.','OK','')}
   e.target.value='';
  };
  r.readAsText(e.target.files[0]);
 }
});