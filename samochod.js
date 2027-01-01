/* ===== SAMOCHÓD =====
   Kafel na dole Ustawień i okno: ile wyszło paliwa, ile zapłacili za dojazd i ile zostało. Tylko do patrzenia, zarobków nie zmienia.
   S.auto = samochód (wspólny z Budżetem, wygrywa nowszy wpis). S.kmd = kilometry dni, trzymane rok, bo dokładne przejazdy znikają po 45 dniach. */
let KM_OBOK=[]; // kilometry z drugiego urządzenia, na czas łączenia
const laczKm=(obce,moje)=>{if(obce)KM_OBOK.push(obce);return{...(obce||{}),...(moje||{})}};
const skrotKm=x=>{const t=JSON.stringify(x);let a=5381,b=52711;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a,33)^c;b=Math.imul(b,31)+c|0}return(a>>>0).toString(36)+(b>>>0).toString(36)};
const maKm=(a,b)=>{const p=pe(a,b);return!!p&&p.km!=null&&+p.km>=0};
// Wszystkie przejazdy dnia po kolei, razem z powrotem i drogą przez dom przy blokadzie
function odcinkiDnia(s,lista){
 if(!lista.length)return[];
 const t=trasaDnia(s,lista),o=[];let p=startLoc(s);
 [...lista.map(j=>t.id[j.id]),t.powrot].forEach(x=>{if(p!==x.z)o.push([p,x.z]);o.push([x.z,x.do]);p=x.do});
 return o.filter(([a,b])=>a&&b&&a!==b);
}
const sumaMin=o=>Math.round(o.reduce((a,[x,y])=>a+(+minJ(x,y)||0),0));
// Bez dokładnego przejazdu: kilometry między samymi miejscowościami, jeśli są. Dalej liczy się jako brakujący
function sumaKm(o){
 let km=0,bez=0;o.forEach(([a,b])=>{if(maKm(a,b))km+=+pe(a,b).km;else{bez++;const x=miasto(a),y=miasto(b);if(x!==y&&maKm(x,y))km+=+pe(x,y).km}});
 return[Math.round(km*10)/10,bez];
}
const odcinkiBez=j=>[[dom(),mj(j)],[mj(j),baza()]].filter(([a,b])=>a&&b&&a!==b);
/* Liczy kilometry dni, w których coś się zmieniło albo doszedł brakujący przejazd. Reszta stoi, żeby urządzenia nie poprawiały się nawzajem.
   s = skrót zleceń dnia, a = skrót miejsc i blokad (tylko dni od dzisiaj: zmiana adresu firmy nie rusza tego, co już przejechane) */
function policzKm(){
 const dzis=iso(new Date()),od=add(dzis,-365),K=S.kmd||{},N={},obok=KM_OBOK,zlec=j=>[j.id,j.city,j.addr||'',j.lat||'',j.lng||''],ile=x=>(x.bw||0)+(x.bc||0)+(x.b||0);let zm=false;KM_OBOK=[];
 const wpis=(k,s,a,licz)=>{
  const pas=x=>x&&x.s===s&&(!a||x.a===a),st=[K[k],...obok.map(o=>o[k])].filter(pas).sort((x,y)=>ile(x)-ile(y))[0];
  let n=st;if(!st||ile(st)){const x={...licz(),s};if(a)x.a=a;if(!st||ile(x)<ile(st))n=x}
  N[k]=n;if(n!==K[k]&&JSON.stringify(n)!==JSON.stringify(K[k]))zm=true;
 };
 [...new Set(S.jobs.filter(j=>j.date>=od&&(j.status==='Wykonane'||j.status==='Zaplanowane')).map(j=>j.date))].forEach(d=>{
  const l=kolejDnia(d),w=wykPoKolei(d);if(!l.length)return;
  wpis(d,skrotKm(l.map(j=>[...zlec(j),j.status])),d<dzis?'':skrotKm([startLoc(d),endLoc(d),l.map(j=>[mj(j),j.start||'']),blokiPoza(d).map(b=>[mjB(b),b.s,b.e])]),
   ()=>{const ow=odcinkiDnia(d,w),oc=odcinkiDnia(d,l),[km,bw]=sumaKm(ow),[c,bc]=sumaKm(oc);return{w:km,c,bw,bc,mw:sumaMin(ow),mc:sumaMin(oc)}});
 });
 S.jobs.filter(j=>j.status==='Do umówienia'&&j.city).forEach(j=>wpis('j:'+j.id,skrotKm([zlec(j),mj(j),dom(),baza()]),'',()=>{const o=odcinkiBez(j),[c,b]=sumaKm(o);return{c,b,m:sumaMin(o)}}));
 if(!zm&&Object.keys(K).length===Object.keys(N).length)return false;
 S.kmd=N;return true;
}
// Przed każdym zapisem. Prawda = kilometry trzeba też wysłać na Dysk
przedZapisem=()=>{try{return policzKm()&&!!WSP&&WSP.ver===String(S.cloudVer||'0')}catch(e){console.error(e);return false}};

/* Brakujące kilometry z dni, które minęły, i zleceń bez terminu: po trochu, najpierw najnowsze. Dni od dzisiaj dociąga dokladneCzasy */
const K_KMP='petla3-km-proby'; // w urządzeniu, same daty: ile pytań dziś i który dzień już się nie udał
async function kmWTle(){
 if(!GOTOWE||!S.cfg.url||!S.cfg.token||navigator.onLine===false)return;
 if(document.querySelector('.ov')&&!autoOtw())return; // otwarte okno samo pyta o swoje przejazdy
 if(policzKm())save(false);
 const dzis=iso(new Date()),pam0=(()=>{try{return JSON.parse(localStorage.getItem(K_KMP)||'{}')||{}}catch(_){return{}}})(),p={d:dzis,n:pam0.d===dzis?pam0.n:0,z:pam0.z||{}};
 const l=Object.keys(S.kmd||{}).filter(k=>{const x=S.kmd[k];return k<dzis&&x.bw+x.bc>0||k[0]==='j'&&x.b>0}).filter(k=>!(p.z[k]>add(dzis,-7))).sort((a,b)=>(a[0]==='j')-(b[0]==='j')||(a<b?1:-1)),pary=[];
 for(const k of l){
  const j=k[0]==='j'&&S.jobs.find(x=>'j:'+x.id===k),o=(j?odcinkiBez(j):[...odcinkiDnia(k,kolejDnia(k)),...odcinkiDnia(k,wykPoKolei(k))]).filter(([a,b])=>!maKm(a,b));
  if(pary.length+o.length>60||p.n+pary.length+o.length>150)break;
  pary.push(...o);p.z[k]=dzis;
 }
 Object.keys(p.z).forEach(k=>{if(p.z[k]<add(dzis,-7))delete p.z[k]});
 if(!pary.length)return;
 p.n+=pary.length;try{localStorage.setItem(K_KMP,JSON.stringify(p))}catch(_){}
 await pobierzPary(pary,maKm);if(V==='set')pokazAuto();
}

/* Średnie ceny paliw w Polsce, co tydzień, dane Komisji Europejskiej. Trzymane w urządzeniu, bez internetu zostają ostatnie */
const K_CENY='petla3-ceny';
let CENY=(()=>{try{return JSON.parse(localStorage.getItem(K_CENY)||'null')||{t:[],k:0}}catch(_){return{t:[],k:0}}})();
async function cenyPaliw(){
 if(navigator.onLine===false||Date.now()-CENY.k<432e5)return;
 try{const t=await AutoLicz.pobierz();if(!t)return;CENY={t,k:Date.now()};localStorage.setItem(K_CENY,JSON.stringify(CENY));pokazAuto()}catch(_){}
}

const grAuta=()=>({w:1,z:0,u:0,...(WYG.auto||{})}),GR_AUTA=[['w','Wykonane'],['z','Zaplanowane'],['u','Do umówienia']];
const okrAuta=k=>{const t=iso(new Date()),m=x=>{const d=new Date(+t.slice(0,4),+t.slice(5,7)-1+x,1,12);return[iso(d),iso(new Date(d.getFullYear(),d.getMonth()+1,0,12))]};return k==='r'?[add(t,-365),t]:m(k==='p'?-1:0)};
const wynikAuta=(od,dok,g=grAuta())=>AutoLicz.wynik({...AutoLicz.kmDane(S),doj:S.jobs.filter(j=>j.date&&+j.trav&&(j.status==='Wykonane'||j.status==='Zaplanowane')).map(j=>({d:j.date,w:j.status==='Wykonane'?1:0,c:+j.trav})),auto:S.auto,ceny:CENY.t,od,dok,g,dzis:iso(new Date())});
const czlP=(n,a,b,c)=>n+' '+(n===1?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c),c2=x=>(+x).toFixed(2).replace('.',',')+' zł',dataPl=d=>+d.slice(8)+'.'+d.slice(5,7)+'.'+d.slice(0,4);
function wynikAutaHtml(r){
 const w=(n,v,d='')=>`<div class=au_w><span>${n}${d?`<small>${d}</small>`:''}</span><b>${v}</b></div>`,nt=v=>zlote(v)+' zł <i>netto</i>',nb=(n,b)=>nt(n)+`<small>${zlote(b)} zł brutto</small>`,doj=w('Zapłacili za dojazd',nb(r.zap,r.zap*1.23),'kwoty wpisane w zleceniach'); // faktura do zleceniodawcy: 23% VAT
 if(!r.gotowe)return w('Kilometry',zlote(r.km)+' km')+doj+`<p style="color:var(--y);font-weight:700;margin:10px 0 0">${S.auto&&+S.auto.sp>0?'Nie ma jeszcze średniej ceny paliwa. Wpisz swoją albo włącz internet.':'Wpisz spalanie, a policzę paliwo.'}</p>`;
 return w('Kilometry',zlote(r.km)+' km')+w('Paliwo',nb(r.koszt,r.brutto),'netto: bez połowy VAT')+doj
  +`<div class="au_w au_p" style="color:var(--${r.plus<0?'r':'g'})"><span>${r.plus<0?'Na minus':'Na plus'}</span><b>${nt(Math.abs(r.plus))}</b></div>`+(r.min?w('Za godzinę jazdy',(r.godz<0?'−':'')+nt(Math.abs(r.godz)),'jazda: '+fh(r.min/60)):'');
}
const bezKm=r=>r.bez?`<small style="display:block;color:var(--y);margin-top:8px">${czlP(r.bez,'przejazd','przejazdy','przejazdów')} bez dokładnych kilometrów. Program sam je po trochu dociąga z Google.</small>`:'';
let AUTO_O=false; // kafel rozwinięty
function kafelAuta(){
 const[od,dok]=okrAuta('m'),r=wynikAuta(od,dok),n=S.auto&&S.auto.n,gr=GR_AUTA.filter(([k])=>grAuta()[k]).map(x=>x[1].toLowerCase()).join(', ')||'nic nie włączone';
 return`<div class="kfa${AUTO_O?' otw':''}"><div class=gl><button class=tyt data-a=autok aria-expanded=${AUTO_O}>${AUTO_O?'▾':'▸'} 🚗 Samochód${n?': '+esc(n):''}<small>${r.gotowe?`ten miesiąc: ${zlote(r.km)} km, ${r.plus<0?'na minus':'na plus'} ${zlote(Math.abs(r.plus))} zł netto`:'paliwo i dojazdy: ile wychodzi na plus'}</small></button></div>${AUTO_O?`<div class=ust_t><small>Ten miesiąc: ${gr}</small>${wynikAutaHtml(r)}${bezKm(r)}<div class=row><button class=p data-a=auto style="flex:1">Otwórz i ustaw</button></div></div>`:''}</div>`;
}
AKCJE.autok=async()=>{AUTO_O=!AUTO_O;cenyPaliw();render()};
let AUTO_W=null; // okno: {o, k: okres, od, dok}
const autoOtw=()=>!!AUTO_W&&!!$('#au_wyn');
function pokazAuto(){
 const e=$('#kafel_auta');if(e&&V==='set'&&!PISZE)e.innerHTML=kafelAuta();
 if(!autoOtw())return;
 const{o,k,od,dok}=AUTO_W,r=wynikAuta(od,dok),g=grAuta(),q=s=>o.querySelector(s);
 q('#au_okr').innerHTML=[['m','Ten miesiąc'],['p','Poprzedni'],['r','Ostatni rok'],['w','Własny']].map(([x,t])=>`<button class="${k===x?'p':''}" aria-pressed=${k===x} data-a=auto_o data-i=${x}>${t}</button>`).join('');
 q('#au_dn').style.display=k==='w'?'':'none';q('#au_zak').textContent=k==='w'?'':dataPl(od)+' – '+dataPl(dok);
 q('#au_gr').innerHTML=GR_AUTA.map(([x,t])=>`<div class=au_g><span><b>${t}</b><small>${x==='u'&&dok<iso(new Date())?'nie mają dnia, w tym okresie się nie liczą':zlote(r.ile[x])+' km'+(x==='u'?', każde osobno tam i z powrotem':'')}</small></span><button data-a=auto_g data-i=${x} aria-pressed=${!!g[x]} aria-label="${t}: ${g[x]?'ON, wyłącz':'OFF, włącz'}"${g[x]?' class=on-g':''}>${g[x]?'ON':'OFF'}</button></div>`).join('');
 q('#au_wyn').innerHTML=wynikAutaHtml(r)+bezKm(r);
 const a=S.auto||{},w=AutoLicz.wiersz(CENY.t,iso(new Date()));
 q('#au_cena').textContent=w?`Średnia w Polsce z ${dataPl(w[0])}: ${c2(AutoLicz.srednia((q('#au_pal')||{}).value||a.pal,w[0],CENY.t))} za litr. ${+a.cena>0?'Liczę po Twojej cenie.':'Liczę po średniej z każdego tygodnia.'}`:'Średniej ceny jeszcze nie pobrałem, potrzebny internet.';
}
AKCJE.auto=async()=>{
 const a=S.auto||{},[od,dok]=okrAuta('m'),o=modal(`<button id=x style="float:right" aria-label=Zamknij>✕</button><h3>🚗 Samochód<span id=au_n>${a.n?': '+esc(a.n):''}</span></h3>
<div id=au_okr class=wyb></div><small id=au_zak style="display:block"></small><div class=au_d id=au_dn><div><label for=au_od>Od</label><input id=au_od type=date value=${od}></div><div><label for=au_do>Do</label><input id=au_do type=date value=${dok}></div></div>
<div id=au_gr></div><div id=au_wyn class=au_wyn></div>
<h3 style="margin:16px 0 4px">Ustawienia samochodu</h3><label for=au_naz>Samochód</label><input id=au_naz type=search autocomplete=off maxlength=40 placeholder="np. VW Caddy" value="${esc(a.n||'')}">
<label for=au_sp>Spalanie na 100 km (litry)</label><input id=au_sp type=search inputmode=decimal autocomplete=off placeholder="np. 6,5" value="${a.sp?String(a.sp).replace('.',','):''}">
<label for=au_pal>Paliwo</label><select id=au_pal>${AutoLicz.PAL.map(([k,n])=>`<option value=${k}${k===(a.pal||'ON')?' selected':''}>${n}</option>`).join('')}</select>
<label for=au_c>Twoja cena za litr z VAT, puste = średnia</label><input id=au_c type=search inputmode=decimal autocomplete=off placeholder="puste = średnia w Polsce" value="${+a.cena>0?String(a.cena).replace('.',','):''}"><small id=au_cena style="display:block"></small>
<div class=row><button class=p data-a=auto_sv style="flex:1">Zapisz samochód</button></div><small>Samochód jest wspólny z Budżetem. Wynik jest tylko do patrzenia, nie zmienia zarobków ani faktur.</small>`);
 AUTO_W={o,k:'m',od,dok};
 const daty=()=>{const x=o.querySelector('#au_od').value,y=o.querySelector('#au_do').value,min=add(iso(new Date()),-365);if(!x||!y)return;if(x>y)return toast('„Od” jest później niż „Do”');
  const od=x<min?min:x;if(od!==x){o.querySelector('#au_od').value=od;toast('Kilometry są trzymane najwyżej rok')}Object.assign(AUTO_W,{k:'w',od,dok:y});pokazAuto()};
 ['#au_od','#au_do'].forEach(s=>o.querySelector(s).addEventListener('change',daty));o.querySelector('#au_pal').addEventListener('change',pokazAuto);
 pokazAuto();cenyPaliw();
};
AKCJE.auto_o=async({i})=>{if(i==='w'){AUTO_W.k='w';return pokazAuto()} // zostają ostatnie daty, pola „Od” i „Do” się pokazują
 const[od,dok]=okrAuta(i);Object.assign(AUTO_W,{k:i,od,dok});AUTO_W.o.querySelector('#au_od').value=od;AUTO_W.o.querySelector('#au_do').value=dok;pokazAuto()};
AKCJE.auto_g=async({i})=>{const g=grAuta();g[i]=g[i]?0:1;WYG.auto=g;zapiszWyg();pokazAuto()};
AKCJE.auto_sv=async()=>{
 const q=s=>AUTO_W.o.querySelector(s).value.trim(),lb=x=>x===''?0:/^\d{1,2}([.,]\d{1,2})?$/.test(x)?+x.replace(',','.'):NaN,sp=lb(q('#au_sp')),cena=lb(q('#au_c'));
 if(!(sp>=1&&sp<=50))return toast('Wpisz spalanie na 100 km, np. 6,5');
 if(!(cena===0||cena>=1&&cena<=20))return toast('Wpisz cenę za litr, np. 6,79, albo zostaw puste');
 S.auto={t:Date.now(),n:q('#au_naz'),sp,pal:q('#au_pal')||'ON'};if(cena)S.auto.cena=cena;
 save();render();AUTO_W.o.querySelector('#au_n').textContent=S.auto.n?': '+S.auto.n:'';pokazAuto();toast('✔ Zapisane');
};
