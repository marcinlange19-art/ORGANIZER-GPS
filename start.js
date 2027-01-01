// Zakładka Start: znajdź termin, dodaj i edytuj zlecenie
// Ile zł jest już w tym dniu i ile będzie razem z nowym zleceniem. Tylko informacja, kolejności propozycji nie zmienia
const kwotaDnia=(jest,nowa)=>{const p=x=>{const[b,f]=pcol(x);return`<span style="background:${b};color:${f};padding:1px 7px;border-radius:6px;font-weight:800;white-space:nowrap">${zlote(x)} zł</span>`};return`<small style="display:block;margin-top:5px;line-height:1.7">💰 W tym dniu: ${jest?p(jest):'0 zł'}${nowa?' · z tym zleceniem: '+p(jest+nowa):''}</small>`};
// Propozycje: jedna linijka na dzień, stuknięta rozwija szczegóły. um: dwa guziki zapisu, inaczej jeden z napisem lbl
const uwagaPod=c=>{const u=c.wt&&c.start?uwagaKl(tm(c.start),c.h,c.wt):'';return u?`<br><b style="color:var(--y)">⚠️ ${u}</b>`:''};
function propHtml(l,city,lbl,zd,nowa,um){
 return l.map(c=>{
  const[tag,kol]=c.sameCity?['★ już tam jesteś','var(--g)']:c.long?['⚡ na styk, powrót '+c.backHome,'var(--y)']:c.isSolo?(c.kier?[c.kier,'var(--a)']:['wolny dzień','var(--m)']):c.dzienKier&&c.dod!==null?(c.poDr?['po drodze, dokładasz '+c.dod+' min','var(--g)']:[(c.kier?c.kier+', ':'')+'dokładasz '+c.dod+' min','var(--a)']):c.isLoop?['po drodze','var(--g)']:['inny kierunek','var(--a)'];
  const sh=c.sh==='morn'?`☀️ po I zmianie (od ${S.etat?.mornDepart||'14:00'})`:c.sh==='aft'?`🌙 przed II zmianą (do ${S.etat?.targetArrival||'13:45'})`:'';
  return`<details class=pc data-d="${c.s}" data-h="${c.h||''}" data-wt="${c.wt||''}" style="border-left-color:${kol}"><summary><span><b>${lab(c.s)}</b> · <span data-g>${c.start}</span><small data-po>${uwagaPod(c)}</small></span><span class=pc_t style="color:${kol}">${tag}</span></summary><div>
   <small>${esc(c.why)}</small>${sh?`<br><small>${sh}</small>`:''}
   ${zd&&c.s>zd?'<br><small style="color:var(--r);font-weight:700">⚠️ po terminie „Zrobić do” ('+lab(zd)+')</small>':''}
   ${c.est?'<br><small>~ czasy z pamięci / szacowane</small>':''}
   <br><small>📋 ${c.dayInfo?esc(c.dayInfo):'dzień wolny'}</small>
   ${kwotaDnia(c.kw,nowa)}
   <label style="display:flex;align-items:center;gap:8px;margin-top:8px">Godzina rozpoczęcia<input type=time value="${c.start}" style="width:auto;margin:0;padding:8px"></label><div data-wcz></div>
   <div class=siat>${um?`<button class=p data-s="${c.s}" data-jak=dp>☎ Zapisz, zadzwonię</button><button class=on-g data-s="${c.s}" data-jak=um>🔒 Klient się zgodził</button>`:`<button class="p cal" data-s="${c.s}">${lbl}</button>`}</div>
  </div></details>`}).join('')}

/* ===== CZĘŚCI OKNA =====
   Zwijane części, w nagłówku zwiniętej widać, co w niej jest. W „Dodaj” i „Edytuj” otwarta jest najwyżej jedna naraz, na telefonie i laptopie tak samo. */
const sekF=(k,t,otw,tresc)=>`<details class=sek data-sek=${k}${otw?' open':''}><summary><b>${t}</b><small data-pod=${k}></small></summary><div>${tresc}</div></details>`;
// Rzadsze pola: zwinięte w środku części, ale na pasku widać, co jest wpisane
const rzad=(k,t,tresc)=>`<details class=rz><summary><b>${t}</b><small data-pod=${k}></small></summary><div>${tresc}</div></details>`;
const POPOL='14:00',poraZ=(f,t,r)=>r?'morn':!f&&!t?'all':f===POPOL&&!t?'aft':'';
const zRano=(n,r)=>{if(r)n.rn=true;else delete n.rn;return n};
// Wpisane zero przy płatnym dojeździe: tak ma być, więc przy fakturze nie świeci „brak kwoty”
const zZerem=(n,o)=>{const x=v(o,'trav').trim();if(n.travPaid&&x!==''&&+x===0)n.tz=true;else delete n.tz;return n};
const ostrzWcz=t=>t?`<b style="display:block;background:var(--y);color:#1c1100;border-radius:8px;padding:7px 9px;margin-top:6px;font-size:14px">⚠️ ${t}</b>`:'';

/* ===== SZUKANIE TERMINÓW =====
   Jedno dla „Znajdź termin”, „Przesuń”, „Umów”, „Dodaj” i „Edytuj”. Szuka od dziś albo od jutra, 5 tygodni.
   Gdy klient podał dzień dalej niż za 5 tygodni, szuka od tygodnia przed nim. */
const guzikiSzukaj=(a,b)=>`<div class=szuk><button type=button class=p id=${a}>🔍 Szukaj najlepszych terminów</button><button type=button id=${b}>Szukaj od jutra</button></div>`;
function odKiedy(jutro,want){
 const t=iso(new Date());let d=want&&want>add(t,34)?add(want,-7):jutro?add(t,1):t;
 return d!==t&&dt(d).getDay()===6?add(d,1):d; // same soboty proponuje tylko „Tylko soboty”
}
// Zwraca listę bez dnia klienta (o nim jest osobna odpowiedź), najbliższy wolny dzień i ewentualnie zajęty dzień stałego kierunku
async function szukajTerminow({m,h,id,jutro,want,pc,w2,tp,ord,sob}){
 const od=odKiedy(jutro,want),dajL=bez=>candsPewne(m,h,id,od,pc,w2,tp,ord,sob,bez),prz=async s=>{await ensureDayPairs(s,m);return doPrzesuniecia(s,m,h,id,pc,w2)};
 let pz=null;
 if(!sob&&want){if(kierDla(want,m))pz=await prz(want)}
 else if(!sob)for(let i=0;i<35;i++){const s=add(od,i);if(!kierDla(s,m)||!dzienOtwarty(s))continue;if(slot(s,m,h,id,pc,w2,true)||(pz=await prz(s)))break}
 const l=await dajL(!!pz);
 return{l:want?l.filter(c=>c.s!==want):l,pierwszy:l.pierwszy,od,pz:want?null:pz};
}
// Zlecenia blokują dzień: co przesunąć. Dwa guziki: przesuń albo zostaw
const przTresc=p=>`<b style="color:var(--y)">⚠️ Musiałbyś przesunąć: ${esc(opisPrz(p))}</b>`;
const przGuziki=p=>`<div class=siat><button type=button class=p data-prz_t="${p.start}" data-prz_s="${p.s}">⇄ Przesuń: ${esc([...new Set(p.co.map(j=>j.city))].join(', '))}</button><button type=button data-prz_z>Zostaw</button></div>`;
const przKarta=(p,m)=>{const k=kierDla(p.s,m);return`<div class=card data-przk style="border-left:6px solid var(--y);background:#0b1220"><b>${lab(p.s)}</b>${k?` · ${DNI[dt(p.s).getDay()].toLowerCase()}, kierunek ${esc(k.m)}`:''}<br>${przTresc(p)}<br><small>Nowe zlecenie od ${p.start}. Godziny poprawisz w następnym oknie.</small>${przGuziki(p)}</div>`};
const brakDo=(w,zd)=>zd&&(w.od<=zd||zd<iso(new Date()))&&(!w.pierwszy||w.pierwszy>zd)?`<div class=card style="border-left:6px solid var(--r);background:#0b1220"><b style="color:#ff7b7b">Brak wolnego terminu do ${lab(zd)}</b>${w.l.length?'<br><small>Późniejsze propozycje są niżej.</small>':''}</div>`:'';
// Duży guzik włącz/wyłącz. W środku jest zwykły ptaszek, więc reszta programu widzi go po staremu
const wlacznik=(id,on,t,opis='')=>`<label class=wlb><input id=${id} type=checkbox ${on?'checked':''}><span>${t}${opis?` <small>${opis}</small>`:''}</span></label>`;
// Guziki szybkiego wyboru wpisują wartość do pola o podanym id
const szybkie=(id,V)=>`<div class=wyb data-w=${id}>${V.map(([w,t])=>`<button type=button data-wv="${w}">${t}</button>`).join('')}</div>`;
const CZASY=[['0:30','30 min'],['1:00','1 h'],['1:30','1,5 h'],['2:00','2 h'],['3:00','3 h'],['4:00','4 h']],GODZ=['08:00','10:00','12:00','14:00'].map(x=>[x,x.replace(/^0/,'')]);
const DNISZ=()=>{const t=iso(new Date()),l=[[t,'dziś'],[add(t,1),'jutro']];for(let s=add(t,2);l.length<5;s=add(s,1))if(dt(s).getDay()%6&&!hol1(s))l.push([s,lab(s)]);return l};
const poleTrav=(j,on)=>wlacznik('trav_paid',on,'🚗 Klient płaci dojazd')+`<div id=trav_wrap style="${on?'':'display:none'}"><label>Dojazd płatny – kwota zł (może zostać puste)</label><input id=trav type=number inputmode=decimal step=.01 placeholder="np. 80" value="${j.trav||(j.tz?0:'')}"></div>`;
function ozywOkno(o,pods,jedna){
 const od=()=>{
  Object.entries(pods()).forEach(([k,t])=>{const e=o.querySelector('[data-pod='+k+']');if(e)e.textContent=t||'puste'});
  o.querySelectorAll('[data-w]').forEach(w=>{const p=o.querySelector('#'+w.dataset.w).value,h=w.dataset.w==='h'?ph(p):0;w.querySelectorAll('[data-wv]').forEach(b=>{const on=h?ph(b.dataset.wv)===h:b.dataset.wv===p;b.classList.toggle('p',on);b.setAttribute&&b.setAttribute('aria-pressed',on)})});
 };
 o.querySelectorAll('[data-w]').forEach(w=>w.querySelectorAll('[data-wv]').forEach(b=>b.onclick=()=>{const p=o.querySelector('#'+w.dataset.w);p.value=b.dataset.wv;['input','change'].forEach(z=>p.dispatchEvent(new Event(z,{bubbles:true})));od()}));
 ['input','change','click'].forEach(z=>o.addEventListener(z,()=>setTimeout(od,0)));
 if(jedna)o.addEventListener('toggle',e=>{const d=e.target;if(!d.matches||!d.matches('.sek')||!d.open)return;o.querySelectorAll('.sek').forEach(x=>{if(x!==d)x.open=false});const r=d.getBoundingClientRect();if(r.top<0)d.scrollIntoView()},true);
 o.querySelectorAll('[data-dal]').forEach(b=>b.onclick=()=>{const d=o.querySelector('[data-sek='+b.dataset.dal+']');d.open=true;if(d.scrollIntoView)d.scrollIntoView({block:'nearest'})});
 od();return od;
}
const dalej=(k,t)=>`<button type=button class=dalej data-dal=${k}>Dalej: ${t} ›</button>`;

// czy zlecenie zajmuje miejsce w dniu (anulowane i nieumówione nie zajmują)
const wGrafiku=j=>!!j.date&&(j.status==='Zaplanowane'||j.status==='Wykonane');
const koniecOd=h=>hm(Math.min(Math.max(h,0),23+59/60));

// podpowiedź, ile nieumówionych zleceń czeka w tym samym kierunku
const czekaObok=(city,ex)=>{const n=S.jobs.filter(x=>x.status==='Do umówienia'&&!czekamy(x)&&x.id!==ex&&(x.city===miasto(city)||loopR([mj(x)],city,'')<=.6)).length;return n?'<p>💡 W „Do umówienia” czeka jeszcze '+n+' zleceń w tym kierunku – warto umówić razem.</p>':''};

// Dyktowanie do pola. Słucha jednej wypowiedzi i dopisuje ją na końcu. Rozpoznaje przeglądarka (Google), więc potrzebny jest zasięg
const MIK=window.SpeechRecognition||window.webkitSpeechRecognition;
let NAGR=null;
const mikr=id=>MIK?`<button type=button data-a=mikr data-i=${id} style="padding:6px 12px;font-size:13px;margin:0 0 3px">🎤 Mów</button>`:'';
AKCJE.mikr=async({b,i})=>{
 if(NAGR){const ten=NAGR.b===b;NAGR.r.stop();if(ten)return}
 const pole=b.closest('.ov').querySelector('#'+i),r=new MIK(),ja={r,b};NAGR=ja;
 r.lang='pl-PL';r.continuous=false;r.interimResults=false;
 const koniec=()=>{b.textContent='🎤 Mów';b.style.background='';if(NAGR===ja)NAGR=null};
 r.onresult=e=>{const t=[...e.results].filter(x=>x.isFinal!==false).map(x=>x[0].transcript.trim()).join(' ').trim();if(!t)return;
  const p=pole.value.trimEnd();pole.value=p?p+' '+t:t[0].toUpperCase()+t.slice(1);pole.dispatchEvent(new Event('input',{bubbles:true}))};
 r.onerror=e=>{const k=e.error;if(k!=='aborted')toast(k==='not-allowed'||k==='service-not-allowed'?'Zezwól tej stronie na mikrofon w ustawieniach przeglądarki':k==='network'?'Dyktowanie wymaga zasięgu':k==='no-speech'?'Nic nie usłyszałem, spróbuj jeszcze raz':'Dyktowanie nie działa ('+k+')')};
 r.onend=koniec;
 b.textContent='⏹ Słucham…';b.style.background='var(--r)';
 try{r.start()}catch(_){koniec();toast('Dyktowanie nie ruszyło, spróbuj jeszcze raz')}
};

// Poprawiona godzina od razu widoczna w zwiniętej linijce
const uwagaOdw=t=>t?`<br><b style="color:var(--y)">💡 ${esc(t)}</b>`:'';
const ozywProp=(r,m,ex,pc,w2)=>r.querySelectorAll('.pc').forEach(k=>{const g=k.querySelector('input'),t=k.querySelector('[data-g]'),w=k.querySelector('[data-wcz]'),od=()=>{k.querySelector('[data-po]').innerHTML=uwagaPod({start:g.value,h:+k.dataset.h,wt:k.dataset.wt})+uwagaOdw(g.value?lepiejOdwrotnie(k.dataset.d,m,+k.dataset.h||1,ex,pc,w2,tm(g.value)):'');w.innerHTML=ostrzWcz(g.value?wczesnyWyjazd(k.dataset.d,m,tm(g.value),ex):'')};od();g.oninput=()=>{t.textContent=g.value||'?';od()}});
function jobForm(j,ktora){j=j||{};
 let curGeo={city:normCity(j.city||''),addr:j.addr||'',postal:j.postal||'',lat:j.lat??null,lng:j.lng??null,formatted:j.formatted||''};
 const initWhere=j.formatted||(j.city?(j.city+(j.addr?', '+j.addr:'')):'');
 let rn=!!j.rn; // „Rano”
 const isTravPaid=j.id?j.trav>0||j.travPaid:placiDojazd(j.ord); // nowe: zaznaczone, chyba że ta firma nie płaci
 const dpNa=!j.id||j.status==='Do umówienia'||doPotw(j); // nowe i nieumówione: od razu „Do potwierdzenia”
 // „Dodaj” zaczyna od firmy i miejsca. „Edytuj” otwiera się zwinięte, a na górze ma to, co zmienia się najczęściej
 const otw=k=>(ktora||(j.id?'':'kto'))===k,dal=(k,t)=>j.id?'':dalej(k,t);
 const CZ={
kto:sekF('kto','Kto i gdzie',otw('kto'),`${ordIn(j)}
<label for=nr>Nr zlecenia (nieobowiązkowe)</label><input id=nr type=search autocomplete=off value="${esc(j.nr)}">
<label>Gdzie (miejscowość lub pełny adres)</label>
<input id=where type=search autocomplete=off placeholder="np. Świecie lub Świecie, Przykładowa 12" value="${esc(initWhere)}">
<div id=geostat></div>${dal('co','co i za ile')}`),
co:sekF('co','Co i za ile',otw('co'),`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><label for=what>Co do zrobienia</label>${mikr('what')}</div><textarea id=what class=rosnie rows=1>${esc(j.what)}</textarea>
<label>Kwota netto za całe zlecenie (zł)</label><input id=price type=number inputmode=decimal step=.01 placeholder="np. 450" value="${j.price||''}">${zKafelkow(j)}
${poleTrav(j,isTravPaid)}
<label>Czas pracy w godzinach (np. 1,5) albo w minutach (np. 90)</label>${szybkie('h',CZASY)}<input id=h type=search inputmode=decimal value="${fhi(j.h||1)}">
${rzad('mag','Cennik i magazyn',`<label for=usl>Usługa z cennika</label><select id=usl></select><div id=usl_info></div>
<label for=dsel>Urządzenie z magazynu</label><select id=dsel></select><input id=dev type=search placeholder="Wpisz nazwę urządzenia" value="${esc(j.dev)}" style="display:none">
<label>Liczba urządzeń do zdjęcia z magazynu (szt.)</label><input id=qty type=number inputmode=numeric value="${j.qty||1}">`)}${dal('kiedy','kiedy')}`),
kiedy:sekF('kiedy','Kiedy',otw('kiedy'),`<label>Termin (puste = do umówienia)</label>${szybkie('date',[['','bez terminu'],...DNISZ()])}<input id=date type=date value="${j.date||''}">
<label>Godzina rozpoczęcia (puste = podpowiem)</label>${szybkie('start',GODZ)}<input id=start type=time value="${j.start||''}">
${j.id?`<div id=end_wrap style="${j.status==='Wykonane'?'':'display:none'}"><label>Godzina zakończenia</label><input id=end type=time value="${j.end||''}"></div>`:''}
<div class=siat id=dp_wrap style="${j.status==='Wykonane'?'display:none':''}">${wlacznik('dp',dpNa,'☎ Do potwierdzenia','jeszcze zadzwonię')}${wlacznik('fix',j.start&&j.fix!==false&&!dpNa,'🔒 Godzina umówiona','nie ruszać')}</div>
<label>Pora klienta</label><div class="wyb pora" id=pora><button type=button data-pora=all>📅 Cały dzień</button><button type=button data-pora=morn>☀️ Rano</button><button type=button data-pora=aft>🌙 Po południu</button></div>
<div id=mk></div>
${guzikiSzukaj('sug','sug_j')}
<div id=sres></div>
${rzad('rz','Rzadziej używane',`<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label>Klient dostępny od</label><input id=wf type=time value="${j.wf||''}"></div><div><label>Klient dostępny do</label><input id=wt type=time value="${j.wt||''}"></div></div>
<label>Zrobić do (nieobowiązkowe, termin od zleceniodawcy)</label><input id=zd type=date value="${j.zd||''}">
${wlacznik('sob',j.sob,'📅 Tylko soboty','podpowiadaj same soboty')}
${j.id?`<label>Status</label><select id=st>${opcjeSt(doPotw(j)?DP:j.status)}</select>`:''}`)}${dal('kon','kontakt i notatka')}`),
kon:sekF('kon','Kontakt i notatka',otw('kon'),`<label>Telefon 1</label><input id=phone type=search inputmode=tel value="${esc(j.phone)}">
<label>Osoba kontaktowa 1 (np. zlecający / szef)</label><input id=person type=search value="${esc(j.person)}">
<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><label for=note>Notatka</label>${mikr('note')}</div><textarea id=note rows=2>${esc(j.note)}</textarea>
${rzad('kon2','Drugi kontakt',`<label>Osoba kontaktowa 2 (np. kierowca / montaż na miejscu)</label><input id=person2 type=search value="${esc(j.person2)}">
<label>Telefon 2</label><input id=phone2 type=search inputmode=tel value="${esc(j.phone2)}">`)}`)};
 const o=modal(`<h3>${j.id?'Edytuj zlecenie':'Dodaj zlecenie'}</h3>
${(j.id?['kiedy','co','kon','kto']:['kto','co','kiedy','kon']).map(k=>CZ[k]).join('\n')}
<div class=dolny><button id=x>Anuluj</button>${j.id?'<button class=d id=del>Usuń</button>':'<button id=ok2>Zapisz i następne</button>'}<button class=p id=ok>Zapisz</button></div>`);
 const uSel=o.querySelector('#usl'),rzadkie=()=>[godzKl({wf:v(o,'wf'),wt:v(o,'wt'),rn}),v(o,'zd')&&'zrobić do '+lab(v(o,'zd')),o.querySelector('#sob').checked&&'tylko soboty'].filter(Boolean).join(' · ');
 const odsw=ozywOkno(o,()=>({
  kto:[v(o,'ord'),v(o,'nr')&&'nr '+v(o,'nr'),v(o,'where')].filter(Boolean).join(' · '),
  co:[v(o,'what'),+v(o,'price')&&v(o,'price')+' zł',o.querySelector('#trav_paid').checked&&(+v(o,'trav')?'dojazd '+v(o,'trav')+' zł':'dojazd'),ph(v(o,'h'))&&fh(ph(v(o,'h')))].filter(Boolean).join(' · '),
  mag:[uSel.value,v(o,'dev')].filter(Boolean).join(' · '),
  kiedy:[v(o,'date')?lab(v(o,'date')):'bez terminu',v(o,'date')&&v(o,'start'),v(o,'date')&&o.querySelector('#dp').checked&&'do potwierdzenia',rzadkie()].filter(Boolean).join(' · '),
  rz:rzadkie(),
  kon:[v(o,'phone')||'brak telefonu',v(o,'person'),v(o,'note')].filter(Boolean).join(' · '),
  kon2:[v(o,'person2'),v(o,'phone2')].filter(Boolean).join(' · ')}),true);
 // „Pora klienta”: szybki wybór wpisuje te same godziny, co pola „Klient dostępny od / do”
 const poraB=[...o.querySelectorAll('[data-pora]')],poraOd=()=>poraB.forEach(b=>{const on=b.dataset.pora===poraZ(v(o,'wf'),v(o,'wt'),rn);b.classList.toggle('p',on);b.setAttribute&&b.setAttribute('aria-pressed',on)});
 poraB.forEach(b=>b.onclick=()=>{const p=b.dataset.pora;o.querySelector('#wf').value=p==='aft'?POPOL:'';o.querySelector('#wt').value='';rn=p==='morn';poraOd();mark();odsw()});
 ['wf','wt'].forEach(id=>['input','change'].forEach(z=>o.querySelector('#'+id).addEventListener(z,()=>{rn=false;poraOd();if(z==='change')mark()})));poraOd();
 const pokazSek=k=>{const d=o.querySelector('[data-sek='+k+']');if(d)d.open=true};

 // Listy w „Cennik i magazyn”: usługi z cennika i urządzenia z magazynu wybranego kontrahenta
 const dSel=o.querySelector('#dsel'),dInp=o.querySelector('#dev'),uInfo=o.querySelector('#usl_info');
 let wpisane=false,listyDla=null; // wpisane: nazwa urządzenia wpisana z ręki
 const opcja=(w,n,s)=>`<option value="${esc(w)}"${s?' selected':''}>${esc(n)}</option>`;
 const listy=()=>{
  const ord=v(o,'ord'),pierwszy=listyDla===null;if(ord===listyDla)return;listyDla=ord;
  const od=S.ords.find(x=>x.n===ord)||{},us=(od.prices||[]).map(p=>p.n),st=od.stock||{};
  const u=pierwszy?j.usl||'':us.includes(uSel.value)?uSel.value:'';
  uSel.innerHTML=opcja('',us.length?'– bez usługi –':'– brak usług w cenniku –',!u)+us.map(n=>{const c=pr(ord,n);return opcja(n,n+(c.p?' · '+c.p+' zł':'')+(c.h?' · '+fhi(c.h):''),n===u)}).join('')+(u&&!us.includes(u)?opcja(u,u,true):'');
  uSel.value=u;uInfo.innerHTML='';
  if(!pierwszy&&!wpisane&&!(dInp.value in st))dInp.value='';
  const d=dInp.value.trim();
  dSel.innerHTML=opcja('','– bez urządzenia –',!d)+Object.entries(st).map(([k,n])=>opcja(k,k+' (na stanie: '+n+')',k===d)).join('')+(d&&!(d in st)?opcja(d,d,true):'')+opcja('__inne','＋ Inne, wpiszę nazwę…');
  dSel.value=d;dInp.style.display='none';
 };
 dSel.onchange=()=>{wpisane=dSel.value==='__inne';dInp.style.display=wpisane?'block':'none';dInp.value=wpisane?'':dSel.value;if(wpisane)dInp.focus()};
 // Usługa wstawia kwotę i czas tylko przy pustej kwocie. Wpisanej z ręki sama nie rusza
 const wstawUsl=c=>{if(c.p)o.querySelector('#price').value=c.p;if(c.h)o.querySelector('#h').value=fhi(c.h);uInfo.innerHTML='';syncEnd();mark()};
 uSel.onchange=()=>{
  uInfo.innerHTML='';const c=uSel.value&&pr(v(o,'ord'),uSel.value);if(!c||!c.p&&!c.h)return;
  if(!+v(o,'price'))return wstawUsl(c);
  if((!c.p||+v(o,'price')===c.p)&&(!c.h||ph(v(o,'h'))===c.h))return;
  uInfo.innerHTML=`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 10px"><small>Z cennika: <b>${[c.p&&c.p+' zł',c.h&&'czas '+fhi(c.h)].filter(Boolean).join(', ')}</b>. Twoja kwota zostaje.</small><button type=button id=usl_w>Wstaw</button></div>`;
  o.querySelector('#usl_w').onclick=()=>wstawUsl(c);
 };
 listy();odsw();

 // propozycje są ważne tylko dla danych, z których je policzono (tak samo jak w „Znajdź termin”)
 const sob=()=>o.querySelector('#sob').checked;
 let szukNr=0,kluczListy='';
 const klucz=()=>JSON.stringify([v(o,'ord'),v(o,'where'),curGeo.city,curGeo.lat,ph(v(o,'h')),+v(o,'price')||0,o.querySelector('#trav_paid').checked&&+v(o,'trav')||0,o.querySelector('#trav_paid').checked,v(o,'wf'),v(o,'wt'),rn,v(o,'date'),v(o,'zd'),sob()]),okno=()=>({f:v(o,'wf'),t:v(o,'wt'),r:rn});
 const sprawdzListe=()=>{if(!kluczListy||kluczListy===klucz())return true;kluczListy='';szukNr++;o.querySelector('#sres').innerHTML='<p>Zmieniłeś dane, szukaj jeszcze raz.</p>';return false};
 ['where','h','price','trav','date','zd','wf','wt'].forEach(id=>o.querySelector('#'+id).addEventListener('input',sprawdzListe));
 ['wf','wt','trav_paid','sob'].forEach(id=>o.querySelector('#'+id).addEventListener('change',sprawdzListe));

 const pokazTrav=()=>{o.querySelector('#trav_wrap').style.display=o.querySelector('#trav_paid').checked?'':'none'};
 o.querySelector('#trav_paid').addEventListener('change',pokazTrav);
 bindOrd(o,()=>{listy();if(!j.id)o.querySelector('#trav_paid').checked=placiDojazd(ordName(v(o,'ord')));pokazTrav();mark();odsw()});

 attachGeoBox(o.querySelector('#where'),o.querySelector('#geostat'),geo=>{curGeo=geo;curGeo.city=normCity(curGeo.city);mark();pewne()},initWhere,()=>{
  curGeo={city:'',addr:'',postal:'',lat:null,lng:null,formatted:''};
  mark();
 });

 kodZInnego(o.querySelector('#where'),j);
 const adres=()=>zPola(o.querySelector('#where'),curGeo),getP=()=>mj(adres());
 // dociąga z Google punkt adresu i dokładne czasy na wybrany dzień
 const pewne=async()=>{const d=v(o,'date'),x=adres();if(!d||!x.city)return;await znajdzPunkt(x);await ensureDayPairs(d,mj(x));mark()};
 const mark=()=>{sprawdzListe();const d=v(o,'date'),c=getP(),h=ph(v(o,'h'))||1,pc=+v(o,'price')||0,m=o.querySelector('#mk');if(!d||!c){m.innerHTML='';return}
 const cf=conflict(d,c,h,j.id,pc,v(o,'start'),okno());
 if(cf){
  const pz=doPrzesuniecia(d,c,h,j.id,pc,okno());
  m.innerHTML='<b style="color:var(--r)">● nie pasuje: '+esc(cf)+'</b>'+(pz?'<br>'+przTresc(pz)+(v(o,'start')?'':przGuziki(pz)):'');
  if(pz&&!v(o,'start')){m.querySelector('[data-prz_s]').onclick=()=>wezPrz(pz);m.querySelector('[data-prz_z]').onclick=()=>{o.querySelector('#date').value='';o.querySelector('#date').dispatchEvent(new Event('change',{bubbles:true}));odsw()}}
  return}
 const sl=slot(d,c,h,j.id,pc,okno(),true),tp=o.querySelector('#trav_paid')?o.querySelector('#trav_paid').checked:(j.trav>0||j.travPaid),l=cands(c,h,j.id,'',pc,okno(),tp,v(o,'ord')),mi=l.find(x=>x.s===d);
    // przy wpisanej godzinie powrót liczymy od niej
   const own=v(o,'start'),sh=getShift(d),std=sh==='morn'?etMornDep()+4.5:sh==='sat_morn'?etSatDep()+4.5:sh==='aft'?etAftArr():dt(d).getDay()===6?14:16;
   const dl=own?tm(own)+h+.25+bb(c,d)>std+1e-9:!!(sl&&sl.long),back=own?powrotDnia(d,j.id,c,tm(own)+h+.25):(sl?sl.backHome:0);
   if(v(o,'zd')&&d>v(o,'zd')){m.innerHTML='<b style="color:var(--r)">● po terminie „Zrobić do” ('+lab(v(o,'zd'))+')</b>'}
   else if(dl){m.innerHTML='<b style="color:var(--y)">● dłuższy dzień (powrót ok. '+hm(back)+')</b>'}
 else if(mi&&mi.sameCity){m.innerHTML='<b style="color:var(--g)">● super termin (to samo miasto)</b>'}
 else if(mi&&mi.isLoop){m.innerHTML='<b style="color:var(--g)">● korzystna pętla</b>'}
 else{m.innerHTML='<b style="color:var(--a)">● termin wolny</b>'}
 const g=own||(sl?hm(sl.start):'');if(g)m.innerHTML+=uwagaOdw(lepiejOdwrotnie(d,c,h,j.id,pc,okno(),tm(g)))+ostrzWcz(uwagaKl(tm(g),h,okno().t))+ostrzWcz(wczesnyWyjazd(d,c,tm(g),j.id))};
 ['date','zd','start','where','h','price'].forEach(id=>o.querySelector('#'+id).addEventListener('change',mark));mark();
 ['date','where'].forEach(id=>o.querySelector('#'+id).addEventListener('change',pewne));
 // „Przesuń” przy zajętym dniu: wpisuje dzień i godzinę, a nowy układ dnia otwiera się przy zapisie
 const wezPrz=p=>{kluczListy='';o.querySelector('#date').value=p.s;o.querySelector('#start').value=p.start;poDacie();dpPokaz();syncEnd();mark();odsw();o.querySelector('#sres').innerHTML='<small>Kliknij „Zapisz”. Otworzy się nowy układ dnia, tam poprawisz godziny.</small>'};
 // Godzina wpisana z ręki to godzina umówiona. Podpowiedziana przez program: ptaszek zostaje pusty
 const ptaszekF=o.querySelector('#fix');
 // Przy „Do potwierdzenia” wpisana godzina niczego nie potwierdza: robi to dopiero klient
 const dpF=o.querySelector('#dp'),stF=o.querySelector('#st');
 o.querySelector('#start').addEventListener('input',()=>{if(!dpF.checked)ptaszekF.checked=!!v(o,'start')});
 // oba ptaszki i status mówią zawsze to samo
 const dpNaSt=()=>{if(stF)stF.value=dpF.checked?DP:stF.value===DP?'Zaplanowane':stF.value};
 dpF.addEventListener('change',()=>{if(dpF.checked)ptaszekF.checked=false;dpNaSt();syncEnd()});
 ptaszekF.addEventListener('change',()=>{if(ptaszekF.checked&&dpF.checked){dpF.checked=false;dpNaSt()}});
 if(stF)stF.addEventListener('change',()=>{dpF.checked=stF.value===DP;if(dpF.checked)ptaszekF.checked=false;o.querySelector('#dp_wrap').style.display=stF.value==='Wykonane'?'none':''});
 // Inny dzień umówionego zlecenia: klient musi potwierdzić od nowa. Powrót do dawnej daty przywraca ptaszki
 const fix0=ptaszekF.checked,st0=stF?stF.value:'';let inny=false;
 const poDacie=()=>{
  if(!j.id||!j.date||doPotw(j)||!['Zaplanowane','Anulowane przez zleceniodawcę'].includes(j.status)||stF.value==='Wykonane')return;
  const d=v(o,'date');
  if(d&&d!==j.date){if(!inny){inny=true;dpF.checked=true;ptaszekF.checked=false;stF.value=DP}}
  else if(d&&inny){inny=false;dpF.checked=false;ptaszekF.checked=fix0;stF.value=st0}
 };
 o.querySelector('#date').addEventListener('change',poDacie);
 // Bez dnia nie ma czego potwierdzać: guzik „Do potwierdzenia” pokazuje się z wybranym dniem, od razu zaznaczony
 let bylDzien=!!j.date;
 const dpPokaz=()=>{const d=!!v(o,'date');dpF.closest('label').style.display=d?'':'none';if(d&&!bylDzien&&!ptaszekF.checked&&!(stF&&stF.value==='Wykonane')){dpF.checked=true;if(stF&&stF.value==='Zaplanowane')stF.value=DP}bylDzien=d};
 ['input','change'].forEach(z=>o.querySelector('#date').addEventListener(z,dpPokaz));dpPokaz();
 // wykonane: po zmianie startu lub czasu pracy koniec przesuwa się sam
 let byl={start:j.start||'',h:+j.h||1};
 const syncEnd=()=>{
  const e=o.querySelector('#end'),st=o.querySelector('#st');if(!e||!st)return;
  const wyk=st.value==='Wykonane',start=v(o,'start'),h=ph(v(o,'h'))||byl.h;
  o.querySelector('#end_wrap').style.display=wyk?'':'none';
  if(wyk&&start){
   if(!e.value){if(j.status!=='Wykonane'||start!==byl.start||h!==byl.h)e.value=koniecOd(tm(start)+h)}
   else if(h!==byl.h||!byl.start)e.value=koniecOd(tm(start)+h);
   else if(start!==byl.start)e.value=koniecOd(tm(e.value)+tm(start)-tm(byl.start));
  }
  byl={start,h};
 };
 ['start','h','st'].forEach(id=>o.querySelector('#'+id)?.addEventListener('change',syncEnd));
 
 const szukaj=async jutro=>{
  const x=adres(),workH=ph(v(o,'h')),pc=+v(o,'price')||0,tp=o.querySelector('#trav_paid').checked,ord=v(o,'ord');
  if(!x.city)return toast('Wpisz miejscowość lub adres');
  if(!workH)return toast('Wpisz poprawny czas pracy (np. 1:30, 45 min, 1.5)');
  const r=o.querySelector('#sres');r.innerHTML='<small>Liczenie propozycji…</small>';
  const moje=++szukNr;kluczListy=klucz();
  await znajdzPunkt(x);
  const c=mj(x),w=await szukajTerminow({m:c,h:workH,id:j.id,jutro,want:v(o,'date'),pc,w2:okno(),tp,ord,sob:sob()}),l=w.l;
  if(!sprawdzListe()||moje!==szukNr)return;
  r.innerHTML=(w.pz?przKarta(w.pz,c):'')+brakDo(w,v(o,'zd'))+czekaObok(c,j.id)+(l.length?propHtml(l,c,'Wybierz',v(o,'zd'),pc+(tp?+v(o,'trav')||0:0)):'<p>Brak wolnych '+(sob()?'sobót':'terminów')+' w najbliższych 5 tygodniach.</p>');
  r.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{if(!sprawdzListe())return;kluczListy='';const g=b.closest('.pc').querySelector('input').value,ta=j.start&&j.fix!==false&&j.date===b.dataset.s&&j.start===g;o.querySelector('#date').value=b.dataset.s;o.querySelector('#start').value=g;poDacie();dpPokaz();if(!dpF.checked)ptaszekF.checked=!!g&&(ta||g!==l.find(x=>x.s===b.dataset.s).start);r.innerHTML='';syncEnd();mark();odsw()});ozywProp(r,c,j.id,pc,okno());
  if(w.pz){r.querySelector('[data-prz_s]').onclick=()=>{if(sprawdzListe())wezPrz(w.pz)};r.querySelector('[data-prz_z]').onclick=()=>r.querySelector('[data-przk]').remove()}};
 o.querySelector('#sug').onclick=()=>szukaj(false);o.querySelector('#sug_j').onclick=()=>szukaj(true);
 if(j.id)o.querySelector('#del').onclick=async()=>{if(await askC('Usunąć to zlecenie na stałe?\n\n'+opisZl(j),'Tak, usuń')){const oldD=j.date;stk(j,{});S.jobs=S.jobs.filter(x=>x.id!==j.id);save();o.close();render();if(wGrafiku(j))await checkDayRecalc(oldD)}};
 
 let savingNow=false;
 const sv=async(again)=>{
  if(savingNow)return;savingNow=true;
  const okBtn=o.querySelector('#ok'),ok2Btn=o.querySelector('#ok2');
  if(okBtn)okBtn.disabled=true;if(ok2Btn)ok2Btn.disabled=false;
  const unlock=()=>{savingNow=false;if(okBtn)okBtn.disabled=false;if(ok2Btn)ok2Btn.disabled=false};

  const gdzie=adres(),finalCity=gdzie.city,finalAddr=gdzie.addr;
  if(!v(o,'ord')||!finalCity){pokazSek('kto');toast('Wpisz zleceniodawcę i miejscowość/adres');unlock();return}
  const workH=ph(v(o,'h'));
  if(!workH){pokazSek('co');toast('Wpisz poprawny czas pracy (np. 1:30, 45 min, 1.5)');unlock();return}
  if(j.id&&v(o,'st')==='Wykonane'&&!v(o,'date')){pokazSek('kiedy');toast('Wykonane zlecenie musi mieć datę. Wpisz ją w polu „Termin”.');unlock();return}
  syncEnd();

  const travPaid=o.querySelector('#trav_paid').checked;
  const n={...j,ord:ordName(v(o,'ord')),city:finalCity,addr:finalAddr||'',postal:curGeo.postal||kodWpisany(o.querySelector('#where'),finalAddr),lat:curGeo.lat??null,lng:curGeo.lng??null,formatted:curGeo.formatted||'',what:v(o,'what'),nr:v(o,'nr'),h:workH,price:+v(o,'price')||0,travPaid,trav:travPaid?+v(o,'trav')||0:0,dev:v(o,'dev'),usl:uSel.value,start:v(o,'start'),sob:sob(),fix:o.querySelector('#fix').checked,qty:+v(o,'qty')||1,date:v(o,'date'),zd:v(o,'zd'),note:v(o,'note'),person:v(o,'person'),phone:v(o,'phone'),person2:v(o,'person2'),phone2:v(o,'phone2'),wf:v(o,'wf'),wt:v(o,'wt')};zRano(n,rn);zZerem(n,o);
  if(dpF.checked){n.dp=true;n.fix=false}else delete n.dp;
  
  // Automatyczne ustawienie statusu na Zaplanowane po dodaniu daty (również przy przywracaniu z Anulowanych)
  const stEl=j.id?o.querySelector('#st'):null;
  let curSt=stEl?stEl.value:(n.date?'Zaplanowane':'Do umówienia');
  if(curSt===DP)curSt='Zaplanowane';
  const wasCanc=!!(j.status&&j.status[0]==='A');
  const dateChangedFromCanc=wasCanc&&n.date&&n.date!==(j.date||'');
  if(n.date&&curSt==='Do umówienia'){
   if(j.id&&j.status!=='Do umówienia'){n.date='';n.start='';n.created=iso(new Date())}
   else curSt='Zaplanowane';
  }
  if(wasCanc&&n.date&&(!stEl||dateChangedFromCanc))curSt='Zaplanowane';
  if(!n.date&&curSt==='Zaplanowane')curSt='Do umówienia';
  n.status=curSt;
  if(n.status==='Do umówienia'){if(j.dp)delete n.fix;if(j.id&&j.status!==n.status){n.created=iso(new Date());n.start='';if(n.wf===(j.wf||'')&&n.wt===(j.wt||'')&&!!n.rn===!!j.rn)bezGodzin(n)}}else delete n.np;
  if(n.status!=='Zaplanowane')delete n.dp;
  if(n.status==='Wykonane'){if(v(o,'end'))n.end=v(o,'end');else delete n.end}else delete n.end;

  // „Zostaw”: w oknie wraca poprzednia kwota, reszta wpisanego zostaje
  if(j.id&&kwotaPoFv(j,n)&&!await askC('Faktura za to zlecenie jest już wystawiona.\nZmienić kwotę mimo to?','Tak, zmień','Zostaw')){
   o.querySelector('#price').value=j.price||'';o.querySelector('#trav_paid').checked=!!(+j.trav||j.travPaid);o.querySelector('#trav').value=+j.trav||j.tz?+j.trav||0:'';pokazTrav();unlock();return}

  await znajdzPunkt(n);
  if(n.date){await ensureDayPairs(n.date, mj(n))}

  if(n.date&&n.status==='Zaplanowane'){
   const cf=conflict(n.date,mj(n),n.h,n.id,n.price,n.start,oknoKl(n));
   const isSchedulingNew=!j.id||!j.date||j.city!==n.city||wasCanc;
   if(!cf&&isSchedulingNew){
    const l=cands(mj(n),n.h,n.id,'',n.price,oknoKl(n),n.travPaid,n.ord,n.sob),b=l[0];
    if(b&&b.s!==n.date&&b.sameCity&&await askC('W dniu '+lab(b.s)+' jesteś już w '+n.city+'!\nCzy wolisz zapisać ten termin?','Tak, zmień na '+lab(b.s),'Zostaw mój termin')){n.date=b.s;n.start=b.start;n.fix=false}
   }
   if(!n.start)n.start=startOf(n.date,n.id,mj(n),n.h,n.price,oknoKl(n))
  }
  
  const m0=zapamietaj();
  if((!j.id||j.date!==n.date||j.start!==n.start||j.h!==n.h||mj(j)!==mj(n)||wasCanc)&&!await planForSave(n)){unlock();return}

  const oldDate=j.date,bylWGrafiku=wGrafiku(j);
  addOrd(n.ord);addCity(n.city);stk(j.id?j:null,n);
  if(n.id)S.jobs=S.jobs.map(x=>x.id===n.id?n:x);else{n.id='j'+Date.now();n.created=iso(new Date());S.jobs.push(n)}
  save();o.close();render();
  if(bylWGrafiku&&(oldDate!==n.date||!wGrafiku(n)))await checkDayRecalc(oldDate);
  if(again){jobForm({ord:n.ord});toast('Zapisano – dodaj następne')}else cofka(m0,(j.id?'✔ Zapisane: ':'✔ Dodane: ')+n.city)};
 
 o.querySelector('#ok').onclick=()=>sv();if(o.querySelector('#ok2'))o.querySelector('#ok2').onclick=()=>sv(true);
}

function findForm(j){j=j||{};let w2pref={all:null,morn:'morn',aft:'aft'}[poraZ(j.wf,j.wt,j.rn)];if(w2pref===undefined)w2pref='own';let wantTimer=null,wantNr=0,zapisuje=false;
 let curGeo={city:normCity(j.city||''),addr:j.addr||'',postal:j.postal||'',lat:j.lat??null,lng:j.lng??null,formatted:j.formatted||''};
 const initWhere=j.formatted||(j.city?(j.city+(j.addr?', '+j.addr:'')):'');
 // nowe i przekładane: dojazd zaznaczony, chyba że ta firma nie płaci. Pierwsze umawianie: tak, jak zapisane
 const isTravPaid=j.trav>0||(j.id&&!j.date?!!j.travPaid:placiDojazd(j.ord));
 // dzień klienta jest pusty, dopóki klient go nie poda. Wyjątek: „Znajdź termin” z widoku konkretnego dnia
 const initDate=j.id?'':j.date||'',initTime=j.id?'':j.start||'';
 const wlasne=w2pref==='own'?[j.wf&&(j.wt?j.wf:'od '+j.wf),j.wt&&(j.wf?j.wt:'do '+j.wt)].filter(Boolean).join('–'):'';
 const o=modal(`<h3>📞 ${j.id&&j.date?'Przesuń':'Znajdź termin'}</h3>${j.id&&j.date?`<p style="margin:0 0 8px"><b>Teraz: ${lab(j.date)}${j.start?', '+j.start:''}</b></p>`:''}${ordIn(j)}
<label>Gdzie (miejscowość lub pełny adres)</label>
<input id=where type=search autocomplete=off placeholder="np. Świecie lub Świecie, Przykładowa 12" value="${esc(initWhere)}">
<div id=geostat></div>
<label>Czas pracy w godzinach (np. 1,5) albo w minutach (np. 90)</label>${szybkie('h',CZASY)}<input id=h type=search inputmode=decimal value="${fhi(j.h||1)}">
${sekF('co','Co i za ile',!(j.id&&(j.what||+j.price)),`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><label for=what>Co do zrobienia</label>${mikr('what')}</div><textarea id=what class=rosnie rows=1>${esc(j.what||'')}</textarea>
<label>Kwota netto za całe zlecenie (zł)</label><input id=price type=number inputmode=decimal step=.01 placeholder="np. 450" value="${j.price||''}">${zKafelkow(j)}
${poleTrav(j,isTravPaid)}`)}
${sekF('kiedy','Kiedy pasuje klientowi',!!j.date||!!(j.wf||j.wt||j.rn),`<label>Klient podał konkretny dzień? (nieobowiązkowe, godzina też)</label>${szybkie('want',DNISZ())}
<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px">
  <input id=want type=date style="margin:0;width:auto;min-width:0;flex:1 1 150px" value="${initDate}">
  <input id=want_time type=time style="margin:0;width:auto;min-width:0;flex:1 1 110px" value="${initTime}">
  <button type=button id=b_check style="flex:1 1 auto;white-space:nowrap;padding:10px 12px">🔍 Sprawdź</button>
</div>
<div id=want_res></div>
<label>Pora klienta (szybki wybór)</label>
<div class="wyb pora" style="margin:0 0 10px">
  ${wlasne?`<button type=button id=b_own class=p>🔒 Godziny klienta ${esc(wlasne)}</button>`:''}
  <button type=button id=b_morn${w2pref==='morn'?' class=p':''}>☀️ Rano</button><button type=button id=b_aft${w2pref==='aft'?' class=p':''}>🌙 Po południu</button><button type=button id=b_all${w2pref?'':' class=p'}>📅 Cały dzień</button>
</div>
<label>Zrobić do (nieobowiązkowe, termin od zleceniodawcy)</label><input id=zd type=date value="${j.zd||''}">
${wlacznik('sob',j.sob,'📅 Tylko soboty','podpowiadaj same soboty')}`)}
${guzikiSzukaj('go','go_j')}<div id=res></div>
<div class=dolny><button id=x>Zamknij</button></div>`);
 const getW2=()=>w2pref==='morn'?{f:'',t:'',r:true}:w2pref==='aft'?{f:POPOL,t:''}:w2pref==='own'?{f:j.wf||'',t:j.wt||''}:{f:'',t:''};
 const odsw=ozywOkno(o,()=>({
  co:[v(o,'what'),+v(o,'price')&&v(o,'price')+' zł',o.querySelector('#trav_paid').checked&&(+v(o,'trav')?'dojazd '+v(o,'trav')+' zł':'dojazd')].filter(Boolean).join(' · '),
  kiedy:[v(o,'want')&&lab(v(o,'want')),v(o,'want_time'),godzKl({wf:getW2().f,wt:getW2().t,rn:getW2().r}),v(o,'zd')&&'do '+lab(v(o,'zd')),o.querySelector('#sob').checked&&'soboty'].filter(Boolean).join(' · ')}));
 
 const getOrd=()=>ordName(((o.querySelector('#ord')&&o.querySelector('#ord').value.trim())||(o.querySelector('#osel')&&o.querySelector('#osel').value.trim())||'').replace('__new',''));
 const syncTravWrap=()=>{
  const chk=o.querySelector('#trav_paid'),wrap=o.querySelector('#trav_wrap');
  if(chk&&wrap)wrap.style.display=chk.checked?'':'none';
 };
 bindOrd(o,()=>{if(!j.id)o.querySelector('#trav_paid').checked=placiDojazd(getOrd());syncTravWrap();checkWant();odsw()});
 attachGeoBox(o.querySelector('#where'),o.querySelector('#geostat'),geo=>{curGeo=geo;curGeo.city=normCity(curGeo.city);checkWant()},initWhere,()=>{
  curGeo={city:'',addr:'',postal:'',lat:null,lng:null,formatted:''};
  checkWant(true);
 });
 
 kodZInnego(o.querySelector('#where'),j);
 const bm=o.querySelector('#b_morn'),ba=o.querySelector('#b_aft'),ball=o.querySelector('#b_all'),bo=o.querySelector('#b_own');
 const setPref=p=>{
  w2pref=p;
  bm.classList.toggle('p',p==='morn');
  ba.classList.toggle('p',p==='aft');
  ball.classList.toggle('p',p===null);
  if(bo)bo.classList.toggle('p',p==='own');
  checkWant();
 };
 const bazaPref=wlasne?'own':null;
 bm.onclick=()=>setPref(w2pref==='morn'?bazaPref:'morn');
 ba.onclick=()=>setPref(w2pref==='aft'?bazaPref:'aft');
 if(bo)bo.onclick=()=>setPref('own');
 ball.onclick=()=>setPref(null);

 const adres=()=>zPola(o.querySelector('#where'),curGeo),getC=()=>adres().city;
 const getTravVal=tp=>tp?(+v(o,'trav')||0):0;
 // Dwa guziki zapisu: „Zapisz, zadzwonię” (do potwierdzenia, godzina ruchoma) i „Klient się zgodził” (godzina umówiona)
 const zPtaszkiem=(n,um)=>{n.fix=um;if(um)delete n.dp;else n.dp=true;return n};
 // jeden zapis naraz: drugie szybkie stuknięcie nic nie robi, po zapisie zostaje zamknięte
 const razem=f=>async()=>{if(zapisuje)return;zapisuje=true;let ok=false;try{ok=await f()}finally{if(!ok)zapisuje=false}};
 // propozycje są ważne tylko dla danych, z których je policzono
 const sob=()=>o.querySelector('#sob').checked;
 o.querySelector('#sob').onchange=()=>sprawdzListe();
 let szukNr=0,kluczListy='';
 const klucz=()=>JSON.stringify([getOrd(),v(o,'where'),curGeo.city,curGeo.lat,ph(v(o,'h')),+v(o,'price')||0,o.querySelector('#trav_paid').checked&&+v(o,'trav')||0,o.querySelector('#trav_paid').checked,w2pref,v(o,'want'),v(o,'zd'),sob()]);
 const sprawdzListe=()=>{if(!kluczListy||kluczListy===klucz())return true;kluczListy='';szukNr++;o.querySelector('#res').innerHTML='<p>Zmieniłeś dane, szukaj jeszcze raz.</p>';return false};

 // pisze=true: nazwa jeszcze niedokończona, więc bez pytania Google o czasy
 const checkWant=async pisze=>{
  sprawdzListe();
  const moje=++wantNr;
  const s=v(o,'want');if(!s){o.querySelector('#want_res').innerHTML='';return}
  const city=getC(),ord=getOrd();
  if(!city||!ord){
   o.querySelector('#want_res').innerHTML='<small style="color:var(--m)">Wybierz zleceniodawcę i miejscowość, aby sprawdzić termin na ten dzień.</small>';
   return;
  }
  const gdzie=adres();
  if(pisze!==true){await znajdzPunkt(gdzie);await ensureDayPairs(s, mj(gdzie))}
  if(moje!==wantNr)return;
  const m=mj(gdzie);
  const h=ph(v(o,'h'))||1,pc=+v(o,'price')||0,w2=getW2(),travPaid=o.querySelector('#trav_paid')?o.querySelector('#trav_paid').checked:(j.trav>0||j.travPaid);
  
  const userTime=v(o,'want_time');
  const cf=conflict(s,m,h,j.id,pc,userTime||null,w2);
  const sl=slot(s,m,h,j.id,pc,w2,true);
  const js=jobsOf(s,j.id),bl=S.blocks.filter(b=>s>=b.from&&s<=b.to);
  const sh=getShift(s);
  const dayJobs=js.map(x=>x.start+' '+x.city+' ('+x.ord+')').join(' → ');
  const shTag=sh==='morn'?`<span style="background:var(--a);color:#04121f;padding:2px 6px;border-radius:6px;font-size:11px;font-weight:800">☀️ I ZMIANA (od ${S.etat?.mornDepart||'14:00'})</span>`:sh==='aft'?`<span style="background:var(--p);color:#fff;padding:2px 6px;border-radius:6px;font-size:11px;font-weight:800">🌙 II ZMIANA (do ${S.etat?.targetArrival||'13:45'})</span>`:'';
  const sameCity=js.some(x=>x.city===city);

  const pz=cf&&!sl?doPrzesuniecia(s,m,h,j.id,pc,w2):null; // dzień zajęty: co trzeba by przesunąć
  const defaultStart=pz?pz.start:sl?hm(sl.start):(sh==='morn'?(S.etat?.mornDepart||'14:00'):'08:00');
  const proposedStart=userTime||defaultStart;

  const cel=sh==='aft'?'dojazd do pracy':'powrót'; // na II zmianie z ostatniej roboty jedziesz do zakładu
  let statusBadge='';
  if(cf){
   statusBadge=`<b style="color:var(--r)">✖ Nie pasuje: ${esc(cf)}</b>${pz?'<br>'+przTresc(pz):''}`;
  }else if(userTime){
   statusBadge=`<b style="color:var(--g)">✔ Pasuje, godzina ${userTime} wolna (${cel} ok. ${hm(powrotDnia(s,j.id,m,tm(userTime)+h+.25))})</b>`;
  }else if(sameCity){
   statusBadge=`<b style="color:var(--g)">✔ Pasuje, masz już zlecenia w tym mieście</b>`;
  }else if(sl&&sl.long){
   statusBadge=`<b style="color:var(--y)">✔ Pasuje na styk, powrót ok. ${hm(sl.backHome)}</b>`;
  }else{
   statusBadge=`<b style="color:var(--g)">✔ Pasuje ${sl?'('+cel+' ok. '+hm(sl.backHome)+')':''}</b>`;
  }
  
  let html=`<div class="card" style="border-left:8px solid ${cf?'var(--r)':userTime||sameCity||(sl&&!sl.long)?'var(--g)':'var(--y)'};margin:8px 0;background:#0b1220">
   <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px">
    <b>${lab(s)}</b> ${shTag}
    <div>Start: <input id=w_start type=time value="${proposedStart}" style="width:auto;display:inline-block;margin:0;padding:5px 8px"></div>
   </div>
   <small style="display:block;margin-top:4px">${statusBadge}</small>
   ${v(o,'zd')&&s>v(o,'zd')?'<small style="color:var(--r);font-weight:700;display:block">⚠️ po terminie „Zrobić do” ('+lab(v(o,'zd'))+')</small>':''}
   <small style="color:var(--m);display:block;margin-top:2px">📋 W tym dniu: ${dayJobs||(bl.length?'blokada czasu':'dzień wolny')}</small>
   ${kwotaDnia(dayRev(s,j.id),pc+getTravVal(travPaid))}<div data-wcz></div>
   ${pz?`<div class=siat><button class=p id=w_save>⇄ Przesuń: ${esc([...new Set(pz.co.map(x=>x.city))].join(', '))}</button><button id=w_zost>Zostaw</button></div>`:`<div class=siat><button class=p id=w_save>☎ Zapisz, zadzwonię</button><button class=on-g id=w_um>🔒 Klient się zgodził</button></div>`}
  </div>`;
  const wr=o.querySelector('#want_res');
  // ta sama karta zostaje na miejscu, inaczej stuknięcie w „Zapisz” trafia w próżnię
  if(wr._karta!==html||!wr.querySelector('#w_save')){wr.innerHTML=html;wr._karta=html}
  const wcz=()=>{const g=wr.querySelector('#w_start').value;wr.querySelector('[data-wcz]').innerHTML=g?(pz?'':uwagaOdw(lepiejOdwrotnie(s,m,h,j.id,pc,w2,tm(g))).replace('<br>',''))+ostrzWcz(uwagaKl(tm(g),h,w2.t))+ostrzWcz(wczesnyWyjazd(s,m,tm(g),j.id)):''};wcz();
  wr.querySelector('#w_start').oninput=e=>{o.querySelector('#want_time').value=e.target.value;wcz()}; // to ta sama godzina co w polu wyżej
  const zapiszTen=um=>razem(async()=>{
   // karta mogła zostać narysowana przed ostatnią zmianą, więc dane bierzemy prosto z pól
   if(v(o,'want')!==s||getC()!==city||getOrd()!==ord){toast('Dane się zmieniły. Sprawdź termin i zapisz jeszcze raz.');await checkWant();return}
   const pc=+v(o,'price')||0,w2=getW2(),travPaid=o.querySelector('#trav_paid').checked;
   let st=wr.querySelector('#w_start').value;
   if(!ord||!city)return toast('Wpisz zleceniodawcę i miejscowość/adres');
   const workH=ph(v(o,'h'));
   if(!workH)return toast('Wpisz poprawny czas pracy (np. 1:30, 45 min, 1.5)');
   if(s<iso(new Date())&&!await askC('Popraw datę, wpisana jest wstecz: '+fmtDatePl(s)+'.\nZapisać mimo to?','Zapisz mimo to','Popraw datę'))return;
   if(!st)st=startOf(s,j.id,m,workH,pc,w2)||'08:00';
   const addr=adres().addr;
   const n={...j,ord,city,addr:addr||'',postal:curGeo.postal||kodWpisany(o.querySelector('#where'),addr),lat:curGeo.lat??null,lng:curGeo.lng??null,formatted:curGeo.formatted||'',what:v(o,'what'),h:workH,price:pc,travPaid,trav:getTravVal(travPaid),date:s,start:st,sob:sob(),status:'Zaplanowane',wf:w2.f,wt:w2.t,zd:v(o,'zd')};delete n.np;zRano(n,w2.r);zZerem(n,o);zPtaszkiem(n,um);
   await znajdzPunkt(n);await ensureDayPairs(n.date, mj(n));
   const m0=zapamietaj();
   if(!await planForSave(n))return;
   const oldDate=j.date,bylWGrafiku=wGrafiku(j);
   addOrd(ord);addCity(city);
   if(n.id)S.jobs=S.jobs.map(x=>x.id===n.id?n:x);else{n.id='j'+Date.now();n.created=iso(new Date());S.jobs.push(n)}
   save();o.close();render();
   if(bylWGrafiku&&oldDate!==n.date)await checkDayRecalc(oldDate);
   cofka(m0,(um?'🔒 Umówione: ':'☎ Do potwierdzenia: ')+n.city+', '+lab(n.date)+' '+n.start);
   return true;
  });
  wr.querySelector('#w_save').onclick=zapiszTen(false);
  if(pz)wr.querySelector('#w_zost').onclick=()=>{o.querySelector('#want').value='';o.querySelector('#want_time').value='';checkWant();odsw()};
  else wr.querySelector('#w_um').onclick=zapiszTen(true);
 };

 const debouncedCheckWant=()=>{clearTimeout(wantTimer);wantTimer=setTimeout(checkWant,300)};
 o.querySelector('#b_check').onclick=checkWant;
 o.querySelector('#want').addEventListener('input',debouncedCheckWant);
 o.querySelector('#want').addEventListener('change',checkWant);
 o.querySelector('#want_time').addEventListener('input',debouncedCheckWant);
 o.querySelector('#want_time').addEventListener('change',checkWant);
 o.querySelector('#where').addEventListener('change',checkWant);
 o.querySelector('#h').addEventListener('change',checkWant);
 o.querySelector('#price').addEventListener('change',checkWant);
 ['zd','trav'].forEach(id=>o.querySelector('#'+id).addEventListener('change',checkWant));
 ['h','price','trav','want'].forEach(id=>o.querySelector('#'+id).addEventListener('input',sprawdzListe));
 o.querySelector('#trav_paid').onchange=()=>{syncTravWrap();checkWant()};
 syncTravWrap();
 checkWant();

 const szukaj=async jutro=>{
  const ord=getOrd(),gdzie=adres(),city=gdzie.city,addr=gdzie.addr;
  if(!ord||!city)return toast('Wpisz zleceniodawcę i miejscowość/adres');
  const h=ph(v(o,'h'));
  if(!h)return toast('Wpisz poprawny czas pracy (np. 1:30, 45 min, 1.5)');
  const w2=getW2();
  const travPaid=o.querySelector('#trav_paid').checked;
  const pc=+v(o,'price')||0,root=o.querySelector('#res');root.innerHTML='<small>Szukam najlepszych terminów…</small>';
  const moje=++szukNr;kluczListy=klucz();
  await znajdzPunkt(gdzie);
  const m=mj(gdzie),w=await szukajTerminow({m,h,id:j.id,jutro,want:v(o,'want'),pc,w2,tp:travPaid,ord,sob:sob()}),l=w.l;
  if(!sprawdzListe()||moje!==szukNr)return;
  root.innerHTML=(w.pz?przKarta(w.pz,m):'')+brakDo(w,v(o,'zd'))+czekaObok(m,j.id)+(l.length?'<small>Stuknij dzień, zobaczysz, co już w nim masz.</small>'+propHtml(l,city,'',v(o,'zd'),pc+getTravVal(travPaid),true):'<p>Brak wolnych '+(sob()?'sobót':'terminów')+' w najbliższych 5 tygodniach.</p>');
  ozywProp(root,m,j.id,pc,w2);
  const zapiszNa=(b,naKiedy)=>b.onclick=razem(async()=>{
   if(!sprawdzListe())return;
   const[c,st]=naKiedy(b);
   const n={...j,ord,city,addr:addr||'',postal:curGeo.postal||kodWpisany(o.querySelector('#where'),addr),lat:curGeo.lat??null,lng:curGeo.lng??null,formatted:curGeo.formatted||'',what:v(o,'what'),h,price:pc,travPaid,trav:getTravVal(travPaid),date:c.s,start:st,sob:sob(),status:'Zaplanowane',wf:w2.f,wt:w2.t,zd:v(o,'zd')};delete n.np;zRano(n,w2.r);zZerem(n,o);zPtaszkiem(n,b.dataset.jak==='um');
   await znajdzPunkt(n);await ensureDayPairs(n.date, mj(n));
   const m0=zapamietaj();
   if(!await planForSave(n))return;
   const oldDate=j.date,bylWGrafiku=wGrafiku(j);
   addOrd(ord);addCity(city);
   if(n.id)S.jobs=S.jobs.map(x=>x.id===n.id?n:x);else{n.id='j'+Date.now();n.created=iso(new Date());S.jobs.push(n)}
   save();o.close();render();
   if(bylWGrafiku&&oldDate!==n.date)await checkDayRecalc(oldDate);
   cofka(m0,(n.dp?'☎ Do potwierdzenia: ':'🔒 Umówione: ')+n.city+', '+lab(n.date)+' '+n.start);
   return true;
  });
  root.querySelectorAll('[data-s]').forEach(b=>zapiszNa(b,b=>{const c=l.find(x=>x.s===b.dataset.s);return[c,b.closest('.pc').querySelector('input').value||c.start]}));
  if(w.pz){zapiszNa(root.querySelector('[data-prz_s]'),()=>[w.pz,w.pz.start]);root.querySelector('[data-prz_z]').onclick=()=>root.querySelector('[data-przk]').remove()}
 };
 o.querySelector('#go').onclick=()=>szukaj(false);o.querySelector('#go_j').onclick=()=>szukaj(true);
}

function ekranStart(t,w,old){
 // Dopóki dziś zostało coś do zrobienia, „Dziś” stoi nad przypomnieniami
 const dzis=day(t,'Dziś'),robota=jobsOf(t).some(j=>j.status==='Zaplanowane');
 return`<div class=big><button class=p data-a=find>📞 Znajdź termin</button><button data-a=add>➕ Dodaj zlecenie</button></div>${robota?dzis:''}<div id=dopr>${ramki('home')}</div>${bubbles(t)}${old.length?`<h3 style="color:var(--y)">⏳ Zrobione? Kliknij (${old.length})</h3><small>Minęła data. Stuknij i zatwierdź jako wykonane albo cofnij do umówienia.</small>${old.map(j=>kaf(j)).join('')}`:''}<div class=cols><div>${robota?'':dzis}${day(add(t,1),'Jutro')}</div><div class=lap><h3>Ten tydzień</h3>${wsum(mon(t))}<h3>Do umówienia (${w.length})</h3>${w.map(j=>kaf(j)).join('')||'<small>brak</small>'}<p><small>Skróty: N – nowe zlecenie, F – znajdź termin, ◀ ▶ – tydzień w kalendarzu, Esc – zamknij okno</small></p></div></div>`;
}

AKCJE.add=async({b,a,i,j})=>{jobForm();};

AKCJE.find=async({b,a,i,j})=>{findForm();};

AKCJE.edit=async({b,a,i,j})=>{jobForm(j,b&&b.dataset?b.dataset.sek:'');};

AKCJE.meet=async({b,a,i,j})=>{findForm(j);};

AKCJE.addd=async({b,a,i,j})=>{jobForm({date:i});};

AKCJE.findd=async({i})=>{findForm({date:i});};