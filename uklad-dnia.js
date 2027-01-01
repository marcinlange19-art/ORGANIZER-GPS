// Układanie i przeliczanie dnia, okno kolizji
// Dosuwanie godzin dnia z zachowaniem umówionej 8:00 u klienta i dojazdu z wykonanego
const isFix=j=>j.fix!==false;

const doneEnd=s=>Math.max(0,...jobsOf(s).filter(j=>j.status==='Wykonane'&&(j.end||j.start)).map(j=>j.end?tm(j.end):tm(j.start)+ +j.h));

// Uklada wskazane zlecenia wokol pozostalych. Zwraca propozycje, niczego nie zapisuje.
function placeJobs(s,list){
 const old=list.map(j=>j.start),plan={},floor=doneEnd(s);
 list.forEach(j=>j.start='');
 list.forEach(j=>{const f=Math.max(j.wf?tm(j.wf):0,floor),sl=slot(s,mj(j),+j.h||1,j.id,j.price,{...oknoKl(j),f:f?hm(f):''},true);if(sl){j.start=hm(sl.start);plan[j.id]={start:j.start,back:hm(sl.backHome)}}});
 list.forEach((j,i)=>j.start=old[i]);
 return plan;
}

// Blokada między końcem poprzedniej pracy (od) a początkiem roboty (st), ostatnia przed robotą. Rusza się z jej miejsca: z domu albo stamtąd, gdzie wpisano „Gdzie będę”
const przezDom=(s,od,st)=>S.blocks.filter(b=>s>=b.from&&s<=b.to&&b.s&&b.e&&tm(b.e)>od+1e-9&&tm(b.e)<=st+1e-9).sort((a,b)=>tm(b.e)-tm(a.e))[0];

const byStart=(a,b)=>(a.start||'99:99').localeCompare(b.start||'99:99');

function recalcDayHours(s){
 const list=jobsOf(s).filter(j=>j.status==='Zaplanowane'&&!isFix(j)).sort(byStart);
 if(!list.length)return toast('Wszystkie godziny są umówione – nic nie ruszam');
 const plan=placeJobs(s,list);
 list.forEach(j=>{if(plan[j.id])j.start=plan[j.id].start});
 save();render();toast('✔ Dosunięto godziny nieumówione');checkPlan(s,s);
}

async function checkDayRecalc(date){
 if(!date)return;
 const rem=jobsOf(date).filter(x=>x.status==='Zaplanowane'&&!isFix(x));
 if(!rem.length)return;
 if(await askC(`Z dnia ${lab(date)} wypadło zlecenie.\n\nCzy dosunąć kolejne zlecenia (${rem.length}) na wcześniejsze godziny?`,'Tak, dosuń','Zostaw bez zmian')){
  await ensureDayPairs(date);
  recalcDayHours(date);
  return true;
 }
}

// To samo po usunięciu kilku zleceń naraz: jedno pytanie o wszystkie dni, od dzisiaj w przód
async function checkDaysRecalc(dates){
 const luzne=s=>jobsOf(s).filter(x=>x.status==='Zaplanowane'&&!isFix(x)).sort(byStart);
 const dni=[...new Set(dates)].filter(s=>s&&s>=iso(new Date())&&luzne(s).length).sort();
 if(!dni.length)return;
 if(dni.length===1)return checkDayRecalc(dni[0]);
 if(!await askC(`Z kilku dni wypadły zlecenia.\n\nCzy dosunąć kolejne zlecenia na wcześniejsze godziny?\n${dni.map(s=>lab(s)+' (zleceń: '+luzne(s).length+')').join('\n')}`,'Tak, dosuń','Zostaw bez zmian'))return;
 for(const s of dni){
  await ensureDayPairs(s);
  const list=luzne(s),plan=placeJobs(s,list);
  list.forEach(j=>{if(plan[j.id])j.start=plan[j.id].start});
 }
 save();render();toast('✔ Dosunięto godziny nieumówione');checkPlan(dni[0],dni[dni.length-1]);
 return true;
}

const grp=s=>{const m={};jobsOf(s).filter(j=>j.status==='Zaplanowane'&&(j.addr||j.formatted)&&j.start&&!isFix(j)).forEach(j=>(m[j.city]=m[j.city]||[]).push(j));return Object.values(m).filter(g=>g.length>1)};

async function orderDay(s){
 const gs=grp(s);
 if(!gs.length)return toast('Brak 2 zleceń w tym samym mieście z adresami');
 toast('Sprawdzanie tras w Google…');
 
 const dayBlocks=S.blocks.filter(b=>s>=b.from&&s<=b.to&&b.s&&b.e).map(b=>({s:tm(b.s),e:tm(b.e),m:mjB(b)})).sort((x,y)=>x.s-y.s);
 const tb=typeof TB!=='undefined'?TB:10/60;
 const proposals=[];

 for(const g of gs){
  const sortedG=g.slice().sort((a,b)=>a.start.localeCompare(b.start));
  const ad=sortedG.map(j=>j.formatted||(j.addr+', '+j.city));
  let m={};
  try{
   const d=await gcall({action:'matrix',origins:ad,destinations:ad});
   if(d.ok&&d.items){d.items.forEach(it=>{m[it.o+'_'+it.d]=+it.min})}
  }catch(_){}

  const ord=[0],rest=sortedG.map((_,i)=>i).slice(1);
  while(rest.length){
   const last=ord[ord.length-1];
   rest.sort((a,b)=>(m[last+'_'+a]??99)-(m[last+'_'+b]??99));
   ord.push(rest.shift());
  }

  let t=tm(sortedG[0].start);
  const groupItems=[];

  ord.forEach((k,idx)=>{
   const job=sortedG[k],h=+job.h||1;
   let travMin=0;
   if(idx>0){
    travMin=m[ord[idx-1]+'_'+k]??10;
    t+=travMin/60+tb;
   }
   let start=t;
   if(job.wf&&start<tm(job.wf))start=tm(job.wf);
   dayBlocks.forEach(b=>{
    if(start<b.e-1e-9&&start+h>b.s+1e-9){
     start=b.e+(typeof tv==='function'?tv(b.m,mj(job)):0.25);
    }
   });
   start=ceil5(start);
   const newStart=hm(start);
   groupItems.push({
    job,
    newStart,
    oldStart:job.start,
    travMin:Math.round(travMin),
    warn:''
   });

   t=start+h+0.25;
  });

  proposals.push({city:sortedG[0].city,items:groupItems});
 }

 // ostrzeżenia liczone na nowych godzinach wszystkich zleceń naraz
 const nowe=new Map(proposals.flatMap(p=>p.items.map(it=>[it.job.id,it.newStart])));
 const lista=S.jobs.map(x=>nowe.has(x.id)?{...x,start:nowe.get(x.id)}:x);
 withJobs(lista,()=>proposals.forEach(p=>p.items.forEach(it=>{it.warn=jobProblem(lista.find(x=>x.id===it.job.id))})));

 const o=modal(`<h3>🧭 Propozycja kolejności w mieście</h3>
<small><b>${lab(s)}</b> · optymalna trasa wg Google. Nic się nie zapisze przed zatwierdzeniem:</small>
<div style="margin:10px 0;max-height:340px;overflow:auto">
  ${proposals.map(p=>`
    <div style="margin-bottom:12px">
      <div style="font-size:13px;font-weight:700;color:var(--a);margin-bottom:6px">📍 ${esc(p.city)} (${p.items.length} zlecenia)</div>
      ${p.items.map((it,idx)=>`
        <div style="background:#0b1220;border-left:4px solid ${it.warn?'var(--r)':'var(--g)'};border-radius:8px;padding:8px 10px;margin-bottom:6px">
          ${idx>0?`<div style="font-size:11px;color:var(--m);margin-bottom:4px">🚗 dojazd z poprzedniego: ok. ${it.travMin} min</div>`:''}
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div>
              <b style="color:${it.newStart!==it.oldStart?'var(--y)':'var(--t)'};font-size:15px">${it.newStart}</b>
              ${it.newStart!==it.oldStart?`<small style="color:var(--m)"> (było ${it.oldStart})</small>`:''}
            </div>
            <b>${idx+1}. ${esc(it.job.ord)}</b>
          </div>
          <small style="display:block;margin-top:2px">${esc(it.job.addr||it.job.formatted||it.job.city)} · ${fh(+it.job.h||1)}</small>
          ${it.warn?`<small style="color:var(--r);font-weight:700;display:block;margin-top:3px">⚠️ ${esc(it.warn)}</small>`:''}
        </div>
      `).join('')}
    </div>
  `).join('')}
</div>
<div class=row style="margin-top:10px">
  <button id=x>Anuluj</button>
  <button class=p id=ok_ord>✔ Zatwierdź nową kolejność</button>
</div>`);

 o.querySelector('#ok_ord').onclick=()=>{
  proposals.forEach(p=>{
   p.items.forEach(it=>{
    if(!isFix(it.job))it.job.start=it.newStart;
   });
  });
  save();
  o.close();
  render();
  toast('✔ Zaktualizowano kolejność w mieście');
  checkPlan(s,s);
 };
}

// Układanie godzin dnia: pokazuje dokładną godzinę wyruszenia z bazy i dojazd z wykonanego
async function orderDayFull(s){
 const rawJs=jobsOf(s).filter(j=>j.status==='Zaplanowane');
 if(rawJs.length<2)return toast('Potrzeba co najmniej 2 zaplanowanych zleceń, aby ułożyć trasę');
 toast('Sprawdzanie tras w Google…');
 await ensureDayPairs(s);
 const sl=startLoc(s),el=endLoc(s),sh=getShift(s);

 const dayBlocks=S.blocks.filter(b=>s>=b.from&&s<=b.to&&b.s&&b.e).map(b=>({s:tm(b.s),e:tm(b.e),m:mjB(b)})).sort((x,y)=>x.s-y.s);
 const lastDone=wykPoKolei(s).pop();
 const zZakladu=sh==='morn'||sh==='sat_morn',stoi=j=>isFix(j)&&!!j.start;
 // Umówione zlecenia zawsze po kolei według godzin, reszta zostaje na swoich miejscach
 const poKolei=arr=>{const u=arr.filter(stoi).sort(byStart);return arr.map(j=>stoi(j)?u.shift():j)};
 const evalRoute=arr=>{
  let prev=lastDone?mj(lastDone):sl,cur=lastDone?doneEnd(s)+.25:(sh==='morn'?etMornDep():sh==='sat_morn'?etSatDep():0),total=0,penalty=0,popSt=0,ost={k:cur,m:prev};
  const sched=[];
  arr.forEach((j,idx)=>{
   const h=+j.h||1,first=idx===0&&!lastDone,tu=mj(j);
   const from=prev,free=first?cur:cur-.25;let trav=first?bt(tu,s):tv(prev,tu),start,warn='',uw='',homeMin=0;
   let early=cur+(first&&sh!=='morn'&&sh!=='sat_morn'?0:trav);
   if(first&&sh!=='morn'&&sh!=='sat_morn')early=poranek(tu,s);
   if(isFix(j)&&j.start){
    start=tm(j.start);
    if(early>start+1e-9&&!(first&&sh!=='morn'&&sh!=='sat_morn'))warn='nie zdążysz na umówioną godzinę';
    else if(dayBlocks.some(b=>start<b.e+tv(b.m,tu)-1e-9&&start+h+.25+tv(tu,b.m)>b.s+1e-9))warn='koliduje z blokadą';
   }else{
    start=ceil5(Math.max(early,j.wf?tm(j.wf):0));
    let movedByBlock=false;
    dayBlocks.forEach(b=>{
     if(start<b.e+tv(b.m,tu)-1e-9&&start+h+.25+tv(tu,b.m)>b.s+1e-9){
      start=ceil5(b.e+tv(b.m,tu));
      prev=b.m;
      movedByBlock=true;
     }
    });
    if(movedByBlock)trav=first?bt(tu,s):tv(prev,tu);
   }
   // blokada między zleceniami albo między zakładem a pierwszym zleceniem: wracasz do domu i wyjeżdżasz z domu jeszcze raz
   const bl=(!first||zZakladu)&&przezDom(s,free,start),pierwszaBl=first&&!zZakladu&&przezDom(s,0,start);
   if(bl){homeMin=Math.round(tv(from,mjB(bl))*60);trav=tv(mjB(bl),tu);prev=mjB(bl)}
   else if(pierwszaBl&&pierwszaBl.city){trav=tv(mjB(pierwszaBl),tu);prev=mjB(pierwszaBl)}
   uw=uwagaKl(start,h,j.wt); // sama uwaga, zatwierdzić można
   if(j.rn&&start>=12-1e-9)warn=warn||'miało być rano, start przed 12:00';
   if(warn)penalty+=10000;
   if(uw)penalty+=3000;
   if(start<popSt-1e-9)penalty+=10000;
   popSt=start;
   total+=Math.round(trav*60)+homeMin;
   sched.push({job:j,start:hm(start),prev,trav:Math.round(trav*60),depTime:hm(Math.max(start-trav,0)),isFirst:idx===0,warn,uw,homeMin,gdzieBl:bl&&bl.city?miasto(mjB(bl)):''});
   cur=Math.max(cur,start+h+.25);prev=tu;
   if(start+h+.25>=ost.k-1e-9)ost={k:start+h+.25,m:tu};
  });
  dayBlocks.forEach(b=>{if(b.m!==dom()&&b.e>ost.k)ost={k:b.e,m:b.m}});
  const back=bb(ost.m,s),ret=ost.k+back; // powrót od roboty, która kończy się najpóźniej
  total+=Math.round(back*60);
  const limit=sh==='aft'?etAftArr():sh==='morn'?etMornDep()+6.5:sh==='sat_morn'?etSatDep()+5:19.5;
  if(ret>limit+1e-9)penalty+=1000+1000*(ret-limit);
  return{sched,totalTravMin:total,penalty,late:ret>limit+1e-9,retTime:hm(ret),score:total+penalty+ret};
 };

 const optimize=arr=>{
  let best=null;
  if(arr.length<=5){
   const perm=(a,m=[])=>{
    if(!a.length){if(poKolei(m).some((j,i)=>j!==m[i]))return;const r=evalRoute(m);if(!best||r.score<best.res.score)best={list:m,res:r};return}
    for(let i=0;i<a.length;i++){const c=a.slice(),n=c.splice(i,1);perm(c,m.concat(n))}
   };
   perm(arr);
   return best;
  }else{
   let remaining=arr.slice(),currentCity=sl,greedy=[];
   while(remaining.length){
    remaining.sort((a,b)=>{
     const ta=mj(a)===currentCity?10:(Tt(currentCity,mj(a))||20);
     const tb=mj(b)===currentCity?10:(Tt(currentCity,mj(b))||20);
     return ta-tb;
    });
    const next=remaining.shift();greedy.push(next);currentCity=mj(next);
   }
   greedy=poKolei(greedy);
   best={list:greedy,res:evalRoute(greedy)};
   let curArr=greedy.slice(),improved=true;
   for(let step=0;step<25&&improved;step++){
    improved=false;
    for(let i=0;i<curArr.length-1;i++){
     for(let k=i+1;k<curArr.length;k++){
      let newArr=curArr.slice();
      const sub=newArr.slice(i,k+1).reverse();
      newArr.splice(i,sub.length,...sub);
      newArr=poKolei(newArr);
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
<small>Złap za <b>≡</b> i przeciągnij, godziny policzą się same. Strzałki robią to samo. 🔒 stoi w miejscu.</small>
<div id=sched_box data-dz=d style="margin:8px 0"></div>
<div id=sched_summary></div>
<div class=dolny>
  <button id=x>Anuluj</button>
  <button class=p id=ok_sched>✔ Zatwierdź te godziny</button>
</div>`);

 let zam='';const wyjete=[]; // zam: przy którym otwarta jest lista „Zamień”, wyjete: wróci do „Do umówienia” po zatwierdzeniu
 const naStarcie=new Set(rawJs.map(j=>j.id));
 const listaZam=(j,k)=>{
  const r0=currentRes.totalTravMin,L=S.jobs.filter(x=>x.status==='Do umówienia'&&x.city&&!czekamy(x)&&!currentList.includes(x)&&!!x.sob===(dt(s).getDay()===6)&&(!x.zd||s<=x.zd)).concat(wyjete.filter(x=>x!==j)).map(x=>({x,r:evalRoute(currentList.map((y,i)=>i===k?x:y))})).filter(({r})=>!r.late&&!r.sched.some(q=>q.warn||q.uw&&q.job===x)).sort((a,b)=>a.r.totalTravMin-b.r.totalTravMin);
  return`<div class=zam_l><small>${L.length?'Pasują w to miejsce, od najmniejszej jazdy:':'Nic innego z „Do umówienia” się tu nie zmieści.'}</small>${L.slice(0,8).map(({x,r})=>`<button type=button data-wez="${x.id}"><b>${esc(x.city)}</b> · ${esc(x.ord)}<br><small>${r.totalTravMin>r0?'+':''}${r.totalTravMin-r0} min jazdy · ${fh(+x.h||1)} · ${rvj(x)?Math.round(rvj(x))+' zł':'brak kwoty'}</small></button>`).join('')}</div>`;
 };
 const redraw=()=>{
  currentRes=evalRoute(currentList);
  const box=o.querySelector('#sched_box'),styk=i=>i<0||i+1>=currentList.length||(stoi(currentList[i])&&stoi(currentList[i+1])); // tej pary nie zamieniamy
  box.innerHTML=currentRes.sched.map((it,idx)=>`
   <div class=prz data-prz="${it.job.id}" style="background:#0b1220;border-left:4px solid ${it.warn?'var(--r)':'var(--a)'};border-radius:8px;padding:8px 10px;margin-bottom:6px;display:flex;align-items:center;gap:8px">
    <div style="display:flex;flex-direction:column;gap:3px">
     <button type=button data-mv="up" data-idx="${idx}" ${styk(idx-1)?'disabled style="opacity:0.3;padding:4px 6px;min-height:auto"':'style="padding:4px 6px;min-height:auto"'}>▲</button>
     <button type=button data-mv="down" data-idx="${idx}" ${styk(idx)?'disabled style="opacity:0.3;padding:4px 6px;min-height:auto"':'style="padding:4px 6px;min-height:auto"'}>▼</button>
    </div>
    <div style="flex:1">
     ${it.isFirst?`<div style="font-size:12px;color:var(--y);font-weight:700;margin-bottom:3px">🚗 Musisz wyjechać z: ${esc(nazwaMiejsca(it.prev))} o ${it.depTime} (dojazd ${it.trav} min)</div>`:liniaTrasy({z:it.prev,do:mj(it.job),min:minJ(it.prev,mj(it.job)),est:it.prev!==mj(it.job)&&!isRealPair(it.prev,mj(it.job))})}
     <div style="display:flex;justify-content:space-between;align-items:center">
      <b style="color:var(--a);font-size:16px">${it.start}</b>
      <b>${idx+1}. ${isFix(it.job)?'🔒 ':''}${esc(it.job.ord)}</b>
     </div>
     <small style="display:block;margin-top:2px">📍 ${esc(it.job.city)}${it.job.addr?' ('+esc(it.job.addr)+')':''}</small>
     <small style="color:var(--m)">${esc(it.job.what||'montaż')}${it.homeMin?(it.gdzieBl?' (wcześniej jazda na blokadę, '+esc(it.gdzieBl)+': ':' (wcześniej powrót do domu na blokadę: ')+it.homeMin+' min)':''}</small>
     ${godzKl(it.job)?'<br><small style="color:var(--y);font-weight:700">🕐 '+godzKl(it.job)+'</small>':''}
     ${it.warn?'<br><small style="color:var(--r);font-weight:700">⚠️ '+esc(it.warn)+'</small>':''}${it.uw?'<br><small style="color:var(--y);font-weight:700">⚠️ '+esc(it.uw)+'</small>':''}
     ${stoi(it.job)?'':`<br><button type=button class=zam data-zam="${it.job.id}" aria-expanded=${zam===it.job.id}>🔄 Zamień</button>${zam===it.job.id?listaZam(it.job,idx):''}`}
    </div>${stoi(it.job)?'':uchwyt(it.job)}
   </div>
  `).join('');
  o.querySelector('#sched_summary').innerHTML=`<small style="color:var(--g);display:block;margin-top:6px;font-weight:700">${sh==='aft'?'🏭 Dojazd do pracy ('+esc(wp())+')':'🏁 Planowany powrót'} ok. ${currentRes.retTime} (łączna jazda: ok. ${currentRes.totalTravMin} min)${currentRes.late?' · ⚠️ za późno':''}</small>${wyjete.length?'<small style="display:block">Po zatwierdzeniu wróci do „Do umówienia”: '+wyjete.map(j=>esc(j.city)).join(', ')+'</small>':''}`;
  const zleUm=currentRes.sched.some(it=>it.warn&&stoi(it.job));o.querySelector('#ok_sched').disabled=zleUm;if(zleUm)o.querySelector('#sched_summary').insertAdjacentHTML('beforeend','<p style="color:#ff7b7b;font-weight:700">Umówiona godzina się nie zgadza. Zmień kolejność, wtedy da się zatwierdzić.</p>');
  box.querySelectorAll('[data-zam]').forEach(b=>b.onclick=()=>{zam=zam===b.dataset.zam?'':b.dataset.zam;redraw()});
  box.querySelectorAll('[data-wez]').forEach(b=>b.onclick=async()=>{
   const k=currentList.findIndex(x=>x.id===zam),st=currentList[k],w=wyjete.findIndex(x=>x.id===b.dataset.wez),n=w>=0?wyjete.splice(w,1)[0]:S.jobs.find(x=>x.id===b.dataset.wez);if(!st||!n)return;
   currentList[k]=n;if(naStarcie.has(st.id))wyjete.push(st);zam='';redraw();
   await znajdzPunkt(n);await pobierzPary(paryZ(miejscaDnia(s,[mj(n)])));if(o.isConnected!==false)redraw();
  });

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

 // Przeciąganie: umówione zostają po kolei według godzin
 przeciaganie(o,(id,_,przed)=>{zam='';const n=wstawId(currentList.map(j=>j.id),id,przed);currentList=poKolei(n.map(i=>currentList.find(j=>j.id===i)));redraw()});
 o.querySelector('#b_opt').onclick=()=>{
  currentList=optimize(currentList).list;
  o.querySelector('#b_opt').classList.add('p');
  o.querySelector('#b_keep').classList.remove('p');
  redraw();
 };
 o.querySelector('#b_keep').onclick=()=>{
  currentList=currentList.slice().sort((a,b)=>(a.start||'99:99').localeCompare(b.start||'99:99'));
  o.querySelector('#b_keep').classList.add('p');
  o.querySelector('#b_opt').classList.remove('p');
  redraw();
 };

 redraw();

 o.querySelector('#ok_sched').onclick=()=>{
  const m=zapamietaj(),byl=wyjete.length;
  currentRes.sched.forEach(it=>{const j=it.job;if(!naStarcie.has(j.id)){Object.assign(j,{status:'Zaplanowane',date:s,start:it.start,fix:false,dp:true});delete j.np}else if(!isFix(j))j.start=it.start});
  wyjete.forEach(j=>{applyTo(j,{status:'Do umówienia'});dojazdOdNowa(j)});
  save();o.close();render();cofka(m,'✔ Zapisane godziny dnia '+lab(s)+(byl?', zamienione: '+byl:''));checkPlan(s,s);
 };
}

// Czy zaplanowane zlecenie łamie reguły dnia (etat, blokady, godziny klienta, dojazdy)
function jobProblem(j){
 if(!j.date||!j.start||j.status!=='Zaplanowane'||j.date<iso(new Date()))return'';
 if(S.blocks.some(b=>j.date>=b.from&&j.date<=b.to&&!(b.s&&b.e)))return'blokada na cały dzień';
 return checkAt(j.date,mj(j),+j.h||1,j.id,j.price,tm(j.start),oknoKl(j));
}

// Z którym zleceniem jest ta kolizja. null: z blokadą, etatem albo godzinami klienta. Kolejność jak w checkAt, p = jej opis
function kolizjaZ(j,p){
 if(!/^(nakłada się|za mało czasu przed)/.test(p))return null;
 const m=mj(j),st=tm(j.start),x=ivs(j.date,j.id).find(x=>x.a<=st?st<x.b+tv(x.city,m)-1e-9:st+(+j.h||1)+.25+tv(m,x.city)>x.a+1e-9);
 return x&&x.j||null;
}
const dayProblems=s=>jobsOf(s).filter(j=>jobProblem(j));


// Po zmianie etatu lub blokady: otwórz okno dla pierwszego dnia z kolizją
function checkPlan(from,to){
 const d=[...new Set(S.jobs.filter(j=>j.date&&(!from||j.date>=from)&&(!to||j.date<=to)&&jobProblem(j)).map(j=>j.date))].sort()[0];
 if(d){clearTimeout(checkPlan.t);checkPlan.t=setTimeout(()=>resolveDay(d),150)} // jedno okno naraz
}

AKCJE.sched_day=async({b,a,i,j})=>{orderDayFull(i);};

AKCJE.ordd=async({b,a,i,j})=>{try{await orderDay(i);render()}catch(x){toast('✖ '+x.message)}};

AKCJE.konf=async({b,a,i,j})=>{resolveDay(i);};

/* ===== OKNO "NOWY UKŁAD DNIA" =====
   Jedno miejsce na każdą kolizję. Godzina właśnie wpisana zostaje, następne przesuwają się na później.
   Każdą godzinę można poprawić. Nic się nie zapisuje przed „Zatwierdź”. */
function withJobs(list,fn){const real=S.jobs;S.jobs=list;try{return fn()}finally{S.jobs=real}}
function draftList(s,draft){
 const list=S.jobs.filter(x=>!draft||x.id!==draft.id).map(x=>x.date===s?{...x}:x);
 if(draft)list.push({...draft});return list;
}
const hasProblem=(s,draft)=>{const l=draftList(s,draft);return withJobs(l,()=>l.some(x=>x.date===s&&jobProblem(x)))};
// Propozycja godzin: zlecenie „anchor” stoi, reszta po kolei, najwcześniej od swojej dotychczasowej godziny
function proposeHours(list,rows,anchorId){
 const rest=rows.filter(x=>x.id!==anchorId&&x.start).sort(byStart),old=new Map(rest.map(x=>[x.id,x.start]));
 rest.forEach(x=>x.start='');
 withJobs(list,()=>rest.forEach(x=>{
  const base=old.get(x.id);
  for(let t=tm(base);t<23.9;t=ceil5(t+1/12)){x.start=hm(t);if(!jobProblem(x))return}
  x.start=base;
 }));
}
async function dayWindow(s,draft){
 const list=draftList(s,draft),rows=list.filter(x=>x.date===s&&x.status==='Zaplanowane');
 const orig=new Map(rows.map(x=>[x.id,x.start]));
 proposeHours(list,rows,draft?.id);
 rows.sort(byStart);
 const other={};
 for(const x of rows){
  await znajdzPunkt(x);
  other[x.id]=(await candsPewne(mj(x),+x.h||1,x.id,add(s,1),x.price,oknoKl(x),x.travPaid,x.ord,x.sob)).slice(0,3);
 }
 return new Promise(resolve=>{
  const o=modal(`<h3>🗓 ${lab(s)} – nowy układ dnia</h3><small>Godziny możesz poprawić. Nic się nie zapisze, dopóki nie klikniesz „Zatwierdź”.</small>`
  +rows.map((x,k)=>`<div class=card data-row=${k} style="background:#0b1220"><b>${esc(x.ord)} · ${esc(x.city)}</b> <small>${fh(+x.h||1)}</small>
<input type=time data-time value="${x.start}">
<small data-note></small><div data-warn style="color:var(--r);font-weight:700;font-size:13px"></div>
<select data-move><option value="">Zostaje w tym dniu</option>${other[x.id].map(c=>`<option value="${c.s}|${c.start}">Przenieś: ${lab(c.s)} o ${c.start}</option>`).join('')}<option value=wait>Przenieś: Do umówienia</option></select></div>`).join('')
  +`<p id=kback style="font-weight:800"></p><div class=row><button id=x>Anuluj</button><button class=p id=kok>✔ Zatwierdź</button></div>`);
  const els=[...o.querySelectorAll('[data-row]')];
  let finished=false;
  const done=(val,back)=>{if(finished)return;finished=true;if(back)o.close();else o.remove();setTimeout(()=>resolve(val),150)};
  o.querySelector('#x').onclick=()=>done(null,true);
  o._onPop=()=>done(null,false);
  const refresh=()=>{
   let warns=0,last=null;
   withJobs(list,()=>rows.forEach((x,k)=>{
    const el=els[k],here=x.date===s&&x.status==='Zaplanowane';
    const w=x.status!=='Zaplanowane'?'':(!x.start?'wpisz godzinę':jobProblem(x));if(w)warns++;
    el.querySelector('[data-warn]').textContent=w?'⚠️ '+w:'';
    const was=orig.get(x.id),changed=here&&x.start!==was;
    el.querySelector('[data-note]').innerHTML=!here?(x.status!=='Zaplanowane'?'➡️ wraca do „Do umówienia”':'➡️ przeniesione na '+lab(x.date)+' o '+x.start+', do potwierdzenia'):x.id===draft?.id&&!changed?'✏️ Twoja zmiana':changed?'było '+was+(isFix(x)?' · <b style="color:var(--y)">🔒 uzgodnij z klientem</b>':''):'bez zmian';
    if(here&&x.start&&uwagaKl(tm(x.start),+x.h||1,x.wt))el.querySelector('[data-note]').innerHTML+='<br><b style="color:var(--y)">⚠️ '+uwagaKl(tm(x.start),+x.h||1,x.wt)+'</b>';
    if(here&&x.start&&(!last||tm(x.start)+ +x.h>tm(last.start)+ +last.h))last=x;
   }));
   o.querySelector('#kback').textContent=last?(getShift(s)==='aft'?'🏭 Dojazd do pracy ('+wp()+') ok. ':'🏁 Powrót do domu ok. ')+hm(tm(last.start)+ +last.h+.25+bb(mj(last),s)):'';
   return warns;
  };
  els.forEach((el,k)=>{
   const x=rows[k],t=el.querySelector('[data-time]');
   t.oninput=t.onchange=()=>{x.start=t.value;refresh()};
   el.querySelector('[data-move]').onchange=e=>{
    const val=e.target.value;t.disabled=!!val;
    if(val==='wait'){x.status='Do umówienia'}
    else{x.status='Zaplanowane';if(val){const[d,h]=val.split('|');x.date=d;x.start=h}else{x.date=s;x.start=t.value}}
    refresh();
   };
  });
  o.querySelector('#kok').onclick=async()=>{
   const n=refresh();
   if(n&&!await askC('Zostały ostrzeżenia ('+n+').\nZapisać mimo to?','Tak, zapisz','Wróć'))return;
   done(Object.fromEntries(rows.map(x=>[x.id,{date:x.date,start:x.start,status:x.status}])),true);
  };
  refresh();
 });
}
function applyTo(j,p){
 if(p.status==='Do umówienia'){if(j.status!==p.status)bezGodzin(j);j.status=p.status;j.date='';j.start='';delete j.fix;delete j.dp;j.created=iso(new Date())}
 else{if(j.date&&j.date!==p.date){j.dp=true;j.fix=false} // na innym dniu klient musi potwierdzić od nowa
  j.date=p.date;j.start=p.start;j.status=p.status}
}
const applyPlan=plan=>S.jobs.forEach(j=>{if(plan[j.id])applyTo(j,plan[j.id])});
// Przed zapisem zlecenia z formularza. Zwraca false, gdy kliknięto Anuluj (nic się nie zmienia).
async function planForSave(n){
 if(!(n.date&&n.status==='Zaplanowane'&&n.start))return true;
 const draft={...n,id:n.id||'nowe'};
 if(!hasProblem(n.date,draft))return true;
 await ensureDayPairs(n.date);
 const plan=await dayWindow(n.date,draft);
 if(!plan)return false;
 const own=plan[draft.id];delete plan[draft.id];
 applyPlan(plan);if(own)applyTo(n,own);
 return true;
}
// Kolizja po zmianie etatu, blokadzie albo z przycisku „Przelicz dzień”
async function resolveDay(s){
 if(!dayProblems(s).length)return;
 await ensureDayPairs(s);
 if(!dayProblems(s).length)return render(); // na dokładnych czasach kolizji nie ma
 const plan=await dayWindow(s);
 if(plan){applyPlan(plan);save();render();toast('✔ Zapisano układ dnia')}
}