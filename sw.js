/* Garde une copie de l'appli dans le téléphone. Elle s'ouvre tout de suite, même sans réseau, et la copie se met à jour derrière :
   une nouvelle version du site s'affiche donc à la deuxième ouverture. Les prévisions n'y passent jamais, elles viennent toujours d'Open-Meteo. */
const CACHE = 'surf-1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.add(new Request('./', { cache: 'no-cache' })))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, page = r.mode === 'navigate';
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const key = page ? './' : r;
  e.respondWith(caches.open(CACHE).then(async c => {
    const kept = await c.match(key);
    const get = fetch(page ? new Request('./', { cache: 'no-cache' }) : r).then(async n => { if (n.ok) await c.put(key, n.clone()); return n; });
    if (!kept) return get;
    e.waitUntil(get.catch(() => {}));
    return kept;
  }));
});
