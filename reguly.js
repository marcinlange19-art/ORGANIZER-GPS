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
const dom=()=>zPunktem(S.base,S.basePt);
const zaklad=()=>zPunktem(wp(),S.etat&&S.etat.workPt);
const adrKlucz=j=>j.city+'|'+fold(j.addr||'').replace(/\s+/g,' ').trim();
// Miejsce zlecenia: z ulicą dokładny punkt, bez ulicy środek miejscowości
const mj=j=>!j||!j.city?'':!j.addr?j.city:zPunktem(j.city,j.lat!=null&&j.lng!=null?j:(S.adr||{})[adrKlucz(j)]);
const bezPunktu=j=>!!(j.city&&j.addr&&mj(j)===j.city);
const punkt=m=>{const x=String(m).split('@')[1];if(x){const[lat,lng]=x.split(',');return{lat:+lat,lng:+lng}}return m!==S.base&&S.geo&&S.geo[m]||null};
// Nazwa miejsca do pokazania
const nazwaMiejsca=m=>{if(m===dom())return S.base+(S.baseAdr?', '+S.baseAdr:'');if(m===zaklad()&&S.etat.workAdr)return wp()+', '+S.etat.workAdr;if(!String(m).includes('@'))return m;const j=S.jobs.find(x=>mj(x)===m);return miasto(m)+(j&&j.addr?', '+j.addr:'')};

const etMornDep=()=>tm((S.etat&&S.etat.mornDepart)||'14:00');

const etSatDep=()=>tm((S.etat&&S.etat.satDepart)||'14:00');

const etAftArr=()=>tm((S.etat&&S.etat.targetArrival)||'13:45');

const startLoc=s=>{const sh=getShift(s);return(sh==='morn'||sh==='sat_morn')&&zaklad()||dom()};

const endLoc=s=>getShift(s)==='aft'&&zaklad()||dom();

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
const cm=c=>czas(dom(),c)??S.cities[miasto(c)]??BASE,jobsOf=(s,ex)=>S.jobs.filter(j=>j.date===s&&(j.status==='Zaplanowane'||j.status==='Wykonane')&&j.id!==ex);

function load(s,ex,x){const js=jobsOf(s,ex);let w=js.reduce((a,j)=>a+ +j.h+.25,0);const cs=new Set(js.map(mj));if(x){w+=x.h+.25;cs.add(x.city)}
 const tr=cs.size?tour([...cs],s)/60+TB*(cs.size+1):0;return{work:w,trav:tr,tot:w+tr,est:miss([...cs]).length>0}}

function conflict(s,city,h,ex,price,start,w2){const w=dt(s).getDay();if(w==0)return'niedziela';if(hol1(s))return'święto: '+hol1(s);if(!dzienOtwarty(s))return'blokada na cały dzień';
 if(start)return checkAt(s,city,h,ex,price,tm(start),w2);return slot(s,city,h,ex,price,w2,true)?'':'brak wolnego okna w tym dniu'}

const DS=8,TB=10/60,odM=(m,c)=>czas(m,c)??cm(c),bt=(c,s)=>odM(s?startLoc(s):dom(),c)/60+TB,bb=(c,s)=>odM(s?endLoc(s):dom(),c)/60+TB; // odM: minuty z domu lub zakładu do klienta

const tv=(a,b)=>{if(!a||!b)return 0;return(czas(a,b)??cm(a)+cm(b))/60+TB};

const pk=(a,b)=>[a,b].sort().join('|');

const pe=(a,b)=>[S.pairs[a+'>'+b],S.pairs[b+'>'+a],S.pairs[pk(a,b)]].find(p=>p&&!p.err); // stare wpisy z błędem pomijamy

const pm=(a,b)=>{const p=pe(a,b);return p?p.min:null};

const isRealPair=(a,b)=>{const p=pe(a,b);return p&&!p.err};

const Tt=(a,b)=>czas(a,b)??cm(a)+cm(b);

const miss=(cs,zgrubnie)=>{ // zgrubnie: wystarczy czas szacowany
 const o=[];
 const hasEtat=!!(S.etat&&S.etat.active);
 const L=[...new Set([dom(),hasEtat?zaklad():null,...cs])].filter(Boolean);
 for(let i=0;i<L.length;i++)for(let k=i+1;k<L.length;k++)if(zgrubnie?czas(L[i],L[k])==null:!isRealPair(L[i],L[k]))o.push(L[i]+'–'+L[k]);
 return o;
};

// Najkrótsza jazda przez wszystkie miejsca, od startu do końca dnia
function tour(cs,s){cs=[...new Set(cs)].slice(0,9);const n=cs.length;if(!n)return 0;const sl=s?startLoc(s):dom(),el=s?endLoc(s):dom();
 const t=cs.map(a=>cs.map(b=>Tt(a,b))),N=1<<n,naj=Array.from({length:N},()=>Array(n).fill(1e9));let best=1e9;
 cs.forEach((c,i)=>naj[1<<i][i]=Tt(sl,c));
 for(let m=1;m<N;m++)for(let i=0;i<n;i++){const x=naj[m][i];if(x>=1e9)continue;
  if(m===N-1)best=Math.min(best,x+Tt(cs[i],el));
  else for(let k=0;k<n;k++)if(!(m&1<<k)&&x+t[i][k]<naj[m|1<<k][k])naj[m|1<<k][k]=x+t[i][k]}
 return best}

const loopR=(C,x,s)=>{const solo=odM(startLoc(s),x)+odM(endLoc(s),x);return solo?(tour(C.concat(x),s)-tour(C,s))/solo:0};

function ivs(s,ex){const a=jobsOf(s,ex).filter(j=>j.start).map(j=>({a:tm(j.start),b:(j.status==='Wykonane'&&j.end?tm(j.end):tm(j.start)+ +j.h)+.25,city:mj(j)}));
 S.blocks.forEach(b=>{if(s>=b.from&&s<=b.to&&b.s&&b.e)a.push({a:tm(b.s),b:tm(b.e),city:dom(),blk:true})});return a.sort((x,y)=>x.a-y.a)}

const nowH=()=>{const d=new Date();return d.getHours()+d.getMinutes()/60};

// Powrót na koniec dnia: od roboty, która kończy się najpóźniej (nowej albo już wpisanej)
function powrotDnia(s,ex,city,koniec){
 let k=koniec,m=city;
 jobsOf(s,ex).forEach(j=>{const e=j.status==='Wykonane'&&j.end?tm(j.end)+.25:j.start?tm(j.start)+ +j.h+.25:0;if(e>k+1e-9){k=e;m=mj(j)}});
 return k+bb(m,s);
}

// Po pracy na I zmianie (albo w pracującą sobotę) nie zdążysz do domu na początek blokady
function poPracyBlokada(s,b){
 const sh=getShift(s),dep=sh==='morn'?etMornDep():sh==='sat_morn'?etSatDep():null;
 if(dep===null||!b.s||!b.e||s<b.from||s>b.to||tm(b.e)<=dep+1e-9)return'';
 const wDomu=dep+tv(startLoc(s),dom());
 return tm(b.s)<wDomu-1e-9?'po pracy będziesz w domu ok. '+hm(wDomu)+', a blokada zaczyna się o '+b.s:'';
}

// Od kiedy możesz być u klienta po wcześniejszych zajęciach. Gdy zachodzą na siebie, liczy się to, które kończy się później
const poWczesniejszych=(I,k,city)=>k?Math.max(...I.slice(0,k).filter(x=>x.b>=I[k-1].b).map(x=>x.b+tv(x.city,city))):0;

function slot(s,city,h,ex,price,w2,allowExt=true){
 if(!dzienOtwarty(s))return null;const w=dt(s).getDay();if(w===0)return null;
 const sh=getShift(s);let dayStart=8,stdEnd=16,maxEnd=19.5;
 if(sh==='morn'){dayStart=etMornDep();stdEnd=dayStart+4.5;maxEnd=allowExt?dayStart+6.5:stdEnd}
 else if(sh==='sat_morn'){dayStart=etSatDep();stdEnd=dayStart+4.5;maxEnd=allowExt?dayStart+5.0:stdEnd}
 else if(sh==='aft'){const arr=etAftArr();dayStart=8.0;stdEnd=arr;maxEnd=arr}
 else{const base=w===6?6:8;dayStart=8;stdEnd=DS+base;maxEnd=w===6?stdEnd:DS+11.5}
 const need=h+.25,I=ivs(s,ex),pasuje=st=>!checkAt(s,city,h,ex,price,st,w2); // ta sama reguła, która sprawdza godzinę wpisaną ręcznie
 for(let k=0;k<=I.length;k++){const pv=I[k-1],nx=I[k],
  st=ceil5(Math.max(dayStart+(sh==='morn'||sh==='sat_morn'?bt(city,s):0),poWczesniejszych(I,k,city),w2&&w2.f?tm(w2.f):0,s===iso(new Date())?nowH()+(pv?0:bt(city,s)):0)),
  lim=Math.min(nx?nx.a-tv(city,nx.city):99,!nx||nx.blk?stdEnd-bb(city,s):99);
  if(st+need<=lim+1e-9&&(!(w2&&w2.t)||st+h<=tm(w2.t)+1e-9)&&pasuje(st))return{start:st,long:false,backHome:powrotDnia(s,ex,city,st+need)}}
 if(allowExt&&sh!=='aft'&&(w!==6||sh==='sat_morn')){for(let k=0;k<=I.length;k++){const pv=I[k-1],nx=I[k],
  st=ceil5(Math.max(dayStart+(sh==='morn'||sh==='sat_morn'?bt(city,s):0),poWczesniejszych(I,k,city),w2&&w2.f?tm(w2.f):0,s===iso(new Date())?nowH()+(pv?0:bt(city,s)):0)),
  lim=Math.min(nx?nx.a-tv(city,nx.city):99,!nx||nx.blk?maxEnd-bb(city,s):99);
  if(st+need<=lim+1e-9&&(!(w2&&w2.t)||st+h<=tm(w2.t)+1e-9)&&pasuje(st))return{start:st,long:true,backHome:powrotDnia(s,ex,city,st+need)}}}
 return null}

function checkAt(s,city,h,ex,price,st,w2){
 if(w2&&w2.f&&st<tm(w2.f))return'klient dostępny od '+w2.f;
 if(w2&&w2.t&&st+h>tm(w2.t))return'klient dostępny tylko do '+w2.t;
 const w=dt(s).getDay(),need=h+.25,I=ivs(s,ex),sh=getShift(s);
 for(const x of I){if(x.a<=st){if(st<x.b+tv(x.city,city)-1e-9)return'nakłada się na zlecenie lub blokadę o '+hm(x.a)}else if(st+need+tv(city,x.city)>x.a+1e-9)return'za mało czasu przed zleceniem o '+hm(x.a)}
 const endLim=sh==='aft'?etAftArr():(sh==='morn'?etMornDep()+6.5:(sh==='sat_morn'?etSatDep()+5.0:DS+(w===6?6:11.5)));
 if(st+need+bb(city,s)>endLim+1e-9)return sh==='aft'?'nie zdążysz do fabryki na '+(S.etat?.targetArrival||'13:45'):'powrót po '+hm(endLim)+' (bardzo późno)';
 if(sh==='morn'&&st<etMornDep()+bt(city,s)-1e-9)return'wyjazd z etatu o '+(S.etat?.mornDepart||'14:00')+' + dojazd '+Math.round(bt(city,s)*60)+' min (start najwcześniej ok. '+hm(etMornDep()+bt(city,s))+')';
 if(sh==='sat_morn'&&st<etSatDep()+bt(city,s)-1e-9)return'wyjazd w sobotę o '+(S.etat?.satDepart||'14:00')+' + dojazd '+Math.round(bt(city,s)*60)+' min (start najwcześniej ok. '+hm(etSatDep()+bt(city,s))+')';
 return''}

const DNI=['Niedziela','Poniedziałek','Wtorek','Środa','Czwartek','Piątek','Sobota'];
const kierunki=()=>(Array.isArray(S.kier)?S.kier:[]).filter(k=>k&&k.m);

function cands(city,h,ex,from,price,w2,travPaid,ord,sob){ // sob: tylko soboty
 const out=[],today=iso(new Date()),mm=miasto(city);from=from&&from>today?from:today;
 const userPickSat=dt(from).getDay()===6,solidMode=isSolid(ord);
 for(let i=0;i<35;i++){
  const s=add(from,i),w=dt(s).getDay();
  if(w===0||hol1(s))continue;
  if(sob?w!==6:w===6&&!userPickSat&&getShift(s)!=='sat_morn')continue;
  if(!dzienOtwarty(s))continue;
  const sl=slot(s,city,h,ex,price,w2,true);if(!sl)continue;
  const js=jobsOf(s,ex),L=load(s,ex,{city,h}),dc=[...new Set(js.map(mj))],solo=odM(startLoc(s),city)+odM(endLoc(s),city),why=[];
  const sh=getShift(s);
  let sc=i*0.8,sameCity=js.some(j=>j.city===mm),isLoop=false;
  if(sh==='morn')why.push('I zmiana (etat) · start po '+(S.etat.mornDepart||'14:00')+' spod '+wp());
  else if(sh==='aft')why.push('II zmiana (etat) · zjazd pod '+wp()+' na '+(S.etat.targetArrival||'13:45'));
  else if(sh==='sat_morn')why.push('pracująca sobota (etat) · start po '+(S.etat.satDepart||'14:00')+' spod '+wp());

  const baseMins=cm(city);
  if(w===1&&(mm===S.base||baseMins<=20)){sc-=18;why.push('★ Poniedziałek – dzień organizacyjny na miejscu ('+S.base+' i okolice)')}

  // Stałe kierunki z Ustawień: luźna sugestia na dzień tygodnia. Zleceń w mieście bazy nie dotyczą
  const kier=mm===S.base?null:kierunki().find(k=>k.d===w&&(mm===k.m||(czas(k.m,city)??cm(city)+30)<=45||loopR([k.m],city,s)<=0.65));
  if(kier){sc-=25;isLoop=true;why.push('★ '+DNI[w]+' – stały kierunek: '+kier.m)}

  if(sameCity){
   sc-=(travPaid?45:60);
   const dd=Math.round(tour(dc.concat(city),s)-tour(dc,s)),km=dd<2?' – zero pustych km':' – dokładasz '+dd+' min jazdy';
   why.push(solidMode?'★ SOLID w tym samym mieście'+km:'już masz zlecenia w '+mm+km);
  }
  else if(dc.length){
   if(miss(dc.concat(city),true).length){sc+=5;why.push('trasa w tym kierunku')}
   else{const dd=tour(dc.concat(city),s)-tour(dc,s),r=solo>0?dd/solo:1,tx=(dd<1?'bez dodatkowej jazdy':'dokładasz '+Math.round(dd)+' min jazdy');
    if(r<=.35){sc-=(travPaid?25:35);isLoop=true;why.push((solidMode?'★ SOLID bardzo po drodze: ':'bardzo po drodze: ')+tx)}
    else if(r<=.6){sc-=(travPaid?15:22);isLoop=true;why.push((solidMode?'★ SOLID w pętli: ':'dobra pętla: ')+tx)}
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
  out.push({s,sc,start:hm(sl.start),long:sl.long,backHome:sl.backHome?hm(sl.backHome):'',sameCity,isLoop,isSolo:dc.length===0,js:js.length,est:L.est,sh,why:why.join(' · '),dayInfo:js.slice().sort((a,b)=>(a.start||'').localeCompare(b.start||'')).map(j=>(j.start||'')+' '+j.city).join(' → ')})}
 
 if(sob)return out; // wszystkie wolne soboty po kolei
 // Sortowanie wolnych dni według punktacji opłacalności (aby poniedziałek w mieście bazy wygrywał)
 const loops=out.filter(o=>o.sameCity||o.isLoop).sort((a,b)=>a.sc-b.sc);
 const solos=out.filter(o=>o.isSolo&&!o.long).sort((a,b)=>a.sc-b.sc);
 const styks=out.filter(o=>o.long&&(o.sameCity||o.isLoop)).sort((a,b)=>a.sc-b.sc);
 const chosen=[];if(loops.length)chosen.push(loops[0]);if(loops.length>1&&loops[1].s!==chosen[0]?.s)chosen.push(loops[1]);if(solos.length&&!chosen.some(x=>x.s===solos[0].s))chosen.push(solos[0]);
 const sortedAll=out.slice().sort((a,b)=>a.sc-b.sc);for(const cand of sortedAll){if(chosen.length>=3)break;if(!chosen.some(x=>x.s===cand.s))chosen.push(cand)}
 const extraStyk=styks.find(st=>!chosen.some(c=>c.s===st.s));if(extraStyk)chosen.push(extraStyk);
 const first=out.find(o=>!o.long)||out[0];if(first&&!chosen.some(c=>c.s===first.s))chosen.push(first);
 return chosen}

function startOf(s,ex,city,h,price,w2){
 const sl=slot(s,city,h||1,ex,price,w2,true);
 if(sl)return hm(sl.start);
 const sh=getShift(s);
 if(sh==='morn')return S.etat?.mornDepart||'14:00';
 if(sh==='sat_morn')return S.etat?.satDepart||'14:00';
 return'08:00';
}