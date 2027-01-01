// Zakładki, przyciski, Wstecz, zamykanie
/* ===== BLOKADA APLIKACJI (kłódka) =====
   Zapis osobno na każdym urządzeniu, poza danymi, więc nie trafia do kopii ani na Dysk.
   Telefon: PIN jest zapisany tylko jako skrót. Laptop: PIN otwiera klucz do danych (SEJF w dane.js), skrótu nie ma. */
const KL='petla3-blokada';
const kl=()=>{try{return JSON.parse(localStorage.getItem(KL)||'null')}catch(_){return null}};
const klZapisz=x=>x?localStorage.setItem(KL,JSON.stringify(x)):localStorage.removeItem(KL);
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),zB64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
let ZAMK=false,OSTATNI_RUCH=Date.now();
// Laptop: przycisk „Blokada ON / OFF” na górze. OFF trwa do kliknięcia ON, do zamknięcia kłódki albo programu, nigdzie się nie zapisuje
const LAPTOP=!/Android|iPhone|iPad/i.test(navigator.userAgent||'');
let BLOK_OFF=false;
const guzikBlokady=()=>LAPTOP&&kl()?`<button data-a=kl_onoff title="${BLOK_OFF?'Program nie zamyka się sam. Kliknij, gdy odchodzisz':'Kliknij, żeby program nie zamykał się podczas pracy'}" style="flex:0 0 auto;border:2px solid var(--${BLOK_OFF?'y':'g'});background:none">${BLOK_OFF?'🔓 Blokada OFF':'🔒 Blokada ON'}</button>`:'';
AKCJE.kl_onoff=async()=>{
 const x=kl();if(!x)return render();
 BLOK_OFF=!BLOK_OFF;OSTATNI_RUCH=Date.now();
 const b=$('#nav [data-a=kl_onoff]');if(b)b.outerHTML=guzikBlokady(); // sam przycisk, żeby nie ruszyć tego, co jest wpisane na ekranie
 toast(BLOK_OFF?'🔓 Blokada OFF: program zostaje otwarty':'🔒 Blokada ON: zamknie się po '+(x.min||5)+' min bez używania');
};

async function skrotPin(pin,sol){
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
 return b64(await crypto.subtle.deriveBits({name:'PBKDF2',salt:zB64(sol),iterations:150000,hash:'SHA-256'},k,256));
}
async function nowyPin(pin){const sol=b64(crypto.getRandomValues(new Uint8Array(16)));return{sol,pin:await skrotPin(pin,sol)}}

// Zwraca '' gdy się zgadza, inaczej tekst dla użytkownika. Po 5 pomyłkach trzeba czekać 30 sekund
async function sprawdzSekret(dobry){
 const x=kl();if(!x)return'';
 const czekaj=Math.ceil(((x.stop||0)-Date.now())/1000);
 if(czekaj>0)return'Za dużo pomyłek. Spróbuj za '+Math.min(czekaj,30)+' s.';
 const ok=await dobry(x),y=kl();if(!y)return'';
 if(ok){delete y.zle;delete y.stop;klZapisz(y);return''}
 y.zle=(y.zle||0)+1;if(y.zle>=5){y.zle=0;y.stop=Date.now()+30000}
 klZapisz(y);return y.stop>Date.now()?'Za dużo pomyłek. Spróbuj za 30 s.':'Nie zgadza się. Spróbuj jeszcze raz.';
}
const sprawdzPin=pin=>sprawdzSekret(async x=>{
 if(!naLaptopie())return!!x.sol&&await skrotPin(pin,x.sol)===x.pin;
 const b=await odwin(pin,STAN.pin);if(b)SUROWY=b;return!!b});

// Odcisk palca: tylko telefon, który ma czytnik
const odciskMozliwy=async()=>{try{return/Android|iPhone|iPad/i.test(navigator.userAgent)&&!!window.PublicKeyCredential&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()}catch(_){return false}};
const losowe=()=>crypto.getRandomValues(new Uint8Array(32));
async function odciskDodaj(){
 const c=await navigator.credentials.create({publicKey:{challenge:losowe(),rp:{name:'ORGANIZER GPS'},user:{id:crypto.getRandomValues(new Uint8Array(16)),name:'ORGANIZER GPS',displayName:'ORGANIZER GPS'},
  pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000,attestation:'none'}});
 return b64(c.rawId);
}
async function odciskSprawdz(id){
 const r=await navigator.credentials.get({publicKey:{challenge:losowe(),allowCredentials:[{type:'public-key',id:zB64(id),transports:['internal']}],userVerification:'required',timeout:60000}});
 return!!(new Uint8Array(r.response.authenticatorData)[32]&4); // telefon potwierdził, że to Ty
}

let BLAD=false; // dane się nie otwierają: ekran błędu zostaje
function odblokuj(){if(BLAD)return;ZAMK=false;OSTATNI_RUCH=Date.now();document.body.classList.remove('zamk');const o=$('#klodka');if(o)o.remove()}

// Kłódka. tryb „pin”: wejście, „nowy”: ustawienie PIN-u, którego jeszcze nie ma albo został zapomniany.
// PO_KLODCE: przy starcie programu otwiera dane, dostaje wpisany PIN
let PO_KLODCE=null;
const POLE_PIN='type=text autocomplete=off autocapitalize=none autocorrect=off spellcheck=false inputmode=numeric maxlength=6 style="text-align:center;font-size:26px;letter-spacing:8px"';
function zablokuj(tryb='pin'){
 const x={...kl()};if(naLaptopie())delete x.odcisk;if(ZAMK||tryb==='pin'&&!kl())return;
 ZAMK=true;BLOK_OFF=false;document.body.classList.add('zamk');
 const o=document.createElement('div');o.id='klodka';const tel=!LAPTOP; // telefon: własne cyfry na dole, pod kciukiem, a pod nimi odcisk, tak samo jak w Wydatkach
 o.innerHTML=`<div class=bx style="text-align:center"><div style="font-size:44px">🔒</div><h3 style="margin:6px 0 12px">ORGANIZER GPS</h3>
<div id=kl_a>${tel?'<div class=kl_w>Wpisz PIN</div><div class=kl_k>'+'<i></i>'.repeat(6)+'</div>':''}
<label for=kl_pin>PIN (6 cyfr)</label><input id=kl_pin class=ukryte ${POLE_PIN}>
<button id=kl_zap style="background:none;color:var(--m);font-size:14px">Nie pamiętam PIN-u</button>${tel?'<div class=kl_c>'+[1,2,3,4,5,6,7,8,9,'',0,'x'].map(c=>c===''?'<span></span>':`<button data-kp=${c} ${c==='x'?'aria-label="Skasuj cyfrę"':''}>${c==='x'?'<svg viewBox="0 0 24 24"><path d="M9 5h11v14H9l-6-7zM12 9.500l5 5M17 9.500l-5 5"/></svg>':c}</button>`).join('')+'</div>':''}</div>
<div id=kl_b style="display:none"><label for=kl_tok id=kl_tyt></label><input id=kl_tok type=text class=ukryte autocomplete=off autocapitalize=none autocorrect=off spellcheck=false>
<div class=row style="justify-content:center"><button id=kl_wroc>Wróć</button><button class=p id=kl_ok>Dalej</button></div></div>
<div id=kl_n style="display:none"><p style="margin:0 0 10px">Ustaw PIN do tego urządzenia, 6 cyfr. Program będzie o niego prosił przy otwieraniu, a dane w urządzeniu będą zaszyfrowane.</p>
<label for=kl_n1>Nowy PIN</label><input id=kl_n1 class=ukryte ${POLE_PIN}><label for=kl_n2>Powtórz PIN</label><input id=kl_n2 class=ukryte ${POLE_PIN}>
<button class=p id=kl_nok style="width:100%;margin-top:6px">Zapisz PIN</button></div>
<p id=kl_info aria-live=polite style="min-height:22px;color:var(--y);font-weight:700;margin:10px 0 0"></p></div>${x.odcisk?'<button class=p id=kl_odc><svg viewBox="0 0 24 24"><path d="M6 11a6 6 0 0 1 12 0v3M9 20c1-2 1-5 1-9a2 2 0 0 1 4 0c0 4 0 7-1 10M6 15v2M18 17l-.5 3"/></svg>Odblokuj odciskiem</button>':''}`;
 document.body.appendChild(o);
 const q=s=>o.querySelector(s),info=t=>{q('#kl_info').textContent=t},pin=q('#kl_pin');
 const kropki=()=>{if(tel)o.querySelectorAll('.kl_k i').forEach((k,i)=>k.classList.toggle('p',i<pin.value.length))};
 if(tel&&tryb==='pin')o.classList.add('klt');
 const pokaz=c=>{if(tel)o.classList.toggle('klt',c==='a');for(const k of'abn')q('#kl_'+k).style.display=k===c?'':'none';if(q('#kl_odc'))q('#kl_odc').style.display=c==='a'?'':'none';info('')};
 let zajete=false;
 const wejdz=async p=>{
  const f=PO_KLODCE;
  if(f){info('Otwieram…');try{await f(p)}catch(_){return ekranBledu()}PO_KLODCE=null}
  odblokuj();
 };
 pin.addEventListener('input',async()=>{
  pin.value=pin.value.replace(/\D/g,'').slice(0,6);kropki();if(pin.value.length<6||zajete)return;
  zajete=true;const p=pin.value,w=await sprawdzPin(p);if(!w)await wejdz(p);zajete=false;
  if(w){pin.value='';kropki();info(w)}
 });
 if(tel)o.addEventListener('click',e=>{const k=e.target.closest&&e.target.closest('[data-kp]');if(!k||zajete)return;const c=k.dataset.kp;info('');pin.value=c==='x'?pin.value.slice(0,-1):pin.value+c;pin.dispatchEvent(new Event('input'))});
 const odcisk=async()=>{
  if(zajete)return;zajete=true;
  try{if(await odciskSprawdz(x.odcisk))await wejdz('');else info('Wpisz PIN.')}
  catch(_){info('Odcisk nie zadziałał. Stuknij „Odblokuj odciskiem” albo wpisz PIN.')}
  zajete=false;
 };
 q('#kl_zap').onclick=()=>{
  const co=coAwaryjne();if(!co)return info('Na tym urządzeniu nie ma hasła, którym można odblokować. Potrzebny jest PIN.');
  pokaz('b');q('#kl_tyt').textContent=co==='haslo'?'Hasło do szyfrowania':'Hasło (token) ze skryptu Google';
 };
 q('#kl_wroc').onclick=()=>pokaz('a');
 q('#kl_ok').onclick=async()=>{
  if(zajete)return;zajete=true;info('Sprawdzam…');
  const t=q('#kl_tok').value,w=await sprawdzSekret(()=>sprawdzAwaryjne(coAwaryjne()==='haslo'?czyszczoneHaslo(t):t.trim()));
  zajete=false;if(w)return info(w);
  pokaz('n');q('#kl_n1').focus();
 };
 q('#kl_nok').onclick=async()=>{
  const a=q('#kl_n1').value.trim(),b=q('#kl_n2').value.trim(),e=nowyPinBlad(a,b);if(e)return info(e);
  if(zajete)return;zajete=true;info('Zapisuję…');
  try{await ustawPin(a)}catch(_){zajete=false;return info('PIN się nie zapisał. Spróbuj jeszcze raz.')}
  await wejdz(a);zajete=false;
  if(!kl().odcisk&&!ZAMK&&await odciskMozliwy()&&await askC('PIN zapisany.\n\nWłączyć też odblokowanie odciskiem palca?','Tak, włącz','Tylko PIN'))AKCJE.kl_odc_wl();
 };
 if(tryb==='nowy'){pokaz('n');q('#kl_n1').focus()}
 else if(x.odcisk){q('#kl_odc').onclick=odcisk;if(document.visibilityState==='visible')odcisk()}
 else pin.focus();
}
// Danych nie da się otworzyć: niczego nie nadpisujemy
function ekranBledu(){
 BLAD=true; ZAMK=true;document.body.classList.add('zamk');let o=$('#klodka');if(!o){o=document.createElement('div');o.id='klodka';document.body.appendChild(o)}
 o.innerHTML='<div class=bx style="text-align:center"><h3>Nie udało się otworzyć danych</h3><p id=kl_info>Nic nie zostało zmienione. Zamknij program i otwórz go jeszcze raz.</p><button class=p id=kl_raz>Spróbuj jeszcze raz</button></div>';
 o.querySelector('#kl_raz').onclick=()=>location.reload();
}

const minelo=()=>{const x=kl();return!!x&&!BLOK_OFF&&Date.now()-OSTATNI_RUCH>=(x.min||5)*60000};
['pointerdown','keydown','touchmove','wheel','input'].forEach(z=>document.addEventListener(z,()=>{if(!ZAMK&&!minelo())OSTATNI_RUCH=Date.now()},{capture:true,passive:true}));
document.addEventListener('visibilitychange',()=>{
 if(!kl())return;
 if(document.visibilityState==='hidden')return document.body.classList.add('zaslona'); // na liście otwartych aplikacji ma być pusto
 if(minelo())zablokuj();
 document.body.classList.remove('zaslona');
});
setInterval(()=>{if(!ZAMK&&minelo())zablokuj()},5000);

// Nowy telefon: Chrome daje znać, że aplikację można zainstalować. Wtedy na górze stoi przycisk. Na laptopie Chrome ma swój własny przy pasku adresu
let INST=null;
const instal=()=>INST?'<button class=p data-a=instal style="width:100%;padding:16px;margin-bottom:8px">📲 Zainstaluj aplikację</button>':'';
const pokazInstal=()=>{const a=$('#instal');if(a)a.innerHTML=instal()};
window.addEventListener('beforeinstallprompt',e=>{if(!/Android/i.test(navigator.userAgent))return;e.preventDefault();INST=e;pokazInstal()});
window.addEventListener('appinstalled',()=>{INST=null;pokazInstal()});
AKCJE.instal=async()=>{const e=INST;INST=null;pokazInstal();if(e)await e.prompt()};

function render(){
 const t=iso(new Date()),w=S.jobs.filter(j=>j.status==='Do umówienia');
 let h='';const ilu=w.filter(j=>!czekamy(j)).length;if(V!=='home')SKOK='';if(V!=='cal')DZ='';if(V!=='set')UST=KAF=SZU=SZUG='';
 $('#nav').innerHTML=[['home','Start'],['cal','Kalendarz'],['jobs','Zlecenia'+(ilu?' <span style="background:var(--r);color:#fff;border-radius:10px;padding:1px 8px">'+ilu+'</span>':'')],['set','Ustawienia']].map(([k,n])=>`<button data-v=${k} class="${V==k?'on':''}">${n}</button>`).join('')+guzikBlokady();
 const old=S.jobs.filter(j=>j.status==='Zaplanowane'&&j.date<t);
 if(V==='home')h=ekranStart(t,w,old);
 if(V==='cal')h=ekranKalendarz(t,w,old);
 if(V==='jobs')h=ekranZlecenia(t,w,old);
 if(V==='set')h=ekranUstawienia(t,w,old);
 h='<div id=instal>'+instal()+'</div><div id=chmura'+(pasek()?' class=uwaga':'')+'>'+goraEkranu()+'</div>'+h;
 PISZE=false;pasekTest();
 $('#app').innerHTML=h;
 if(V==='set')poUstawieniach();
 odswiezOkno();odswiezPanel();
}
const naGore=()=>{if(window.scrollTo)window.scrollTo(0,0)};

/* „Wstecz” przy rozwiniętym kaflu zwija ten kafel, od ostatnio rozwiniętego. Patrzy na to, co jest na ekranie:
   guziki z aria-expanded, listy pod kolorowymi guzikami przypomnień i części okien (details). ROZWK pamięta kolejność rozwijania */
let ROZWK=[];
const notuj=(k,zwin)=>{ROZWK=ROZWK.filter(x=>x!==k);if(!zwin)ROZWK.push(k)};
const kluczRoz=e=>e.dataset.a?e.dataset.a+'|'+(e.dataset.i||''):e.dataset.zam?'zam|'+e.dataset.zam:'d|'+(e.dataset.k||e.dataset.sek||e.dataset.d||'');
function zwinKafel(w){
 if(!w)return false;
 const otw=[...w.querySelectorAll('details[open]')],ukryte=[...w.querySelectorAll('details')].filter(d=>!otw.includes(d)).flatMap(d=>[...d.querySelectorAll('details')]); // rozwinięte w środku zwiniętego: nie widać
 const l=[...w.querySelectorAll('[aria-expanded=true],.pig [aria-pressed=true],details[open]')].filter(x=>!ukryte.includes(x));if(!l.length)return false;
 const e=l.reduce((a,x)=>ROZWK.indexOf(kluczRoz(x))>=ROZWK.indexOf(kluczRoz(a))?x:a),k=kluczRoz(e),{a,i}=e.dataset;
 notuj(k,true);
 if(a)AKCJE[a]({b:e,a,i,j:S.jobs.find(x=>x.id===i)});else if(e.dataset.zam)e.click();else e.open=false;
 // nazwa zwiniętego kafla ma zostać na ekranie
 const n=e.isConnected?e:[...w.querySelectorAll('[aria-expanded],.pig button')].find(x=>kluczRoz(x)===k);
 if(n&&n.scrollIntoView&&n.getBoundingClientRect().top<60)n.scrollIntoView({block:'center'});
 return true;
}
// „Wstecz” najpierw zwija rozwinięty kafel, potem zamyka okno, potem wraca na Start. Zwraca false, gdy pora wychodzić: pokazuje napis, drugie „Wstecz” w ciągu 3 sekund wychodzi
function cofnij(){
 const ovs=document.querySelectorAll('.ov');
 if(!ZAMK&&zwinKafel(ovs.length?ovs[ovs.length-1]:$('#app')))return true;
 if(!ZAMK&&ovs.length){const top=ovs[ovs.length-1];if(top._onPop)top._onPop();else top.remove();return true}
 if(!ZAMK&&V==='cal'&&DZ){zDnia_();return true}
 if(!ZAMK&&V==='set'&&SZU){SZU=SZUG='';render();naGore();return true}
 if(!ZAMK&&V!=='home'){V='home';render();return true}
 isExiting=true; // drugie „Wstecz” wychodzi bez dodatkowych pytań
 const t='Naciśnij jeszcze raz, aby wyjść';
 if(ZAMK){const e=$('#kl_info');if(e)e.textContent=t}else toast(t);
 return false;
}
// Telefon: Chrome sam zgłasza „Wstecz” (CloseWatcher). Działa też bez dotknięcia ekranu, np. zaraz po odcisku.
// Reszta: w historii czeka jeden „strażnik”. Na telefonie Chrome go pomija, jeśli po jego dołożeniu nikt nie dotknął ekranu.
const CZUWA='CloseWatcher' in window&&/Android/i.test(navigator.userAgent||'');
let CZUJKA=null;
function straznik(){
 clearTimeout(straznik.t);isExiting=false;
 if(!CZUWA){if(!history.state||!history.state.straz)history.pushState({straz:true},'');return}
 if(CZUJKA)return;
 CZUJKA=new window.CloseWatcher();
 CZUJKA.onclose=()=>{CZUJKA=null;poCofnieciu(cofnij())};
}
// Po napisie przez 3 sekundy nikt nie pilnuje, więc drugie „Wstecz” naprawdę wychodzi
function poCofnieciu(zostaje){if(zostaje)return straznik();clearTimeout(straznik.t);straznik.t=setTimeout(straznik,3000)}
if(!CZUWA){
 window.addEventListener('popstate',()=>{if(!history.state||!history.state.straz)poCofnieciu(cofnij())});
 if(!history.state||!history.state.straz)history.replaceState({root:true},''); // po odświeżeniu strażnik już jest, drugi dokładałby zbędne „Wstecz”
}
straznik();
document.addEventListener('pointerdown',straznik,true);
window.addEventListener('beforeunload',e=>{if(ZAPIS||!isExiting&&S.cloudDirty&&S.cfg.url&&S.cfg.token){e.preventDefault();e.returnValue=''}});

document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-a],[data-v]');if(!b)return;
 if(b.dataset.v){const v=b.dataset.v;if(V!==v||v==='cal'&&DZ||v==='set'&&(UST||KAF||SZU)){V=v;DZ='';UST=KAF=SZU=SZUG='';render();naGore()}return}
 const a=b.dataset.a,i=b.dataset.i,j=S.jobs.find(x=>x.id===i);
 if(PAN&&b.closest('.pan')&&ZAMYKA_PANEL.has(a))zamknijPanel();
 if(b.hasAttribute('aria-expanded')||b.closest('.pig'))notuj(kluczRoz(b),b.getAttribute(b.hasAttribute('aria-expanded')?'aria-expanded':'aria-pressed')==='true');
 if(AKCJE[a])await AKCJE[a]({b,a,i,j});
});

document.addEventListener('toggle',e=>{const d=e.target,k=d.dataset&&d.dataset.k;if(k)SO[k]=d.open;if(d.tagName==='DETAILS'&&!(d.open&&k&&ROZWK.includes('d|'+k)))notuj(kluczRoz(d),!d.open)},true);

// Przeglądarka ma nie proponować zapisywania ani wpisywania danych w żadnym polu programu
document.addEventListener('focusin',e=>{const p=e.target;if(p.matches&&p.matches('input,textarea')&&!p.hasAttribute('list')&&!p.hasAttribute('autocomplete'))p.setAttribute('autocomplete','off')});

// Pola typu „search” są po to, żeby Chrome nie pokazywał nad klawiaturą klucza do haseł. Esc nie ma ich czyścić, Enter działa jak w zwykłym polu
document.addEventListener('focusin',e=>{const p=e.target;if(p.type==='search'&&p.id!=='jq'&&p.id!=='uq'&&!p.hasAttribute('enterkeyhint'))p.setAttribute('enterkeyhint','next')});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&e.target.type==='search')e.preventDefault()});

document.addEventListener('keydown',e=>{
 if(ZAMK)return;
 if(CZUWA&&e.key==='Escape')return; // na telefonie robi to „Wstecz”
 if(e.target.matches&&e.target.matches('input,textarea,select'))return;
 const ovs=document.querySelectorAll('.ov');
 if(e.key==='Escape'&&ovs.length){
  const top=ovs[ovs.length-1];
  if(top._onPop)top._onPop();
  else if(top.close)top.close();
  else top.remove();
  return;
 }
 if(ovs.length)return;
 if(e.key==='n')jobForm();
 else if(e.key==='f')findForm();
 else if(V==='cal'&&e.key==='ArrowRight'){W++;OPEN='';render()}
 else if(V==='cal'&&e.key==='ArrowLeft'){W--;OPEN='';render()}
});

// Dane są już otwarte: wczytuje je i rysuje program
function ruszaj(){wczytajDane();wczytajWspolne();sprzatnijPary();render();startSynchro();poZapisie()}
// Start: najpierw kłódka albo ustawienie PIN-u, potem dane. Pierwsze otwarcie v3.80 szyfruje to, co leżało zwykłym tekstem
async function otworzProgram(){
 let blad=null;
 try{STAN=(await skrytka.czytaj(['stan'])).stan||null}catch(e){blad=e}
 if(blad&&localStorage.getItem(K_ZNAK))return ekranBledu();
 const zaloz=async pin=>{
  // druga karta mogła już zaszyfrować dane
  if((await skrytka.czytaj(['stan'])).stan?.gotowe)return location.reload();
  const lap=LAPTOP&&!!pin; // po odcisku nie ma PIN-u, więc klucz jak w telefonie
  try{await zalozSejf(pin,lap);if(lap)klZapisz({...kl(),sol:undefined,pin:undefined})}
  catch(_){SEJF=STAN=SUROWY=null;PAM={};setTimeout(()=>toast('Nie udało się zaszyfrować danych w urządzeniu. Są całe, spróbuję przy następnym otwarciu'),1500)}
  ruszaj();
 };
 if(STAN&&STAN.gotowe){
  if(naLaptopie()){if(!kl())klZapisz({min:5});PO_KLODCE=async()=>{await otworzSejf();ruszaj()};return zablokuj()}
  zablokuj(kl()?'pin':'nowy');
  try{await otworzSejf();ruszaj()}catch(_){ekranBledu()}
  return;
 }
 STAN=null;
 PO_KLODCE=blad?async()=>ruszaj():zaloz;
 zablokuj(kl()?'pin':'nowy');
}
// Laptop: program działa w jednym oknie naraz (skrót na pulpicie i guzik w Budżecie otwierają go w tym samym Chrome).
// Pierwsze okno trzyma blokadę Chrome. Znika sama razem z oknem, także po zawieszeniu laptopa, i nie potrzebuje internetu.
// Drugie okno pokazuje tylko napis i nie wczytuje danych. Gdy pierwsze się zamknie, otwiera się tu normalnie
const OKNO_BL='organizer-gps-okno',trzymaj=()=>new Promise(()=>{});
async function jednoOkno(){
 const l=LAPTOP&&navigator.locks;if(!l)return;
 // chwila zapasu: przy odświeżeniu strony poprzednia jeszcze oddaje blokadę
 const wez=o=>new Promise((ok,nie)=>l.request(OKNO_BL,o,()=>{ok(true);return trzymaj()}).catch(nie));
 const kon=new AbortController(),t=setTimeout(()=>kon.abort(),700);
 try{await wez({signal:kon.signal});clearTimeout(t);return}catch(_){clearTimeout(t);if(!kon.signal.aborted)return} // blokady nie ma w tej przeglądarce: program działa jak dawniej
 ZAMK=true;document.body.classList.add('zamk');
 const o=document.createElement('div');o.id='klodka';
 o.innerHTML='<div class=bx style="text-align:center"><div style="font-size:44px">🗔</div><h3 style="margin:6px 0 12px">Organizer GPS jest już otwarty w drugim oknie</h3><p style="margin:0">Zamknij tamto albo wróć do niego.</p></div>';
 document.body.appendChild(o);
 await wez({});
 o.remove();ZAMK=false;OSTATNI_RUCH=Date.now();document.body.classList.remove('zamk');
}
pilnujPlikow();
jednoOkno().then(otworzProgram);

// Laptop, okno bez paska adresu: Chrome nie zawsze pamięta duże okno, więc przy każdym otwarciu rozciągamy je sami.
// Sprawdzamy trzy razy, bo Chrome potrafi zmniejszyć okno chwilę po otwarciu. Potem zmniejszone w trakcie pracy zostaje małe, także po odświeżeniu strony.
// Zwykłej karty i telefonu to nie dotyczy
const K_OKNO='petla3-okno';
function rozciagnijOkno(){
 try{
  if(!matchMedia('(display-mode: standalone)').matches||!matchMedia('(pointer: fine)').matches||screen.availWidth<900)return;
  if(outerWidth>=screen.availWidth-20&&outerHeight>=screen.availHeight-20)return;
  moveTo(screen.availLeft||0,screen.availTop||0);resizeTo(screen.availWidth,screen.availHeight);
 }catch(_){}
}
try{
 window.addEventListener('pagehide',()=>{try{sessionStorage.setItem(K_OKNO,Date.now())}catch(_){}});
 if(Date.now()-(+sessionStorage.getItem(K_OKNO)||0)>10000){rozciagnijOkno();setTimeout(rozciagnijOkno,500);setTimeout(rozciagnijOkno,1500)}
}catch(_){}
