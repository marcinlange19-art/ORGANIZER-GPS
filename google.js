// Dysk Google, mapy i czasy przejazdów
const W_SIECI = new Set(); // trwające pytania o czasy i adresy
async function gcall(bodyData, config = S.cfg) {
  const znak = { t: ['matrix', 'geocode'].includes(bodyData.action) ? Date.now() : 0 };
  W_SIECI.add(znak);
  try { return await gcall1(bodyData, config); } finally { W_SIECI.delete(znak); }
}
async function gcall1(bodyData, config) {
  if (!config.url || !config.token) {
    throw new Error('uzupełnij adres i token w Ustawieniach');
  }
  const response = await fetch(config.url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ token: config.token, ...bodyData })
  });
  const data = await response.json();
  if (!data.ok) {
    throw new Error(data.error || 'błąd');
  }
  return data;
}

// Miejscowości o tej samej nazwie rozróżniamy punktem na mapie (S.geo), np. „Ślesin” i „Ślesin (nakielski)”
const miejsce = c => { const p = punkt(c); return p ? (+p.lat).toFixed(5) + ',' + (+p.lng).toFixed(5) : c; };
const kmMiedzy = (a, b) => Math.hypot((a.lng - b.lng) * 111.3 * Math.cos(a.lat * Math.PI / 180), (a.lat - b.lat) * 111.3);
const bezDopisku = c => String(c).replace(/ \([^)]*\)$/, '');
const opisRegionu = r => [r.county && r.county !== r.city ? 'powiat ' + r.county : '', r.province || ''].filter(Boolean).join(', ');

// Nazwa, pod którą program pamięta miejscowość z podpowiedzi Google
function kluczMiasta(r, lista) {
  const nazwa = normCity(r.city || r.formatted.split(',')[0].trim());
  if (r.lat == null || r.lng == null) return nazwa;
  const inne = (lista || []).some(x => x !== r && x.lat != null && normCity(x.city || '') === nazwa && kmMiedzy(x, r) > 4);
  if (nazwa === S.base && !(inne && r.main === false)) return nazwa;
  const znane = Object.keys(S.geo || {}).filter(k => bezDopisku(k) === nazwa).map(k => [k, kmMiedzy(S.geo[k], r)]).sort((a, b) => a[1] - b[1])[0];
  if (znane && znane[1] < (inne ? 4 : 15)) return znane[0];
  if (!(S.geo && S.geo[nazwa]) && !(inne && r.main === false)) return nazwa;
  const dop = (r.county && r.county !== r.city ? r.county : r.province) || r.postal || 'inny';
  let k = nazwa + ' (' + dop + ')';
  if (S.geo && S.geo[k]) k = nazwa + ' (' + dop + ' ' + (r.postal || Math.round(kmMiedzy(S.geo[k], r)) + ' km dalej') + ')';
  return k;
}

function zapamietajMiejsce(k, r) {
  if (k === S.base || r.lat == null || r.lng == null || (S.geo && S.geo[k])) return;
  S.geo = S.geo || {};
  S.geo[k] = { lat: r.lat, lng: r.lng, ul: !!r.street, reg: opisRegionu(r) };
  // stary czas był liczony po samej nazwie, więc pytamy od nowa
  Object.keys(S.pairs).forEach(p => { if (p.split(/[>|]/).includes(k)) delete S.pairs[p]; });
}

let OSTATNIE = { tekst: '', wyniki: [] }; // ostatnia odpowiedź Google na wpisany adres

// Zapisuje czas z Google, a gdy jedna z miejscowości to baza, także przy tej drugiej na liście
function zapiszCzas(a, b, item) {
  S.pairs[a + '>' + b] = { min: +item.min, km: +item.km };
  if ((a === S.base || a === baza()) && b in S.cities) S.cities[b] = +item.min;
  if ((b === S.base || b === baza()) && a in S.cities) S.cities[a] = +item.min;
}

// Po zmianie adresu bazy: stare czasy przy miejscowościach już nie pasują, pytamy Google od nowa
async function czasyOdBazy(stara) {
  if (stara && stara !== S.base && !(stara in S.cities)) S.cities[stara] = BASE;
  delete S.cities[S.base];
  Object.keys(S.cities).forEach(c => { S.cities[c] = czas(baza(), c) ?? BASE; });
  if (!S.cfg.url || !S.cfg.token) return;
  const b = baza(), brak = Object.keys(S.cities).filter(c => !isRealPair(b, c));
  for (let i = 0; i < brak.length; i += 20) {
    const cel = brak.slice(i, i + 20);
    try {
      const d = await gcall({ action: 'matrix', origins: [miejsce(b)], destinations: cel.map(miejsce) });
      if (baza() !== b) return;
      (d.items || []).forEach(it => { if (it.status === 'OK') zapiszCzas(b, cel[it.d], it); });
    } catch (_) {}
  }
  if (brak.length) save();
}

async function gFetchPair(originCity, destinationCity) {
  if (!S.cfg.url || !S.cfg.token || !originCity || !destinationCity || originCity === destinationCity) {
    return null;
  }
  if (isRealPair(originCity, destinationCity)) {
    return pm(originCity, destinationCity);
  }
  try {
    const data = await gcall({
      action: 'matrix',
      origins: [miejsce(originCity)],
      destinations: [miejsce(destinationCity)]
    });
    const item = data.items && data.items[0];
    if (item && item.status === 'OK') {
      zapiszCzas(originCity, destinationCity, item);
      save(false);
      return +item.min;
    }
  } catch (_) {}
  return null;
}

// Pyta Google o brakujące czasy, każdy przejazd tylko raz (w jedną stronę). Zwraca, czy coś doszło
async function pobierzPary(pary, jest = isRealPair) {
  const brak = new Map();
  pary.forEach(([a, b]) => { if (a && b && a !== b && !jest(a, b)) brak.set([a, b].sort().join('|'), [a, b]); });
  let lista = [...brak.values()], doszlo = false;
  const pytania = [];
  while (lista.length) { // najpierw miejsce, które powtarza się najczęściej, żeby pytań było mało
    const ile = {};
    lista.flat().forEach(x => { ile[x] = (ile[x] || 0) + 1; });
    const skad = Object.keys(ile).sort((x, y) => ile[y] - ile[x])[0];
    const dokad = lista.filter(p => p.includes(skad)).map(p => p[0] === skad ? p[1] : p[0]).slice(0, 20);
    pytania.push([skad, dokad]);
    lista = lista.filter(p => !(p.includes(skad) && dokad.includes(p[0] === skad ? p[1] : p[0])));
  }
  await Promise.all(pytania.map(async ([skad, dokad]) => {
    try {
      const d = await gcall({ action: 'matrix', origins: [miejsce(skad)], destinations: dokad.map(miejsce) });
      (d.items || []).forEach(it => { if (it.status === 'OK') { zapiszCzas(skad, dokad[it.d], it); doszlo = true; } });
    } catch (_) {}
  }));
  if (doszlo) save(false);
  return doszlo;
}

// Miejsca, między którymi jeździsz w danym dniu, i wszystkie przejazdy między nimi
const blokiPoza = s => (S.blocks || []).filter(b => b.city && b.s && b.e && s >= b.from && s <= b.to); // blokady poza domem
const miejscaDnia = (s, dodatkowe = []) => [...new Set([...jobsOf(s).map(mj), ...blokiPoza(s).map(mjB), ...dodatkowe, startLoc(s), endLoc(s), dom(), baza()])].filter(Boolean);
const paryZ = l => l.flatMap((a, i) => l.slice(i + 1).map(b => [a, b]));

const BEZ_ADRESU = {}; // adresy, których Google nie rozpoznał, i kiedy pytaliśmy

// Adres wpisany ręcznie, bez wybrania z podpowiedzi: pytamy Google o jego punkt na mapie. Zlecenia to nie zmienia
async function znajdzPunkt(x) {
  if (!bezPunktu(x) || !S.cfg.url || !S.cfg.token) return;
  const k = adrKlucz(x), miastoG = bezDopisku(x.city);
  if (BEZ_ADRESU[k] > Date.now() - 6e5) return;
  let d;
  try { d = await gcall({ action: 'geocode', address: x.addr + ', ' + (x.postal ? x.postal + ' ' : '') + miastoG }); } catch (_) { return; }
  const wpis = fold(x.addr), znane = S.geo && S.geo[x.city];
  const r = (d.results || []).find(r => r.lat != null && r.street && fold(normCity(r.city || '')) === fold(miastoG)
    && (r.street === 'nr' ? r.number && wpis.includes(fold(r.number)) : fold(r.street).split(/[^a-z0-9]+/).some(w => w.length > 3 && !['ulica', 'aleja', 'aleje', 'plac', 'osiedle'].includes(w) && wpis.includes(w)))
    && (!znane || kmMiedzy(znane, r) < 25));
  if (r) { S.adr[k] = { lat: r.lat, lng: r.lng }; save(false); } else BEZ_ADRESU[k] = Date.now();
}

async function warmPairs(city, list) {
  if (!S.cfg.url || !S.cfg.token) return false;
  return pobierzPary(list.flatMap(x => paryZ(miejscaDnia(x.s, [city]))));
}

// Propozycje terminów na prawdziwych czasach: po dociągnięciu czasów liczy jeszcze raz
async function candsPewne(city, ...reszta) {
  let l = cands(city, ...reszta);
  for (let i = 0; i < 3; i++) {
    if (!await warmPairs(city, l)) break;
    l = cands(city, ...reszta);
  }
  return l;
}

const WARMING = {};

async function ensureDayPairs(dateStr, extraCity) {
  if (!S.cfg.url || !S.cfg.token || !dateStr) return;
  const ile = Object.keys(S.adr).length;
  await Promise.all([...jobsOf(dateStr), ...blokiPoza(dateStr)].filter(bezPunktu).map(znajdzPunkt));
  const doszlo = await pobierzPary(paryZ(miejscaDnia(dateStr, [].concat(extraCity || []))));
  if ((doszlo || Object.keys(S.adr).length !== ile) && V !== 'set') render();
}

// Dni zaplanowane bez zasięgu: gdy Google jest znów dostępny, dociąga dokładne czasy. Co się nie mieści, pokaże ostrzeżenie na kafelku
const czasySzacowane = s => paryZ(miejscaDnia(s)).some(([a, b]) => !isRealPair(a, b));
async function dokladneCzasy(odNowa) {
  if (!S.cfg.url || !S.cfg.token || navigator.onLine === false) return;
  const dzis = iso(new Date()), kon = add(dzis, 35);
  const dni = [...new Set(S.jobs.filter(j => j.status === 'Zaplanowane' && j.date >= dzis && j.date <= kon).map(j => j.date))].sort();
  for (const s of dni) {
    const k = 'plan' + s + miejscaDnia(s).join('|');
    if (!odNowa && WARMING[k] > Date.now() - 36e5 || !czasySzacowane(s)) continue;
    WARMING[k] = Date.now();
    await ensureDayPairs(s);
  }
}

// Dokładne czasy trzymamy tylko dla adresów, które są jeszcze potrzebne (45 dni wstecz i dalej)
function sprzatnijPary() {
  const od = add(iso(new Date()), -45), l = [...S.jobs.filter(j => !j.date || j.date >= od), ...(S.blocks || []).filter(b => b.city && (b.to || b.from) >= od)];
  const uz = new Set([dom(), baza(), zaklad(), ...l.map(mj)]), adr = new Set(l.map(adrKlucz));
  Object.keys(S.pairs).forEach(k => { if (k.split(/[>|]/).some(x => x.includes('@') && !uz.has(x))) delete S.pairs[k]; });
  Object.keys(S.adr).forEach(k => { if (!adr.has(k)) delete S.adr[k]; });
}

// Po pobraniu z Dysku: braki z tego urządzenia. Stara kopia nie zna adresu bazy, więc przy tym samym mieście zostaje obecny
function poPobraniu(stare) {
  S.cfg = S.cfg && S.cfg.token ? S.cfg : stare.cfg;
  S.base = S.base || stare.base;
  if (!('basePt' in S) && S.base === stare.base) { S.baseAdr = stare.baseAdr; S.basePt = stare.basePt; }
  if (!('dom' in S) && stare.dom) { S.dom = stare.dom; S.domAdr = stare.domAdr; S.domPt = stare.domPt; }
  if (!Array.isArray(S.kier)) S.kier = stare.kier;
  S.etat = S.etat || stare.etat;
  S.pairs = S.pairs || {};
  S.cities = S.cities || {};
  S.blocks = S.blocks || [];
  S.jobs = S.jobs || [];
  S.ords = S.ords || [];
  uzupelnij();
}

function attachGeoBox(inp, statusEl, onSelect, initVal, onManualInput) {
  let timer = null, nr = 0, wybrane = null, wPolu = false, zamyka = null; // wPolu: lista może się otworzyć tylko, gdy piszesz w polu
  const box = document.createElement('div');
  box.style.cssText = 'background:#0b1220;border:1px solid #475569;border-radius:10px;margin:-6px 0 8px;max-height:240px;overflow:auto;display:none;position:relative;z-index:50';
  inp.insertAdjacentElement('afterend', box);

  const setStat = (txt, ok) => {
    if (!statusEl) return;
    if (!txt) {
      statusEl.innerHTML = '';
      return;
    }
    statusEl.innerHTML = `<small style="color:${ok ? 'var(--g)' : 'var(--m)'};display:block;margin:-4px 0 6px">${esc(txt)}</small>`;
  };

  if (initVal) setStat('✔ ' + initVal, true);

  // kod z innego zlecenia nie może podpowiadać Google złego miejsca, gdy dopisujesz ulicę
  const bezCudzegoKodu = t => {
    const k = inp._kodZInnego, i = k ? t.indexOf(k) : -1;
    return i >= 0 && /[^\s,]/.test(t.slice(i + k.length)) ? (t.slice(0, i) + t.slice(i + k.length)).replace(/\s+/g, ' ').replace(/ ,/g, ',').trim() : t;
  };

  const search = async () => {
    const moje = ++nr; // spóźniona odpowiedź na starszy tekst jest pomijana
    const raw = inp.value.trim();
    if (raw.length < 2) {
      box.style.display = 'none';
      return;
    }
    const query = fold(raw);
    const zeZlecen = new Set((S.jobs || []).map(j => normCity(j.city || '')));
    const ranga = (c, q) => (fold(c).startsWith(q) ? 0 : 2) + (zeZlecen.has(c) ? 0 : 1);
    const localMap = new Map();
    Object.keys(S.cities || {}).forEach(c => {
      if (c) localMap.set(normCity(c), { city: normCity(c), postal: '' });
    });
    (S.jobs || []).forEach(j => {
      if (!j.city) return;
      const nc = normCity(j.city);
      const prev = localMap.get(nc) || { city: nc, postal: '' };
      if (j.postal && !prev.postal) prev.postal = j.postal;
      localMap.set(nc, prev);
    });
    const localCities = [...localMap.values()]
      .filter(x => fold(x.city).includes(query) || (x.postal && fold(x.postal).includes(query)))
      .sort((a, b) => ranga(a.city, query) - ranga(b.city, query))
      .slice(0, 4);

    const html = localCities.map(x => `<div data-t=local data-m="${esc(x.city)}" data-p="${esc(x.postal || '')}" style="padding:10px 12px;border-bottom:1px solid #1e293b;cursor:pointer;font-size:14px">🏙️ <b>${esc(x.city)}</b> ${x.postal ? `<span style="background:#334155;color:#e2e8f0;padding:1px 6px;border-radius:5px;font-size:11px;font-weight:700">${esc(x.postal)}</span>` : ''} <small style="color:var(--m)">(z bazy)</small></div>`).join('');

    box.innerHTML = html;
    box.style.display = html && wPolu ? 'block' : 'none';
    if (!(S.cfg.url && S.cfg.token && raw.length >= 3)) return;

    setStat('⏳ Szukam w Google…');
    let data;
    try {
      data = await gcall({ action: 'geocode', address: bezCudzegoKodu(raw) });
    } catch (err) {
      if (moje === nr) setStat('⚠️ Google nie podał adresów: ' + err.message);
      return;
    }
    if (moje !== nr) return;
    if (!data.results || !data.results.length) {
      setStat('Google nie znalazł „' + raw + '”. Wpisz pełną nazwę miejscowości.');
      return;
    }
    OSTATNIE = { tekst: raw, wyniki: data.results };
    const nazwy = data.results.map(r => normCity(r.city || ''));
    const kilka = data.results.some((r, a) => data.results.some((x, c) => c > a && nazwy[a] === nazwy[c] && nazwy[a] && r.lat != null && kmMiedzy(r, x) > 4));
    setStat(kilka ? '⚠️ Jest kilka miejscowości o tej nazwie. Wybierz właściwą z listy.' : '');
    box._g = data.results;
    box.insertAdjacentHTML('beforeend', data.results.map((r, idx) => `<div data-t=geo data-i="${idx}" style="padding:10px 12px;border-bottom:1px solid #1e293b;cursor:pointer;font-size:14px">📍 <b>${esc(r.city || r.formatted)}</b> ${r.postal ? `<span style="background:#0284c7;color:#fff;padding:1px 6px;border-radius:5px;font-size:11px;font-weight:700">${esc(r.postal)}</span>` : ''} ${r.street ? `<br><small style="color:var(--t)">${esc(r.street + (r.number ? ' ' + r.number : ''))}</small>` : ''}<br><small style="color:var(--m)">${esc(r.formatted)}${opisRegionu(r) ? '<br>' + esc(opisRegionu(r)) : ''}</small></div>`).join(''));
    if (wPolu) box.style.display = 'block';
  };

  inp.addEventListener('input', () => {
    nr++;
    wPolu = true;
    if (inp._kodZInnego && !inp.value.includes(inp._kodZInnego)) inp._kodZInnego = '';
    setStat('');
    if (onManualInput) onManualInput();
    clearTimeout(timer);
    timer = setTimeout(search, 500);
  });

  inp.addEventListener('focus', () => {
    wPolu = true;
    clearTimeout(zamyka);
    if (inp.value.trim().length >= 2 && inp.value !== wybrane) search();
  });

  inp.addEventListener('blur', () => {
    zamyka = setTimeout(() => {
      wPolu = false;
      box.style.display = 'none';
    }, 350);
  });

  const selectItem = e => {
    const row = e.target.closest('[data-t]');
    if (!row) return;
    e.preventDefault();
    e.stopPropagation();
    nr++;
    clearTimeout(timer);
    if (row.dataset.t === 'local') {
      const city = normCity(row.dataset.m);
      const postal = row.dataset.p || '';
      inp.value = city + (postal ? ' ' + postal : '');
      inp._kodZInnego = postal;
      box.style.display = 'none';
      setStat('✔ Miasto: ' + city + (postal ? ' (' + postal + ')' : ''), true);
      const p = S.geo && S.geo[city];
      const opis = p && p.reg && bezDopisku(city) !== city ? bezDopisku(city) + ', ' + p.reg : inp.value;
      onSelect({ city, addr: '', formatted: opis, lat: p && !p.ul ? p.lat : null, lng: p && !p.ul ? p.lng : null, postal });
    } else if (row.dataset.t === 'geo') {
      const r = box._g && box._g[+row.dataset.i];
      if (r) {
        const st = (r.street ? (r.street + (r.number ? ' ' + r.number : '')) : '').trim();
        const cleanCity = kluczMiasta(r, box._g);
        zapamietajMiejsce(cleanCity, r);
        const postalPart = r.postal ? ' ' + r.postal : '';
        const disp = cleanCity + postalPart + (st ? ', ' + st : '');
        inp.value = disp || r.formatted;
        inp._kodZInnego = '';
        box.style.display = 'none';
        setStat('✔ Google: ' + r.formatted, true);
        onSelect({ city: cleanCity, addr: st, postal: r.postal || '', lat: r.lat, lng: r.lng, formatted: r.formatted });
      }
    }
    wybrane = inp.value;
    inp.dispatchEvent(new Event('change'));
  };

  // wybór dopiero po stuknięciu, przewijanie listy niczego nie wybiera
  box.addEventListener('mousedown', e => e.preventDefault());
  box.addEventListener('click', selectItem);
}

AKCJE.gunlock = async ({ b, a, i, j }) => {
  if (await askC('Zmiana adresu lub tokenu może zepsuć połączenie z Google.\nOdblokować edycję?', 'Tak, odblokuj')) {
    ['gurl', 'gtok'].forEach(x => $('#' + x).disabled = false);
    document.querySelector('[data-a=gsave]').disabled = false;
  }
};

AKCJE.gsave = async ({ b, a, i, j }) => {
  if (!await askC('Zapisać nowe dane połączenia z Google?', 'Tak, zapisz')) return;
  S.cfg = { url: $('#gurl').value.trim(), token: $('#gtok').value.trim() };
  SY.skrypt = 0; TST.s = 0; zapiszTst();
  save();
  render();
  toast('Zapisano ustawienia Google');
};

AKCJE.gtest = async ({ b, a, i, j }) => {
  // sprawdzamy to, co jest wpisane w polach, także przed „Zapisz”
  const pole = (id, zap) => ($(id) ? $(id).value.trim() : zap || '');
  const cfg = { url: pole('#gurl', S.cfg.url), token: pole('#gtok', S.cfg.token) };
  const nowe = cfg.url !== (S.cfg.url || '') || cfg.token !== (S.cfg.token || '');
  try {
    await gcall({ action: 'ping' }, cfg);
  } catch (x) {
    return toast('✖ ' + x.message);
  }
  toast('Sprawdzam adresy i czasy…');
  const proba = async f => { try { return await f(); } catch (x) { return '✖ ' + x.message; } };
  const adresy = await proba(async () => {
    const d = await gcall({ action: 'geocode', address: 'Człuchów' }, cfg);
    return Array.isArray(d.results) ? (d.results.length ? '✔ działa (znalazł: ' + (d.results[0].formatted || d.results[0].city) + ')' : '✖ Google nic nie znalazł') : '✖ odpowiedź bez listy adresów';
  });
  const czasy = await proba(async () => {
    const d = await gcall({ action: 'matrix', origins: [miejsce(baza())], destinations: ['Człuchów'] }, cfg);
    const it = d.items && d.items[0];
    return it && it.status === 'OK' ? '✔ działa (' + S.base + ' – Człuchów: ' + Math.round(+it.min) + ' min)' : '✖ ' + (it ? it.status : 'odpowiedź bez czasów');
  });
  let tryb = false;
  const kopie = await proba(async () => {
    const d = await gcall({ action: 'stan' }, cfg);
    if (!nowe && d.skrypt) { SY.skrypt = d.skrypt; znamSkrypt(d); }
    tryb = d.skrypt >= 3;
    return d.skrypt ? '✔ działają' : '✖ potrzebny nowy skrypt Google';
  });
  pokazStan();
  askC('Połączenie: ✔ działa\nAdresy: ' + adresy + '\nCzasy przejazdu: ' + czasy + '\nKopie dzienne: ' + (kopie === '✖ nieznana akcja' ? '✖ potrzebny nowy skrypt Google' : kopie) + '\nTryb testowy: ' + (tryb ? '✔ gotowy' : '✖ potrzebny nowy skrypt Google') + (nowe ? '\n\nTo wynik dla wpisanych teraz danych. Kliknij „Zapisz”, żeby program ich używał.' : ''), 'OK', '');
};

/* ===== SZYFROWANIE KOPII =====
   Pliki na Dysku i kopie do pliku są zaszyfrowane hasłem użytkownika (AES-GCM, klucz z hasła przez PBKDF2).
   Hasło jest zapisane osobno na każdym urządzeniu, poza danymi, więc nie trafia do kopii ani na Dysk.
   Bez hasła wszystko działa jak dawniej, zwykłym tekstem. Zaszyfrowany plik poznajemy po polu „szyfr”. */
const K_SZYFR = 'petla3-szyfr', KLUCZE = new Map(); // policzone klucze, tylko w pamięci otwartego programu
const szyfrZapis = () => { try { return JSON.parse(pam.get(K_SZYFR) || 'null') || {}; } catch (_) { return {}; } };
const hasloKopii = () => szyfrZapis().h || '';
const czyszczoneHaslo = t => String(t).normalize('NFC').trim();
const zapiszHaslo = (h, sol) => { pam.set(K_SZYFR, JSON.stringify({ h, sol })); poZapisie(); };
const nowaSol = () => b64(crypto.getRandomValues(new Uint8Array(16)));
const b64duze = b => { let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(t); };
const zaszyfrowane = d => !!(d && d.szyfr);
async function kluczZ(h, sol) {
  const k = sol + '|' + h;
  if (!KLUCZE.has(k)) {
    const p = await crypto.subtle.importKey('raw', new TextEncoder().encode(h), 'PBKDF2', false, ['deriveKey']);
    KLUCZE.set(k, await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: zB64(sol), iterations: 300000, hash: 'SHA-256' }, p, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']));
  }
  return KLUCZE.get(k);
}
async function zaszyfruj(dane) {
  const { h, sol } = szyfrZapis();
  if (!h) return dane;
  const tekst = new TextEncoder().encode(JSON.stringify(dane)), iv = crypto.getRandomValues(new Uint8Array(12));
  const w = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await kluczZ(h, sol), tekst));
  return { szyfr: 1, program: 'ORGANIZER GPS', sol, iv: b64(iv), dane: b64duze(w) };
}
// Dane albo null, gdy hasło nie pasuje
async function odszyfruj(d, h) {
  if (!h || !window.crypto || !crypto.subtle) return null;
  try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: zB64(d.iv) }, await kluczZ(h, d.sol), zB64(d.dane)))); } catch (_) { return null; }
}
const poleUkryte = (id, w, wylaczone) => `<div style="display:flex;gap:8px;align-items:center"><input id=${id} type=text class=ukryte autocomplete=off autocapitalize=none autocorrect=off spellcheck=false${wylaczone ? ' disabled' : ''} value="${esc(w)}" style="flex:1;min-width:0;margin:0"><button type=button data-a=oczko data-i=${id} aria-label="Pokaż albo ukryj" style="flex:none">👁</button></div>`;
AKCJE.oczko = async ({ i }) => { const p = [...document.querySelectorAll('#' + i)].pop(); if (p) p.classList.toggle('ukryte'); };
// Okno z hasłem. sprawdz(hasło) zwraca '' albo tekst błędu. Wynik: hasło albo null po „Później”
function oknoHasla(tytul, opis, sprawdz, nie = 'Później') {
  return new Promise(res => {
    const o = modal(`<h3>${tytul}</h3><p style="font-size:14px;line-height:1.5">${opis}</p><label for=hs_p>Hasło</label>${poleUkryte('hs_p', '')}<p id=hs_e aria-live=polite style="color:var(--r);font-weight:700;min-height:20px;margin:8px 0"></p><div class=row><button id=x>${nie}</button><button class=p id=hs_ok>Dalej</button></div>`);
    let koniec = false, trwa = false;
    const done = w => { if (koniec) return; koniec = true; o.close(); res(w); };
    o.querySelector('#x').onclick = () => done(null); o._onPop = () => done(null);
    o.querySelector('#hs_ok').onclick = async () => {
      if (trwa) return; trwa = true;
      const h = czyszczoneHaslo(o.querySelector('#hs_p').value), e = h ? await sprawdz(h) : 'Wpisz hasło.';
      trwa = false;
      if (e) o.querySelector('#hs_e').textContent = e; else done(h);
    };
    o.querySelector('#hs_p').focus();
  });
}
const NIEPASUJE = 'To hasło nie pasuje. Spróbuj jeszcze raz.';
// Dane z Dysku, już odszyfrowane. Gdy brakuje hasła, pyta o nie raz (reczne: za każdym razem). Bez hasła błąd „haslo”
async function czytajDysk(reczne, test = TESTUJE) {
  const d = await zLimitem(gcall({ action: test ? 'tload' : 'load' }));
  if (!zaszyfrowane(d.data)) return d;
  const plik = d.data, mam = hasloKopii();
  let dane = await odszyfruj(plik, mam);
  if (!dane) {
    if (SY.pytanoH && !reczne) throw new Error('haslo');
    await spokoj(true);
    SY.pytanoH = true;
    const h = await oknoHasla('🔑 Wpisz hasło do szyfrowania', mam ? 'Hasło zostało zmienione na drugim urządzeniu. Wpisz tutaj to nowe. Dane na tym urządzeniu są całe, tylko się jeszcze nie synchronizują.' : 'Dane na Dysku są zaszyfrowane. Wpisz hasło, które ustawiłeś na drugim urządzeniu. Dane na tym urządzeniu są całe, tylko się jeszcze nie synchronizują.', async x => (dane = await odszyfruj(plik, x)) ? '' : NIEPASUJE);
    if (!h) throw new Error('haslo');
    zapiszHaslo(h, plik.sol);
    toast('✔ Hasło zapisane na tym urządzeniu');
  } else if (szyfrZapis().sol !== plik.sol) zapiszHaslo(mam, plik.sol);
  SY.pytanoH = false;
  return { ...d, data: dane };
}
// Wczytywany plik kopii: odszyfrowane dane albo null, gdy użytkownik zrezygnował
async function otworzKopie(d) {
  if (!zaszyfrowane(d)) return d;
  let dane = await odszyfruj(d, hasloKopii());
  if (dane) return dane;
  const h = await oknoHasla('🔑 Ta kopia jest zaszyfrowana', 'Wpisz hasło, które było ustawione, gdy ją zapisywałeś.', async x => (dane = await odszyfruj(d, x)) ? '' : NIEPASUJE, 'Anuluj');
  if (h && !hasloKopii()) zapiszHaslo(h, d.sol);
  return h ? dane : null;
}
AKCJE.haslo = async () => synchro({ reczne: true });

AKCJE.szunlock = async () => {
  if (await askC(hasloKopii() ? 'Po zmianie hasła drugie urządzenie poprosi o nowe, a starsze kopie otworzysz tylko starym.\nOdblokować edycję?' : 'Hasło zaszyfruje pliki na Dysku i kopie do pliku.\nNajpierw sprawdź, czy telefon i laptop mają u góry ' + APP_VERSION + '. Starsza wersja nie otworzy zaszyfrowanych danych.\nOdblokować edycję?', 'Tak, odblokuj')) {
    $('#shas').disabled = false;
    document.querySelector('[data-a=szsave]').disabled = false;
  }
};

AKCJE.szsave = async () => {
  const h = czyszczoneHaslo($('#shas').value), mam = hasloKopii();
  if (!window.crypto || !crypto.subtle) return toast('Ta przeglądarka nie pozwala szyfrować');
  if (h === mam) return toast(h ? 'Hasło bez zmian' : 'Wpisz hasło');
  if (h.length < 8) return toast('Hasło musi mieć co najmniej 8 znaków');
  let sol = '';
  if (polaczony()) {
    toast('Sprawdzam Dysk…');
    let d;
    try { d = await zLimitem(gcall({ action: 'load' })); } catch (e) { return toast('✖ Hasło bez zmian: ' + bladPoLudzku(e)); }
    if (zaszyfrowane(d.data)) {
      if (await odszyfruj(d.data, h)) sol = d.data.sol; // to samo hasło co na drugim urządzeniu
      else if (!await odszyfruj(d.data, mam)) return toast('✖ To hasło nie pasuje do danych na Dysku. Wpisz to z drugiego urządzenia');
    }
  }
  if (!sol && !await oknoHasla('🔑 Powtórz hasło', 'Zapisz je też na kartce w domu. Gdy stracisz oba urządzenia, bez hasła nikt nie otworzy kopii.', async x => x === h ? '' : 'Hasła się różnią. Spróbuj jeszcze raz.', 'Anuluj')) return;
  const nowe = !sol;
  zapiszHaslo(h, sol || nowaSol());
  SY.pytanoH = false; PISZE = false;
  if (nowe && polaczony()) { S.cloudDirty = true; nrZmiany++; save(false); }
  render();
  toast('✔ Hasło zapisane na tym urządzeniu');
  if (!polaczony()) return;
  let w = await synchro({ reczne: true });
  // dwa razy, żeby zaszyfrowana była też poprzednia wersja, którą skrypt odkłada obok
  for (let i = 0; nowe && i < 2 && !['blad', 'haslo', 'pytanie', 'pusta'].includes(w); i++) w = await synchro({ reczne: true, wymus: true });
  render();
  toast(['blad', 'haslo', 'pytanie', 'pusta'].includes(w) ? 'Hasło zapisane. Dane na Dysku zaszyfrują się przy następnym wysłaniu' : nowe ? '✔ Dane na Dysku są zaszyfrowane' : '✔ Hasło pasuje, synchronizacja działa');
};

/* ===== SYNCHRONIZACJA Z DYSKIEM =====
   Program sam sprawdza Dysk i sam wysyła zmiany. Gdy zmiany są w obu miejscach, łączy je na podstawie
   stanu z ostatniej synchronizacji (WSP). Pyta tylko o to samo zmienione w obu miejscach inaczej. */
const K_WSP = 'petla3-wspolne', K_KOPIA = 'petla3-przed-laczeniem';
const SY = { trwa: null, stan: '', opis: '', skrypt: 0, sprawdzono: 0, proby: 0, nacisk: false, pytano: false, pytanoH: false, wpis: 0, t: 0, t2: 0 };
let PISZE = false; // w Ustawieniach są wpisane, jeszcze niezapisane pola
const META = ['cloudVer', 'cloudSyncedAt', 'cloudDirty', 'wyslId', 'wyslTrwa'], PAMIEC = ['pairs', 'adr', 'geo', 'kmd'];
const polaczony = () => !!(S.cfg && S.cfg.url && S.cfg.token);
const klon = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));

// Porównywanie bez zważania na kolejność pól i na puste pola
const kanon = x => Array.isArray(x) ? x.map(kanon) : x && typeof x === 'object'
  ? Object.keys(x).sort().reduce((a, k) => { const w = x[k]; if (w !== undefined && w !== null && w !== '') a[k] = kanon(w); return a; }, {}) : x;
const rowne = (a, b) => JSON.stringify(kanon(a)) === JSON.stringify(kanon(b));
const bezPol = (o, pola) => { const w = { ...o }; pola.forEach(p => delete w[p]); return w; };
const tresc = d => { const w = bezPol(d, [...META, ...PAMIEC]); w.cities = Object.keys(d.cities || {}).sort(); return w; };
const taSama = (a, b) => rowne(tresc(a), tresc(b));

// Godziny na kafelek, tylko w tym urządzeniu: o = kiedy z Dysku przyszło coś nowego, w = kiedy stąd wysłano zmiany
const kGodz = () => 'petla3-godziny' + (TESTUJE ? '-test' : '');
const godzDysku = () => { try { return JSON.parse(localStorage.getItem(kGodz()) || '{}') || {}; } catch (_) { return {}; } };
const zapiszGodz = k => { try { localStorage.setItem(kGodz(), JSON.stringify({ ...godzDysku(), [k]: Date.now() })); } catch (_) {} };
// Dziś: godzina. Wcześniej: sam dzień i miesiąc
const godzKrotko = t => { if (!t) return '–'; const d = new Date(t); return d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' }); };

let WSP = null; // { ver, data }: co było na Dysku po ostatniej synchronizacji
function zapiszWspolne(ver, data) {
  WSP = { ver: String(ver), data: bezPol(klon(data), PAMIEC) };
  try { pam.set(K_WSP, JSON.stringify(WSP)); } catch (_) { pam.del(K_WSP); }
}
function wczytajWspolne() {
  try { WSP = JSON.parse(pam.get(K_WSP) || 'null'); } catch (_) { WSP = null; }
  // pierwsze uruchomienie po zmianie wersji: bez niewysłanych zmian stan jest taki jak na Dysku
  if ((!WSP || WSP.ver !== S.cloudVer) && S.cloudVer && !S.cloudDirty) zapiszWspolne(S.cloudVer, S);
  // dane inne niż po ostatniej synchronizacji, choć nic nie czeka na wysłanie: zmiana, o której program nie wiedział. Trzeba ją wysłać
  else if (WSP && S.cloudVer && !S.cloudDirty && !taSama(S, WSP.data)) { S.cloudDirty = true; nrZmiany++; save(false); }
}

function kopiaPrzed() {
  try { pam.set(K_KOPIA, JSON.stringify({ kiedy: new Date().toISOString(), data: bezPol(S, ['pairs']) })); } catch (_) {}
}

const listaZ = x => Array.isArray(x) ? x : Object.entries(x || {}).map(([k, w]) => ({ id: k, ...w }));
// Mapa po kluczu. Dwa wpisy o tym samym kluczu zostają oba
function poKluczu(l, klucz) {
  const m = new Map();
  l.forEach(x => { let k = String(klucz(x)); while (m.has(k)) k += '#'; m.set(k, x); });
  return m;
}
const kluczId = x => x.id != null ? x.id : 'bez:' + JSON.stringify(kanon(x));

// Nazwy kontrahentów zmienione po ostatniej synchronizacji: stara -> nowa
function zmianyNazw(B, X) {
  const m = {};
  (B.ords || []).forEach(o => {
    if (X.ords.some(x => x.n === o.n)) return;
    const nowy = X.ords.find(x => (x.dawne || []).includes(o.n) && !(B.ords || []).some(y => y.n === x.n));
    if (nowy) m[o.n] = nowy.n;
  });
  return m;
}
function przemianuj(X, m) {
  if (!Object.keys(m).length) return;
  X.ords.forEach(o => { if (m[o.n]) o.n = m[o.n]; });
  X.jobs.forEach(j => { if (m[j.ord]) j.ord = m[j.ord]; });
}

// Magazyn: „razem” = na stanie + zdjęte przez wykonane zlecenia. Dzięki temu ta sama sztuka nie znika dwa razy
const zdjete = (jobs, ord, dev) => jobs.reduce((a, j) => a + (j.used && j.ord === ord && j.dev === dev ? +j.qty || 1 : 0), 0);
function ordDoPorownania(o, jobs) {
  if (!o) return undefined;
  const razem = {};
  Object.entries(o.stock || {}).forEach(([k, n]) => { razem[k] = (+n || 0) + zdjete(jobs, o.n, k); });
  return { doj: 'doj' in o ? !!o.doj : undefined, arch: o.arch ? true : undefined, wn: o.wn ? true : undefined, disc: +o.disc || undefined, ow: +o.ow || undefined, owd: +o.owd || undefined, prices: o.prices || [], razem };
}

const ETYK = { ord: 'Zleceniodawca', city: 'Miejscowość', addr: 'Adres', what: 'Co', date: 'Dzień', start: 'Godzina', end: 'Koniec', h: 'Czas pracy', status: 'Status', price: 'Kwota', us: 'Usługi', trav: 'Dojazd płatny', dev: 'Urządzenie', usl: 'Usługa', qty: 'Sztuk', note: 'Notatka', person: 'Kontakt', phone: 'Telefon', person2: 'Kontakt 2', phone2: 'Telefon 2', wf: 'Klient od', wt: 'Klient do', rn: 'Rano', tz: 'Dojazd za 0 zł', sob: 'Tylko soboty', zd: 'Zrobić do', dp: 'Czeka na potwierdzenie', np: 'Nie pasowało', cz: 'Czekamy do', nr: 'Nr zlecenia', fv: 'Faktura', fix: 'Godzina umówiona', from: 'Od dnia', to: 'Do dnia', s: 'Od', e: 'Do', p: 'Cena' };
function roznice(x, y) {
  if (!x) return 'usunięte';
  const pokaz = (k, w) => k === 'fix' ? (w === false ? 'nie' : 'tak') : ['sob', 'dp', 'rn', 'tz'].includes(k) ? (w ? 'tak' : 'nie') : w === undefined || w === null || w === '' ? 'puste' : ['date', 'from', 'to', 'zd'].includes(k) ? lab(w) : k === 'np' ? lab(w.d) + ' ' + w.s : k === 'fv' ? (w === 'nie' ? 'do wystawienia' : 'wystawiona ' + lab(w)) : k === 'us' ? w.map(u => nazU(u.k) + ' ' + kwF(u.c) + ' × ' + u.n).join(', ') : k === 'cz' ? lab(w.d) + (w.p ? ' · ' + w.p : '') : k === 'h' ? fh(+w) : k === 'price' || k === 'trav' || k === 'p' ? w + ' zł' : String(w);
  const l = Object.keys(ETYK).filter(k => (k in x || (y && k in y)) && (!y || !rowne(x[k], y[k])) && !(!y && (x[k] === undefined || x[k] === null || x[k] === '')));
  return l.map(k => ETYK[k] + ': ' + pokaz(k, x[k])).join('\n') || 'inny punkt adresu na mapie';
}

/* Łączy: B = stan z ostatniej synchronizacji, L = to urządzenie, R = Dysk.
   Niczego nie zapisuje. Zwraca gotowe dane i listę pytań (kon). wyb: klucz pytania -> 'l' albo 'r' */
function polacz(B0, L0, R0, wyb = {}) {
  const kon = [], [B, L, R] = [B0, L0, R0].map(x => {
    const w = klon(bezPol(x || {}, ['pairs']));
    ['jobs', 'blocks'].forEach(k => { w[k] = listaZ(w[k]); });
    w.ords = w.ords || []; w.cities = w.cities || {};
    return w;
  });
  const nazwyL = zmianyNazw(B, L), nazwyR = zmianyNazw(B, R);
  // ta sama firma nazwana inaczej w obu miejscach: zostaje nazwa z Dysku
  Object.keys(nazwyL).forEach(n => { if (nazwyR[n] && nazwyR[n] !== nazwyL[n]) przemianuj(L, { [nazwyL[n]]: nazwyR[n] }); });
  przemianuj(R, bezPol(nazwyL, Object.keys(nazwyR)));
  przemianuj(L, nazwyR);
  przemianuj(B, { ...nazwyL, ...nazwyR });
  R.ords.forEach(o => { const ten = L.ords.find(x => x.n !== o.n && x.n.toLowerCase() === o.n.toLowerCase()); if (ten && !L.ords.some(x => x.n === o.n)) przemianuj(R, { [o.n]: ten.n }); });

  const wybor = (k, l, r, opis) => { kon.push({ k, ...opis(l, r) }); return wyb[k] === 'r' ? r : l; };
  const trzy = (b, l, r, k, opis, eq = rowne) => eq(l, r) ? l : eq(l, b) ? r : eq(r, b) ? l : opis ? wybor(k, l, r, opis) : l;
  const listy = (b, l, r, klucz, k, opis, eq = rowne) => {
    const mb = poKluczu(b, klucz), ml2 = poKluczu(l, klucz), mr = poKluczu(r, klucz);
    return [...new Set([...ml2.keys(), ...mr.keys()])].map(x => trzy(mb.get(x), ml2.get(x), mr.get(x), k + x, opis, eq)).filter(x => x !== undefined);
  };
  const W = { ...L };

  const bezUzytku = (a, b) => !a || !b ? a === b : rowne(bezPol(a, ['used', 'created', 'pw', 'kl']), bezPol(b, ['used', 'created', 'pw', 'kl']));
  W.jobs = listy(B.jobs, L.jobs, R.jobs, kluczId, 'zl:', (l, r) => { const x = l || r; return { tytul: 'Zlecenie: ' + [x.ord, x.city, x.date ? lab(x.date) : 'do umówienia', x.date && (!l || !r || (l.start === r.start && l.date === r.date)) && x.start].filter(Boolean).join(' · '), l: roznice(l, r), r: roznice(r, l) }; }, bezUzytku);
  W.blocks = listy(B.blocks, L.blocks, R.blocks, kluczId, 'bl:', (l, r) => { const x = l || r; return { tytul: 'Blokada: ' + [x.note, x.from && lab(x.from), (!l || !r || (l.s === r.s && l.e === r.e)) && godzBl(x)].filter(Boolean).join(' · '), l: roznice(l, r), r: roznice(r, l) }; });

  // Kontrahenci, cenniki, magazyn
  const kto = o => o.n, mb = poKluczu(B.ords, kto), mo = poKluczu(L.ords, kto), mr = poKluczu(R.ords, kto), RAZEM = new Map();
  const wez1 = (o, jobs) => { RAZEM.set(o.n, ordDoPorownania(o, jobs).razem); return o; };
  W.ords = [...new Set([...mo.keys(), ...mr.keys()])].map(n => {
    const b = mb.get(n), l = mo.get(n), r = mr.get(n), pb = ordDoPorownania(b, B.jobs), pl = ordDoPorownania(l, L.jobs), pr2 = ordDoPorownania(r, R.jobs);
    if (!l || !r) {
      const jest = l || r, zJobs = l ? L.jobs : R.jobs;
      if (!b) return wez1(jest, zJobs);
      if (rowne(l ? pl : pr2, pb)) return null; // usunięty w jednym miejscu, w drugim bez zmian
      const w = wybor('or:' + n, l, r, () => ({ tytul: 'Kontrahent: ' + n, l: l ? 'zmieniony cennik lub magazyn' : 'usunięty', r: r ? 'zmieniony cennik lub magazyn' : 'usunięty' }));
      return w ? wez1(w, zJobs) : null;
    }
    const o = { ...l }, bb2 = pb || { prices: [], razem: {} };
    o.arch = trzy(bb2.arch, pl.arch, pr2.arch); if (!o.arch) delete o.arch;
    if (trzy(bb2.wn, pl.wn, pr2.wn)) o.wn = true; else delete o.wn;
    const doj = trzy(bb2.doj, pl.doj, pr2.doj); if (doj === undefined) delete o.doj; else o.doj = doj;
    const disc = trzy(bb2.disc, pl.disc, pr2.disc, 'up:' + n, (x, y) => ({ tytul: 'Upust: ' + n, l: (x || 0) + ' %', r: (y || 0) + ' %' }));
    if (disc) o.disc = disc; else if (o.disc) o.disc = 0;
    [['ow', 'do 50 km'], ['owd', 'dalej niż 50 km']].forEach(([k, op]) => {
      const zl = x => x ? 'od ' + x + ' zł' : 'puste', w = trzy(bb2[k], pl[k], pr2[k], k + ':' + n, (x, y) => ({ tytul: 'Osobny wyjazd ' + op + ': ' + n, l: zl(x), r: zl(y) }));
      if (w) o[k] = w; else delete o[k];
    });
    if (l.prices || r.prices) o.prices = listy(bb2.prices, pl.prices, pr2.prices, p => p.n, 'ce:' + n + ':', (x, y) => ({ tytul: 'Cennik ' + n + ': ' + (x || y).n, l: roznice(x, y), r: roznice(y, x) }));
    const dawne = [...new Set([...(l.dawne || []), ...(r.dawne || [])])]; if (dawne.length) o.dawne = dawne;
    if (l.stock || r.stock) {
      const razem = {}; o.stock = {};
      new Set([...Object.keys(pl.razem), ...Object.keys(pr2.razem)]).forEach(d => {
        const sz = s => s && s.stock && d in s.stock ? s.stock[d] + ' szt.' : 'usunięte z listy';
        const w = trzy(bb2.razem[d], pl.razem[d], pr2.razem[d], 'ma:' + n + ':' + d, () => ({ tytul: 'Magazyn ' + n + ': ' + d, l: sz(l), r: sz(r) }));
        if (w !== undefined) { razem[d] = w; o.stock[d] = 0; }
      });
      RAZEM.set(n, razem);
    }
    return o;
  }).filter(Boolean);
  // zlecenie nie może zostać bez swojego kontrahenta
  new Set(W.jobs.map(j => j.ord).filter(Boolean)).forEach(n => {
    if (W.ords.some(o => o.n === n)) return;
    const x = mo.get(n) || mr.get(n) || mb.get(n);
    W.ords.push(x ? wez1(x, mo.get(n) ? L.jobs : mr.get(n) ? R.jobs : B.jobs) : { n });
  });
  W.ords.forEach(o => { const razem = RAZEM.get(o.n); if (razem && o.stock) Object.keys(o.stock).forEach(d => { o.stock[d] = razem[d] - zdjete(W.jobs, o.n, d); }); });

  // Miejscowości: usunięte znikają, chyba że są potrzebne
  const uzyte = new Set([...W.jobs.map(j => j.city)]);
  W.cities = {};
  [...new Set([...Object.keys(L.cities), ...Object.keys(R.cities)])].forEach(c => {
    const l = L.cities[c], r = R.cities[c], b = B.cities[c];
    if ((l === undefined || r === undefined) && b !== undefined && !uzyte.has(c)) return;
    W.cities[c] = l === undefined ? r : r === undefined || l !== b ? l : r;
  });

  // Ustawienia. Czego w jednym miejscu nie ma wcale (starsza wersja), to bierzemy z drugiego
  const obie = k => k in L && k in R, brak = k => { if (!(k in L) && k in R) W[k] = R[k]; };
  if (obie('plan')) W.plan = Object.fromEntries([['d', 'dzień'], ['t', 'tydzień'], ['m', 'miesiąc']].map(([k, n]) => [k, trzy((B.plan || {})[k] || 0, L.plan[k] || 0, R.plan[k] || 0, 'pl:' + k, (x, y) => ({ tytul: 'Plan zarobku na ' + n, l: x ? x + ' zł' : 'liczy się sam', r: y ? y + ' zł' : 'liczy się sam' }))])); else brak('plan');
  if (obie('kier')) W.kier = listy(B.kier || [], L.kier, R.kier, x => x.d + '|' + x.m, 'ki:').sort((x, y) => x.d - y.d); else brak('kier');
  if (obie('etat')) {
    const bez = x => bezPol(x || {}, ['days']), op = x => [x.active ? 'włączony' : 'wyłączony', x.mode === 'cycle' ? 'tygodnie na przemian od ' + x.cycleStart : 'grafik z ręki', x.workplace, 'po I zmianie ' + x.mornDepart + ', na II zmianę ' + x.targetArrival].filter(Boolean).join('\n');
    const ZM = { morn: 'I zmiana', aft: 'II zmiana', off: 'wolne', sat_morn: 'pracująca sobota' }, dn = x => (x.etat && x.etat.days) || {}, bd = dn(B), ld = dn(L), rd = dn(R), days = {};
    new Set([...Object.keys(ld), ...Object.keys(rd)]).forEach(s => { const w = trzy(bd[s], ld[s], rd[s], 'zm:' + s, (x, y) => ({ tytul: 'Zmiana w dniu ' + lab(s), l: ZM[x] || 'według cyklu', r: ZM[y] || 'według cyklu' })); if (w) days[s] = w; });
    W.etat = { ...trzy(bez(B.etat), bez(L.etat), bez(R.etat), 'et', (x, y) => ({ tytul: 'Ustawienia etatu', l: op(x), r: op(y) })), days };
  } else brak('etat');
  const firma = x => ({ base: x.base, baseAdr: x.baseAdr, basePt: x.basePt }), nf = x => [x.base, x.baseAdr].filter(Boolean).join(', ');
  if (L.base && R.base) Object.assign(W, firma('basePt' in R || R.base !== L.base ? trzy(firma(B), firma(L), firma(R), 'fi', (x, y) => ({ tytul: 'Adres firmy', l: nf(x), r: nf(y) })) : L)); else if (R.base) Object.assign(W, firma(R));
  const domek = x => ({ dom: x.dom || '', domAdr: x.domAdr || '', domPt: x.domPt || null }), nd = x => [x.dom, x.domAdr].filter(Boolean).join(', ') || 'brak';
  if ('dom' in L && 'dom' in R) Object.assign(W, trzy(domek(B), domek(L), domek(R), 'do', (x, y) => ({ tytul: 'Adres domu', l: nd(x), r: nd(y) }))); else if ('dom' in R) Object.assign(W, domek(R));
  if (R.cfg && R.cfg.token) W.cfg = L.cfg && L.cfg.token ? trzy(B.cfg, L.cfg, R.cfg) : R.cfg;
  const znane = new Set([...META, ...PAMIEC, 'jobs', 'blocks', 'ords', 'cities', 'plan', 'kier', 'etat', 'base', 'baseAdr', 'basePt', 'dom', 'domAdr', 'domPt', 'cfg', 'auto']);
  Object.keys(R).filter(k => !znane.has(k)).forEach(k => { W[k] = k in L ? trzy(B[k], L[k], R[k]) : R[k]; });
  const auto = AutoLicz.nowsze(R.auto, L.auto); if (auto) W.auto = auto; else delete W.auto; // samochód: wygrywa nowszy wpis, także z Budżetu
  W.pairs = { ...(R0.pairs || {}), ...(L0.pairs || {}) };
  W.adr = { ...(R.adr || {}), ...(L.adr || {}) };
  W.geo = { ...(R.geo || {}), ...(L.geo || {}) };
  W.kmd = { ...(R.kmd || {}), ...(L.kmd || {}) };
  return { dane: W, kon };
}

// Dni od dzisiaj, do których coś doszło i stąd, i z Dysku: tylko tam łączenie mogło zrobić kolizję
function dniMieszane(W, L, R) {
  const inne = X => {
    const m = poKluczu(listaZ(X.jobs), kluczId), bl = poKluczu(listaZ(X.blocks), kluczId), s = new Set();
    W.jobs.forEach(j => { if (j.date && !rowne(m.get(String(kluczId(j))), j)) s.add(j.date); });
    W.blocks.forEach(b => { if (!rowne(bl.get(String(kluczId(b))), b)) dniOd(b.from, b.to || b.from).forEach(d => s.add(d)); });
    return s;
  };
  const a = inne(L), b = inne(R), dzis = iso(new Date());
  return [...a].filter(d => b.has(d) && d >= dzis).sort();
}

const czekaj = ms => new Promise(r => setTimeout(r, ms));
// Podmiana danych dopiero, gdy nie ma otwartego okna, nic nie piszesz i program na nic nie czeka
async function spokoj(zOknem) {
  const ok = () => !document.querySelector('.ov') && ![...W_SIECI].some(x => x.t > Date.now() - 30000)
    && (SY.nacisk || !PISZE && Date.now() - SY.wpis > 10000) && !(zOknem && ZAMK);
  for (let dobrze = 0; dobrze < 2;) { dobrze = ok() ? dobrze + 1 : 0; if (dobrze < 2) await czekaj(400); }
}

// Okno wyboru przy tym samym zmienionym w obu miejscach. Zwraca wybory albo null po „Później”
function oknoWyboru(kon) {
  return new Promise(res => {
    const wyb = {}, o = modal(`<h3>🔀 Zmienione w dwóch miejscach</h3><p style="font-size:14px;line-height:1.5">To samo zostało zmienione na telefonie i na laptopie, za każdym razem inaczej. Resztę połączyłem. Przy każdej pozycji kliknij wersję, która ma zostać.</p>`
      + kon.map((x, i) => `<div class=card style="background:#0b1220"><b>${esc(x.tytul)}</b>${[['l', '📍 Na tym urządzeniu', x.l], ['r', '☁️ Na drugim (z Dysku)', x.r]].map(([s, n, t]) => `<button data-wk=${i} data-ws=${s} style="display:block;width:100%;text-align:left;margin-top:8px;white-space:pre-line;font-weight:400"><b>${n}</b>\n${esc(t)}</button>`).join('')}</div>`).join('')
      + `<div class=row><button id=x>Później</button><button class=p id=w_ok>✔ Zapisz wybór</button></div>`);
    const koniec = w => { o.close(); res(w); };
    o.querySelectorAll('[data-wk]').forEach(b => { b.onclick = () => {
      const i = b.dataset.wk; wyb[kon[i].k] = b.dataset.ws;
      o.querySelectorAll('[data-wk]').forEach(z => { if (z.dataset.wk === i) z.classList.toggle('p', z === b); });
    }; });
    o.querySelector('#x').onclick = o._onPop = () => koniec(null);
    o.querySelector('#w_ok').onclick = () => { const n = kon.filter(x => !wyb[x.k]).length; if (n) return toast('Wybierz jeszcze przy pozycjach: ' + n); koniec(wyb); };
  });
}

// Program nie zna wspólnego punktu wyjścia (np. nowe urządzenie z własnymi zleceniami)
function oknoKonfliktu(d) {
  return new Promise(res => {
    const kiedy = d.version !== '0' ? new Date(+d.version).toLocaleString('pl-PL') : 'inna wersja';
    const o = modal(`<h3>⚠️ Inne dane tutaj i na Dysku</h3>
<p style="font-size:14px;line-height:1.5">Na Dysku Google jest inna wersja:<br><b>${esc(kiedy)}</b>, zleceń: ${d.data.jobs.length}. Na tym urządzeniu: ${S.jobs.length}.<br><br>Wybierz, co chcesz zrobić:</p>
<div class=row style="flex-direction:column;gap:8px;margin-top:12px">
 <button id=c_lacz class=p style="text-align:left;padding:12px">🔗 <b>Połącz oba</b> (nic nie zginie, ale mogą wrócić rzeczy usunięte tylko w jednym miejscu)</button>
 <button id=c_load style="background:#0284c7;color:#fff;text-align:left;padding:12px">⬇️ <b>Pobierz z Dysku</b> (zastąpi dane na tym urządzeniu, najpierw zapiszę kopię do pliku)</button>
 <button id=c_save style="background:#be123c;color:#fff;text-align:left;padding:12px">⬆️ <b>Nadpisz Dysk</b> (zastąpi plik na Dysku danymi z tego urządzenia)</button>
 <button id=c_cancel style="background:#334155;color:#fff;text-align:left;padding:12px">❌ <b>Później</b> (nie rób nic, zamknij okno)</button>
</div>`);
    const koniec = w => { o.close(); res(w); };
    [['#c_lacz', 'lacz'], ['#c_load', 'load'], ['#c_save', 'save'], ['#c_cancel', null]].forEach(([s, w]) => { o.querySelector(s).onclick = () => koniec(w); });
    o._onPop = () => koniec(null);
  });
}

function zsynchronizowane(d) {
  zapiszWspolne(d.version, d.data);
  S.cloudVer = d.version;
  S.cloudSyncedAt = new Date().toISOString();
  S.wyslTrwa = false;
}

// Dane z Dysku w miejsce obecnych
function wezZDysku(d, swojeCfg) {
  const stare = S, inne = !taSama(S, d.data);
  if (inne && stare.jobs.length && !d.data.jobs.length) kopiaPrzed();
  S = klon(d.data);
  zsynchronizowane(d);
  S.cloudDirty = false;
  poPobraniu(stare);
  if (swojeCfg) { S.cfg = stare.cfg; S.cloudDirty = !rowne(S.cfg, d.data.cfg); }
  PAMIEC.forEach(k => { S[k] = { ...(stare[k] || {}), ...(S[k] || {}) }; });
  laczKm(stare.kmd);
  sprzatnijPary();
  save(false);
  if (inne) { zapiszGodz('o'); render(); }
  return inne ? 'pobrano' : 'aktualne';
}

// Co zrobić z tym, co przyszło z Dysku. Zwraca 'pobrano', 'polaczono', 'aktualne', 'pytanie' albo '' (wysłać swoje)
async function przyjmij(d, op) {
  if (d.data && !Array.isArray(d.data.jobs)) throw new Error('plik na Dysku jest uszkodzony, nic nie zmieniam');
  if (d.data) { d.data.blocks = listaZ(d.data.blocks); d.data.ords = d.data.ords || []; }
  await spokoj();
  if (!d.data) { S.cloudVer = d.version || '0'; S.cloudDirty = true; save(false); return ''; }
  let wyb = {}, bezPunktuWyjscia = TESTUJE;
  for (;;) {
    const R = d.data, moje = R.wyslId && S.wyslTrwa && R.wyslId === S.wyslId; // moje własne wysłanie, tylko odpowiedź nie doszła
    const B = moje ? R : WSP && WSP.ver === String(S.cloudVer || '0') ? WSP.data : bezPunktuWyjscia ? {} : null;
    if (!S.cloudDirty) return wezZDysku(d);
    if (!B && !S.jobs.length && !listaZ(S.blocks).length && !(S.ords || []).length) return wezZDysku(d, true);
    if (taSama(S, R)) {
      zsynchronizowane(d); S.kmd = laczKm(R.kmd, S.kmd); policzKm();
      if (!rowne(S.kmd, R.kmd || {})) { save(false); return ''; } // doszły tylko kilometry: też mają trafić na Dysk
      S.cloudDirty = false; save(false); return 'aktualne';
    }
    const w = B ? polacz(B, S, R, wyb) : null, pytac = !w || w.kon.some(x => !wyb[x.k]);
    if (pytac) {
      if (SY.pytano && !op.reczne) return 'pytanie';
      await spokoj(true);
      SY.pytano = true;
      const nr = nrZmiany;
      if (!w) {
        const co = await oknoKonfliktu(d);
        if (!co) return 'pytanie';
        if (co === 'load') { dl('petla-kopia-przed-pobraniem'); return wezZDysku(d) && 'pobrano'; }
        if (co === 'save') { S.cloudVer = d.version; S.cloudDirty = true; save(false); return ''; }
        bezPunktuWyjscia = true;
        continue;
      }
      if (nr !== nrZmiany) continue;
      const x = await oknoWyboru(w.kon);
      if (!x) return 'pytanie';
      wyb = { ...wyb, ...x };
      continue; // liczymy jeszcze raz, już z wyborem
    }
    kopiaPrzed();
    if (moje) zapiszGodz('w'); else if (!taSama(S, w.dane)) zapiszGodz('o');
    const dni = moje ? [] : dniMieszane(w.dane, S, R);
    laczKm(R.kmd);
    S = w.dane;
    zsynchronizowane(d);
    uzupelnij();
    S.cloudDirty = !taSama(S, R);
    sprzatnijPary();
    save(false);
    render();
    const zly = dni.find(s => dayProblems(s).length);
    if (zly) checkPlan(zly, zly);
    return moje ? '' : 'polaczono';
  }
}

const zLimitem = (p, ms = 60000) => { let t; return Promise.race([p, new Promise((_, z) => { t = setTimeout(() => z(new Error('Google nie odpowiada')), ms); })]).finally(() => clearTimeout(t)); };

async function przebieg(op) {
  let wynik = 'aktualne', wymus = op.wymus;
  for (let k = 0; k < 8; k++) {
    if (TST.zm.length) await wyslijTest(op.reczne);
    const test = TESTUJE;
    if (S.cloudDirty || wymus) {
      // pustej bazy program nigdy nie wysyła sam
      if (!S.jobs.length && !op.pusta && !test && (WSP ? WSP.data.jobs.length : S.cloudVer)) return 'pusta';
      const nr = nrZmiany;
      if (!S.wyslTrwa) { S.wyslId = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); S.wyslTrwa = true; }
      save(false);
      const wyslane = klon(S);
      try {
        const res = await zLimitem(gcall({ action: test ? 'tsave' : 'save', id: test ? TST.id : undefined, baseVersion: S.cloudVer || '0', data: await zaszyfruj(wyslane) }));
        zsynchronizowane({ version: res.version, data: wyslane });
        zapiszGodz('w');
        S.cloudDirty = nrZmiany !== nr;
        save(false);
        if (await nowyTryb(res.tryb, op.reczne)) { wynik = 'aktualne'; continue; }
        return wynik === 'aktualne' ? 'wyslano' : wynik;
      } catch (e) {
        // test skończył się na drugim urządzeniu
        if (test && e.message === 'test' && await nowyTryb((await zLimitem(gcall({ action: 'stan' }))).tryb, op.reczne)) { wymus = false; continue; }
        if (e.message !== 'conflict') throw e;
      }
      wymus = false;
    } else if (SY.skrypt !== 1) {
      try {
        const s = await zLimitem(gcall({ action: 'stan' }));
        if (s.skrypt) SY.skrypt = s.skrypt;
        znamSkrypt(s);
        if (await nowyTryb(s.tryb, op.reczne)) { wynik = 'aktualne'; continue; }
        if (s.skrypt && String(test ? s.testVersion : s.version) === String(S.cloudVer || '0')) return wynik;
      } catch (e) { if (e.message !== 'nieznana akcja') throw e; SY.skrypt = 1; }
    }
    let d;
    try { d = await czytajDysk(op.reczne); } catch (e) { if (e.message === 'haslo') return 'haslo'; throw e; }
    if (d.data === undefined) throw new Error('Google nie podał danych');
    const w = await przyjmij(d, op);
    if (w === 'pytanie') return w;
    if (w && w !== 'aktualne') wynik = w;
    if (!S.cloudDirty) return wynik;
  }
  return wynik;
}

// Jedna operacja na Dysku naraz
async function wKolejce(f) {
  while (SY.trwa) await SY.trwa.catch(() => {});
  const p = f();
  SY.trwa = p;
  try { return await p; } finally {
    if (SY.trwa === p) SY.trwa = null;
    if (polaczony() && S.cloudDirty && !SY.stan) zaplanuj(4000); // zmiana z tego czasu nie może czekać na następną
  }
}

const bladPoLudzku = e => e.message === 'nieznana akcja' ? 'potrzebny nowy skrypt Google' : e.message === 'haslo' ? 'potrzebne hasło do szyfrowania' : e.message === 'token' ? 'hasło (token) nie pasuje do skryptu Google' : e.name === 'TypeError' ? 'brak zasięgu' : e.name === 'SyntaxError' ? 'Google chwilowo nie odpowiada' : e.message;

function synchro(op = {}) {
  if (!polaczony()) return Promise.resolve('brak');
  if (op.reczne) SY.nacisk = true; else if (SY.trwa) return SY.trwa.catch(() => {});
  clearTimeout(SY.t);
  return wKolejce(async () => {
    let w;
    try {
      w = await przebieg(op).catch(e => { if (e.message === 'haslo') return 'haslo'; throw e; });
      SY.sprawdzono = Date.now(); SY.proby = 0;
      SY.stan = ['pytanie', 'pusta', 'haslo'].includes(w) ? w : ''; SY.opis = '';
      if (!SY.stan) SY.pytano = false;
      if (w === 'pobrano') toast('☁️ Pobrano nowsze dane z Dysku');
      if (w === 'polaczono') toast('🔀 Połączono zmiany z telefonu i laptopa');
    } catch (e) {
      w = 'blad'; SY.stan = 'blad'; SY.opis = bladPoLudzku(e); SY.proby++;
    }
    SY.nacisk = false;
    pokazStan();
    if (SY.stan === 'blad') zaplanuj(Math.min(30000 * 2 ** (SY.proby - 1), 300000));
    return w;
  });
}
function zaplanuj(ms) { clearTimeout(SY.t); SY.t = setTimeout(() => synchro(), ms); }
poZmianie = () => { if (polaczony()) { zaplanuj(4000); pokazStan(); } };

const pasekTekst = () => {
  if (polaczony() && SY.stan === 'haslo') return '🔑 Dane na Dysku są zaszyfrowane. Kliknij i wpisz hasło';
  if (!polaczony() || !S.cloudDirty || !SY.stan) return '';
  return SY.stan === 'pytanie' ? '🔀 Zmiany w dwóch miejscach. Kliknij i wybierz, co ma zostać'
    : SY.stan === 'pusta' ? '☁️ Masz niewysłane zmiany: nie ma żadnych zleceń. Kliknij, żeby wysłać'
    : '☁️ Masz niewysłane zmiany: ' + SY.opis + '. Program spróbuje sam';
};
const pasek = () => { const t = pasekTekst(); return t ? `<button data-a=${SY.stan === 'haslo' ? 'haslo' : 'csave'} style="width:100%;background:var(--y);color:#1c1100;margin-bottom:8px">${esc(t)}</button>` : ''; };
// Góra każdego ekranu: z lewej numer wersji, z prawej kafelek. Żółty pasek zajmuje całą szerokość, wtedy numeru nie ma
const goraEkranu = () => pasek() || `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px"><small id=nr_wersji style="font-size:11px;padding:4px 2px;opacity:.75">${APP_VERSION}</small><div style="min-width:0">${znak()}</div></div>`;
// Mały kafelek na górze: zielony: wszystko działa, szary: jest zasięg, ale Dysk zawodzi albo trwa pierwsze sprawdzanie, czerwony: brak zasięgu. Napisy krótkie, zawsze jedna linijka. Gdy są niewysłane zmiany i kłopot, w tym miejscu stoi żółty pasek
function znak() {
  if (!polaczony()) return '';
  const g = godzDysku();
  const blad = SY.stan === 'blad', o = SY.opis;
  const [tlo, t] = navigator.onLine === false || blad && o === 'brak zasięgu' ? ['#b91c1c', 'OFF LINE · brak zasięgu']
    : blad ? ['#475569', 'ON LINE · ' + (/^Google (chwilowo )?nie odpowiada$/.test(o) ? 'Google nie odpowiada' : o.startsWith('hasło') ? 'złe hasło do Dysku' : 'kłopot z Dyskiem')]
    : !SY.sprawdzono ? ['#475569', '⏳ sprawdzam Dysk…']
    : ['#15803d', 'ON LINE · ' + (S.cloudDirty ? '⏳ wysyłam zmiany…' : 'odebrane ' + godzKrotko(g.o) + ' · wysłane ' + godzKrotko(g.w))];
  return `<div style="text-align:right;margin:0 0 6px"><span style="display:inline-block;background:${tlo};color:#fff;border-radius:8px;padding:3px 8px;font-size:12px;font-weight:700;line-height:1.5;white-space:nowrap">${esc(t)}</span></div>`;
}
let BEZ_ZASIEGU = false; // czy w urządzeniu jest komplet plików do otwarcia bez zasięgu
async function pilnujPlikow() {
  if (!navigator.serviceWorker || !window.caches) return;
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // prosimy, żeby telefon sam nie czyścił danych programu
    await navigator.serviceWorker.register('bez-zasiegu.js', { updateViaCache: 'none' });
    for (let i = 0; i < 20 && !BEZ_ZASIEGU; i++) {
      for (const k of await caches.keys()) {
        const s = /^organizer-gps-\d{15}-\d{5}$/.test(k) && await (await caches.open(k)).match(new URL('index.html', location.href).href);
        if (s && (await s.text()).includes(APP_VERSION + '<')) BEZ_ZASIEGU = true;
      }
      if (!BEZ_ZASIEGU) await czekaj(1500);
    }
    pokazStan();
  } catch (_) {}
}
function stanHtml() {
  const kiedy = S.cloudSyncedAt ? 'Ostatnia synchronizacja: ' + new Date(S.cloudSyncedAt).toLocaleString('pl-PL') : 'Jeszcze nie synchronizowano z Dyskiem Google';
  return `<small style="color:${S.cloudDirty || SY.stan ? 'var(--y)' : 'var(--m)'};display:block;margin-bottom:12px">${!polaczony() ? 'Najpierw wpisz adres skryptu i token w „Połączenie z Google”.<br>' : SY.stan ? '⚠️ ' + esc(pasekTekst() || SY.opis) + '<br>' : S.cloudDirty ? '⏳ Są zmiany do wysłania, program wyśle je sam za chwilę.<br>' : '✔ Wszystko wysłane.<br>'}${kiedy}${SY.skrypt === 1 ? '<br>Kopie dzienne na Dysku: potrzebny nowy skrypt Google.' : SY.skrypt > 1 ? '<br>Kopie dzienne na Dysku: ✔ działają (14 ostatnich dni ze zmianami).' : ''}<br>Otwieranie bez zasięgu: ${BEZ_ZASIEGU ? '✔ gotowe' : '⏳ jeszcze niegotowe, otwórz program z zasięgiem i odczekaj chwilę'}</small>`;
}
function pokazStan() {
  const a = $('#chmura'), b = $('#chm_stan');
  if (a) { a.innerHTML = goraEkranu(); a.className = pasek() ? 'uwaga' : ''; }
  if (b) b.innerHTML = stanHtml();
}

function startSynchro() {
  const widac = () => document.visibilityState !== 'hidden', dawno = ms => Date.now() - SY.sprawdzono > ms;
  setTimeout(() => synchro(), 300);
  setInterval(() => { if (widac() && dawno(SY.skrypt === 1 ? 300000 : 45000) && !SY.stan) synchro(); }, 10000); // zmiana z drugiego urządzenia widoczna najpóźniej po minucie
  document.addEventListener('visibilitychange', () => { if (widac() ? dawno(15000) : S.cloudDirty && !SY.stan) synchro(); });
  window.addEventListener('focus', () => { if (dawno(60000)) synchro(); });
  window.addEventListener('online', () => { synchro(); dokladneCzasy(true); });
  window.addEventListener('offline', pokazStan); // kafelek od razu robi się czerwony
  setTimeout(() => dokladneCzasy(), 5000);
  setInterval(() => { if (widac()) dokladneCzasy(); }, 120000);
  setTimeout(() => { kmWTle(); cenyPaliw(); }, 15000);
  setInterval(() => { if (widac()) { kmWTle(); cenyPaliw(); } }, 600000);
  document.addEventListener('input', e => {
    if (!e.target.closest || !e.target.closest('#app') || e.target.type === 'file') return;
    SY.wpis = Date.now();
    if (V === 'set' && e.target.id !== 'uq') PISZE = true;
  });
  // druga karta z programem w tej samej przeglądarce: bierzemy jej zapis, jeśli tu nie ma niewysłanych zmian
  window.addEventListener('storage', e => {
    if (!(SEJF ? [K_ZNAK] : [K, 'petla3-test', K_TST]).includes(e.key) || !e.newValue) return;
    clearTimeout(SY.t2);
    SY.t2 = setTimeout(async () => {
      await spokoj();
      if (S.cloudDirty || SY.trwa || ZAPIS) return;
      let d;
      try {
        const nr = nrZmiany, p = SEJF ? await wczytajSejf() : null;
        if (nr !== nrZmiany || S.cloudDirty || SY.trwa || ZAPIS) return;
        const tr = JSON.parse((p ? p[K_TST] : pam.get(K_TST)) || 'null') || {};
        if (!!tr.t !== TESTUJE || (tr.id || '') !== TST.id) { // druga karta włączyła albo wyłączyła test
          if (p) PAM = p;
          wczytajDane(); wczytajWspolne(); schowajCofke(); render();
          return;
        }
        d = JSON.parse(p ? p[nk(K)] : pam.get(K));
        if (!d || !Array.isArray(d.jobs)) return;
        if (p) PAM = p;
      } catch (_) { return; }
      const inne = !taSama(S, d);
      S = d; uzupelnij();
      try { WSP = JSON.parse(pam.get(K_WSP) || 'null'); } catch (_) {}
      if (inne) render();
    }, 500);
  });
}

AKCJE.csave = async () => {
  if (!polaczony()) return toast('Najpierw skonfiguruj połączenie z Google w Ustawieniach');
  if (!S.jobs.length && !await askC('Twoja obecna baza nie ma żadnych zleceń.\nNa pewno chcesz wysłać pustą bazę na Dysk Google?', 'Tak, wyślij', 'Anuluj')) return;
  toast('Wysyłanie na Dysk Google…');
  const w = await synchro({ reczne: true, wymus: true, pusta: true });
  if (w === 'blad') toast('✖ Nie wysłano: ' + SY.opis);
  if (w === 'wyslano') toast(S.cloudDirty ? '✔ Wysłano. W trakcie doszły nowe zmiany, wyślę je za chwilę' : '✔ Wysłano na Dysk Google');
  if (w === 'aktualne') toast('✔ Wszystko jest już na Dysku');
};

AKCJE.cload = async () => {
  if (!polaczony()) return toast('Najpierw skonfiguruj połączenie z Google w Ustawieniach');
  toast('Sprawdzanie Dysku Google…');
  SY.nacisk = true;
  return wKolejce(async () => {
    try {
      const d = await czytajDysk(true);
      if (!d.data) return toast('Folder „Petla” na Dysku jest jeszcze pusty. Najpierw kliknij „Wyślij na Dysk”');
      if (!Array.isArray(d.data.jobs)) throw new Error('plik na Dysku jest uszkodzony, nic nie zmieniam');
      const kiedy = d.version !== '0' ? new Date(+d.version).toLocaleString('pl-PL') : 'nieznana data';
      const msg = 'Pobranie danych z Dysku Google ZASTĄPI obecne zlecenia i kalendarz.\n\n' + (S.cloudDirty ? '⚠️ Masz tu niewysłane zmiany. Po pobraniu znikną z programu i zostaną tylko w pliku kopii. Jeśli mają zostać, kliknij „Anuluj”, a potem „Wyślij na Dysk”.\n\n' : '') + 'Wersja na Dysku: ' + kiedy + '\nLiczba zleceń na Dysku: ' + d.data.jobs.length + '\n\nPrzed pobraniem automatycznie zapiszę plik kopii obecnych danych.\nKontynuować?';
      if (!await askC(msg, 'Tak, pobierz', 'Anuluj')) return;
      dl('petla-kopia-przed-pobraniem');
      wezZDysku(d);
      SY.stan = ''; SY.pytano = false; SY.sprawdzono = Date.now();
      render();
      toast('✔ Pobrano bazę z Dysku Google');
    } catch (e) {
      toast('✖ Błąd pobierania: ' + bladPoLudzku(e));
    } finally { SY.nacisk = false; }
  });
};

// Dane sprzed ostatniego łączenia, do pliku
AKCJE.kprzed = async () => {
  let x; try { x = JSON.parse(pam.get(K_KOPIA) || 'null'); } catch (_) {}
  if (!x) return toast('Nie ma takiej kopii');
  dl('petla-kopia-przed-laczeniem', x.data);
};
