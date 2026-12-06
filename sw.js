// Hält die Testversion auch ohne Netz startbereit (Keller, Bad ohne Empfang).
// Netz zuerst: Mit Empfang kommt immer die neueste Fassung. Antwortet das Netz nicht binnen 2,5 Sekunden,
// kommt die zuletzt geladene Fassung aus dem Zwischenspeicher. Vorlage für testversion-bauen.mjs.
const FASSUNG = '7c5e19c85a04';   // ändert sich mit jeder Fassung, damit der Browser diese Datei neu einliest
const SPEICHER = 'mappe-test';
const DATEIEN = ['./', 'index.html', 'daten.bin', 'manifest.webmanifest', 'manifest-buero.webmanifest', 'symbol-180.png', 'symbol-192.png', 'symbol-512.png', 'symbol.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SPEICHER).then(c => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SPEICHER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const speicher = await caches.open(SPEICHER);
    const treffer = await speicher.match(r, { ignoreSearch: true });
    const netz = fetch(r).then(a => { if (a.ok) speicher.put(r, a.clone()); return a; });
    if (!treffer) return netz;
    netz.catch(() => {});
    try { return await Promise.race([netz, new Promise((_, nein) => setTimeout(nein, 2500))]); } catch { return treffer; }
  })());
});
