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

/* Tirer l'accueil vers le bas pour actualiser. Seulement en mode appli : dans Safari, ce geste recharge déjà la page. */
function bindPull() {
  if (!(navigator.standalone || matchMedia('(display-mode: standalone)').matches)) return;
  const home = el('home'), top = home.querySelector('.welcome'), logo = home.querySelector('.logo'), GO = 70;
  let y0 = null, pull = 0, busy = false;
  const draw = () => { top.style.height = pull ? `${290 + pull}px` : ''; const k = Math.min(1, pull / GO); home.style.setProperty('--p', k); if (k) WAVE.icon(logo, k); };
  /* pendant le chargement, la vague retombe et se redresse toutes les 1,5 s */
  const roll = t0 => { const step = now => { if (!busy) return; WAVE.icon(logo, .5 + .5 * Math.cos((now - t0) / 1500 * 2 * Math.PI)); requestAnimationFrame(step); }; if (REDUCED) WAVE.icon(logo, 1); else requestAnimationFrame(step); };
  async function refresh() {
    busy = true; pull = 26; draw(); home.style.setProperty('--p', 1); roll(performance.now());
    el('sea').textContent = 'Je regarde la mer…';
    await Promise.all([loadAll(), wait(1500)]);
    busy = false; pull = 0; draw(); redraw();
    const s = SPOTS.find(x => x.data); if (s && !s.data.stale) { useSpot(s); el('sea').textContent += ` ${badge()}.`; }
  }
  home.addEventListener('touchstart', e => { if (!busy && scrollY <= 0) y0 = e.touches[0].clientY; }, { passive: true });
  home.addEventListener('touchmove', e => {
    if (y0 === null) return;
    const d = e.touches[0].clientY - y0;
    if (d <= 0) { if (pull) { pull = 0; draw(); } return; }
    if (e.cancelable) e.preventDefault();
    home.classList.add('pulling'); pull = 110 * (1 - Math.exp(-d / 130)); draw();
  }, { passive: false });
  const end = () => { if (y0 === null) return; y0 = null; home.classList.remove('pulling'); if (pull >= GO) refresh(); else { pull = 0; draw(); } };
  home.addEventListener('touchend', end); home.addEventListener('touchcancel', end);
}

(async () => {
  const splash = el('splash'), wave = WAVE.start(splash.firstElementChild);
  history.scrollRestoration = 'manual';
  drawBanners(); bind(); bindAdd(); bindProfil(); bindPull();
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
  await Promise.all([wait(REDUCED ? 500 : 2200), Promise.race([wait(6000), Promise.all([data, photos])])]);
  splash.classList.add('off'); setTimeout(wave.stop, 600);
  document.querySelector('meta[name="theme-color"]').content = '#22393d';
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !loading && view !== 'place' && view !== 'face' && view !== 'moi' && Date.now() - loadedAt > 30 * 60000) location.reload(); });
})();
