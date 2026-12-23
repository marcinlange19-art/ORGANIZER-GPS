// --- Moduł Etatu: dynamiczne pobieranie godzin i obsługa trybu z ręki (v3.19) ---
function getShift(s){
 if(!S.etat||!S.etat.active)return null;
 if(S.etat.days&&S.etat.days[s]){const ov=S.etat.days[s];return ov==='off'?null:ov}
 if(S.etat.mode==='manual')return null; // w trybie z ręki nie narzucamy automatycznego cyklu
 const w=dt(s).getDay();if(w===0||w===6)return null;
 const refM=mon(S.etat.cycleStart||'2025-01-06'),curM=mon(s);
 const diffW=Math.round((dt(curM)-dt(refM))/(7*864e5));
 const isAlt=((diffW%2)+2)%2===1,baseType=S.etat.cycleType||'morn';
 return isAlt?(baseType==='morn'?'aft':'morn'):baseType;
}

const wp=()=>normCity((S.etat&&S.etat.workplace)||'Brzoza');
const etMornDep=()=>tm((S.etat&&S.etat.mornDepart)||'14:00');
const etSatDep=()=>tm((S.etat&&S.etat.satDepart)||'14:00');
const etAftArr=()=>tm((S.etat&&S.etat.targetArrival)||'13:45');
const startLoc=s=>{const sh=getShift(s);return(sh==='morn'||sh==='sat_morn')?wp():S.base};
const endLoc=s=>{const sh=getShift(s);return sh==='aft'?wp():S.base};

// --- Wyliczanie pojemności dnia z uwzględnieniem konfiguracji etatu i blokad prywatnych ---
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

const cm=c=>c===S.base?0:(S.cities[c]??BASE),jobsOf=(s,ex)=>S.jobs.filter(j=>j.date===s&&(j.status==='Zaplanowane'||j.status==='Wykonane')&&j.id!==ex);
function load(s,ex,x){const js=jobsOf(s,ex);let w=js.reduce((a,j)=>a+ +j.h+.25,0);const cs=new Set(js.map(j=>j.city));if(x){w+=x.h+.25;cs.add(x.city)}
 const tr=cs.size?tour([...cs],s)/60+TB*(cs.size+1):0;return{work:w,trav:tr,tot:w+tr,est:miss([...cs]).length>0}}
function conflict(s,city,h,ex,price,start,w2){const w=dt(s).getDay();if(w==0)return'niedziela';if(hol1(s))return'święto: '+hol1(s);if(!cap(s))return'blokada na cały dzień';
 if(start)return checkAt(s,city,h,ex,price,tm(start),w2);return slot(s,city,h,ex,price,w2,true)?'':'brak wolnego okna w tym dniu'}
const DS=8,TB=10/60,bt=(c,s)=>{const sl=s?startLoc(s):S.base;return(pm(sl,c)??cm(c))/60+TB},bb=(c,s)=>{const el=s?endLoc(s):S.base;return(pm(c,el)??cm(c))/60+TB};
const tv=(a,b)=>{if(!a||!b)return 0;if(a===b)return 10/60;const x=pm(a,b);return(x!=null?x:cm(a)+cm(b))/60+TB};
const pk=(a,b)=>[a,b].sort().join('|');
const pe=(a,b)=>S.pairs[a+'>'+b]||S.pairs[b+'>'+a]||S.pairs[pk(a,b)];
const pm=(a,b)=>{const p=pe(a,b);return p?p.min:null};
// K2: sprawdzenie, czy para jest pewna (czy nie pochodzi z błędu sieci)
const isRealPair=(a,b)=>{const p=pe(a,b);return p&&!p.err};
const Tt=(a,b)=>{if(a===b)return 0;const x=pm(a,b);return x!=null?x:(a===S.base?cm(b):b===S.base?cm(a):cm(a)+cm(b))};
const miss=cs=>{const o=[],L=[...new Set([S.base,wp(),...cs])].filter(Boolean);for(let i=0;i<L.length;i++)for(let k=i+1;k<L.length;k++)if(!isRealPair(L[i],L[k]))o.push(L[i]+'–'+L[k]);return o};
function tour(cs,s){cs=[...new Set(cs)].slice(0,7);if(!cs.length)return 0;const sl=s?startLoc(s):S.base,el=s?endLoc(s):S.base;let best=1e9;
 const rec=(p,rem,t)=>{if(!rem.length){best=Math.min(best,t+Tt(p,el));return}rem.forEach((c,i)=>rec(c,rem.filter((_,k)=>k!==i),t+Tt(p,c)))};rec(sl,cs,0);return best}
const loopR=(C,x,s)=>{const solo=(pm(startLoc(s),x)??cm(x))+(pm(x,endLoc(s))??cm(x));return solo?(tour(C.concat(x),s)-tour(C,s))/solo:0};
function ivs(s,ex){const a=jobsOf(s,ex).filter(j=>j.start).map(j=>({a:tm(j.start),b:tm(j.start)+ +j.h+.25,city:j.city}));
 S.blocks.forEach(b=>{if(s>=b.from&&s<=b.to&&b.s&&b.e)a.push({a:tm(b.s),b:tm(b.e),city:null})});return a.sort((x,y)=>x.a-y.a)}
const nowH=()=>{const d=new Date();return d.getHours()+d.getMinutes()/60};

// --- Wyszukiwanie wolnego okna z dynamicznymi godzinami etatu i precyzyjnym zaokrągleniem (Ś6) ---
function slot(s,city,h,ex,price,w2,allowExt=true){
 if(!cap(s))return null;const w=dt(s).getDay();if(w===0)return null;
 const sh=getShift(s);let dayStart=8,stdEnd=16,maxEnd=19.5;
 if(sh==='morn'){dayStart=etMornDep();stdEnd=dayStart+4.5;maxEnd=allowExt?dayStart+6.5:stdEnd}
 else if(sh==='sat_morn'){dayStart=etSatDep();stdEnd=dayStart+4.5;maxEnd=allowExt?dayStart+5.0:stdEnd}
 else if(sh==='aft'){const arr=etAftArr();dayStart=8.0;stdEnd=arr;maxEnd=arr}
 else{const base=w===6?6:8;dayStart=8;stdEnd=DS+base;maxEnd=w===6?stdEnd:DS+11.5}
 const need=h+.25,I=ivs(s,ex);
 for(let k=0;k<=I.length;k++){const pv=I[k-1],nx=I[k],
  st=ceil5(Math.max(pv?pv.b+tv(pv.city,city):dayStart+bt(city,s),w2&&w2.f?tm(w2.f):0,s===iso(new Date())?nowH()+(pv?0:bt(city,s)):0)),
  lim=Math.min(nx?nx.a-tv(city,nx.city):stdEnd-bb(city,s),w2&&w2.t?tm(w2.t):99);
  if(st+need<=lim+1e-9)return{start:st,long:false,backHome:st+need+bb(city,s)}}
 if(allowExt&&sh!=='aft'&&w!==6){for(let k=0;k<=I.length;k++){const pv=I[k-1],nx=I[k],
  st=ceil5(Math.max(pv?pv.b+tv(pv.city,city):dayStart+bt(city,s),w2&&w2.f?tm(w2.f):0,s===iso(new Date())?nowH()+(pv?0:bt(city,s)):0)),
  lim=Math.min(nx?nx.a-tv(city,nx.city):maxEnd-bb(city,s),w2&&w2.t?tm(w2.t):99);
  if(st+need<=lim+1e-9)return{start:st,long:true,backHome:st+need+bb(city,s)}}}
 return null}

function checkAt(s,city,h,ex,price,st,w2){
 if(w2&&w2.f&&st<tm(w2.f))return'klient dostępny od '+w2.f;
 if(w2&&w2.t&&st+h>tm(w2.t))return'klient dostępny tylko do '+w2.t;
 const w=dt(s).getDay(),need=h+.25,I=ivs(s,ex),sh=getShift(s);
 for(const x of I){if(x.a<=st){if(st<x.b+tv(x.city,city)-1e-9)return'nakłada się na zlecenie lub blokadę o '+hm(x.a)}else if(st+need+tv(city,x.city)>x.a+1e-9)return'za mało czasu przed zleceniem o '+hm(x.a)}
 const endLim=sh==='aft'?etAftArr():(sh==='morn'?etMornDep()+6.5:(sh==='sat_morn'?etSatDep()+5.0:DS+(w===6?6:11.5)));
 if(st+need+bb(city,s)>endLim+1e-9)return sh==='aft'?'nie zdążysz do fabryki na '+(S.etat?.targetArrival||'13:45'):'powrót po '+hm(endLim)+' (bardzo późno)';
 if(sh==='morn'&&st<etMornDep()-1e-9)return'praca na etacie do '+(S.etat?.mornDepart||'14:00');
 if(sh==='sat_morn'&&st<etSatDep()-1e-9)return'praca na etacie do '+(S.etat?.satDepart||'14:00');
 return''}

function propHtml(l,city,lbl){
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
   ${c.est?'<small style="color:var(--m)">~ czasy z pamięci / szacowane</small><br>':''}
   <small style="color:var(--m)">📋 ${c.dayInfo?esc(c.dayInfo):'dzień wolny'}</small>
   <div class=row style="margin-top:8px"><button class=p data-s="${c.s}">${lbl}</button></div>
  </div>`}).join('')}

function bindOrd(o,cb){const sel=o.querySelector('#osel'),inp=o.querySelector('#ord');sel.onchange=()=>{if(sel.value==='__new'){inp.style.display='block';inp.value='';inp.focus()}else{inp.style.display='none';inp.value=sel.value}if(cb)cb()};inp.onchange=()=>{if(cb)cb()}}

function cands(city,h,ex,from,price,w2,travPaid,ord){
 const out=[],today=iso(new Date());from=from&&from>today?from:today;
 const userPickSat=dt(from).getDay()===6,solidMode=isSolid(ord);
 for(let i=0;i<35;i++){
  const s=add(from,i),w=dt(s).getDay();
  if(w===0||hol1(s))continue;
  if(w===6&&!userPickSat&&getShift(s)!=='sat_morn')continue;
  if(!cap(s))continue;
  const sl=slot(s,city,h,ex,price,w2,true);if(!sl)continue;
  const js=jobsOf(s,ex),L=load(s,ex,{city,h}),dc=[...new Set(js.map(j=>j.city))],solo=(pm(startLoc(s),city)??cm(city))+(pm(city,endLoc(s))??cm(city)),why=[];
  const sh=getShift(s);
  let sc=i*0.8,sameCity=dc.includes(city),isLoop=false;
  if(sh==='morn')why.push('I zmiana (etat) · start po '+(S.etat.mornDepart||'14:00')+' spod '+wp());
  else if(sh==='aft')why.push('II zmiana (etat) · zjazd pod '+wp()+' na '+(S.etat.targetArrival||'13:45'));
  else if(sh==='sat_morn')why.push('pracująca sobota (etat) · start po '+(S.etat.satDepart||'14:00')+' spod '+wp());

  const baseMins=pm(S.base,city)??cm(city);
  if(w===1&&baseMins<=20){sc-=18;why.push('★ Poniedziałek – dzień organizacyjny na miejscu (Bydgoszcz i okolice)')}

  if(w===3){
   const swMins=pm('Świecie',city)??(cm(city)+30);
   const isSwDir=city==='Świecie'||swMins<=45||loopR(['Świecie'],city,s)<=0.65;
   if(isSwDir){sc-=25;isLoop=true;why.push('★ Środa – pętla ze Świecia (po drodze powrotnej)')}
  }

  if(sameCity){
   sc-=(travPaid?45:60);
   why.push(solidMode?'★ Brak pustych km (SOLID w tym samym mieście)':'już masz zlecenia w '+city+' – zero pustych km');
  }
  else if(dc.length){
   if(miss(dc.concat(city)).length){sc+=5;why.push('trasa w tym kierunku')}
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
  out.push({s,sc,start:hm(sl.start),long:sl.long,backHome:sl.backHome?hm(sl.backHome):'',sameCity,isLoop,isSolo:dc.length===0,js:js.length,est:L.est,sh,why:why.join(' · '),dayInfo:js.slice().sort((a,b)=>(a.start||'')).map(j=>(j.start||'')+' '+j.city).join(' → ')})}
 const loops=out.filter(o=>o.sameCity||o.isLoop).sort((a,b)=>a.sc-b.sc),solos=out.filter(o=>o.isSolo&&!o.long).sort((a,b)=>a.s.localeCompare(b.s)),styks=out.filter(o=>o.long&&(o.sameCity||o.isLoop)).sort((a,b)=>a.sc-b.sc);
 const chosen=[];if(loops.length)chosen.push(loops[0]);if(loops.length>1&&loops[1].s!==chosen[0]?.s)chosen.push(loops[1]);if(solos.length&&!chosen.some(x=>x.s===solos[0].s))chosen.push(solos[0]);
 const sortedAll=out.slice().sort((a,b)=>a.sc-b.sc);for(const cand of sortedAll){if(chosen.length>=3)break;if(!chosen.some(x=>x.s===cand.s))chosen.push(cand)}
 const extraStyk=styks.find(st=>!chosen.some(c=>c.s===st.s));if(extraStyk)chosen.push(extraStyk);
 return chosen}

function startOf(s,ex,city,h,price,w2){
 const sl=slot(s,city,h||1,ex,price,w2,true);
 if(sl)return hm(sl.start);
 const sh=getShift(s);
 if(sh==='morn')return S.etat?.mornDepart||'14:00';
 if(sh==='sat_morn')return S.etat?.satDepart||'14:00';
 return'08:00';
}

// --- Automatyczne dosuwanie godzin z respektowaniem blokad i dojazdu spod fabryki (K6/K7) ---
function recalcDayHours(s){
 const js=jobsOf(s).filter(j=>j.status==='Zaplanowane');if(!js.length)return;
 js.sort((a,b)=>(a.start||'99:99').localeCompare(b.start||'99:99'));
 const doneJs=jobsOf(s).filter(j=>j.status==='Wykonane');
 const sl=startLoc(s),sh=getShift(s);
 
 const dayBlocks=S.blocks.filter(b=>s>=b.from&&s<=b.to&&b.s&&b.e)
  .map(b=>({s:tm(b.s),e:tm(b.e)})).sort((x,y)=>x.s-y.s);
 const skipBlocks=(tH,durH)=>{
  let t=tH;
  for(const blk of dayBlocks){if(t<blk.e-1e-9&&(t+durH)>blk.s+1e-9)t=Math.max(t,blk.e)}
  return t;
 };

 let cur;
 if(doneJs.length){
  const ends=doneJs.map(x=>x.end?tm(x.end):(x.start?tm(x.start)+(+x.h||1):8.0));
  cur=Math.max(8.0,...ends);
 }else if(sh==='morn'){
  cur=etMornDep()+bt(js[0].city,s);
 }else if(sh==='sat_morn'){
  cur=etSatDep()+bt(js[0].city,s);
 }else if(sh==='aft'){
  cur=8.0+bt(js[0].city,s);
 }else{
  cur=8.0;
 }
 for(let i=0;i<js.length;i++){
  const j=js[i],prevCity=i===0?sl:js[i-1].city;
  const travM=(i===0?Math.round(bt(j.city,s)*60):(prevCity===j.city?10:Math.round(tv(prevCity,j.city)*60)));
  if(i>0)cur+=travM/60;
  cur=skipBlocks(cur,(+j.h||1)+0.25);
  cur=ceil5(cur);
  if(j.wf&&cur<tm(j.wf))cur=tm(j.wf);
  j.start=hm(cur);
  cur+=(+j.h||1)+0.25;
 }
 save();render();toast('✔ Dosunięto godziny pozostałych zleceń');
}

async function checkDayRecalc(date){
 if(!date)return;
 const rem=jobsOf(date).filter(x=>x.status==='Zaplanowane');
 if(!rem.length)return;
 if(await askC(`Z dnia ${lab(date)} wypadło zlecenie.\n\nCzy dosunąć kolejne zlecenia (${rem.length}) na wcześniejsze godziny?`,'Tak, dosuń','Zostaw bez zmian')){
  await ensureDayPairs(date);
  recalcDayHours(date);
 }
}

const grp=s=>{const m={};jobsOf(s).filter(j=>j.status==='Zaplanowane'&&(j.addr||j.formatted)&&j.start).forEach(j=>(m[j.city]=m[j.city]||[]).push(j));return Object.values(m).filter(g=>g.length>1)};
async function orderDay(s){const gs=grp(s);if(!gs.length)return toast('Brak 2 zleceń w tym samym mieście z adresami');let txt=[];
 for(const g of gs){g.sort((a,b)=>a.start.localeCompare(b.start));const ad=g.map(j=>j.formatted||(j.addr+', '+j.city)),d=await gcall({action:'matrix',origins:ad,destinations:ad}),m={};d.items.forEach(it=>{m[it.o+'_'+it.d]=it.min});
  const ord=[0],rest=g.map((_,i)=>i).slice(1);while(rest.length){const l=ord[ord.length-1];rest.sort((a,b)=>(m[l+'_'+a]??99)-(m[l+'_'+b]??99));ord.push(rest.shift())}
  let t=tm(g[0].start);ord.forEach((k,idx)=>{if(idx)t+=(m[ord[idx-1]+'_'+k]??10)/60+TB;g[k].start=hm(t);t+= +g[k].h+.25;});txt.push(ord.map(k=>g[k].ord).join(' → '))}
 save();toast('Kolejność: '+txt.join('; '))}

// --- Układanie godzin dnia: omijanie prywatnych blokad i start po zmianie (K6 / K7) ---
async function orderDayFull(s){
 const rawJs=jobsOf(s).filter(j=>j.status==='Zaplanowane');
 if(rawJs.length<2)return toast('Potrzeba co najmniej 2 zaplanowanych zleceń, aby ułożyć trasę');
 toast('Sprawdzanie tras w Google…');
 await ensureDayPairs(s);
 const sl=startLoc(s),el=endLoc(s),sh=getShift(s);

 const dayBlocks=S.blocks.filter(b=>s>=b.from&&s<=b.to&&b.s&&b.e)
  .map(b=>({s:tm(b.s),e:tm(b.e),note:b.note||'Blokada'})).sort((x,y)=>x.s-y.s);
 const skipBlocks=(tH,durH)=>{
  let t=tH;
  for(const blk of dayBlocks){if(t<blk.e-1e-9&&(t+durH)>blk.s+1e-9)t=Math.max(t,blk.e)}
  return t;
 };

 const doneJs=jobsOf(s).filter(j=>j.status==='Wykonane');
 let minStartH=8.0;
 if(doneJs.length){
  const ends=doneJs.map(x=>x.end?tm(x.end):(x.start?tm(x.start)+(+x.h||1):8.0));
  minStartH=Math.max(8.0,...ends);
 }

 const evalRoute=arr=>{
  let cur;
  if(sh==='morn'){
   cur=etMornDep()+bt(arr[0].city,s);
  }else if(sh==='sat_morn'){
   cur=etSatDep()+bt(arr[0].city,s);
  }else if(sh==='aft'){
   cur=8.0+bt(arr[0].city,s);
  }else{
   const st0=arr[0].start?tm(arr[0].start):0;
   let startH=(st0>=6.0&&st0<=10.0&&st0>=minStartH)?st0:minStartH;
   if(arr[0].wf&&startH<tm(arr[0].wf))startH=tm(arr[0].wf);
   cur=startH;
  }
  let totalTravMin=Math.round(bt(arr[0].city,s)*60),penalty=0;
  const sched=[];
  for(let idx=0;idx<arr.length;idx++){
   const j=arr[idx];
   const prevCity=idx===0?sl:arr[idx-1].city;
   const travM=idx===0?Math.round(bt(j.city,s)*60):(prevCity===j.city?10:Math.round(tv(prevCity,j.city)*60));
   if(idx>0){cur+=travM/60;totalTravMin+=travM}
   cur=skipBlocks(cur,(+j.h||1)+0.25);
   cur=ceil5(cur);
   if(j.wf&&cur<tm(j.wf))cur=tm(j.wf);
   const jobStart=cur;
   const jobDur=(+j.h||1)+0.25;
   if(j.wt&&cur+(+j.h||1)>tm(j.wt)+1e-9){
    penalty+=1000*(cur+(+j.h||1)-tm(j.wt));
   }
   cur+=jobDur;
   sched.push({job:j,start:hm(jobStart),prev:prevCity,trav:travM,warn:j.wt&&jobStart+(+j.h||1)>tm(j.wt)});
  }
  const backM=Math.round(bb(arr[arr.length-1].city,s)*60);
  totalTravMin+=backM;
  let retTimeH=cur+backM/60;

  if(sh==='aft'){
   const targetArrH=etAftArr();
   const shiftDiff=retTimeH-targetArrH;
   if(shiftDiff>0){
    sched.forEach(it=>{it.start=hm(Math.max(tm(it.start)-shiftDiff,6.0))});
    retTimeH=targetArrH;
   }
  }
  return{sched,totalTravMin,penalty,retTime:hm(retTimeH),score:totalTravMin+penalty};
 };

 const optimize=arr=>{
  let best=null;
  if(arr.length<=5){
   const perm=(a,m=[])=>{
    if(!a.length){const r=evalRoute(m);if(!best||r.score<best.score)best={list:m,res:r};return}
    for(let i=0;i<a.length;i++){const c=a.slice(),n=c.splice(i,1);perm(c,m.concat(n))}
   };
   perm(arr);
   return best;
  }else{
   let remaining=arr.slice(),currentCity=sl,greedy=[];
   while(remaining.length){
    remaining.sort((a,b)=>{
     const ta=a.city===currentCity?10:(Tt(currentCity,a.city)||20);
     const tb=b.city===currentCity?10:(Tt(currentCity,b.city)||20);
     return ta-tb;
    });
    const next=remaining.shift();greedy.push(next);currentCity=next.city;
   }
   best={list:greedy,res:evalRoute(greedy)};
   let curArr=greedy.slice(),improved=true;
   for(let step=0;step<25&&improved;step++){
    improved=false;
    for(let i=0;i<curArr.length-1;i++){
     for(let k=i+1;k<curArr.length;k++){
      const newArr=curArr.slice();
      const sub=newArr.slice(i,k+1).reverse();
      newArr.splice(i,sub.length,...sub);
      const r=evalRoute(newArr);
      if(r.score<best.res.score){best={list:newArr,res:r};curArr=newArr;improved=true}
     }
    }
   }
   return best;
  }
 };

 let currentList=optimize(rawJs).list;
 let currentRes=evalRoute(currentList);

 const o=modal(`<h3>⚡ Ułóż godziny dnia</h3>
<p><b>${lab(s)}</b> · harmonogram z dojazdami:</p>
<div class=row style="margin-bottom:8px">
  <button type=button id=b_opt class=p style="padding:8px 10px;font-size:13px">⚡ Optymalizuj trasę</button>
  <button type=button id=b_keep style="padding:8px 10px;font-size:13px">🔄 Zachowaj kolejność z listy</button>
</div>
<div id=sched_box style="margin:8px 0;max-height:300px;overflow:auto"></div>
<div id=sched_summary></div>
<div class=row style="margin-top:10px">
  <button id=x>Anuluj</button>
  <button class=p id=ok_sched>✔ Zatwierdź te godziny</button>
</div>`);

 const redraw=()=>{
  currentRes=evalRoute(currentList);
  const box=o.querySelector('#sched_box');
  box.innerHTML=currentRes.sched.map((it,idx)=>`
   <div style="background:#0b1220;border-left:4px solid ${it.warn?'var(--r)':'var(--a)'};border-radius:8px;padding:8px 10px;margin-bottom:6px;display:flex;align-items:center;gap:8px">
    <div style="display:flex;flex-direction:column;gap:3px">
     <button type=button data-mv="up" data-idx="${idx}" ${idx===0?'disabled style="opacity:0.3;padding:4px 6px;min-height:auto"':'style="padding:4px 6px;min-height:auto"'}>▲</button>
     <button type=button data-mv="down" data-idx="${idx}" ${idx===currentList.length-1?'disabled style="opacity:0.3;padding:4px 6px;min-height:auto"':'style="padding:4px 6px;min-height:auto"'}>▼</button>
    </div>
    <div style="flex:1">
     <div style="display:flex;justify-content:space-between;align-items:center">
      <b style="color:var(--a);font-size:16px">${it.start}</b>
      <b>${idx+1}. ${esc(it.job.ord)}</b>
     </div>
     <small style="display:block;margin-top:2px">📍 ${esc(it.job.city)}${it.job.addr?' ('+esc(it.job.addr)+')':''}</small>
     <small style="color:var(--m)">${esc(it.job.what||'montaż')} · dojazd ok. ${it.trav} min z ${esc(it.prev)}</small>
     ${it.warn?'<br><small style="color:var(--r);font-weight:700">⚠️ Poza godzinami klienta (do '+esc(it.job.wt)+')</small>':''}
    </div>
   </div>
  `).join('');
  o.querySelector('#sched_summary').innerHTML=`<small style="color:var(--g);display:block;margin-top:6px;font-weight:700">🏁 Planowany powrót ok. ${currentRes.retTime} (łączna jazda: ok. ${currentRes.totalTravMin} min)</small>`;

  box.querySelectorAll('[data-mv]').forEach(btn=>{
   btn.onclick=()=>{
    const dir=btn.dataset.mv,i=+btn.dataset.idx;
    const target=dir==='up'?i-1:i+1;
    if(target>=0&&target<currentList.length){
     const temp=currentList[i];
     currentList[i]=currentList[target];
     currentList[target]=temp;
     redraw();
    }
   };
  });
 };

 o.querySelector('#b_opt').onclick=()=>{
  currentList=optimize(rawJs).list;
  o.querySelector('#b_opt').classList.add('p');
  o.querySelector('#b_keep').classList.remove('p');
  redraw();
 };
 o.querySelector('#b_keep').onclick=()=>{
  currentList=rawJs.slice().sort((a,b)=>(a.start||'99:99').localeCompare(b.start||'99:99'));
  o.querySelector('#b_keep').classList.add('p');
  o.querySelector('#b_opt').classList.remove('p');
  redraw();
 };

 redraw();

 o.querySelector('#ok_sched').onclick=()=>{
  currentRes.sched.forEach(it=>{it.job.start=it.start});
  save();o.close();render();toast('✔ Zaktualizowano godziny dla całego dnia');
 };
}