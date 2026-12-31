/* Garde une copie de l'appli dans le téléphone. Elle s'ouvre tout de suite, même sans réseau, et la copie se met à jour derrière :
   quand la page a changé, l'appli est prévenue et se recharge dès qu'elle passe à l'arrière-plan (voir start.js). Les prévisions n'y passent jamais, elles viennent toujours d'Open-Meteo. */
const CACHE = 'surf-1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.add(new Request('./', { cache: 'no-cache' })))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== 'GET' || url.origin !== location.origin) return;
  const page = r.mode === 'navigate' || url.pathname === new URL('./', location).pathname;
  const key = page ? './' : r;
  e.respondWith(caches.open(CACHE).then(async c => {
    const kept = await c.match(key), before = page && kept && kept.clone();   // copie faite avant de répondre : une réponse ne se lit qu'une fois
    const get = fetch(page ? new Request('./', { cache: 'no-cache' }) : r).then(async n => {
      /* Le site a changé d'adresse : on garde la copie d'ici telle quelle. Enregistrer la page redirigée bloquerait l'appli, car un navigateur refuse d'ouvrir une copie venue d'ailleurs */
      if (n.redirected) return page ? Response.redirect(n.url) : n;
      if (!n.ok) return n;
      const changed = before && await before.text() !== await n.clone().text();
      await c.put(key, n.clone());
      if (changed) (await self.clients.matchAll({ includeUncontrolled: true })).forEach(w => w.postMessage('nouvelle version'));
      return n;
    });
    if (!kept) return get;
    e.waitUntil(get.catch(() => {}));
    return kept;
  }));
});
