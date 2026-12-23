const APP_VERSION='v3.19',K='petla3',BASE=45,ST=['Do umówienia','Zaplanowane','Wykonane','Anulowane przez zleceniodawcę'];
let S=JSON.parse(localStorage.getItem(K)||'null')||{jobs:[],blocks:[],ords:[],cities:{'Świecie':75}};
let V='home',W=0,OPEN='',SO={},JQ='',jqTimer=null,isExiting=false;

const save=(dirty=true)=>{if(dirty)S.cloudDirty=true;localStorage.setItem(K,JSON.stringify(S))};
const $=s=>document.querySelector(s);
const esc=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fh=h=>{const m=Math.round(h*60),a=m/60|0,b=m%60;return a?a+' h'+(b?' '+b+' min':''):b+' min'},fhi=h=>{const m=Math.round(h*60);return(m/60|0)+':'+String(m%60).padStart(2,'0')};
const ph=t=>{t=String(t||'').trim().toLowerCase().replace(',','.');let m;if(m=t.match(/^(\d+):(\d{1,2})$/))return +m[1]+ +m[2]/60;if(m=t.match(/^(\d+(?:\.\d+)?)\s*(?:h|godz\w*)\s*(\d+)?\s*(?:m|min\w*)?$/))return +m[1]+(+m[2]||0)/60;if(m=t.match(/^(\d+(?:\.\d+)?)\s*(?:m|min\w*)$/))return +m[1]/60;if(/^\d+(\.\d+)?$/.test(t)){const x=+t;return x>12?x/60:x}return 1};
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
OPEN=iso(new Date());S.pairs=S.pairs||{};S.cfg=S.cfg||{};S.base=S.base||'Bydgoszcz';

// --- Moduł Etatu: konfiguracja domyślna z elastycznymi godzinami i trybem ---
S.etat=S.etat||{};
S.etat.active=!!S.etat.active;
S.etat.mode=S.etat.mode||'cycle';
S.etat.workplace=S.etat.workplace||'Brzoza';
S.etat.mornDepart=S.etat.mornDepart||'14:00';
S.etat.satDepart=S.etat.satDepart||'14:00';
S.etat.targetArrival=S.etat.targetArrival||'13:45';
S.etat.cycleStart=S.etat.cycleStart||'2025-01-06';
S.etat.cycleType=S.etat.cycleType||'morn';
S.etat.days=S.etat.days||{};

const dt=s=>new Date(s+'T12:00:00'),add=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return iso(d)};
const DN=['Nd','Pn','Wt','Śr','Cz','Pt','So'],lab=s=>DN[dt(s).getDay()]+' '+s.slice(8)+'.'+s.slice(5,7);
const hm=h=>{const m=Math.round(h*60);return pad(m/60|0)+':'+pad(m%60)},tm=x=>{const[h,m]=x.split(':');return +h+m/60};
// Eliminacja błędu zmiennoprzecinkowego (Ś6): bezpieczne zaokrąglenie do 5 minut w górę
const ceil5=h=>Math.ceil((Math.round(h*60)-1e-5)/5)*5/60;

function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',3500)}
const HC={};function hol(y){if(HC[y])return HC[y];const a=y%19,b=y/100|0,c=y%100,d=b/4|0,e=b%4,f=(b+8)/25|0,g=(b-f+1)/3|0,h=(19*a+b-d-g+15)%30,i=c/4|0,k=c%4,l=(32+2*e+2*i-h-k)%7,m=(a+11*h+22*l)/451|0,mo=(h+l-7*m+114)/31|0,da=(h+l-7*m+114)%31+1,E=iso(new Date(y,mo-1,da,12)),o={};
[[y+'-01-01','Nowy Rok'],[y+'-01-06','Trzech Króli'],[E,'Wielkanoc'],[add(E,1),'Poniedziałek Wielkanocny'],[y+'-05-01','1 maja'],[y+'-05-03','3 maja'],[add(E,49),'Zielone Świątki'],[add(E,60),'Boże Ciało'],[y+'-08-15','15 sierpnia'],[y+'-11-01','Wszystkich Świętych'],[y+'-11-11','11 listopada'],[y>=2025?y+'-12-24':'','Wigilia'],[y+'-12-25','Boże Narodzenie'],[y+'-12-26','Drugi dzień świąt']].forEach(([k,v])=>{if(k)o[k]=v});return HC[y]=o}
const hol1=s=>hol(+s.slice(0,4))[s];
const pr=(ord,what)=>{const od=S.ords.find(x=>x.n===ord),it=od&&(od.prices||[]).find(p=>p.n===what);return it?{h:it.h,p:Math.round(it.p*(1-(od.disc||0)/100)*100)/100}:null};
function learn(n){const od=S.ords.find(x=>x.n===n.ord);if(od&&n.what&&n.price>0&&!(od.prices||[]).some(p=>p.n===n.what)){od.prices=od.prices||[];od.prices.push({n:n.what,p:Math.round(n.price/(1-Math.min(od.disc||0,99)/100)*100)/100,h:n.h})}}
function stk(p,n){const g=x=>S.ords.find(o=>o.n===x.ord);
 if(p&&p.used){const o=g(p);if(o&&o.stock&&p.dev in o.stock)o.stock[p.dev]+=+p.qty||1;n.used=false}
 if(n.status==='Wykonane'&&n.dev){const o=g(n);if(o&&o.stock&&n.dev in o.stock){o.stock[n.dev]-=+n.qty||1;n.used=true}}}
const short=j=>{const o=S.ords.find(x=>x.n===j.ord);if(!j.dev||j.status!=='Zaplanowane'||!o||!o.stock||!(j.dev in o.stock))return false;
 return S.jobs.filter(x=>x.ord===j.ord&&x.dev===j.dev&&x.status==='Zaplanowane'&&x.date<=j.date).reduce((a,x)=>a+(+x.qty||1),0)>o.stock[j.dev]};
const stockSum=o=>o.stock&&Object.keys(o.stock).length?'<br><small>📦 '+Object.entries(o.stock).map(([k,n])=>esc(k)+': '+(n<=0?'<b style="color:var(--r)">'+n+'</b>':n)).join(' · ')+'</small>':'';
const dayRev=(s,ex)=>jobsOf(s,ex).reduce((a,j)=>a+(+j.price||0)+(+j.trav||0),0);
const ml=s=>dt(s).toLocaleDateString('pl-PL',{month:'long',year:'numeric'}),mon=s=>add(s,-((dt(s).getDay()+6)%7));
function wsum(m){let z=0,h=0,d=0;for(let i=0;i<7;i++){const s=add(m,i),js=jobsOf(s);if(js.length){d++;z+=js.reduce((a,j)=>a+(+j.price||0)+(+j.trav||0),0);h+=load(s).tot}}return`<small>Tydzień: <b>${Math.round(z)} zł</b> · ${fh(h)} · dni z pracą: ${d}${h?' · '+Math.round(z/h)+' zł/h':''}</small>`}
const pcol=x=>x<500?['#be123c','#fff']:x<1000?['#f59e0b','#1c1100']:x<1500?['#059669','#fff']:['#065f46','#fff'];
function rev(js,L){const m=js.reduce((a,j)=>a+(+j.price||0)+(+j.trav||0),0);if(!m)return'';const[b,f]=pcol(m);return`<span style="background:${b};color:${f};padding:3px 9px;border-radius:8px;font-weight:800">${Math.round(m)} zł · ${L.tot?Math.round(m/L.tot):0} zł/h</span> `}

// --- Normalizacja nazw miejscowości ---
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

const isSolid=n=>/^solid/i.test(String(n||'').trim());

const fold=t=>String(t).toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const splitCity=t=>{t=String(t||'').trim();const f=fold(t),L=[...new Set([S.base,wp(),...Object.keys(S.cities),...S.jobs.map(j=>j.city)])].filter(Boolean).sort((a,b)=>b.length-a.length);for(const c of L){const fc=fold(c);if(f.length>fc.length&&f.startsWith(fc)&&/[\s,]/.test(f[fc.length]))return{city:c,addr:t.slice(c.length).replace(/^[\s,]+/,'')}}return null};