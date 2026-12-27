// Otwieranie programu bez zasięgu. Przeglądarka trzyma komplet plików programu w urządzeniu.
// Z zasięgiem zawsze najpierw pyta o nową wersję. Nową pokazuje dopiero, gdy ma ją w całości, inaczej zostaje poprzednia.
// Danych (zlecenia, klienci) ten plik nie dotyka.
const NAZWA = 'organizer-gps-';
// Nasze komplety mają w nazwie datę. Dawny program (v3.9) zostawił „organizer-gps-v1”: tego nie wolno otwierać, trzeba usunąć
const nasz = k => /^organizer-gps-\d{15}-\d{5}$/.test(k);
const STRONA = new URL('index.html', self.registration.scope).href;
const CZEKAJ = 4000; // przy słabym zasięgu po tylu ms otwiera się wersja z urządzenia

const zLimitem = (p, ms) => Promise.race([p, new Promise((_, z) => setTimeout(() => z(new Error('za wolno')), ms))]);
const wersja = html => (html.match(/ORGANIZER GPS (v[\d.]+)/) || [])[1] || '';
const pliki = html => [...html.matchAll(/(?:src|href)="([^":]+\.(?:js|css)(?:\?[^"]*)?)"/g)].map(m => new URL(m[1], STRONA).href);
const strona = html => new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

// Najnowszy pełny komplet. Strona jest do niego wkładana na końcu, więc komplet ze stroną jest pełny
async function komplet() {
  const n = (await caches.keys()).filter(nasz).sort().reverse();
  for (const k of n) {
    const c = await caches.open(k), s = await c.match(STRONA);
    if (s) return { c, k, html: await s.text() };
  }
  return null;
}

async function pobierzStrone() {
  const r = await fetch(STRONA, { cache: 'no-cache' });
  const html = r.ok ? await r.text() : '';
  if (!wersja(html)) throw new Error('to nie jest strona programu'); // np. strona logowania do obcego Wi-Fi
  return html;
}

let nr = 0;
async function odloz(html) {
  const k = NAZWA + String(Date.now()).padStart(15, '0') + '-' + String(++nr).padStart(5, '0'), c = await caches.open(k);
  try {
    await Promise.all(pliki(html).map(async u => {
      const r = await fetch(u, { cache: 'no-cache' });
      if (!r.ok) throw new Error('brak pliku ' + u);
      const t = await r.text();
      // pliki na serwerze jeszcze się podmieniają: numer w programie musi zgadzać się ze stroną
      if (/\/dane\.js/.test(u) && !t.includes("'" + wersja(html) + "'")) throw new Error('niepełna wersja');
      await c.put(u, new Response(t, { headers: { 'Content-Type': /\.css/.test(u) ? 'text/css; charset=utf-8' : 'text/javascript; charset=utf-8' } }));
    }));
    await c.put(STRONA, strona(html));
  } catch (e) { await caches.delete(k); throw e; }
  for (const x of await caches.keys()) if (x.startsWith(NAZWA) && (x < k || !nasz(x))) await caches.delete(x);
}

async function otworz(e) {
  const mam = await komplet(), siec = pobierzStrone();
  if (!mam) return strona(await siec);
  // świeży komplet robi się w tle, także gdy numer wersji jest ten sam
  const nowy = siec.then(html => odloz(html).then(() => html));
  e.waitUntil(nowy.catch(() => {}));
  try {
    const html = await zLimitem(siec, CZEKAJ);
    if (wersja(html) === wersja(mam.html)) return strona(mam.html);
    return strona(await zLimitem(nowy, 15000));
  } catch (_) { return strona(mam.html); }
}

async function plik(req) {
  const mam = await komplet(), z = mam && await mam.c.match(req.url);
  return z || fetch(req);
}

self.addEventListener('install', e => e.waitUntil(pobierzStrone().then(odloz).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), baza = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== baza.origin || !u.pathname.startsWith(baza.pathname)) return;
  const nazwa = u.pathname.slice(baza.pathname.length);
  if (e.request.mode === 'navigate') { if (nazwa === '' || nazwa === 'index.html') e.respondWith(otworz(e)); return; }
  if (/^[\w-]+\.(js|css)$/.test(nazwa) && nazwa !== 'bez-zasiegu.js') e.respondWith(plik(e.request));
});
