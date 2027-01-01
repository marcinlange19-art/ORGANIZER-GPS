// Mały kafelek zlecenia, panel z dużymi guzikami, „Cofnij”, kolory i wygląd, linijki „skąd → dokąd”
/* ===== WYGLĄD I KOLORY =====
   Osobno na każdym urządzeniu, poza danymi, kopią i Dyskiem (jak powiadomienia). */
const K_WYG='petla3-wyglad';
// Statusy zleceń: klucz, nazwa, kolor na początku. Ten sam kolor ma kafelek grupy, pasek przy zleceniu i kropka w Kalendarzu
const STANY=[['um','⏳ Do umówienia','#64748b'],['dp','☎ Do potwierdzenia','#ec4899'],['plan','📅 Potwierdzone','#38bdf8'],['appr','❓ Zrobione? Kliknij','#ef4444'],['fak','🧾 Wykonane, do faktury','#22c55e'],['done','✅ Zafakturowane','#15803d'],['cz','⏸ Czekamy','#f59e0b'],['bt','👤 Brak telefonu','#f97316'],['an','✖ Anulowane','#475569']];
const PALETA=[['#22c55e','zielony'],['#15803d','ciemny zielony'],['#38bdf8','błękitny'],['#1d4ed8','niebieski'],['#a855f7','fioletowy'],['#ec4899','różowy'],['#ef4444','czerwony'],['#f97316','pomarańczowy'],['#f59e0b','żółty'],['#64748b','szary'],['#475569','ciemny szary'],['#f1f5f9','biały']];
const WYG0={bil:'l'};
// Kolor pasków zarobków zależy od wyniku. Każdy pasek ma swoje trzy kolory, progi jak przy kwotach dni w Kalendarzu
const PASKI=[['d','Pasek dnia'],['t','Pasek tygodnia'],['m','Pasek miesiąca']],WYNIKI=[['s','Słabo, poniżej połowy','#ef4444'],['z','Trochę brakuje, od połowy','#f59e0b'],['p','Plan zrobiony','#22c55e']];
let WYG={};try{WYG=JSON.parse(localStorage.getItem(K_WYG))||{}}catch(_){}
const wyg=k=>WYG[k]||WYG0[k],kolSt=k=>(WYG.zl||{})[k]||STANY.find(x=>x[0]===k)[2];
const kolZar=(p,w)=>(WYG.zk||{})[p+w]||WYNIKI.find(x=>x[0]===w)[2];
// Jaśniejszy odcień tego samego koloru na prognozę. Bardzo jasny kolor (biały) ściemnia, żeby było widać różnicę
const jasniej=c=>{const x=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),na=x[0]+x[1]+x[2]>690?[100,116,139]:[255,255,255];return'#'+x.map((v,i)=>Math.round(v*.45+na[i]*.55).toString(16).padStart(2,'0')).join('')};
const zapiszWyg=()=>{try{localStorage.setItem(K_WYG,JSON.stringify(WYG))}catch(_){}render()};
const stan=j=>j.status[0]==='A'?'an':j.status==='Wykonane'?(doFakt(j)?'fak':'done'):j.status==='Do umówienia'?(czekamy(j)?'cz':'um'):doPotw(j)?'dp':j.date<iso(new Date())?'appr':'plan';
const kolZl=j=>kolSt(stan(j));

/* ===== „COFNIJ” =====
   Przed zmianą zapamietaj(), po zmianie cofka(). Cofa tylko zlecenia, których ta zmiana dotknęła. Pasek znika po 8 sekundach albo po następnym stuknięciu. */
const zapamietaj=()=>({j:new Map(S.jobs.map(x=>[x.id,JSON.stringify(x)])),o:JSON.stringify(S.ords)});
function cofka(m,tekst){
 const teraz=new Map(S.jobs.map(x=>[x.id,JSON.stringify(x)])),zm=[...new Set([...m.j.keys(),...teraz.keys()])].filter(i=>m.j.get(i)!==teraz.get(i)).map(i=>[i,m.j.get(i)]),ords=JSON.stringify(S.ords)!==m.o?m.o:'';
 if(!zm.length&&!ords)return;
 let e=$('#cofka');if(!e){e=document.createElement('div');e.id='cofka';document.body.appendChild(e)}
 e.innerHTML=`<span>${esc(tekst)}</span><button class=p data-a=cofnij>↩ Cofnij</button>`;
 e.className=PAN?'gora':'';e.style.display='flex';e._zm={zm,ords};
 clearTimeout(cofka.t);cofka.t=setTimeout(schowajCofke,8000);
}
function schowajCofke(){const e=$('#cofka');if(e){e.style.display='none';e._zm=null}}
AKCJE.cofnij=async()=>{
 const e=$('#cofka'),z=e&&e._zm;if(!z)return;
 z.zm.forEach(([i,bylo])=>{const k=S.jobs.findIndex(x=>x.id===i);
  if(!bylo){if(k>=0)S.jobs.splice(k,1)}else if(k>=0)S.jobs[k]=JSON.parse(bylo);else S.jobs.push(JSON.parse(bylo))});
 if(z.ords)S.ords=JSON.parse(z.ords);
 schowajCofke();save();render();toast('Cofnięte');
};
document.addEventListener('pointerdown',e=>{if(!(e.target.closest&&e.target.closest('#cofka')))schowajCofke()},true);

/* ===== „SKĄD → DOKĄD” =====
   Przejazdy jednego dnia: przed każdym zleceniem i na końcu powrót. Po „Wykonane” liczy od miejsca, gdzie naprawdę skończyłeś.
   Czasy to sama jazda, bez 10 min zapasu. */
const minJ=(a,b)=>Math.round(a===b?0:czas(a,b)??(a===dom()||a===baza()?cm(b):b===dom()||b===baza()?cm(a):cm(a)+cm(b)));
const koniecZl=j=>j.status==='Wykonane'&&j.end?tm(j.end):j.start?tm(j.start)+(+j.h||1):0;
// Wykonane w kolejności klikania. Bez zapisanego kliknięcia (starsze albo z „Edytuj” na innym urządzeniu) według godziny końca
const wykPoKolei=s=>jobsOf(s).filter(j=>j.status==='Wykonane').sort((a,b)=>(a.kl||0)-(b.kl||0)||koniecZl(a)-koniecZl(b));
const kolejDnia=s=>{const js=jobsOf(s),w=wykPoKolei(s);return[...w,...js.filter(j=>j.status==='Zaplanowane').sort(byStart)]};
function trasaDnia(s,lista){
 const l=lista||kolejDnia(s),sh=getShift(s),wynik={id:{},powrot:null};
 let skad=startLoc(s),wolny=sh==='morn'?etMornDep():sh==='sat_morn'?etSatDep():null;
 l.forEach(j=>{
  const tu=mj(j);let z=skad;
  const bl=j.start&&j.status!=='Wykonane'&&przezDom(s,wolny??0,tm(j.start));if(bl&&(wolny!==null||bl.city))z=mjB(bl); // blokada po drodze: ruszasz z domu albo z miejsca blokady
  wynik.id[j.id]={z,do:tu,min:minJ(z,tu),est:z!==tu&&!isRealPair(z,tu)};
  skad=tu;wolny=koniecZl(j)||wolny;
 });
 const po=l.length&&S.blocks.filter(b=>b.city&&b.s&&b.e&&s>=b.from&&s<=b.to&&tm(b.e)>(wolny??0)).sort((a,b)=>tm(b.e)-tm(a.e))[0];if(po)skad=mjB(po); // dzień kończy się na blokadzie poza domem
 if(l.length){const k=endLoc(s);wynik.powrot={z:skad,do:k,min:minJ(skad,k),est:skad!==k&&!isRealPair(skad,k)}}
 return wynik;
}
// Te same miasta: pokazuje ulice, inaczej nie wiadomo, o co chodzi
const nazwyTrasy=p=>miasto(p.z)!==miasto(p.do)?[miasto(p.z),miasto(p.do)]:[nazwaMiejsca(p.z),nazwaMiejsca(p.do)];
// Kilometry z Google, zaokrąglone. Bez dokładnego przejazdu z Google ich nie ma
const kmT=(a,b)=>{const p=a!==b&&pe(a,b);return p&&+p.km>0?' · '+Math.max(Math.round(+p.km),1)+' km':''};
const opisTrasy=p=>{if(p.z===p.do)return'na miejscu, bez jazdy';const[a,b]=nazwyTrasy(p);return`${esc(a)} → ${esc(b)} · ${fh(p.min/60)}${kmT(p.z,p.do)}${p.est?' (szacowany)':''}`};
const liniaTrasy=p=>p?`<div class=trasa>🚗 ${opisTrasy(p)}</div>`:'';

/* ===== KAFELEK ===== */
const cel=j=>j.lat&&j.lng?`${j.lat},${j.lng}`:encodeURIComponent(j.formatted||((j.addr?j.addr+', ':'')+j.city+', Polska'));
const urlNaw=j=>'https://www.google.com/maps/dir/?api=1&destination='+cel(j);
const telJ=j=>[j.phone,j.phone2].find(x=>/\d/.test(x||''))||'';
// Ważne uwagi, które muszą być widoczne bez otwierania panelu
function uwagiZl(j){
 const dzis=iso(new Date()),o=[],zywe=j.status!=='Wykonane'&&j.status[0]!=='A',cz=(t,k)=>o.push(`<b style="color:${k}">${t}</b>`);
 if(doPotw(j)){if(j.date<=dzis)cz('⚠️ Termin '+(j.date===dzis?'jest dziś':'już minął')+', a klient nie potwierdził','#ff7b7b');else if(zaIle(j.date)<=4)cz('☎ '+kiedyDp(j.date)+', zadzwoń do klienta',zaIle(j.date)===1?'#ff7b7b':'var(--y)')}
 if(zywe&&j.zd&&(poTerminie(j)||zaIle(j.zd)<=7))cz('⏰ Zrobić do '+lab(j.zd)+(poTerminie(j)?' (zaplanowane później)':j.zd<dzis?' (termin minął)':''),poTerminie(j)||j.zd<dzis?'#ff7b7b':'var(--y)');
 if(j.cz&&j.status==='Do umówienia')o.push(opisCz(j));
 if(j.status==='Do umówienia'&&!j.cz&&lezy(j)>=7)cz('⏱ leży '+ileDni(lezy(j)),lezy(j)>14?'#ff7b7b':'var(--y)');
 if(zywe&&j.sob)cz('📅 tylko soboty','var(--y)');
 if(short(j))cz('📦 brak w magazynie: '+esc(j.dev),'#ff7b7b');
 return o.map(x=>'<br>'+x).join('');
}
const kwotaZl=j=>cenaJ(j)||j.trav?[cenaJ(j)&&cenaJ(j)+' zł',j.trav&&(cenaJ(j)?'+ ':'')+'dojazd '+j.trav+' zł'].filter(Boolean).join(' '):'';
// bezDaty: w widoku jednego dnia data jest w nagłówku
function kaf(j,bezDaty,bezKol){
 const i=` data-i="${j.id}"`,tel=telJ(j),zam=j.status==='Wykonane';
 return`<div class=kafw>${ptaszek(j)}<div class=kaf style="border-left-color:${kolZl(j)}"><button class=tr data-a=otw${i}>${znakTest(j)}<b>${esc(j.ord)}</b>${j.nr?' · nr '+esc(j.nr):''} · <b>${esc(j.city)}</b>${j.note?' 💬':''}<br><small>${[j.date&&!bezDaty&&lab(j.date),j.start&&(j.fix===false||zam?'':'🔒 ')+j.start+'–'+hm(tm(j.start)+ +j.h),esc(j.what||''),kwotaZl(j)].filter(Boolean).join(' · ')}</small>${uwagiZl(j)}</button><span class=szyb>${szybkieZl(j)}</span>${zam?'':(tel?`<a class=ik href="tel:${esc(tel)}" aria-label="Zadzwoń: ${esc(j.city)}">📞</a>`:`<button class="ik bt" data-a=edit data-sek=kon${i} aria-label="Brak telefonu, dopisz: ${esc(j.city)}">📵</button>`)+`<a class=ik href="${urlNaw(j)}" target=_blank rel=noopener aria-label="Nawiguj: ${esc(j.city)}">🧭</a>`}</div>${bezKol?'':kolizja(j)}</div>`;
}
// Laptop ma miejsce na trzy najczęstsze guziki od razu na kafelku. Reszta jest w tym samym panelu co na telefonie
function szybkieZl(j){
 const i=j.id,ed=`<button data-a=edit data-i="${i}">✏ Edytuj</button>`;
 if(j.status==='Do umówienia'||j.status[0]==='A')return`<button class=p data-a=meet data-i="${i}">📞 Umów</button>`+ed;
 if(j.status==='Wykonane')return(doFakt(j)?wlg(0,'','🧾 Faktura wystawiona','fvj',i):wlg(1,'on-g','🧾 Faktura wystawiona','fvcof',i))+ed;
 return wlg(!doPotw(j),'on-g','✔ Potwierdzone','potw',i)+wlg(0,'','✔ Wykonane','done',i)+ed;
}
// Kolizja dwóch zleceń to jedno ostrzeżenie z nazwami i godzinami obu, każda inna (blokada, etat, godziny klienta) ma swój opis
const godzKol=j=>j.start+'–'+(j.status==='Wykonane'&&j.end?j.end:hm(tm(j.start)+ +j.h));
function kolizja(j,zKim){
 const p=j.status==='Zaplanowane'?jobProblem(j):'';if(!p)return'';
 const k=zKim||kolizjaZ(j,p),[a,b]=k?[j,k].sort(byStart):[],kto=x=>`${esc(x.ord)}, ${esc(x.city)} ${godzKol(x)}`;
 return`<div class=kolizja>⚠️ Kolizja: ${k?`${kto(a)}<br>i ${kto(b)}<br><small>${koniecZl(a)>tm(b.start)+1e-9?'godziny się nakładają':'za mało czasu między nimi'}</small>`:esc(p)}<div class=row><button data-a=konf data-i="${j.date}">Przelicz dzień</button></div></div>`;
}
// Lista kafelków. Ostrzeżenie o kolizji dwóch zleceń stoi raz, między nimi. Gdy drugiego nie ma na liście, pod tym jednym.
// przed: co ma stać nad zleceniem (przejazd). byly: pary już pokazane, wspólne dla kilku list na jednym ekranie
function kafle(l,bezDaty,przed,byly=new Set()){
 const nr=new Map(l.map((j,i)=>[j.id,i])),miedzy={};
 const html=l.map((j,i)=>{
  const p=jobProblem(j),k=p&&kolizjaZ(j,p);if(!k)return kaf(j,bezDaty);
  const para=[j.id,k.id].sort().join('|'),n=nr.get(k.id);
  if(byly.has(para))return kaf(j,bezDaty,true);
  byly.add(para);
  if(n===undefined)return kaf(j,bezDaty,true).replace(/<\/div>$/,()=>kolizja(j,k)+'</div>');
  const d=Math.max(i,n);miedzy[d]=(miedzy[d]||'')+kolizja(j,k);return kaf(j,bezDaty,true);
 });
 return l.map((j,i)=>(miedzy[i]||'')+(przed?przed(j):'')+html[i]).join('');
}
// „Musisz wyjechać o…”: tylko przy najbliższym zaplanowanym zleceniu dnia
function wyjazd(j){
 if(j.status!=='Zaplanowane'||!j.start||j.date<iso(new Date())||jobProblem(j))return'';
 const all=jobsOf(j.date),next=all.filter(x=>x.status==='Zaplanowane').sort(byStart)[0];
 if(!next||next.id!==j.id)return'';
 const done=wykPoKolei(j.date).pop();
 const sh=getShift(j.date),skad=done?mj(done):startLoc(j.date),tu=mj(j);
 const wolny=done?doneEnd(j.date):sh==='morn'?etMornDep():sh==='sat_morn'?etSatDep():null; // od kiedy możesz jechać do domu
 const bl=przezDom(j.date,wolny??0,tm(j.start)),zDomu=bl&&(wolny!==null||bl.city),from=zDomu?mjB(bl):skad;
 const mins=Math.round((done||zDomu?tv(from,tu):bt(tu,j.date))*60),buf=Math.round(TB*60),est=from!==tu&&!isRealPair(from,tu);
 const[a,b]=nazwyTrasy({z:from,do:tu});
 return`<div class=wyjazd>🚗 Musisz wyjechać o ${hm(Math.max(tm(j.start)-mins/60,0))}<br><span>${from===tu?'na miejscu, '+mins+' min zapasu':`${esc(a)} → ${esc(b)}${kmT(from,tu)} · dojazd ${mins-buf} min + ${buf} min zapasu`}${est?' (czas szacowany)':''}</span></div>`;
}

/* ===== GUZIKI ZLECENIA =====
   Wszystkie w panelu, tak samo na telefonie i na laptopie. Włączone (kolorowe) cofa się drugim kliknięciem. */
const wlg=(on,kl,t,a,i)=>`<button class="${on?kl:''}" aria-pressed=${!!on} data-a=${a} data-i="${i}">${t}</button>`;
function guziki(j){
 const i=j.id,g=(t,a,kl='')=>`<button${kl?` class="${kl}"`:''} data-a=${a} data-i="${i}">${t}</button>`;
 const tel=(n,o,k)=>n?`<a href="tel:${esc(n)}"><button class=p>☎ ${k}${esc(o||'Zadzwoń')}</button></a>`:'';
 const dzwon=j.status==='Wykonane'?'':tel(j.phone,j.person,'')+tel(j.phone2,j.person2,'2: ')||(j.phone||j.phone2?'':`<button data-a=edit data-sek=kon data-i="${i}" class=bt>Brak telefonu, dopisz</button>`);
 const naw=j.status==='Wykonane'?'':`<a href="${urlNaw(j)}" target=_blank rel=noopener><button>🧭 Nawiguj</button></a>`;
 const ed=g('✏ Edytuj','edit'),us=g('🗑 Usuń','jdel','us');
 if(j.status[0]==='A')return g('Umów','meet','p')+ed+us;
 if(j.status==='Do umówienia')return g('📞 Umów','meet','p')+wlg(czekamy(j),'on-y',czekamy(j)?'⏸ Czekamy do '+lab(j.cz.d):'⏸ Czekamy',czekamy(j)?'czkon':'czek',i)+(j.np&&j.np.d>=iso(new Date())?g('↩ Jednak pasuje','jednak'):'')+dzwon+naw+ed+us;
 if(j.status==='Wykonane')return`<button class=on-g disabled>✔ Potwierdzone</button>`+wlg(1,'on-g','✔ Wykonane','done',i)+(doFakt(j)?wlg(0,'','🧾 Faktura wystawiona','fvj',i):wlg(1,'on-g','🧾 Faktura wystawiona','fvcof',i))+ed+us;
 return dzwon+naw+wlg(!doPotw(j),'on-g','✔ Potwierdzone','potw',i)+wlg(0,'','✔ Wykonane','done',i)+g('⇄ Przesuń','meet')+ed+g('↩ Wypadło','drop')+(doPotw(j)?g('✖ Nie pasuje','niep','d'):'')+g('✖ Anulowane','canc')+us;
}

// Wszystko o zleceniu. To samo w panelu i tam, gdzie zlecenie jest pokazane w całości
function card(j){
 const dzis=iso(new Date()),dp=doPotw(j),isCanc=j.status[0]==='A';
 return`<div class="card${dp?' dop':''}" style="border-left:8px solid ${kolZl(j)}">${dp?'<span class=znak>☎ DO POTWIERDZENIA</span><br>':''}${znakTest(j)}<b>${esc(j.ord)}</b>${j.nr?' · nr '+esc(j.nr):''} · ${esc(j.city)}${j.date?` · <b>${fmtDatePl(j.date)}</b>`:''}${j.start?' · '+(j.fix===false?'':'🔒 ')+'<span class=m>'+j.start+'–'+hm(tm(j.start)+ +j.h)+'</span>':''}<br>${esc(j.what)} <small>(${fh(+j.h)}${cenaJ(j)?' · '+cenaJ(j)+' zł':''}${j.trav?' + dojazd '+j.trav+' zł':''})</small>${j.status==='Wykonane'?' ✔ <small style="font-weight:700;color:'+(doFakt(j)?'var(--y)">bez faktury':'var(--g)">faktura ✔'+(j.fv?' '+lab(j.fv):''))+'</small>':''}${isCanc?' ✖ <small>anulowane</small>':''}${uwagiZl(j)}${j.zd&&j.status!=='Wykonane'&&!isCanc&&!poTerminie(j)&&zaIle(j.zd)>7?`<br><small style="color:var(--y);font-weight:700">⏰ Zrobić do: ${fmtDatePl(j.zd)}</small>`:''}${dp&&czasySzacowane(j.date)?'<br><small>~ czasy dojazdu szacowane</small>':''}
${j.np&&j.status==='Do umówienia'?`<br><small>nie pasowało: ${lab(j.np.d)}, ${j.np.s}</small>`:''}
${kolizja(j)||wyjazd(j)}
${j.formatted||j.addr?'<br><small>📍 '+esc(j.formatted||(j.addr+', '+j.city))+'</small>':''}
${j.rn?'<br><small>🕐 klient chce rano, start przed 12:00</small>':''}${j.wf||j.wt?'<br><small>🕐 klient dostępny '+[j.wf&&'od '+j.wf,j.wt&&'do '+j.wt].filter(Boolean).join(' ')+'</small>':''}${j.status==='Zaplanowane'&&j.start&&uwagaKl(tm(j.start),+j.h||1,j.wt)?'<br><b style="color:var(--y)">⚠️ '+uwagaKl(tm(j.start),+j.h||1,j.wt)+'</b>':''}
${j.dev?'<br><small>📦 '+esc(j.dev)+' × '+(j.qty||1)+(short(j)?' ⚠ brak w magazynie':'')+'</small>':''}
${j.note?'<br><small>💬 '+esc(j.note)+'</small>':''}
${j.person||j.phone?`<br><small>👤 1: ${esc(j.person||'')}${j.person&&j.phone?' · ':''}${esc(j.phone||'')}</small>`:''}
${j.person2||j.phone2?`<br><small>👤 2: ${esc(j.person2||'')}${j.person2&&j.phone2?' · ':''}${esc(j.phone2||'')}</small>`:''}
<div class=siat>${guziki(j)}</div></div>`}

/* ===== PANEL ===== */
let PAN=null;
function odswiezPanel(){
 if(!PAN)return;const{o,id}=PAN,j=S.jobs.find(x=>x.id===id);
 if(o.isConnected===false){PAN=null;return}
 if(!j)return zamknijPanel();
 o.querySelector('#pan_t').innerHTML=card(j);
}
function zamknijPanel(){const p=PAN;PAN=null;if(p)p.o.close()}
AKCJE.otw=async({i})=>{
 zamknijPanel();if(!S.jobs.some(x=>x.id===i))return;
 const o=modal('<button id=x aria-label="Zamknij">✕ Zamknij</button><div id=pan_t></div>');o.classList.add('pan');
 PAN={o,id:i};o.onclick=e=>{if(e.target===o)zamknijPanel()};o.querySelector('#x').onclick=zamknijPanel;o._onPop=zamknijPanel;
 odswiezPanel();
};
// Te akcje otwierają swoje okno albo zabierają zlecenie z widoku, więc panel się zamyka
const ZAMYKA_PANEL=new Set(['edit','meet','drop','canc','niep','jdel','jednak','konf']);

/* ===== ZAROBKI NA STARCIE =====
   Trzy wyglądy do wyboru. Kwoty są tylko do patrzenia. Mocny odcień: zarobione (wykonane), jaśniejszy: prognoza (umówione).
   Kolor mówi, czy zarobione nadąża: dzień z planem dnia, tydzień i miesiąc z tym, ile powinno być do dziś według dni roboczych. */
function okresy(t){
 const m0=t.slice(0,8)+'01',m1=iso(new Date(+t.slice(0,4),+t.slice(5,7),0,12)),w0=mon(t),w1=add(w0,6);
 const planT=S.plan.t||Math.max(Math.round(S.plan.m*Math.max(wdc(w0,w1),1)/Math.max(wdc(m0,m1),1)/10)*10,10);
 const doDzis=(plan,a,b)=>plan*wdc(a,t)/Math.max(wdc(a,b),1);
 return[['Dziś',sumR(t,t),S.plan.d,'d',S.plan.d],['Tydzień',sumR(w0,w1),planT,'t',doDzis(planT,w0,w1)],['Miesiąc',sumR(m0,m1),S.plan.m,'m',doDzis(S.plan.m,m0,m1)]].map(([n,r,plan,p,ma])=>{const kol=kolZar(p,r.d<ma/2?'s':r.d<ma?'z':'p');const w=Math.min(r.d/plan,1)*100,v=Math.min((r.d+r.p)/plan,1)*100;return{n,plan,v:r.d+r.p,w,z:v-w,kol,jas:jasniej(kol)}});
}
function bilans(t,jak=wyg('bil')){
 const O=okresy(t),pas=x=>`<span class=pas><i style="width:${x.w}%;background:${x.kol}"></i><i style="width:${x.z}%;background:${x.jas}"></i></span>`;
 return jak==='k'?`<div class=bil_k>${O.map(x=>`<div><div class=kolo style="background:conic-gradient(${x.kol} 0 ${x.w}%,${x.jas} ${x.w}% ${x.w+x.z}%,#334155 ${x.w+x.z}% 100%)"><div><b>${zlote(x.v)}</b><small>z ${zlote(x.plan)} zł</small></div></div><b>${x.n}</b></div>`).join('')}</div>`
 :jak==='p'?`<div class=bil_p>${O.map(x=>`<div><span>${x.n}</span>${pas(x)}<span><b>${zlote(x.v)}</b> <small>z ${zlote(x.plan)} zł</small></span></div>`).join('')}</div>`
 :`<div class=bil_l>${O.map(x=>`<div><small>${x.n}</small><br><b>${zlote(x.v)} zł</b>${pas(x)}<small>z ${zlote(x.plan)}</small></div>`).join('')}</div>`;
}
const legenda=t=>{const m=okresy(t)[2];const o=(c,n)=>`<span style="white-space:nowrap"><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:${c};margin-right:5px"></i>${n}</span>`;return`<small style="display:flex;gap:16px;justify-content:center;margin:6px 0 10px">${o(m.kol,'mocny: zarobione')}${o(m.jas,'jaśniejszy: prognoza')}</small>`};
const bubbles=t=>`<div class="card zar">${bilans(t)}${legenda(t)}</div>`;

/* ===== PRZECIĄGANIE =====
   Uchwyt [data-u] w wierszu .prz, miejsca [data-dz]. Listy mogą być jedna w drugiej, liczą się tylko własne wiersze. po(id, dzien, przedKtorym) dostaje wynik. Przewija samo okno przy krawędzi. */
function przeciaganie(o,po,okno=o){
 let C=null;
 const rusz=()=>{
  C.duch.style.left=Math.max(8,Math.min(C.x-250,innerWidth-310))+'px';C.duch.style.top=C.y-28+'px';
  const D=[...o.querySelectorAll('[data-dz]')].filter(x=>{const w=x.parentElement.closest('[data-dz]');return!w||!o.contains(w)}),r=x=>x.getBoundingClientRect();if(!D.length)return;
  const s=D.find(x=>C.y>=r(x).top-6&&C.y<=r(x).bottom+6)||(C.y<r(D[0]).top?D[0]:D[D.length-1]);
  const K=[...s.querySelectorAll('.prz')].filter(k=>k.closest('[data-dz]')===s),przed=K.find(k=>C.y<r(k).top+r(k).height/2);
  if(przed)przed.before(C.linia);else if(K.length)K[K.length-1].after(C.linia);else s.append(C.linia);
 };
 const koniec=(e,ok)=>{
  if(!C||e.pointerId!==C.p)return;
  clearInterval(C.t);const s=C.linia.closest('[data-dz]'),id=C.id;let przed=null;
  if(s){let n=C.linia.nextElementSibling;while(n&&!(n.dataset&&n.dataset.prz&&n.dataset.prz!==id))n=n.nextElementSibling;przed=n?n.dataset.prz:null}
  C.duch.remove();C.linia.remove();C.k.classList.remove('ciag');C=null;
  if(ok&&s)po(id,s.dataset.dz,przed);
 };
 o.addEventListener('pointerdown',e=>{
  const u=e.target.closest('[data-u]');if(!u||C||e.defaultPrevented)return;e.preventDefault(); // zagnieżdżone listy: przeciąga ta najbliższa uchwytu
  try{u.setPointerCapture(e.pointerId)}catch(_){}
  const k=u.closest('.prz'),duch=document.createElement('div'),linia=document.createElement('div');
  duch.className='duch';duch.textContent=u.dataset.n||'';duch.style.width=Math.min(k.getBoundingClientRect().width,300)+'px';document.body.append(duch);
  linia.className='wstaw';k.classList.add('ciag');
  C={id:u.dataset.u,p:e.pointerId,k,duch,linia,x:e.clientX,y:e.clientY};rusz();
  C.t=setInterval(()=>{const v=C.y<100?-6:C.y>innerHeight-90?6:0;if(v){okno.scrollBy(0,v);rusz()}},16);
 });
 o.addEventListener('pointermove',e=>{if(C&&e.pointerId===C.p){C.x=e.clientX;C.y=e.clientY;rusz()}});
 o.addEventListener('pointerup',e=>koniec(e,true));o.addEventListener('pointercancel',e=>koniec(e,false));
}
const uchwyt=j=>`<button type=button class=uch data-u="${j.id}" data-n="${esc(j.city+' · '+j.ord)}" aria-label="Przesuń ${esc(j.city)}">≡</button>`;
// Wstawia id przed wskazany wiersz (null = na koniec)
const wstawId=(l,id,przed)=>{const n=l.filter(x=>x!==id),k=przed==null?-1:n.indexOf(przed);k<0?n.push(id):n.splice(k,0,id);return n};
