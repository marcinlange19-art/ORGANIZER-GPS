// Kontrahenci, cennik, magazyn
const ordName=n=>{const o=S.ords.find(x=>x.n.toLowerCase()===String(n).toLowerCase());return o?o.n:n};

const addOrd=n=>{if(n&&!S.ords.some(o=>o.n.toLowerCase()===n.toLowerCase()))S.ords.push({n})};

const addCity=c=>{c=normCity(c);if(c&&c!==S.base&&!(c in S.cities)){S.cities[c]=BASE;if(S.cfg.url&&S.cfg.token)gFetchPair(baza(),c).then(()=>{if(V!=='set')render()}).catch(()=>{})}};

const ordIn=j=>{
 const L=S.ords.filter(x=>!x.arch).map(x=>x.n);
 if(j.ord&&!L.includes(j.ord))L.push(j.ord);
 return`<label>Zleceniodawca (Kontrahent)</label>
 <select id=osel>
   <option value="" ${j.ord?'':'selected'} disabled>– wybierz kontrahenta –</option>
   ${L.map(n=>`<option${n===j.ord?' selected':''}>${esc(n)}</option>`).join('')}
   <option value="__new">＋ Nowy kontrahent…</option>
 </select>
 <input id=ord type=search placeholder="Nazwa nowego kontrahenta" value="${esc(j.ord)}" style="display:none">`;
};

// Czy firma zwykle płaci za dojazd. Na początku wszyscy, zmienia się to w Ustawieniach przy zleceniodawcy.
// Decyduje tylko o tym, co jest zaznaczone na początku
const placiDojazd=n=>{const o=S.ords.find(x=>x.n===n);return o&&'doj' in o?!!o.doj:true};
AKCJE.odoj=async({i})=>{const o=S.ords.find(x=>x.n===i);if(!o)return;o.doj=!placiDojazd(i);save();render();toast(i+': dojazd '+(o.doj?'włączony':'wyłączony')+' w nowych zleceniach')};

function bindOrd(o,cb){
 const sel=o.querySelector('#osel'),inp=o.querySelector('#ord');
 sel.onchange=()=>{
  if(sel.value==='__new'){inp.style.display='block';inp.value='';inp.focus()}
  else{inp.style.display='none';inp.value=sel.value}
  if(cb)cb();
 };
 inp.onchange=()=>{if(cb)cb()};
}

function stk(p,n){
 // pw: jak było przed „Wykonane”, kl: kiedy kliknięto (większe = później)
 if(n.status!=='Wykonane'){delete n.pw;delete n.kl}else if(!p||p.status!=='Wykonane')n.kl=Math.max(Date.now(),...S.jobs.map(x=>(x.kl||0)+1));
 const g=x=>S.ords.find(o=>o.n===x.ord);
 if(p&&p.used){const o=g(p);if(o&&o.stock&&p.dev in o.stock)o.stock[p.dev]+=+p.qty||1;n.used=false}
 if(n.status==='Wykonane'&&n.dev){const o=g(n);if(o&&o.stock&&n.dev in o.stock){o.stock[n.dev]-=+n.qty||1;n.used=true}}
 // faktura: 'nie' = do wystawienia, data = wystawiona. Brak pola przy wykonanym = zrobione przed v3.73, uznane za zafakturowane
 if(n.status!=='Wykonane')delete n.fv;else if(!p||p.status!=='Wykonane')n.fv='nie';
}

const short=j=>{
 const o=S.ords.find(x=>x.n===j.ord);
 if(!j.dev||j.status!=='Zaplanowane'||!o||!o.stock||!(j.dev in o.stock))return false;
 return S.jobs.filter(x=>x.ord===j.ord&&x.dev===j.dev&&x.status==='Zaplanowane'&&x.date<=j.date).reduce((a,x)=>a+(+x.qty||1),0)>o.stock[j.dev];
};

const stockSum=o=>o.stock&&Object.keys(o.stock).length?'<br><small>📦 '+Object.entries(o.stock).map(([k,n])=>esc(k)+': '+(n<=0?'<b style="color:var(--r)">'+n+'</b>':n)).join(' · ')+'</small>':'';

function priceForm(n){
 const od=S.ords.find(x=>x.n===n),row=p=>`<div class=row2><input type=search placeholder="Usługa" value="${esc(p.n)}"><input type=number step=.01 inputmode=decimal placeholder="zł" value="${p.p??''}"><input type=number step=.25 placeholder="h" value="${p.h??''}"></div>`;
 const o=modal(`<h3>Cennik: ${esc(n)}</h3><label>Domyślny upust / rabat (%)</label><input id=disc type=number min=0 max=99 value="${od.disc||0}"><small>Usługa · cena netto bez upustu (zł) · czas (h)</small><div id=rows>${(od.prices||[]).map(row).join('')}${row({})}</div><div class=row><button id=more>＋ Nowa pozycja</button></div><div class=row><button class=d id=delm>🗑 Usuń</button><button id=x>Anuluj</button><button class=p id=ok>Zapisz cennik</button></div>`);
 bindUsuwanie(o);
 o.querySelector('#more').onclick=()=>o.querySelector('#rows').insertAdjacentHTML('beforeend',row({}));
 o.querySelector('#ok').onclick=()=>{
  od.disc=Math.min(Math.max(+v(o,'disc')||0,0),99);
  od.prices=[...o.querySelectorAll('#rows .row2')].map(r=>{const i=r.querySelectorAll('input');return{n:i[0].value.trim(),p:+i[1].value||0,h:+i[2].value>0?+i[2].value:null}}).filter(x=>x.n);
  save();o.close();render();toast('Zapisano cennik dla: '+n);
 };
}

function stockForm(n){
 const od=S.ords.find(x=>x.n===n),row=(k,c)=>`<div class=row2 style="grid-template-columns:2fr 1fr"><input type=search placeholder="Typ urządzenia" value="${esc(k)}"><input type=number placeholder="szt." value="${c??''}"></div>`;
 const o=modal(`<h3>Magazyn: ${esc(n)}</h3><small>Typ urządzenia · ile sztuk masz na stanie. Po „Wykonane" liczba sama się zmniejsza.</small><div id=rows>${Object.entries(od.stock||{}).map(([k,c])=>row(k,c)).join('')}${row('','')}</div><div class=row><button id=more>＋ Nowy typ</button></div><div class=row><button class=d id=delm>🗑 Usuń</button><button id=x>Anuluj</button><button class=p id=ok>Zapisz magazyn</button></div>`);
 bindUsuwanie(o);
 o.querySelector('#more').onclick=()=>o.querySelector('#rows').insertAdjacentHTML('beforeend',row('',''));
 o.querySelector('#ok').onclick=()=>{
  const st={},poz=[...o.querySelectorAll('#rows .row2')].map(r=>{const i=r.querySelectorAll('input');return[i[0].value.trim(),+i[1].value||0]}).filter(x=>x[0]);
  const dwa=poz.find((x,k)=>poz.findIndex(y=>y[0]===x[0])!==k);
  if(dwa)return toast('„'+dwa[0]+'” jest wpisane dwa razy. Zostaw jedną pozycję albo zmień nazwę');
  poz.forEach(x=>st[x[0]]=x[1]);
  od.stock=st;save();o.close();render();toast('Zaktualizowano magazyn dla: '+n);
 };
}

function ordEditForm(oldName){
 const od=S.ords.find(x=>x.n===oldName);if(!od)return;
 const o=modal(`<h3>✏ Edytuj kontrahenta</h3>
<label>Nazwa kontrahenta / firmy</label>
<input id=new_ord_name type=search value="${esc(od.n)}">
<label>Domyślny upust / rabat (%)</label>
<input id=new_ord_disc type=number min=0 max=99 value="${od.disc||0}">
<label for=new_ow>Osobny wyjazd do 50 km opłaca się od (zł)</label>
<input id=new_ow type=number inputmode=decimal min=0 value="${od.ow||''}">
<label for=new_owd>Osobny wyjazd dalej niż 50 km opłaca się od (zł)</label>
<input id=new_owd type=number inputmode=decimal min=0 value="${od.owd||''}">
<div style="margin-top:10px">${wlacznik('new_wn',od.wn,'Ten sam numer w kilku zleceniach','program nie ostrzega, że numer się powtarza')}</div>
<small style="color:var(--m);display:block;margin-top:4px">Zmiana nazwy bezpiecznie zaktualizuje wszystkie dotychczasowe zlecenia w Twojej historii oraz zachowa powiązany cennik i magazyn.</small>
<div class=row style="margin-top:12px"><button id=x>Anuluj</button><button class=p id=ok>Zapisz zmiany</button></div>`);

 o.querySelector('#ok').onclick=async()=>{
  const newName=v(o,'new_ord_name');
  const newDisc=Math.min(Math.max(+v(o,'new_ord_disc')||0,0),99);
  if(!newName)return toast('Wpisz nazwę kontrahenta');
  if(newName.toLowerCase()!==oldName.toLowerCase()&&S.ords.some(x=>x.n.toLowerCase()===newName.toLowerCase()))return toast('Kontrahent o takiej nazwie już istnieje');
  
  if(newName!==oldName){
   const count=S.jobs.filter(j=>j.ord===oldName).length;
   if(count>0&&!await askC(`Zmieniasz nazwę z „${oldName}” na „${newName}”.\n\nZaktualizować nazwę w ${count} zleceniach w historii?`,'Tak, zaktualizuj','Anuluj'))return;
   od.dawne=[...new Set([...(od.dawne||[]),oldName])]; // przy łączeniu z Dyskiem wiadomo, że to ta sama firma
   if(FIRMA===od.n)FIRMA=newName;
   od.n=newName;
   S.jobs.forEach(j=>{if(j.ord===oldName)j.ord=newName});
  }
  od.disc=newDisc;
  ['ow','owd'].forEach(k=>{const w=Math.max(+v(o,'new_'+k)||0,0);if(w)od[k]=w;else delete od[k]});
  if(o.querySelector('#new_wn').checked)od.wn=true;else delete od.wn;
  save();o.close();render();toast('✔ Zaktualizowano dane kontrahenta');
 };
}

AKCJE.price=async({b,a,i,j})=>{priceForm(i);};

AKCJE.stock=async({b,a,i,j})=>{stockForm(i);};

AKCJE.oedit=async({b,a,i,j})=>{ordEditForm(i);};

AKCJE.oadd=async({b,a,i,j})=>{
  const nm=$('#newo').value.trim();
  if(!nm)return toast('Wpisz nazwę');
  if(S.ords.some(x=>x.n.toLowerCase()===nm.toLowerCase()))return toast('Taki zleceniodawca już jest');
  S.ords.push({n:nm});save();render();toast('Dodano: '+nm);
 };

AKCJE.oarch=async({b,a,i,j})=>{const o=S.ords.find(x=>x.n===i);o.arch=!o.arch;save();render()};

AKCJE.odel=async({b,a,i,j})=>{if(S.jobs.some(x=>x.ord===i))return toast('Ma zlecenia – użyj „Ukryj", wtedy historia zachowa nazwę');const od=S.ords.find(x=>x.n===i)||{},cn=(od.prices||[]).length,mg=Object.keys(od.stock||{}).length;if(await askC('Usunąć zleceniodawcę '+i+'?'+(cn||mg?'\n\nZniknie też jego '+[cn&&'cennik (pozycji: '+cn+')',mg&&'magazyn (pozycji: '+mg+')'].filter(Boolean).join(' i ')+'.':''),'Tak, usuń')){S.ords=S.ords.filter(x=>x.n!==i);save();render()}};

// „Usuń”: pokazuje ptaszki, drugie kliknięcie kasuje zaznaczone i zapisuje
function bindUsuwanie(o){
 const btn=o.querySelector('#delm');
 btn.onclick=async()=>{
  const boxes=[...o.querySelectorAll('[data-del]')];
  if(!boxes.length){
   o.querySelectorAll('#rows .row2').forEach(r=>{
    if(!r.querySelector('input').value.trim())return;
    r.insertAdjacentHTML('beforebegin','<label style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type=checkbox data-del style="width:22px;height:22px;margin:0"> usuń poniższą</label>');
   });
   btn.textContent='🗑 Usuń zaznaczone';return;
  }
  const sel=boxes.filter(b=>b.checked);
  if(sel.length&&!await askC('Usunąć zaznaczone pozycje: '+sel.length+'?','Tak, usuń'))return;
  sel.forEach(b=>{
   const lbl=b.closest('label');
   if(!lbl)return;
   let el=lbl.nextElementSibling;
   while(el&&!el.classList?.contains('row2'))el=el.nextElementSibling;
   if(el)el.remove();
   lbl.remove();
  });
  boxes.forEach(b=>b.closest('label')?.remove());
  btn.textContent='🗑 Usuń';
  if(sel.length)o.querySelector('#ok').click();
 };
}