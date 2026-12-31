/* ===== TRYB TESTOWY =====
   Program pracuje na kopii danych. Prawdziwe dane w urządzeniu i ich plik na Dysku stoją w miejscu.
   TESTUJE i TST są w dane.js: przy włączonym teście pam zapisuje pod osobnymi nazwami (W_TESCIE).
   Kopia ma pole „prawda”: prawdziwe dane z chwili włączenia. Po nim widać, które zlecenia są z testu, i da się dołączyć nowe prawdziwe, gdy schowany test wraca.
   Na Dysku test ma osobny plik i osobne prośby (tload, tsave). Stary skrypt ich nie zna, więc nie zapisze testu do prawdziwego pliku.
   TST.id to numer testu. Puste = nie ma żadnego. TST.zm to włączenia i wyłączenia, o których Dysk jeszcze nie wie. TST.dysk to numer testu, który Dysk już zna. */
const zapiszTst = () => pam.set(K_TST, JSON.stringify(TST));
const wTescie = f => { const t = TESTUJE; TESTUJE = true; try { return f(); } finally { TESTUJE = t; } };
const maTest = () => !!TST.id && !!wTescie(() => pam.get(K));
let prawdaZ = null, prawdaId = new Set();
function jestTest(j) {
  if (!TESTUJE || !S.prawda) return false;
  if (prawdaZ !== S.prawda) { prawdaZ = S.prawda; prawdaId = new Set(S.prawda.jobs.map(x => x.id)); }
  return !prawdaId.has(j.id);
}
const znakTest = j => jestTest(j) ? '<span class=zt>TEST</span> ' : '';

// Przełącza dane, na których pracuje program. dane i wsp: nowa treść testu, bez nich zostaje ta, która jest
function przelacz(t, id, dane, wsp) {
  save(false);
  schowajCofke(); ZAZN.clear();
  if (id !== TST.id || dane) wTescie(() => {
    if (id !== TST.id) [K, K_WSP, K_KOPIA].forEach(k => pam.del(k));
    if (dane) pam.set(K, JSON.stringify(dane));
    if (wsp) pam.set(K_WSP, JSON.stringify(wsp));
  });
  TST.t = t ? 1 : 0; TST.id = id; zapiszTst();
  wczytajDane(); wczytajWspolne();
  SY.stan = SY.opis = ''; SY.pytano = false;
  render(); poZapisie();
}

// Włącza albo wyłącza z tego urządzenia. zostaw: numery zleceń z testu, które mają zostać jako prawdziwe
async function zmienTest(t, usun, zostaw = []) {
  if (t && S.cloudDirty) await synchro(); // najpierw prawdziwe zmiany idą na Dysk
  if (SY.trwa) toast('Chwila, kończę pracę z Dyskiem…');
  SY.nacisk = true;
  const ok = await wKolejce(async () => {
    try {
      await spokoj();
      if (t === TESTUJE) return false;
      if (t) {
        const P = bezPol(klon(S), META), stary = maTest() ? JSON.parse(wTescie(() => pam.get(K))) : null;
        // schowany test wraca: jego zmiany razem z tym, co od tamtej pory doszło naprawdę
        const T = stary ? polacz(stary.prawda, bezPol(stary, ['prawda']), P).dane : P;
        T.prawda = bezPol(klon(P), [...PAMIEC, 'cfg']); T.cfg = P.cfg; T.cloudDirty = true;
        const id = stary ? TST.id : Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        if (polaczony()) TST.zm.push({ t: 1, id });
        przelacz(true, id, T);
      } else {
        const T = S, id = TST.id, l = T.jobs.filter(j => zostaw.includes(j.id));
        if (polaczony()) TST.zm.push({ t: 0, usun: usun ? 1 : 0, id });
        przelacz(false, usun ? '' : id);
        if (l.length) doPrawdziwych(l, T);
      }
      return true;
    } finally { SY.nacisk = false; }
  });
  synchro();
  return ok;
}

// Zlecenia z testu, które były naprawdę: razem z firmą i miejscowością, a wykonane zdejmują sztuki z prawdziwego magazynu
function doPrawdziwych(l, T) {
  l.forEach(x => {
    const j = klon(x), o = S.ords.find(k => k.n === j.ord), z = T.ords.find(k => k.n === j.ord);
    if (!o && z) S.ords.push(klon(z));
    if (o) {
      j.used = false;
      if (j.status === 'Wykonane' && j.dev && o.stock && j.dev in o.stock) { o.stock[j.dev] -= +j.qty || 1; j.used = true; }
    }
    if (j.city in T.cities && !(j.city in S.cities)) S.cities[j.city] = T.cities[j.city];
    if (T.geo && T.geo[j.city] && !(S.geo || {})[j.city]) S.geo = { ...S.geo, [j.city]: T.geo[j.city] };
    S.jobs.push(j);
  });
  save(); render();
  const zly = [...new Set(l.map(j => j.date).filter(Boolean))].sort().find(s => s >= iso(new Date()) && dayProblems(s).length);
  if (zly) checkPlan(zly, zly);
}

/* ----- Dysk ----- */
// Mówi Dyskowi o włączeniach i wyłączeniach z tego urządzenia. Przy włączeniu od razu wysyła dane testu
async function wyslijTest(reczne) {
  while (TST.zm.length) {
    const z = TST.zm[0], b = { action: 'tryb', t: z.t, usun: z.usun || 0, id: z.id }, nr = nrZmiany;
    let wyslane = null;
    if (z.t) {
      if (!TESTUJE || TST.id !== z.id) { TST.zm.shift(); zapiszTst(); continue; } // już wyłączony, Dysk nie musi o nim wiedzieć
      if (!S.wyslTrwa) { S.wyslId = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); S.wyslTrwa = true; }
      save(false);
      wyslane = klon(S);
      b.data = await zaszyfruj(wyslane); b.baseVersion = S.cloudVer || '0';
    }
    let r;
    try { r = await zLimitem(gcall(b)); } catch (e) {
      if (e.message !== 'nieznana akcja' || TESTUJE) throw e;
      TST.zm = []; TST.s = 0; zapiszTst(); return; // wgrany z powrotem stary skrypt nie może zatrzymać prawdziwej synchronizacji
    }
    TST.zm.shift(); TST.dysk = r.tryb.id; zapiszTst();
    if (r.zapisane) { zsynchronizowane({ version: r.version, data: wyslane }); S.cloudDirty = nrZmiany !== nr; save(false); }
    await nowyTryb(r.tryb, reczne);
  }
}
// tr: { t, id } z Dysku. Gdy drugie urządzenie włączyło albo wyłączyło test, to przechodzi za nim. Zwraca true, gdy coś się zmieniło
async function nowyTryb(tr, reczne) {
  if (!tr || TST.zm.length) return false;
  const t = !!tr.t, id = tr.id || '';
  if (t === TESTUJE && id === TST.id) return false;
  if (!id && !TESTUJE && TST.dysk !== TST.id) return false; // test włączony i schowany bez zasięgu: jest tylko tutaj
  let dane = null, wsp = null;
  if (id && id !== TST.id) {
    const d = await czytajDysk(reczne, true);
    if (!d.data || !Array.isArray(d.data.jobs) || d.id !== id) return false;
    dane = { ...bezPol(d.data, META), cloudVer: d.version, cloudSyncedAt: new Date().toISOString(), cloudDirty: false };
    wsp = { ver: String(d.version), data: bezPol(klon(d.data), PAMIEC) };
  }
  const bylo = TESTUJE;
  await spokoj();
  TST.dysk = id;
  przelacz(t, id, dane, wsp);
  if (t !== bylo) toast(t ? '🧪 Tryb testowy włączony na drugim urządzeniu' : id ? '🧪 Test wyłączony na drugim urządzeniu' : '🧪 Test zakończony na drugim urządzeniu. Jest tak, jak było');
  return true;
}
function znamSkrypt(s) { if (s.skrypt >= 3 && TST.s !== 3) { TST.s = 3; zapiszTst(); } }

/* ----- Ekran ----- */
function pasekTest() {
  document.body.classList.toggle('wtescie', TESTUJE);
  const e = $('#testp'); if (!e) return;
  e.innerHTML = TESTUJE ? '<span><b>TRYB TESTOWY</b><br>Prawdziwe zlecenia stoją w miejscu.</span><button data-a=testWyl>Zakończ test</button>' : '';
}
const sekcjaTest = () => TESTUJE
  ? '<small>Pracujesz na kopii. Prawdziwe zlecenia i ich plik na Dysku stoją w miejscu.</small><div class=row><button class=d data-a=testWyl>Wyłącz tryb testowy</button></div>'
  : `<small>Próby na kopii Twoich zleceń, na telefonie i laptopie razem. Potem jedno kliknięcie i jest jak przedtem.${maTest() ? '<br><b style="color:var(--y)">Masz schowany test. Po włączeniu wróci.</b>' : ''}</small><div class=row><button class=p data-a=testWl>Włącz tryb testowy</button></div>`;

AKCJE.testWl = async () => {
  if (TESTUJE) return;
  if (polaczony() && TST.s !== 3) {
    toast('Sprawdzam skrypt Google…');
    try { znamSkrypt(await zLimitem(gcall({ action: 'stan' }))); } catch (e) { if (e.message !== 'nieznana akcja') return toast('✖ Pierwsze włączenie wymaga połączenia z Google: ' + bladPoLudzku(e)); }
    if (TST.s !== 3) return askC('Tryb testowy potrzebuje nowego skryptu Google.\nNajpierw go podmień, potem włącz test.', 'OK', '');
  }
  if (!await askC('Włączyć tryb testowy?\n\nZaczynasz od kopii swoich zleceń i możesz wszystko zmieniać. Prawdziwe stoją w miejscu.' + (polaczony() ? '\nDrugie urządzenie przejdzie na test samo, gdy będzie otwarte i złapie internet.' : '') + (maTest() ? '\n\nWróci też schowany test.' : ''), 'Włącz', 'Anuluj')) return;
  if (await zmienTest(true)) toast('🧪 Tryb testowy włączony');
};

AKCJE.testWyl = async () => {
  if (!TESTUJE || document.querySelector('.ov')) return;
  const l = S.jobs.filter(jestTest);
  const o = modal(`<h3>Wyłączyć tryb testowy?</h3><p style="font-size:15px">Po usunięciu wróci dokładnie to, co było przed testem${polaczony() ? ', na telefonie i laptopie' : ''}.</p>${l.length ? `<b>Czy coś z tego było naprawdę?</b><br><small>Zaznaczone zostaną jako prawdziwe zlecenia.</small>${l.map(j => `<label class=pt_z><input type=checkbox data-pr="${esc(j.id)}"><span>${esc(j.ord)}, ${esc(j.city)}<br><small>${j.date ? lab(j.date) + ' ' + godzZl(j) : 'do umówienia'}</small></span></label>`).join('')}` : ''}<div class=kol><button class=d id=t_us>Usuń dane testowe</button><button id=t_sch>Schowaj test na później</button><button id=x>Wróć do testu</button></div>`);
  const koniec = async usun => {
    const z = [...o.querySelectorAll('[data-pr]')].filter(x => x.checked).map(x => x.dataset.pr);
    o.close();
    if (await zmienTest(false, usun, z)) toast((usun ? 'Test usunięty. Jest tak, jak było' : 'Test schowany. Wróci, gdy znowu go włączysz') + (z.length ? '. Zostały jako prawdziwe: ' + z.length : ''));
  };
  o.querySelector('#t_us').onclick = () => koniec(true);
  o.querySelector('#t_sch').onclick = () => koniec(false);
};

// Kopie do pliku, połączenie i hasło dotyczą prawdziwych danych, w teście są zamknięte
['exp', 'imp', 'cload', 'kprzed', 'gunlock', 'gsave', 'szunlock', 'szsave'].forEach(k => {
  const f = AKCJE[k];
  AKCJE[k] = async x => TESTUJE ? toast('Najpierw wyłącz tryb testowy') : f(x);
});
