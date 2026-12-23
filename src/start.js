/* Démarrage : l'écran d'ouverture reste devant tant que l'accueil n'est pas complet dessous. */
const wait = ms => new Promise(r => setTimeout(r, ms));
let loadedAt = 0;
async function loadAll() {
  loading = true;
  await Promise.all(SPOTS.map(s => liveLoad(s)));
  loading = false; loadedAt = Date.now();
}
/* Redessine ce qui est visible après un chargement */
function redraw() { drawHome(); if (view === 'spot') openSpot(param); }

function sheet(title, texts, action) {
  el('sheet-t').textContent = title;
  el('sheet-p').innerHTML = texts.map(t => `<p>${fx(esc(t))}</p>`).join('');
  el('sheet-do').hidden = !action;
  if (action) { el('sheet-do').textContent = action.label; el('sheet-do').onclick = () => { el('sheet').close(); action.run(); }; }
  el('sheet').showModal();
}

/* Recharge les prévisions sans recharger la page. Le jour choisi reste choisi */
async function reload() {
  const day = sel;
  await loadAll(); redraw();
  const i = view === 'spot' ? days.findIndex(d => d.iso === day) : -1;
  if (i >= 0 && day !== sel) pick(i, false);
}

/* Tirer vers le bas pour actualiser : la mer monte dans la photo avec le doigt, y reste pendant le chargement, puis se retire.
   box : l'écran, top : sa photo d'en-tête, said : le texte qui annonce le chargement.
   Seulement en mode appli : dans Safari, ce geste recharge déjà la page. */
function bindPull(box, top, said) {
  if (!onHomeScreen()) return;
  const cv = top.querySelector('.water'), g = cv.getContext('2d'), GO = 70, FULL = .62, MORE = 110;   // GO : distance qui déclenche, FULL : part de la photo sous l'eau
  let from = null, pull = 0, level = 0, H = 0, busy = false, held = false, on = false, last = 0, t = 0;
  function frame(now) {
    const dt = last ? Math.min(34, now - last) / 1000 : 0; last = now; t += REDUCED ? 0 : dt;
    const soft = REDUCED ? 1 : 1 - Math.exp(-dt * 9);
    if (!held) pull += (0 - pull) * soft;
    const goal = busy ? H * FULL : held ? H * FULL * Math.min(1.12, pull / GO) : 0;
    level += (goal - level) * (held ? Math.max(soft, .5) : busy ? soft : soft * .6);
    if (!held && !busy && pull < .5 && level < 1) { top.style.height = ''; cv.hidden = true; on = false; pull = level = last = 0; return; }
    top.style.height = `${H + pull}px`;
    WAVE.water(g, cv.clientWidth, H + MORE, level, t);
    requestAnimationFrame(frame);
  }
  /* Le canvas a tout de suite sa taille maximale, calé en bas de la photo : il ne change pas de taille pendant le geste */
  function wake() {
    if (on) return;
    const dpr = Math.min(3, devicePixelRatio || 1);
    on = true; H = top.offsetHeight; cv.hidden = false; cv.style.height = `${H + MORE}px`;
    cv.width = Math.round(top.clientWidth * dpr); cv.height = Math.round((H + MORE) * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    requestAnimationFrame(frame);
  }
  async function refresh() {
    busy = true; said.textContent = 'Je regarde la mer…';
    await wait(1400);   // le temps de voir l'eau monter, même si la réponse arrive tout de suite
    await reload(); busy = false;
    const s = SPOTS.find(x => x.data); if (view === 'home' && s && !s.data.stale) { useSpot(s); said.textContent += ` ${badge()}.`; }
  }
  box.addEventListener('touchstart', e => { from = !busy && !loading && scrollY <= 0 && e.touches.length === 1 && !e.target.closest('#hours') ? e.touches[0] : null; }, { passive: true });
  box.addEventListener('touchmove', e => {
    if (!from) return;
    const dx = e.touches[0].clientX - from.clientX, dy = e.touches[0].clientY - from.clientY;
    /* le sens se décide au premier mouvement : vers le haut on défile, sur le côté on change de jour */
    if (!held) { if (Math.hypot(dx, dy) < 3) return; if (dy <= Math.abs(dx)) { from = null; return; } held = true; wake(); }
    if (e.cancelable) e.preventDefault();
    pull = dy > 0 ? MORE * (1 - Math.exp(-dy / 130)) : 0;
  }, { passive: false });
  const end = () => { from = null; if (!held) return; held = false; if (pull >= GO) refresh(); };
  box.addEventListener('touchend', end); box.addEventListener('touchcancel', end);
}

(async () => {
  const splash = el('splash');
  history.scrollRestoration = 'manual';
  drawBanners(); bind(); bindAdd(); bindProfil();
  bindPull(el('home'), document.querySelector('.welcome'), el('sea')); bindPull(el('spot'), el('hero'), el('badge'));
  onShow.spot = openSpot;
  el('banners').onclick = e => { const b = e.target.closest('.ban'); if (b) goTo(`spot/${encodeURIComponent(b.dataset.spot)}`, b); };
  /* sans ça, l'animation d'arrivée se rejouerait à chaque retour sur l'accueil */
  el('banners').addEventListener('animationend', e => e.target.classList.remove('new'));
  document.querySelectorAll('[data-back]').forEach(b => { b.onclick = () => back(); });
  document.addEventListener('click', e => { if (e.target.closest('.retry')) location.reload(); });
  /* un clic sur le fond (le dialog lui-même, pas son contenu) ferme la feuille */
  el('sheet').onclick = e => { if (e.target === el('sheet') || e.target.closest('#sheet-x')) el('sheet').close(); };
  el('remove').onclick = () => {
    const s = SPOTS.find(x => x.id === el('remove').dataset.spot);
    sheet(`Retirer ${s.name} ?`, ['Le spot disparaît de ton accueil. Tu pourras l\'ajouter à nouveau.'], { label: 'Retirer ce spot', run: () => { removeSpot(s.id); drawBanners(); drawHome(); homeY = 0; back(); } });
  };
  addEventListener('hashchange', show); show();
  const data = loadAll().then(redraw);
  const photos = Promise.all([...document.querySelectorAll('#home .photo img')].map(i => i.decode().catch(() => {})));
  /* le temps que la vague se dresse au minimum, 6 s au maximum : au-delà, l'accueil s'affiche et se remplit ensuite */
  await Promise.race([wait(6000), Promise.all([OPENING.done, data, photos])]);
  splash.classList.add('off'); setTimeout(OPENING.stop, 600);
  document.querySelector('meta[name="theme-color"]').content = '#22393d';
  /* Retour dans l'appli après une demi-heure : les prévisions se mettent à jour sur place, sans repasser par l'écran d'ouverture */
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !loading && Date.now() - loadedAt > 30 * 60000) reload(); });
  /* Garde l'appli dans le téléphone : elle s'ouvre sans attendre le réseau (voir sw.js) */
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
