/* SAMOCHÓD, same rachunki. Ten sam plik jest w Organizerze GPS (samochod-licz.js) i w Budżecie (samochod_licz.js): zmieniać w obu naraz.
   auto = {t: kiedy wpisane, n: nazwa, sp: litry na 100 km, pal: ON | PB95 | LPG, cena: własna cena albo brak}
   ceny = [[dzień, ON, PB95, LPG, VAT ON, VAT PB95, VAT LPG]], co tydzień, od najstarszej */
const AutoLicz=(()=>{
 const PAL=[['ON','Diesel (ON)'],['PB95','Benzyna 95'],['LPG','Gaz (LPG)']],nrP=p=>Math.max(PAL.findIndex(x=>x[0]===p),0);
 // VAT na benzynę i olej napędowy: 8% w tych okresach (pakiet „Ceny Paliwa Niżej”, sprawdzone 1.01.2027), poza nimi 23%. Gaz zawsze 23%
 const VAT8=[['2026-03-31','2026-06-30'],['2026-08-17','2026-08-31'],['2026-10-03','2027-01-31']],ZNANE='2027-01-31';
 const wiersz=(ceny,d)=>{let w=null;for(const x of ceny||[])if(x[0]<=d)w=x;return w||(ceny||[])[0]||null};
 // Po ostatnim znanym dniu stawkę mówią cotygodniowe dane Komisji Europejskiej. Bez nich 23%
 const vat=(pal,d,ceny)=>{if(pal==='LPG')return.23;if(d<=ZNANE)return VAT8.some(([a,b])=>d>=a&&d<=b)?.08:.23;const w=wiersz(ceny,d);return w&&w[0]>ZNANE&&w[4+nrP(pal)]===8?.08:.23};
 const srednia=(pal,d,ceny)=>{const w=wiersz(ceny,d);return w?w[1+nrP(pal)]:0};
 // Kilometry z danych Organizera: kmd = {dzień: {w: wykonane, c: cały dzień, bw, bc: przejazdy bez km, mw, mc: minuty jazdy}, 'j:'+id: {c, b, m}}
 const kmDane=S=>{const K=S.kmd||{};return{km:Object.keys(K).filter(k=>/^\d/.test(k)).sort().map(d=>({d,w:K[d].w,c:K[d].c,bw:K[d].bw,bc:K[d].bc,mw:K[d].mw||0,mc:K[d].mc||0})),
  kn:(S.jobs||[]).filter(j=>j.status==='Do umówienia').map(j=>{const x=K['j:'+j.id];return{z:j.id,c:x?x.c:0,b:x?x.b:2,m:x&&x.m||0,doj:+j.trav||0}})}};
 /* km, kn jak wyżej, doj = [{d, w: 1 wykonane | 0 zaplanowane, c: kwota netto}], g = {w, z, u}: które grupy liczyć.
    Zlecenia bez terminu wchodzą, gdy okres obejmuje dzisiaj albo dalej, każde jako osobny wyjazd tam i z powrotem.
    koszt = paliwo po odliczeniu połowy VAT, brutto = tyle na stacji, min = minuty jazdy, godz = ile zostaje za godzinę jazdy */
 function wynik({km,kn,doj,auto,ceny,od,dok,g,dzis}){
  const r={km:0,bez:0,min:0,godz:0,brutto:0,koszt:0,zap:0,plus:0,ile:{w:0,z:0,u:0}},a=auto||{},sp=+a.sp||0;
  const jazda=(d,ile,bez,min)=>{r.km+=ile;r.bez+=bez;r.min+=min||0;const c=ile*sp/100*(+a.cena||srednia(a.pal,d,ceny)),v=vat(a.pal,d,ceny);r.brutto+=c;r.koszt+=c*(1-v/(1+v)/2)};
  (km||[]).forEach(x=>{if(x.d<od||x.d>dok)return;const pl=Math.max(x.c-x.w,0),bp=Math.max(x.bc-x.bw,0);r.ile.w+=x.w;r.ile.z+=pl;
   if(g.w&&g.z)jazda(x.d,x.c,x.bc,x.mc);else if(g.w)jazda(x.d,x.w,x.bw,x.mw);else if(g.z)jazda(x.d,pl,bp,Math.max((x.mc||0)-(x.mw||0),0))});
  (doj||[]).forEach(x=>{if(x.d>=od&&x.d<=dok&&(x.w?g.w:g.z))r.zap+=x.c});
  if(dok>=dzis)(kn||[]).forEach(x=>{r.ile.u+=x.c;if(g.u){jazda(dzis,x.c,x.b,x.m);r.zap+=x.doj}});
  r.plus=r.zap-r.koszt;r.godz=r.min>0?r.plus/r.min*60:0;r.gotowe=sp>0&&(+a.cena>0||(ceny||[]).length>0);return r;
 }
 const ADRES='https://raw.githubusercontent.com/marcinlange19-art/ORGANIZER-GPS/ceny/ceny.json';
 const dobre=x=>x&&Array.isArray(x.t)&&x.t.length&&x.t.every(w=>/^\d{4}-\d\d-\d\d$/.test(w[0])&&w.slice(1,4).every(c=>c>1&&c<20))?x.t:null;
 const pobierz=async()=>{const r=await fetch(ADRES,{cache:'no-cache'});return r.ok?dobre(await r.json()):null};
 // Wygrywa nowszy wpis
 const nowsze=(a,b)=>!a?b:!b?a:(+b.t||0)>(+a.t||0)?b:a;
 return{ceny:[],PAL,vat,srednia,wiersz,kmDane,wynik,pobierz,dobre,nowsze};
})();
if(typeof module!=='undefined')module.exports={AutoLicz};
