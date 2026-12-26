// Zakładki, przyciski, Wstecz, zamykanie
async function promptExit(){
 if(isExiting)return;
 if(S.cloudDirty&&S.cfg?.url&&S.cfg?.token){
  const res=await new Promise(resolve=>{
   const o=document.createElement('div');o.className='ov';o.style.zIndex=45;
   o.innerHTML=`<div class=bx>
    <p style="font-weight:800;font-size:17px;margin:0 0 8px">☁️ Niezsynchronizowane zmiany</p>
    <p style="font-size:14px;color:var(--m);line-height:1.5;margin:0 0 14px">Wprowadziłeś zmiany w zleceniodawcach, godzinach lub kalendarzu, które nie są jeszcze wysłane na Dysk Google.<br><br>Czy wysłać kopię przed wyjściem?</p>
    <div class=row style="flex-direction:column;gap:8px">
      <button class=p id=c_send style="padding:14px;text-align:center;font-size:15px">☁️ Wyślij na Dysk i wyjdź</button>
      <button id=c_exit style="background:#475569;padding:12px;text-align:center">Wyjdź bez wysyłania</button>
      <button id=c_stay style="background:#1e293b;border:1px solid #475569;padding:12px;text-align:center">Zostań</button>
    </div>
   </div>`;
   document.body.appendChild(o);
   let resolved=false;
   const cleanup=v=>{if(resolved)return;resolved=true;o.remove();resolve(v)};
   o._onPop=()=>cleanup('stay');
   o.querySelector('#c_send').onclick=()=>cleanup('send');
   o.querySelector('#c_exit').onclick=()=>cleanup('exit');
   o.querySelector('#c_stay').onclick=()=>cleanup('stay');
  });

  if(res==='stay'){
   return;
  }
  if(res==='send'){
   toast('Wysyłanie na Dysk Google…');
   try{
    const przed=nrZmiany,d=await gcall({action:'save',baseVersion:S.cloudVer||'0',data:S});
    S.cloudVer=d.version;S.cloudSyncedAt=new Date().toISOString();S.cloudDirty=nrZmiany!==przed;save(false);render();
    if(S.cloudDirty)return toast('✔ Wysłano. W trakcie doszły nowe zmiany, wyślij jeszcze raz');
   }catch(err){toast(err.message==='conflict'?'Na Dysku jest inna wersja – wyślij z Ustawień':'Nie wysłano: '+err.message);render();return}
  }
  doImmediateExit();
 }else{
  const ok=await askC('Czy na pewno chcesz wyjść z aplikacji?','Tak, wyjdź','Zostań');
  if(ok)doImmediateExit();
 }
}

function doImmediateExit(){
 isExiting=true;
 window.close();
 history.go(-2);
 setTimeout(()=>{window.close();isExiting=false;straznik();toast('Możesz teraz zamknąć aplikację')},600);
}

function render(){
 const t=iso(new Date()),w=S.jobs.filter(j=>j.status==='Do umówienia');
 let h='';
 $('#nav').innerHTML=[['home','Start'],['cal','Kalendarz'],['jobs','Zlecenia'+(w.length?' <span style="background:var(--r);color:#fff;border-radius:10px;padding:1px 8px">'+w.length+'</span>':'')],['set','Ustawienia']].map(([k,n])=>`<button data-v=${k} class="${V==k?'on':''}">${n}</button>`).join('');
 const old=S.jobs.filter(j=>j.status==='Zaplanowane'&&j.date<t);
 if(V==='home')h=ekranStart(t,w,old);
 if(V==='cal')h=ekranKalendarz(t,w,old);
 if(V==='jobs')h=ekranZlecenia(t,w,old);
 if(V==='set')h=ekranUstawienia(t,w,old);
 if(V!=='set'&&S.cloudDirty&&S.cfg.url&&S.cfg.token)h='<button data-a=csave style="width:100%;background:var(--y);color:#1c1100;margin-bottom:8px">☁️ Masz niewysłane zmiany – wyślij na Dysk</button>'+h;
 $('#app').innerHTML=h;
 document.body.classList.toggle('h',V==='home'||V==='cal');
 if(V==='set')poUstawieniach();
}

// „Wstecz”: w historii zawsze czeka jeden „strażnik”. Cofnięcie zamyka okno, potem wraca na Start, potem pyta o wyjście.
function straznik(){if(!history.state||!history.state.straz)history.pushState({straz:true},'')}
window.addEventListener('popstate',async()=>{
 if(isExiting)return;
 straznik();
 const ovs=document.querySelectorAll('.ov');
 if(ovs.length){const top=ovs[ovs.length-1];if(top._onPop)top._onPop();else top.remove();return}
 if(V!=='home'){V='home';render();return}
 await promptExit();
});
history.replaceState({root:true},'');
straznik();
document.addEventListener('pointerdown',straznik,true);
window.addEventListener('beforeunload',e=>{if(!isExiting&&S.cloudDirty&&S.cfg.url&&S.cfg.token){e.preventDefault();e.returnValue=''}});

document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-a],[data-v]');if(!b)return;
 if(b.dataset.v){if(V!==b.dataset.v){V=b.dataset.v;render()}return}
 const a=b.dataset.a,i=b.dataset.i,j=S.jobs.find(x=>x.id===i);
 if(AKCJE[a])await AKCJE[a]({b,a,i,j});
});

document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.k;if(k)SO[k]=e.target.open},true);

document.addEventListener('keydown',e=>{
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

render();