// REGUŁY: trasy, pętle, propozycje terminów, blokady, etat
// Etat w cyklu działa od wpisanej daty. Wcześniej nie ma go wcale, także w dniach klikniętych ręcznie
const etatDziala=s=>!!(S.etat&&S.etat.active)&&(S.etat.mode==='manual'||s>=(S.etat.cycleStart||'2025-01-06'));
function getShift(s){
 if(!etatDziala(s))return null;
 if(S.etat.days&&S.etat.days[s]){const ov=S.etat.days[s];return ov==='off'?null:ov}
 if(S.etat.mode==='manual')return null;
 const w=dt(s).getDay();if(w===0||w===6||hol1(s))return null;
 const refM=mon(S.etat.cycleStart||'2025-01-06'),curM=mon(s);
 const diffW=Math.round((dt(curM)-dt(refM))/(7*864e5));
 const isAlt=((diffW%2)+2)%2===1,baseType=S.etat.cycleType||'morn';
 return isAlt?(baseType==='morn'?'aft':'morn'):baseType;
}

const wp=()=>normCity((S.etat&&S.etat.workplace)||'');

/* MIEJSCE to napis: sama miejscowość („Świecie”) albo miejscowość z punktem na mapie dokładnego adresu
   („Bydgoszcz@53.1234,18.0123”). Wszystkie czasy dojazdu liczą się między miejscami. */
const zPunktem=(m,p)=>m&&p&&p.lat!=null&&p.lng!=null?m+'@'+(+p.lat).toFixed(4)+','+(+p.lng).toFixed(4):m||'';
const miasto=m=>String(m||'').split('@')[0];
// Baza to adres firmy: tam kończy się planowany dzień. Dom: stamtąd ruszasz rano i tam jesteś w czasie blokady. Bez wpisanego domu wszystko liczy się od firmy
const baza=()=>zPunktem(S.base,S.basePt);
const dom=()=>S.dom?zPunktem(S.dom,S.domPt):baza();
const maDom=()=>!!S.dom&&dom()!==baza();
const zaklad=()=>zPunktem(wp(),S.etat&&S.etat.workPt);
const adrKlucz=j=>j.city+'|'+fold(j.addr||'').replace(/\s+/g,' ').trim();
// Miejsce zlecenia: z ulicą dokładny punkt, bez ulicy środek miejscowości
const mj=j=>!j||!j.city?'':!j.addr?j.city:zPunktem(j.city,j.lat!=null&&j.lng!=null?j:(S.adr||{})[adrKlucz(j)]);
// Gdzie jesteś w czasie blokady: wpisane „Gdzie będę”, a puste znaczy w domu
const mjB=b=>b.city?mj(b):dom();
// Pora klienta do sprawdzania terminów. r = „Rano”: robota ma się zacząć przed 12:00, skończyć może później
const oknoKl=j=>({f:j.wf||'',t:j.wt||'',r:!!j.rn});
const bezPunktu=j=>!!(j.city&&j.addr&&mj(j)===j.city);
const punkt=m=>{const x=String(m).split('@')[1];if(x){const[lat,lng]=x.split(',');return{lat:+lat,lng:+lng}}return m!==S.base&&S.geo&&S.geo[m]||null};
// Nazwa miejsca do pokazania
const nazwaMiejsca=m=>{if(m===baza())return S.base+(S.baseAdr?', '+S.baseAdr:'');if(m===dom())return S.dom+(S.domAdr?', '+S.domAdr:'');if(m===zaklad()&&S.etat.workAdr)return wp()+', '+S.etat.workAdr;if(!String(m).includes('@'))return m;const j=S.jobs.find(x=>mj(x)===m);return miasto(m)+(j&&j.addr?', '+j.addr:'')};

const etMornDep=()=>tm((S.etat&&S.etat.mornDepart)||'14:00');

const etSatDep=()=>tm((S.etat&&S.etat.satDepart)||'14:00');

const etAftArr=()=>tm((S.etat&&S.etat.targetArrival)||'13:45');

const startLoc=s=>{const sh=getShift(s);return(sh==='morn'||sh==='sat_morn')&&zaklad()||dom()};

const endLoc=s=>getShift(s)==='aft'&&zaklad()||baza();

function cap(s){
 const w=dt(s).getDay();if(w==0||hol1(s))return 0;
 const sh=getShift(s);let c,workWinStart=8.0,workWinEnd=16.0;
 if(sh==='morn'){
  workWinStart=etMornDep();workWinEnd=workWinStart+4.5;c=4.5;
 }else if(sh==='sat_morn'){
  workWinStart=etSatDep();workWinEnd=workWinStart+4.5;c=4.5;
 }else if(sh==='aft'){
  const arr=etAftArr();
  c=Math.max(arr-8.0,0);workWinStart=8.0;workWinEnd=arr;
 }else{
  c=w==6?6:8;workWinStart=8.0;workWinEnd=w==6?14.0:16.0;
 }
 S.blocks.forEach(b=>{
  if(s>=b.from&&s<=b.to){
   if(b.s&&b.e){
    const bs=tm(b.s),be=tm(b.e);
    const overlap=Math.max(0,Math.min(be,workWinEnd)-Math.max(bs,workWinStart));
    c-=overlap;
   }else{c=0}
  }
 });
 return Math.max(c,0);
}

// Czy w tym dniu da się w ogóle coś umówić (blokada z godzinami zostawia resztę dnia wolną)
const dzienOtwarty=s=>dt(s).getDay()!==0&&!hol1(s)&&!S.blocks.some(b=>s>=b.from&&s<=b.to&&!(b.s&&b.e))&&!(getShift(s)==='aft'&&etAftArr()<=8);

// Czas, gdy Google nie podał jeszcze dokładnego: między miejscowościami, a w jednym mieście z odległości na mapie
const szacuj=(a,b)=>{const A=miasto(a),B=miasto(b),p=A!==B?pm(A,B):null;if(p!=null)return p;
 const x=punkt(a),y=punkt(b);if(x&&y){const km=kmMiedzy(x,y)*1.3;return Math.max(Math.round(km<=12?km*2.2+3:km*1.1+15),1)}
 return A===B?10:null};
const czas=(a,b)=>a===b?0:pm(a,b)??szacuj(a,b); // minuty albo null, gdy nic nie wiadomo
const cm=c=>czas(baza(),c)??S.cities[miasto(c)]??BASE,jobsOf=(s,ex)=>S.jobs.filter(j=>j.date===s&&(j.status==='Zaplanowane'||j.status==='Wykonane')&&j.id!==ex);

function load(s,ex,x){const js=jobsOf(s,ex);let w=js.reduce((a,j)=>a+ +j.h+.25,0);const cs=new Set(js.map(mj));if(x){w+=x.h+.25;cs.add(x.city)}
 const tr=cs.size?tour([...cs],s)/60+TB*(cs.size+1):0;return{work:w,trav:tr,tot:w+tr,est:miss([...cs]).length>0}}

function conflict(s,city,h,ex,price,start,w2){const w=dt(s).getDay();if(w==0)return'niedziela';if(hol1(s))return'święto: '+hol1(s);if(!dzienOtwarty(s))return'blokada na cały dzień';
 if(start)return checkAt(s,city,h,ex,price,tm(start),w2);return slot(s,city,h,ex,price,w2,true)?'':'brak wolnego okna w tym dniu'}

const DS=8,TB=10/60,odM=(m,c)=>czas(m,c)??cm(c),bt=(c,s)=>odM(s?startLoc(s):dom(),c)/60+TB,bb=(c,s)=>odM(s?endLoc(s):baza(),c)/60+TB; // odM: minuty z domu, firmy lub zakładu do klienta

const tv=(a,b)=>{if(!a||!b)return 0;return(czas(a,b)??cm(a)+cm(b))/60+TB};

const pk=(a,b)=>[a,b].sort().join('|');

const pe=(a,b)=>[S.pairs[a+'>'+b],S.pairs[b+'>'+a],S.pairs[pk(a,b)]].find(p=>p&&!p.err); // stare wpisy z błędem pomijamy

const pm=(a,b)=>{const p=pe(a,b);return p?p.min:null};

const isRealPair=(a,b)=>{const p=pe(a,b);return p&&!p.err};

const Tt=(a,b)=>czas(a,b)??cm(a)+cm(b);

const miss=(cs,zgrubnie)=>{ // zgrubnie: wystarczy czas szacowany
 const o=[];
 const hasEtat=!!(S.etat&&S.etat.active);
 const L=[...new Set([dom(),baza(),hasEtat?zaklad():null,...cs])].filter(Boolean);
 for(let i=0;i<L.length;i++)for(let k=i+1;k<L.length;k++)if(zgrubnie?czas(L[i],L[k])==null:!isRealPair(L[i],L[k]))o.push(L[i]+'–'+L[k]);
 return o;
};

// Najkrótsza jazda przez wszystkie miejsca, od startu do końca dnia
function tour(cs,s){cs=[...new Set(cs)].slice(0,9);const n=cs.length;if(!n)return 0;const sl=s?startLoc(s):dom(),el=s?endLoc(s):baza();
 const t=cs.map(a=>cs.map(b=>Tt(a,b))),N=1<<n,naj=Array.from({length:N},()=>Array(n).fill(1e9));let best=1e9;
 cs.forEach((c,i)=>naj[1<<i][i]=Tt(sl,c));
 for(let m=1;m<N;m++)for(let i=0;i<n;i++){const x=naj[m][i];if(x>=1e9)continue;
  if(m===N-1)best=Math.min(best,x+Tt(cs[i],el));
  else for(let k=0;k<n;k++)if(!(m&1<<k)&&x+t[i][k]<naj[m|1<<k][k])naj[m|1<<k][k]=x+t[i][k]}
 return best}

const loopR=(C,x,s)=>{const solo=odM(startLoc(s),x)+odM(endLoc(s),x);return solo?(tour(C.concat(x),s)-tour(C,s))/solo:0};

function ivs(s,ex){const a=jobsOf(s,ex).filter(j=>j.start).map(j=>({a:tm(j.start),b:(j.status==='Wykonane'&&j.end?tm(j.end):tm(j.start)+ +j.h)+.25,city:mj(j)}));
 S.blocks.forEach(b=>{if(s>=b.from&&s<=b.to&&b.s&&b.e)a.push({a:tm(b.s),b:tm(b.e),city:mjB(b),blk:true})});return a.sort((x,y)=>x.a-y.a)}

const nowH=()=>{const d=new Date();return d.getHours()+d.getMinutes()/60};

// Powrót na koniec dnia: od roboty, która kończy się najpóźniej (nowej albo już wpisanej)
function powrotDnia(s,ex,city,koniec){
 let k=koniec,m=city;
 jobsOf(s,ex).forEach(j=>{const e=j.status==='Wykonane'&&j.end?tm(j.end)+.25:j.start?tm(j.start)+ +j.h+.25:0;if(e>k+1e-9){k=e;m=mj(j)}});
 S.blocks.forEach(b=>{if(b.city&&b.s&&b.e&&s>=b.from&&s<=b.to&&tm(b.e)>k+1e-9){k=tm(b.e);m=mjB(b)}});
 return k+bb(m,s);
}

// Po pracy na I zmianie (albo w pracującą sobotę) nie zdążysz do domu na początek blokady
function poPracyBlokada(s,b){
 const sh=getShift(s),dep=sh==='morn'?etMornDep():sh==='sat_morn'?etSatDep():null;
 if(dep===null||!b.s||!b.e||s<b.from||s>b.to||tm(b.e)<=dep+1e-9)return'';
 const wDomu=dep+tv(startLoc(s),mjB(b));
 return tm(b.s)<wDomu-1e-9?'po pracy będziesz '+(b.city?'na miejscu':'w domu')+' ok. '+hm(wDomu)+', a blokada zaczyna się o '+b.s:'';
}

// Od kiedy możesz być u klienta po wcześniejszych zajęciach. Gdy zachodzą na siebie, liczy się to, które kończy się później
const poWczesniejszych=(I,k,city)=>k?Math.max(...I.slice(0,k).filter(x=>x.b>=I[k-1].b).map(x=>x.b+tv(x.city,city))):0;

// Pierwszy klient dnia, gdy ruszasz z domu: od 8:00, a przy ponad 2 godzinach jazdy od 9:00
const poranek=(city,s)=>odM(startLoc(s),city)>120?9:8;
// Ostrzeżenie: na tę godzinę trzeba by wyjechać z domu przed 6:30. Tylko dla pierwszego zajęcia w dniu, niczego nie blokuje
function wczesnyWyjazd(s,city,st,ex){
 const sh=getShift(s);if(!city||sh==='morn'||sh==='sat_morn'||ivs(s,ex).some(x=>x.a<st-1e-9))return'';
 const w=st-bt(city,s);return w<6.5-1e-9?'Musiałbyś wyjechać o '+hm(Math.max(w,0))+', przed 6:30':'';
}

// „Klient dostępny do” (od v3.77): niczego nie blokuje, tylko ostrzega. Minuty po czasie i gotowy napis
const poKlient=(st,h,t)=>t?Math.max(0,Math.round((st+ +h-tm(t))*60)):0;
const uwagaKl=(st,h,t)=>poKlient(st,h,t)?'skończysz ok. '+hm(st+ +h)+', klient jest do '+t:'';
// Najpierw godzina, o której zdążysz do klienta, a gdy takiej nie ma, pierwsza wolna z liczbą minut po czasie (po)
function slot(s,city,h,ex,price,w2,allowExt=true){
 const a=slot0(s,city,h,ex,price,w2,allowExt);if(a||!(w2&&w2.t))return a;
 const b=slot0(s,city,h,ex,price,{...w2,t:''},allowExt);return b&&{...b,po:poKlient(b.start,h,w2.t)};
}
function slot0(s,city,h,ex,price,w2,allowExt=true){
 if(!dzienOtwarty(s))return null;const w=dt(s).getDay();if(w===0)return null;
 const sh=getShift(s);let dayStart=8,stdEnd=16,maxEnd=19.5;
 if(sh==='morn'){dayStart=etMornDep();stdEnd=dayStart+4.5;maxEnd=allowExt?dayStart+6.5:stdEnd}
 else if(sh==='sat_morn'){dayStart=etSatDep();stdEnd=dayStart+4.5;maxEnd=allowExt?dayStart+5.0:stdEnd}
 else if(sh==='aft'){const arr=etAftArr();dayStart=8.0;stdEnd=arr;maxEnd=arr}
 else{const base=w===6?6:8;dayStart=8;stdEnd=DS+base;maxEnd=w===6?stdEnd:DS+11.5}
 const need=h+.25,I=ivs(s,ex),pasuje=st=>!checkAt(s,city,h,ex,price,st,w2); // ta sama reguła, która sprawdza godzinę wpisaną ręcznie
 for(let k=0;k<=I.length;k++){const pv=I[k-1],nx=I[k],
  st=ceil5(Math.max(sh==='morn'||sh==='sat_morn'?dayStart+bt(city,s):pv?dayStart:poranek(city,s),poWczesniejszych(I,k,city),w2&&w2.f?tm(w2.f):0,s===iso(new Date())?nowH()+(pv?0:bt(city,s)):0)),
  lim=Math.min(nx?nx.a-tv(city,nx.city):99,!nx||nx.blk?stdEnd-bb(city,s):99);
  if(st+need<=lim+1e-9&&(!(w2&&w2.t)||st+h<=tm(w2.t)+1e-9)&&!(w2&&w2.r&&st>=12-1e-9)&&pasuje(st))return{start:st,long:false,backHome:powrotDnia(s,ex,city,st+need)}}
 if(allowExt&&sh!=='aft'&&(w!==6||sh==='sat_morn')){for(let k=0;k<=I.length;k++){const pv=I[k-1],nx=I[k],
  st=ceil5(Math.max(sh==='morn'||sh==='sat_morn'?dayStart+bt(city,s):pv?dayStart:poranek(city,s),poWczesniejszych(I,k,city),w2&&w2.f?tm(w2.f):0,s===iso(new Date())?nowH()+(pv?0:bt(city,s)):0)),
  lim=Math.min(nx?nx.a-tv(city,nx.city):99,!nx||nx.blk?maxEnd-bb(city,s):99);
  if(st+need<=lim+1e-9&&(!(w2&&w2.t)||st+h<=tm(w2.t)+1e-9)&&!(w2&&w2.r&&st>=12-1e-9)&&pasuje(st))return{start:st,long:true,backHome:powrotDnia(s,ex,city,st+need)}}}
 return null}

function checkAt(s,city,h,ex,price,st,w2){
 if(w2&&w2.f&&st<tm(w2.f))return'klient dostępny od '+w2.f;
 if(w2&&w2.r&&st>=12-1e-9)return'klient chce rano, start przed 12:00';
 const w=dt(s).getDay(),need=h+.25,I=ivs(s,ex),sh=getShift(s);
 for(const x of I){if(x.a<=st){if(st<x.b+tv(x.city,city)-1e-9)return'nakłada się na zlecenie lub blokadę o '+hm(x.a)}else if(st+need+tv(city,x.city)>x.a+1e-9)return'za mało czasu przed zleceniem o '+hm(x.a)}
 const endLim=sh==='aft'?etAftArr():(sh==='morn'?etMornDep()+6.5:(sh==='sat_morn'?etSatDep()+5.0:DS+(w===6?6:11.5)));
 if(st+need+bb(city,s)>endLim+1e-9)return sh==='aft'?'nie zdążysz do fabryki na '+(S.etat?.targetArrival||'13:45'):'powrót po '+hm(endLim)+' (bardzo późno)';
 if(sh==='morn'&&st<etMornDep()+bt(city,s)-1e-9)return'wyjazd z etatu o '+(S.etat?.mornDepart||'14:00')+' + dojazd '+Math.round(bt(city,s)*60)+' min (start najwcześniej ok. '+hm(etMornDep()+bt(city,s))+')';
 if(sh==='sat_morn'&&st<etSatDep()+bt(city,s)-1e-9)return'wyjazd w sobotę o '+(S.etat?.satDepart||'14:00')+' + dojazd '+Math.round(bt(city,s)*60)+' min (start najwcześniej ok. '+hm(etSatDep()+bt(city,s))+')';
 return''}

const DNI=['Niedziela','Poniedziałek','Wtorek','Środa','Czwartek','Piątek','Sobota'];
const kierunki=()=>(Array.isArray(S.kier)?S.kier:[]).filter(k=>k&&k.m);

/* PŁATNE DOJAZDY W JEDNĄ STRONĘ
   Kilka zleceń z płatnym dojazdem na jednej trasie to jedna jazda, za którą płaci kilku. Liczy się samo zaznaczenie „Klient płaci dojazd”, także bez kwoty.
   Inna firma w tę samą stronę daje pełną premię, kolejne zlecenie tej samej firmy mniejszą. Premia wybiera między dobrymi dniami, reguł dnia nie rusza. */
const wJednaStrone=(a,b,s)=>miasto(a)===miasto(b)||loopR([a],b,s)<=.6;
const platny=j=>!!(j.travPaid||+j.trav>0);
function premiaDojazdu(js,city,ord,s){
 const inne=js.filter(j=>platny(j)&&wJednaStrone(mj(j),city,s)),obcy=new Set(inne.filter(j=>j.ord!==ord).map(j=>j.ord)).size;
 return Math.min(obcy*8+(inne.some(j=>j.ord===ord)?3:0),16);
}

// Stały kierunek z Ustawień, do którego pasuje to miejsce w tym dniu tygodnia. Zleceń w mieście bazy nie dotyczy
const kierDla=(s,city)=>miasto(city)===S.base?undefined:kierunki().find(k=>k.d===dt(s).getDay()&&(miasto(city)===k.m||(czas(k.m,city)??cm(city)+30)<=45||loopR([k.m],city,s)<=0.65));

/* Dzień się nie mieści przez zlecenia, które już w nim są: co trzeba by przesunąć i o której wtedy zacząć.
   Najpierw próbuje jednego zlecenia (najbardziej w inną stronę), potem wszystkich. null, gdy to i tak nic nie da. Niczego nie zmienia */
function doPrzesuniecia(s,city,h,ex,price,w2){
 if(s<iso(new Date())||!dzienOtwarty(s)||slot(s,city,h,ex,price,w2,true))return null;
 const l=jobsOf(s,ex).filter(j=>j.status==='Zaplanowane'&&j.start);
 const bez=co=>{const sl=withJobs(S.jobs.filter(x=>!co.includes(x)),()=>slot(s,city,h,ex,price,w2,true));return sl&&{s,co,start:hm(sl.start)}};
 for(const j of l.slice().sort((a,b)=>loopR([mj(b)],city,s)-loopR([mj(a)],city,s))){const w=bez([j]);if(w)return w}
 return l.length>1?bez(l.sort((a,b)=>tm(a.start)-tm(b.start))):null;
}
/* Nowe zlecenie jest dalej niż niepotwierdzone stojące tego dnia przed nim: lepiej zacząć od najdalszego i wracać.
   Sama uwaga, niczego nie zmienia. Pusta, gdy odwrotna kolejność się nie mieści albo wróciłbyś przez nią później */
function lepiejOdwrotnie(s,city,h,ex,price,w2,st){
 const js=jobsOf(s,ex),l=js.filter(j=>j.start).sort((a,b)=>tm(a.start)-tm(b.start)),przed=l.filter(j=>tm(j.start)<st-1e-9);
 if(!przed.length||js.some(j=>j.status==='Wykonane')||przed.some(j=>j.fix!==false))return'';
 const b=baza(),dal=czas(b,city);
 if(dal==null||przed.some(j=>j.city===miasto(city)||(czas(b,mj(j))??999)>=dal-5))return'';
 const p=String(city).split('@')[1],n={id:'_nowe',city:miasto(city),h,price,wf:w2&&w2.f||'',wt:w2&&w2.t||'',rn:!!(w2&&w2.r),...(p?{addr:'x',lat:+p.split(',')[0],lng:+p.split(',')[1]}:{addr:''})};
 const teraz=l.concat(zTerminem(s,n,hm(st))),u=ulozRecznie(s,[n,...l],l.filter(j=>!przed.includes(j))),po=(L,i)=>{const j=L.find(x=>x.id===i);return poKlient(tm(j.start),+j.h||1,j.wt)};
 if(Object.keys(u.zle).length||u.ret>withJobs(teraz,()=>powrot(s))+1e-9||teraz.some(j=>po(u.jobs,j.id)>po(teraz,j.id)))return'';
 return'lepiej odwrotnie: najpierw '+n.city+', potem '+[...new Set(przed.map(j=>j.city))].join(', ');
}
const opisPrz=p=>p.co.map(j=>j.city+' '+j.start).join(', ');

function cands(city,h,ex,from,price,w2,travPaid,ord,sob,bezKier){ // sob: tylko soboty, bezKier: stałe kierunki się nie liczą
 const out=[],today=iso(new Date()),mm=miasto(city);from=from&&from>today?from:today;
 const userPickSat=dt(from).getDay()===6,solidMode=isSolid(ord);
 for(let i=0;i<35;i++){
  const s=add(from,i),w=dt(s).getDay();
  if(w===0||hol1(s))continue;
  if(sob?w!==6:w===6&&!userPickSat&&getShift(s)!=='sat_morn')continue;
  if(!dzienOtwarty(s))continue;
  const sl=slot(s,city,h,ex,price,w2,true);if(!sl)continue;
  const js=jobsOf(s,ex),L=load(s,ex,{city,h}),dc=[...new Set(js.map(mj))],solo=odM(startLoc(s),city)+odM(endLoc(s),city),why=[];let dod=null,poDr=false;
  const sh=getShift(s);
  let sc=(sl.po?20:0)+i*0.8-(travPaid?premiaDojazdu(js,city,ord,s):0),sameCity=js.some(j=>j.city===mm),isLoop=false;
  if(sh==='morn')why.push('I zmiana (etat) · start po '+(S.etat.mornDepart||'14:00')+' spod '+wp());
  else if(sh==='aft')why.push('II zmiana (etat) · zjazd pod '+wp()+' na '+(S.etat.targetArrival||'13:45'));
  else if(sh==='sat_morn')why.push('pracująca sobota (etat) · start po '+(S.etat.satDepart||'14:00')+' spod '+wp());

  const baseMins=cm(city);
  if(w===1&&(mm===S.base||baseMins<=20)){sc-=18;why.push('★ Poniedziałek – dzień organizacyjny na miejscu ('+S.base+' i okolice)')}

  // Stałe kierunki z Ustawień: luźna sugestia na dzień tygodnia. Zleceń w mieście bazy nie dotyczą
  const kier=bezKier?null:kierDla(s,city);
  if(kier){sc-=25;isLoop=true;why.push('★ '+DNI[w]+' – stały kierunek: '+kier.m)}

  if(sameCity){
   sc-=60;
   const dd=Math.round(tour(dc.concat(city),s)-tour(dc,s)),km=dd<2?' – zero pustych km':' – dokładasz '+dd+' min jazdy';
   why.push(solidMode?'★ SOLID w tym samym mieście'+km:'już masz zlecenia w '+mm+km);
  }
  else if(dc.length){
   if(miss(dc.concat(city),true).length){sc+=5;why.push('trasa w tym kierunku')}
   else{const dd=tour(dc.concat(city),s)-tour(dc,s),r=solo>0?dd/solo:1;dod=Math.round(dd);poDr=r<=.6;const tx=(dd<1?'bez dodatkowej jazdy':'dokładasz '+Math.round(dd)+' min jazdy');
    if(r<=.35){sc-=35;isLoop=true;why.push((solidMode?'★ SOLID bardzo po drodze: ':'bardzo po drodze: ')+tx)}
    else if(r<=.6){sc-=22;isLoop=true;why.push((solidMode?'★ SOLID w pętli: ':'dobra pętla: ')+tx)}
    else if(r<=.85){sc-=5;why.push('lekki objazd: '+tx)}
    else{sc+=15;why.push('inny kierunek: '+tx)}}}
  else{
   if(travPaid){sc+=5;why.push('wolny dzień – osobny wyjazd (klient pokrywa dojazd)')}
   else if(solidMode){
    const soloKm=(pe(startLoc(s),city)?.km||(baseMins*1.1));
    if(soloKm<=50){
     if(price>0&&price<400){sc+=20;why.push('⚡ Osobny wyjazd bez płatnego dojazdu (SOLID < 400 zł)')}
     else if(price>=400){sc-=10;why.push('✔ Dobry zarobek na osobny wyjazd dla SOLID (>= 400 zł)')}
     else{sc+=15;why.push('wolny dzień – osobny wyjazd SOLID')}
    }else{
     if(price>0&&price<500){sc+=35;why.push('⚡ Osobny wyjazd bez płatnego dojazdu (> 50 km, SOLID < 500 zł)')}
     else if(price>=500){sc-=10;why.push('✔ Dobry zarobek na osobny wyjazd dla SOLID (>= 500 zł)')}
     else{sc+=25;why.push('wolny dzień – daleki wyjazd SOLID')}
    }
   }
   else{sc+=25+(cm(city)>60?15:0);why.push('wolny dzień – osobny wyjazd na Twój koszt ('+Math.round(solo/2)+' min w 1 stronę)')}
  }

  if(sl.long){sc+=14;why.push('dłuższy dzień – powrót ok. '+hm(sl.backHome))}
  out.push({s,sc,h,wt:w2&&w2.t||'',start:hm(sl.start),long:sl.long,backHome:sl.backHome?hm(sl.backHome):'',sameCity,isLoop,isSolo:dc.length===0,dod,poDr,kier:kier?DNI[w].toLowerCase()+', kierunek '+kier.m:'',dzienKier:kierunki().some(k=>k.d===w),js:js.length,kw:dayRev(s,ex),est:L.est,sh,why:why.join(' · '),dayInfo:js.slice().sort((a,b)=>(a.start||'').localeCompare(b.start||'')).map(j=>(j.start||'')+' '+j.city).join(' → ')})}
 
 const pierwszy=out.length?out[0].s:''; // najbliższy dzień, w którym w ogóle jest miejsce
 if(sob)return Object.assign(out,{pierwszy}); // wszystkie wolne soboty po kolei
 // Sortowanie wolnych dni według punktacji opłacalności (aby poniedziałek w mieście bazy wygrywał)
 const loops=out.filter(o=>o.sameCity||o.isLoop).sort((a,b)=>a.sc-b.sc);
 const solos=out.filter(o=>o.isSolo&&!o.long).sort((a,b)=>a.sc-b.sc);
 const styks=out.filter(o=>o.long&&(o.sameCity||o.isLoop)).sort((a,b)=>a.sc-b.sc);
 const chosen=[];if(loops.length)chosen.push(loops[0]);if(loops.length>1&&loops[1].s!==chosen[0]?.s)chosen.push(loops[1]);if(solos.length&&!chosen.some(x=>x.s===solos[0].s))chosen.push(solos[0]);
 const sortedAll=out.slice().sort((a,b)=>a.sc-b.sc);for(const cand of sortedAll){if(chosen.length>=3)break;if(!chosen.some(x=>x.s===cand.s))chosen.push(cand)}
 const extraStyk=styks.find(st=>!chosen.some(c=>c.s===st.s));if(extraStyk)chosen.push(extraStyk);
 const first=out.find(o=>!o.long)||out[0];if(first&&!chosen.some(c=>c.s===first.s))chosen.push(first);
 return Object.assign(chosen,{pierwszy})}

function startOf(s,ex,city,h,price,w2){
 const sl=slot(s,city,h||1,ex,price,w2,true);
 if(sl)return hm(sl.start);
 const sh=getShift(s);
 if(sh==='morn')return S.etat?.mornDepart||'14:00';
 if(sh==='sat_morn')return S.etat?.satDepart||'14:00';
 return'08:00';
}

/* ===== „ZAPLANUJ TYDZIEŃ” =====
   Rozkłada zlecenia z „Do umówienia” na dni. Niczego nie zapisuje. Umówionych zleceń nie rusza.
   Najpierw kończące się „Zrobić do”, potem jak najmniej dni i jazdy. Powrót ok. 16:00, później tylko gdy jest po drodze i jest kwota.
   Każda godzina pochodzi ze slot, więc przechodzi to samo sprawdzenie co godzina wpisana ręcznie. */
const koniecDnia=s=>{const sh=getShift(s);return sh==='morn'?etMornDep()+4.5:sh==='sat_morn'?etSatDep()+4.5:sh==='aft'?etAftArr():dt(s).getDay()===6?14:16};
const zDnia=s=>S.jobs.filter(j=>j.date===s&&(j.status==='Zaplanowane'||j.status==='Wykonane'));
// Jazda w dniu (minuty, bez zapasu) i powrót, dla zleceń, które są teraz w S.jobs
function jazdaDnia(s){let m=startLoc(s),t=0;const I=ivs(s);if(!I.length)return 0;I.forEach(x=>{t+=Tt(m,x.city);m=x.city});return t+Tt(m,endLoc(s))}
const powrot=s=>jobsOf(s).length?powrotDnia(s,null,baza(),0):0;
const zTerminem=(s,j,start)=>({...j,status:'Zaplanowane',date:s,start});
const PO_MAX=60; // „Zaplanuj tydzień” sam wstawia najwyżej godzinę po czasie klienta
// Od którego nowego zlecenia zacząć dzień: od najdalszego od bazy, a w dniu stałego kierunku (środa, Świecie) od tego kierunku. 1 = zaczyna się od innego
function nieOdDalekiego(s,nowe){
 const l=nowe.slice().sort((a,b)=>tm(a.start)-tm(b.start)),k=kierunki().filter(x=>x.d===dt(s).getDay()).map(x=>x.m);
 if(k.length)return l.some(j=>k.includes(j.city))&&!k.includes(l[0].city)?1:0;
 return cm(mj(l[0]))<Math.max(...l.map(j=>cm(mj(j))))-5?1:0;
}
// Wstawia nowe zlecenia w tej kolejności, każde w pierwszą wolną godzinę. null, gdy któreś się nie mieści
function wstawPoKolei(s,stare,lista){
 const l=stare.slice();
 return withJobs(l,()=>{
  for(const j of lista){const sl=slot(s,mj(j),+j.h||1,j.id,j.price,oknoKl(j),true);if(!sl||sl.po>PO_MAX)return null;l.push(zTerminem(s,j,hm(sl.start)))}
  return{jobs:l,nd:nieOdDalekiego(s,l.filter(x=>lista.some(y=>y.id===x.id))),trav:jazdaDnia(s),ret:powrot(s),kolej:lista,sp:l.filter(x=>lista.some(y=>y.id===x.id)&&poKlient(tm(x.start),+x.h||1,x.wt)).length};
 });
}
// najpierw kolejność, w której do klientów zdążysz, potem od najdalszego, na końcu jazda i powrót
const lepszy=(a,b)=>!a?b:!b?a:a.sp!==b.sp?(b.sp<a.sp?b:a):a.nd!==b.nd?(b.nd<a.nd?b:a):b.trav+b.ret*15<a.trav+a.ret*15-1e-6?b:a;
// Najlepsza kolejność: do 3 zleceń wszystkie, każde następne w najlepsze miejsce
function najlepszyDzien(s,stare,lista){
 let naj=null;const pierwsze=lista.slice(0,3);
 const perm=(r,m)=>{if(!r.length){naj=lepszy(naj,wstawPoKolei(s,stare,m));return}r.forEach((x,i)=>perm(r.filter((_,k)=>k!==i),m.concat(x)))};
 perm(pierwsze,[]);
 for(const x of lista.slice(3)){if(!naj)return null;const k=naj.kolej;naj=null;for(let i=0;i<=k.length;i++)naj=lepszy(naj,wstawPoKolei(s,stare,[...k.slice(0,i),x,...k.slice(i)]))}
 return naj;
}
// Dzień po odznaczeniu części zleceń. Gdy nie da się ułożyć od nowa, zostają godziny z planu
function ulozDzien(s,lista,godziny){
 const stare=zDnia(s),n=lista.length?najlepszyDzien(s,stare,lista):null,jobs=n?n.jobs:stare.concat(lista.map(j=>zTerminem(s,j,godziny[j.id])));
 const byl=powrot(s);
 return withJobs(jobs,()=>({jobs,trav:jazdaDnia(s),ret:powrot(s),long:powrot(s)>Math.max(koniecDnia(s),byl)+.25+1e-9}));
}

/* Dzień ułożony ręcznie (przeciąganie, „Zamień”): kolejność zostaje taka, jaką widać, godziny liczą się same.
   lista: zlecenia po kolei. Te, które już stoją w grafiku (jest w „stoja”), nie ruszają się z miejsca. zle: id -> powód, wtedy nie da się zatwierdzić */
function ulozRecznie(s,lista,stoja){
 const l=stoja.slice(),zle={};let od=0;
 lista.forEach((j,n)=>{
  if(stoja.some(x=>x.id===j.id)){od=Math.max(od,tm(j.start)+ +j.h);return}
  const h=+j.h||1,nast=lista.slice(n+1).find(x=>stoja.some(y=>y.id===x.id)),f=Math.max(od,j.wf?tm(j.wf):0);
  const sl=withJobs(l,()=>slot(s,mj(j),h,j.id,j.price,{...oknoKl(j),f:f?hm(Math.min(f,23.9)):''},true));
  let st;
  if(sl&&!(nast&&sl.start>tm(nast.start)))st=sl.start;
  else{
   const pop=lista[n-1],pw=pop&&l.find(x=>x.id===pop.id);
   st=ceil5(Math.min(Math.max(pw?tm(pw.start)+ +pw.h+.25+tv(mj(pw),mj(j)):8,f),23));
   zle[j.id]=nast?'nie zdążysz potem na umówioną '+nast.start:withJobs(l,()=>checkAt(s,mj(j),h,j.id,j.price,st,oknoKl(j)))||'nie mieści się w tym dniu';
  }
  l.push(zTerminem(s,j,hm(st)));od=st+h;
 });
 const byl=powrot(s);
 return withJobs(l,()=>({jobs:l,zle,trav:jazdaDnia(s),ret:powrot(s),long:powrot(s)>Math.max(koniecDnia(s),byl)+.25+1e-9}));
}

function planujDni(od,ile){
 const dzis=iso(new Date()),kon=add(od,ile-1),dni=[];
 for(let s=od<dzis?dzis:od;s<=kon;s=add(s,1))if(dzienOtwarty(s))dni.push(s);
 const L=S.jobs.filter(j=>j.status==='Do umówienia'&&j.city&&!czekamy(j));
 const sob=s=>dt(s).getDay()===6,pierwszy=od<dzis?dzis:od,spoznione=j=>!!j.zd&&j.zd<pierwszy; // termin minął: planujemy jak najszybciej, z ostrzeżeniem
 const pilne=j=>!!j.zd&&j.zd<=kon,mozna=(j,s)=>!!j.sob===sob(s)&&(!j.zd||spoznione(j)||s<=j.zd),kw=j=>(+j.price||0)+(+j.trav||0);
 const D={};dni.forEach((s,i)=>{const stare=zDnia(s);D[s]={i,stare,trav:jazdaDnia(s),ret:powrot(s),kon:koniecDnia(s)}});
 const poId=new Map(L.map(j=>[j.id,j])),solo=(j,s)=>odM(startLoc(s),mj(j))+odM(endLoc(s),mj(j));
 // luźne sugestie: poniedziałek blisko bazy i stałe kierunki
 const sugestia=(j,s)=>{const w=dt(s).getDay(),m=mj(j),c=j.city;let x=0;
  if(w===1&&(c===S.base||cm(m)<=20))x+=18;
  if(c!==S.base&&kierunki().some(k=>k.d===w&&(c===k.m||(czas(k.m,m)??99)<=45)))x+=25;
  if(j.np&&j.np.d===s)x-=20;
  return x};
 // Płatne dojazdy, które spotkają się na jednej trasie
 const premia=(s,jobs,nowe)=>Math.min(nowe.filter(platny).reduce((a,j)=>a+premiaDojazdu(jobs.filter(x=>x.id!==j.id),mj(j),j.ord,s),0),24);
 const pam=new Map();
 // Koszt dnia z nowymi zleceniami (w minutach) albo null, gdy się nie da
 const ocen=(s,ids)=>{
  if(!ids.length)return{koszt:0};
  const k=s+'|'+[...ids].sort().join('|');if(pam.has(k))return pam.get(k);
  const l=ids.map(i=>poId.get(i)),d=D[s];let w=null;
  if(l.every(j=>mozna(j,s))){
   const n=najlepszyDzien(s,d.stare,l);
   if(n){
    const dod=n.trav-d.trav,gr=Math.max(d.kon,d.ret),po=n.ret-gr,long=po>.25+1e-9,sam=l.length===1&&!d.stare.length;
    // dłuższy dzień tylko wtedy, gdy nowe są po drodze i mają kwotę
    if(!long||sam||dod<=.6*l.reduce((a,j)=>a+solo(j,s),0)&&l.every(j=>kw(j)>0))
     w={...n,long,koszt:dod+(d.stare.length?0:90)+(long?20+30*po:0)+d.i*(1+l.filter(spoznione).length*20)+n.sp*30-l.reduce((a,j)=>a+sugestia(j,s),0)-premia(s,n.jobs,l)};
   }
  }
  pam.set(k,w);return w;
 };
 const koszt=(s,ids)=>{const w=ocen(s,ids);return w?w.koszt:1e9}; // bez jednego zlecenia dzień może się nie dać ułożyć
 const kara=j=>(pilne(j)?6000:1500)+Math.min(kw(j),3000)/4;
 let P={};dni.forEach(s=>P[s]=[]);
 let poza=L.map(j=>j.id);
 const suma=(p,z)=>dni.reduce((a,s)=>a+koszt(s,p[s]),0)+z.reduce((a,i)=>a+kara(poId.get(i)),0);
 const opcje=(p,i)=>dni.map(s=>{const w=ocen(s,[...p[s],i]);return w&&{s,k:w.koszt-koszt(s,p[s])}}).filter(Boolean).sort((a,b)=>a.k-b.k);
 // Dokłada po jednym: najpierw kończące się terminy, potem te, które mają najmniej dobrych miejsc
 const dokladaj=(p,z)=>{
  z=z.slice();const zostaly=[];
  while(z.length){
   let naj=null;
   for(const i of z){const j=poId.get(i),op=opcje(p,i);
    if(!op.length){zostaly.push(i);continue}
    const waga=(pilne(j)?1e5-dni.filter(s=>s<=j.zd).length*1e3:0)+Math.min((op[1]?op[1].k:op[0].k+200)-op[0].k,200)-op[0].k;
    if(!naj||waga>naj.waga)naj={i,s:op[0].s,waga}}
   z=z.filter(i=>!zostaly.includes(i));
   if(naj){p[naj.s]=[...p[naj.s],naj.i];z=z.filter(i=>i!==naj.i)}
  }
  return zostaly;
 };
 const kopia=p=>Object.fromEntries(dni.map(s=>[s,p[s]]));
 poza=dokladaj(P,poza);
 let teraz=suma(P,poza);const t0=Date.now();
 const probuj=f=>{if(Date.now()-t0>2500)return false;const p=kopia(P),z=f(p);if(!z)return false;const n=suma(p,z);if(n<teraz-1e-6){P=p;poza=z;teraz=n;return true}return false};
 // Poprawki: przenosiny jednego, opróżnianie całego dnia, zamiana z niezmieszczonym
 for(let r=0,zm=true;r<6&&zm;r++){zm=false;
  for(const s of dni)for(const i of P[s].slice()){if(P[s].includes(i))zm=probuj(p=>{p[s]=p[s].filter(x=>x!==i);return dokladaj(p,[...poza,i])})||zm}
  for(const s of dni)if(P[s].length)zm=probuj(p=>{const l=p[s];p[s]=[];const inne=dokladajBez(p,l,s);return inne&&[...poza,...inne]})||zm;
  for(const u of poza.slice())for(const s of dni)for(const i of P[s].slice()){if(!poza.includes(u)||!P[s].includes(i))continue;
   zm=probuj(p=>{const z=[...p[s].filter(x=>x!==i),u];if(!ocen(s,z))return null;p[s]=z;return dokladaj(p,[...poza.filter(x=>x!==u),i])})||zm}
 }
 function dokladajBez(p,l,bez){const zost=[];for(const i of l){const op=opcje(p,i).filter(x=>x.s!==bez)[0];if(op)p[op.s]=[...p[op.s],i];else zost.push(i)}return zost.length?null:[]}

 const wynik=dni.filter(s=>P[s].length).map(s=>{
  const w=ocen(s,P[s]),start={};w.jobs.forEach(j=>{if(P[s].includes(j.id))start[j.id]=j.start});
  return{s,start,nowe:P[s].map(i=>{const j=poId.get(i),samotny=P[s].length===1&&!D[s].stare.length&&solo(j,s)/2>60;return{j,start:start[i],samotny,tak:!samotny||pilne(j)}})};
 });
 // Dlaczego się nie zmieściło: sprawdzamy na pustych dniach
 const powod=j=>{
  const dobre=dni.filter(s=>!!j.sob===sob(s));
  if(!dobre.length)return j.sob?'tylko soboty, a w tym okresie nie ma wolnej soboty':'w tym okresie nie ma dni do planowania';
  if(j.zd&&!spoznione(j)){const w=dobre.some(s=>s>j.zd&&slotPusty(j,s));return'nie ma miejsca do „Zrobić do” ('+lab(j.zd)+')'+(w?'. Umów osobno, najlepiej od razu':'')}
  if(!dobre.some(s=>withJobs([],()=>slotPusty(j,s))))return'robota z dojazdem nie mieści się w jednym dniu'+(j.wf||j.wt||j.rn?' w godzinach klienta':'');
  return'brak wolnego miejsca w tym okresie';
 };
 const slotPusty=(j,s)=>{const a=slot(s,mj(j),+j.h||1,j.id,j.price,oknoKl(j),true);return!!a&&!(a.po>PO_MAX)};
 return{otwarte:dni,dni:wynik,reszta:poza.map(i=>({j:poId.get(i),powod:powod(poId.get(i))})).sort((a,b)=>(a.j.zd||'9').localeCompare(b.j.zd||'9'))};
}

// Plan na prawdziwych czasach: pyta Google tylko o potrzebne przejazdy i liczy jeszcze raz
async function planujPewne(od,ile,aktualne=()=>true){
 const L=S.jobs.filter(j=>j.status==='Do umówienia'&&j.city&&!czekamy(j)),zDni=S.jobs.filter(j=>wGrafiku(j)&&j.date>=od&&j.date<add(od,ile));
 const online=!!(S.cfg.url&&S.cfg.token)&&navigator.onLine!==false;
 const miejsca=()=>[...new Set([...L,...zDni].map(mj))];
 if(online){
  for(const j of L.filter(bezPunktu))await znajdzPunkt(j);
  if(!aktualne())return null;
  await pobierzPary(miejsca().flatMap(m=>[[dom(),m],[baza(),m]]));
  // przejazdy, o których nic nie wiadomo (nie ma nawet odległości na mapie). Limit, żeby nie zużyć dziennych pytań do Google
  await pobierzPary(paryZ(miejsca()).filter(([a,b])=>czas(a,b)==null).slice(0,300));
 }
 let p,pary;
 for(let i=0;i<5;i++){
  if(!aktualne())return null;
  p=planujDni(od,ile);
  pary=p.dni.flatMap(d=>paryZ(miejscaDnia(d.s,d.nowe.map(x=>mj(x.j)))));
  if(!online||i===4||!await pobierzPary(pary))break;
 }
 p.szac=pary.some(([a,b])=>!isRealPair(a,b));
 return p;
}