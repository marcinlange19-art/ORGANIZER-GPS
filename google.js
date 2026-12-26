// Dysk Google, mapy i czasy przejazdów
async function gcall(bodyData, config = S.cfg) {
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
const miejsce = c => { const p = c !== S.base && S.geo && S.geo[c]; return p ? (+p.lat).toFixed(5) + ',' + (+p.lng).toFixed(5) : c; };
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
  if (a === S.base && b in S.cities) S.cities[b] = +item.min;
  if (b === S.base && a in S.cities) S.cities[a] = +item.min;
}

// Po zmianie miasta bazy: stare czasy przy miejscowościach już nie pasują, pytamy Google od nowa
async function czasyOdBazy(stara) {
  if (stara && stara !== S.base && !(stara in S.cities)) S.cities[stara] = BASE;
  delete S.cities[S.base];
  Object.keys(S.cities).forEach(c => { S.cities[c] = pm(S.base, c) ?? BASE; });
  if (!S.cfg.url || !S.cfg.token) return;
  const baza = S.base, brak = Object.keys(S.cities).filter(c => !isRealPair(baza, c));
  for (let i = 0; i < brak.length; i += 20) {
    const cel = brak.slice(i, i + 20);
    try {
      const d = await gcall({ action: 'matrix', origins: [miejsce(baza)], destinations: cel.map(miejsce) });
      if (S.base !== baza) return;
      (d.items || []).forEach(it => { if (it.status === 'OK') zapiszCzas(baza, cel[it.d], it); });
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

async function warmPairs(city, list) {
  if (!S.cfg.url || !S.cfg.token) return;
  const uniqueCities = new Set([S.base, wp(), city]);
  list.forEach(item => {
    jobsOf(item.s).forEach(job => uniqueCities.add(job.city));
  });
  const cityList = [...uniqueCities].filter(Boolean);
  const neededPairs = {};

  cityList.forEach(a => {
    cityList.forEach(b => {
      if (a < b && !isRealPair(a, b)) {
        (neededPairs[a] = neededPairs[a] || []).push(b);
      }
    });
  });

  const keys = Object.keys(neededPairs);
  if (!keys.length) return;

  await Promise.all(keys.map(async origin => {
    try {
      const data = await gcall({
        action: 'matrix',
        origins: [miejsce(origin)],
        destinations: neededPairs[origin].map(miejsce)
      });
      data.items.forEach(item => {
        const dest = neededPairs[origin][item.d];
        if (item.status === 'OK') {
          zapiszCzas(origin, dest, item);
        }
      });
    } catch (_) {}
  }));
  save(false);
}

const WARMING = {};

async function ensureDayPairs(dateStr, extraCity) {
  if (!S.cfg.url || !S.cfg.token || !dateStr) return;
  const dayJobs = jobsOf(dateStr);
  const extras = Array.isArray(extraCity) ? extraCity : (extraCity ? [extraCity] : []);
  const cities = [...new Set(dayJobs.map(j => j.city).concat(extras, startLoc(dateStr), endLoc(dateStr), S.base))].filter(Boolean);
  if (cities.length < 2) return;

  const neededPairs = {};
  cities.forEach(a => {
    cities.forEach(b => {
      if (a < b && !isRealPair(a, b)) {
        (neededPairs[a] = neededPairs[a] || []).push(b);
      }
    });
  });

  const keys = Object.keys(neededPairs);
  if (!keys.length) return;

  let changed = false;
  await Promise.all(keys.map(async origin => {
    try {
      const data = await gcall({
        action: 'matrix',
        origins: [miejsce(origin)],
        destinations: neededPairs[origin].map(miejsce)
      });
      if (data.ok && data.items) {
        data.items.forEach(item => {
          const dest = neededPairs[origin][item.d];
          if (item.status === 'OK') {
            zapiszCzas(origin, dest, item);
            changed = true;
          }
        });
      }
    } catch (_) {}
  }));

  if (changed) {
    save(false);
    render();
  }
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
    ['gurl', 'gtok', 'gbase'].forEach(x => $('#' + x).disabled = false);
    document.querySelector('[data-a=gsave]').disabled = false;
  }
};

AKCJE.gsave = async ({ b, a, i, j }) => {
  if (!await askC('Zapisać nowe dane połączenia z Google?', 'Tak, zapisz')) return;
  S.cfg = { url: $('#gurl').value.trim(), token: $('#gtok').value.trim() };
  const stara = S.base;
  S.base = normCity($('#gbase').value.trim() || 'Bydgoszcz');
  const czasy = S.base !== stara ? czasyOdBazy(stara) : null;
  save();
  render();
  toast(czasy ? 'Zapisano. Liczę czasy dojazdu z: ' + S.base : 'Zapisano ustawienia Google');
  if (czasy) { await czasy; render(); }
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
    const d = await gcall({ action: 'matrix', origins: ['Bydgoszcz'], destinations: ['Człuchów'] }, cfg);
    const it = d.items && d.items[0];
    return it && it.status === 'OK' ? '✔ działa (Bydgoszcz – Człuchów: ' + Math.round(+it.min) + ' min)' : '✖ ' + (it ? it.status : 'odpowiedź bez czasów');
  });
  askC('Połączenie: ✔ działa\nAdresy: ' + adresy + '\nCzasy przejazdu: ' + czasy + (nowe ? '\n\nTo wynik dla wpisanych teraz danych. Kliknij „Zapisz”, żeby program ich używał.' : ''), 'OK', '');
};

AKCJE.csave = async ({ b, a, i, j }) => {
  if (!S.cfg.url || !S.cfg.token) return toast('Najpierw skonfiguruj połączenie z Google w Ustawieniach');
  if (!S.jobs.length && !await askC('Twoja obecna baza nie ma żadnych zleceń.\nNa pewno chcesz wysłać pustą bazę na Dysk Google?', 'Tak, wyślij', 'Anuluj')) return;
  toast('Wysyłanie na Dysk Google…');
  let przed = nrZmiany;
  try {
    const res = await gcall({ action: 'save', baseVersion: S.cloudVer || '0', data: S });
    if (res.ok) {
      S.cloudVer = res.version;
      S.cloudSyncedAt = new Date().toISOString();
      S.cloudDirty = nrZmiany !== przed;
      save(false);
      render();
      toast(S.cloudDirty ? '✔ Wysłano. W trakcie doszły nowe zmiany, wyślij jeszcze raz' : '✔ Wysłano bazę na Dysk Google');
    }
  } catch (err) {
    if (err.message === 'conflict') {
      try {
        const curCloud = await gcall({ action: 'load' });
        const cloudDate = curCloud.ok && curCloud.version !== '0' ? new Date(+curCloud.version).toLocaleString('pl-PL') : 'inna wersja';
        const cModal = modal(`<h3>⚠️ Konflikt wersji na Dysku Google</h3>
<p style="font-size:14px;line-height:1.5">Na Twoim Dysku Google jest inna wersja bazy:<br><b>${esc(cloudDate)}</b>.<br><br>Wybierz, co chcesz zrobić:</p>
<div class=row style="flex-direction:column;gap:8px;margin-top:12px">
 <button id=c_load style="background:#0284c7;color:#fff;text-align:left;padding:12px">⬇️ <b>Pobierz z Dysku</b> (bezpieczne – wczyta dane z chmury do telefonu/laptopa)</button>
 <button id=c_save style="background:#be123c;color:#fff;text-align:left;padding:12px">⬆️ <b>Nadpisz Dysk</b> (zastąpi plik na Dysku danymi z tego urządzenia)</button>
 <button id=c_cancel style="background:#334155;color:#fff;text-align:left;padding:12px">❌ <b>Anuluj</b> (nie rób nic, zamknij okno)</button>
</div>`);
        cModal.querySelector('#c_cancel').onclick = cModal.close;
        cModal.querySelector('#c_load').onclick = () => {
          cModal.close();
          if (curCloud.ok && curCloud.data) {
            dl('petla-kopia-przed-pobraniem');
            const curCfg = S.cfg, curBase = S.base, curEtat = S.etat;
            S = curCloud.data;
            S.cloudVer = curCloud.version;
            S.cloudSyncedAt = new Date().toISOString();
            S.cloudDirty = false;
            S.cfg = S.cfg && S.cfg.token ? S.cfg : curCfg;
            S.base = S.base || curBase;
            S.etat = S.etat || curEtat;
            S.pairs = S.pairs || {};
            S.cities = S.cities || {};
            S.blocks = S.blocks || [];
            S.jobs = S.jobs || [];
            S.ords = S.ords || [];
            save(false);
            render();
            toast('✔ Pobrano bazę z Dysku Google');
          }
        };
        cModal.querySelector('#c_save').onclick = async () => {
          cModal.close();
          toast('Nadpisywanie Dysku Google…');
          przed = nrZmiany;
          try {
            const fRes = await gcall({ action: 'save', baseVersion: curCloud.version || '0', data: S });
            if (fRes.ok) {
              S.cloudVer = fRes.version;
              S.cloudSyncedAt = new Date().toISOString();
              S.cloudDirty = nrZmiany !== przed;
              save(false);
              render();
              toast(S.cloudDirty ? '✔ Nadpisano. W trakcie doszły nowe zmiany, wyślij jeszcze raz' : '✔ Nadpisano bazę na Dysku Google');
            }
          } catch (e3) {
            toast('✖ Błąd nadpisywania Dysku: ' + e3.message);
          }
        };
      } catch (e2) {
        toast('✖ Błąd: ' + e2.message);
      }
    } else {
      toast('✖ Błąd zapisu: ' + err.message);
    }
  }
};

AKCJE.cload = async ({ b, a, i, j }) => {
  if (!S.cfg.url || !S.cfg.token) return toast('Najpierw skonfiguruj połączenie z Google w Ustawieniach');
  toast('Sprawdzanie Dysku Google…');
  try {
    const d = await gcall({ action: 'load' });
    if (!d.ok) throw new Error(d.error || 'błąd');
    if (!d.data) {
      return toast('Folder „Petla” na Dysku jest jeszcze pusty – najpierw kliknij „Wyślij na Dysk”');
    }
    const cloudDate = d.version !== '0' ? new Date(+d.version).toLocaleString('pl-PL') : 'nieznana data';
    const numJobs = d.data.jobs ? d.data.jobs.length : 0;
    const msg = 'Pobranie danych z Dysku Google ZASTĄPI obecne zlecenia i kalendarz.\n\nWersja na Dysku: ' + cloudDate + '\nLiczba zleceń w chmurze: ' + numJobs + '\n\nPrzed pobraniem automatycznie pobiorę plik kopii obecnych danych.\nKontynuować?';
    if (await askC(msg, 'Tak, pobierz', 'Anuluj')) {
      dl('petla-kopia-przed-pobraniem');
      const curCfg = S.cfg, curBase = S.base, curEtat = S.etat;
      S = d.data;
      S.cloudVer = d.version;
      S.cloudSyncedAt = new Date().toISOString();
      S.cloudDirty = false;
      S.cfg = S.cfg && S.cfg.token ? S.cfg : curCfg;
      S.base = S.base || curBase;
      S.etat = S.etat || curEtat;
      S.pairs = S.pairs || {};
      S.cities = S.cities || {};
      S.blocks = S.blocks || [];
      S.jobs = S.jobs || [];
      S.ords = S.ords || [];
      save(false);
      render();
      toast('✔ Pobrano bazę z Dysku Google');
    }
  } catch (err) {
    toast('✖ Błąd pobierania: ' + err.message);
  }
};