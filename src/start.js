/* Démarrage : l'écran d'ouverture reste devant tant que l'accueil n'est pas complet dessous. */
const wait = ms => new Promise(r => setTimeout(r, ms));
let loadedAt = 0;
async function loadAll() {
  loading = true;
  await Promise.all(SPOTS.map(s => liveLoad(s)));
  loading = false; loadedAt = Date.now();
}
/* Redessine ce qui est visible après un chargement */
function redraw() { drawHome(); if (view === 'spot') openSpot(param); drawDid(); }

let sheetOut = 0;   // la feuille est en train de sortir
/* Remet la feuille à neuf : sa position laissée par le doigt, ses étapes, son bouton. La croix reste, c'est elle qui ferme */
function clearSheet() {
  const box = el('sheet');
  clearTimeout(sheetOut); sheetOut = 0;
  box.className = 'sheet'; box.removeAttribute('style');
  el('sheet-b').hidden = true; el('sheet-n').innerHTML = ''; el('sheet-do').hidden = true;
  return box;
}
function sheet(title, texts, action) {
  const box = clearSheet();
  box.classList.toggle('mid', !!action);   // une demande de confirmation : texte centré
  el('sheet-t').textContent = title;
  el('sheet-p').innerHTML = texts.map(t => `<p>${fx(esc(t))}</p>`).join('');
  el('sheet-do').hidden = !action;
  if (action) { el('sheet-do').textContent = action.label; el('sheet-do').onclick = () => { box.close(); action.run(); }; }
  openBox();
}
/* Ouvre la feuille. Le navigateur sélectionne d'office son premier bouton, la croix, et l'entoure de bleu : on sélectionne la feuille à la place.
   Au clavier, le contour revient dès la touche Tab */
function openBox() {
  const box = el('sheet');
  if (!box.open) box.showModal();
  box.focus({ preventScroll: true });
}
/* Glisser la feuille vers le bas la ferme : au-delà d'un tiers de sa hauteur, ou d'un geste vif. Sinon elle remonte. */
function bindSheet() {
  const box = el('sheet');
  let from = null, held = false, y = 0, speed = 0, at = 0;
  const put = v => { y = v; box.style.transform = `translateY(${v}px)`; box.style.setProperty('--away', Math.min(1, v / box.offsetHeight)); };
  box.addEventListener('touchstart', e => {
    /* un texte plus haut que l'écran défile d'abord : le geste ne ferme que depuis le haut */
    from = !sheetOut && e.touches.length === 1 && box.scrollTop <= 0 ? e.touches[0] : null; y = speed = 0; at = e.timeStamp;
    if (held && !from) letGo(false);   // un deuxième doigt annule
  }, { passive: true });
  box.addEventListener('touchmove', e => {
    if (!from) return;
    const dx = e.touches[0].clientX - from.clientX, dy = e.touches[0].clientY - from.clientY;
    if (!held) {
      if (Math.hypot(dx, dy) < 3) return;
      if (dy <= Math.abs(dx)) { from = null; return; }
      held = true; box.classList.remove('free'); box.style.animation = 'none';
    }
    if (e.cancelable) e.preventDefault();
    const was = y; put(Math.max(0, dy));
    if (e.timeStamp > at) speed = speed * .4 + (y - was) / (e.timeStamp - at) * .6;   // en px par ms, lissé
    at = e.timeStamp;
  }, { passive: false });
  function letGo(out) {
    held = false; from = null; box.classList.add('free'); put(out ? box.offsetHeight : 0);
    if (out) sheetOut = setTimeout(() => { sheetOut = 0; box.close(); }, REDUCED ? 0 : 240);
  }
  box.addEventListener('touchend', e => {
    from = null; if (!held) return;
    if (e.timeStamp - at > 80) speed = 0;   // le doigt s'est arrêté avant de lâcher
    letGo(speed > -.3 && (y > box.offsetHeight / 3 || (speed > .5 && y > 16)));
  });
  box.addEventListener('touchcancel', () => { if (held) letGo(false); });
}

/* Recharge les prévisions sans recharger la page. Le jour choisi reste choisi */
async function reload() {
  await loadAll();
  const day = sel;   // lu après le chargement : un spot a pu être ouvert entre-temps
  redraw();
  const i = view === 'spot' ? days.findIndex(d => d.iso === day) : -1;
  if (i >= 0 && day !== sel) pick(i, false);
}

/* Tirer vers le bas pour actualiser, sur les écrans qui ont un en-tête : la mer le remplit avec le doigt, y roule pendant le chargement, puis se retire.
   box : l'écran, find : trouve son en-tête, text : dans l'en-tête, la phrase qui annonce le chargement.
   Seulement en mode appli : dans Safari, ce geste recharge déjà la page. */
function bindPull(box, find, text) {
  if (!onHomeScreen()) return;
  const GO = 70, FULL = .86, MORE = 110;   // GO : distance qui déclenche, FULL : part de l'en-tête sous l'eau pendant le chargement
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.className = 'water'; cv.setAttribute('aria-hidden', 'true');
  let top, from = null, pull = 0, level = 0, speed = 0, H = 0, busy = false, held = false, on = false, last = 0, t = 0;
  function frame(now) {
    const dt = last ? Math.min(34, now - last) / 1000 : 0; last = now; t += REDUCED ? 0 : dt;
    if (!held) pull *= REDUCED ? 0 : Math.exp(-dt * 9);
    const goal = busy ? H * FULL : held ? (H * FULL + pull) * Math.min(1, pull / GO) : 0;
    /* L'eau a du poids : elle suit le doigt de près, puis dépasse un peu son niveau et revient, comme dans une bassine */
    if (REDUCED) level = goal;
    else if (held) { const was = level; level += (goal - level) * (1 - Math.exp(-dt * 28)); speed = dt ? (level - was) / dt : 0; }
    else { speed += ((goal - level) * (busy ? 60 : 34) - speed * (busy ? 8 : 11)) * dt; level = Math.max(0, level + speed * dt); }
    if (!held && !busy && pull < .5 && level < 1) { top.style.height = ''; cv.remove(); on = false; pull = level = speed = last = 0; return; }
    top.style.height = `${H + pull}px`;
    WAVE.water(g, cv.clientWidth, H + MORE, level, t, 16);
    requestAnimationFrame(frame);
  }
  /* Le canvas a tout de suite sa taille maximale, calé en bas de l'en-tête : il ne change pas de taille pendant le geste */
  function wake() {
    if (on) return;
    const dpr = Math.min(3, devicePixelRatio || 1);
    top = find();
    on = true; H = top.offsetHeight; top.prepend(cv); cv.style.height = `${H + MORE}px`;
    cv.width = Math.round(top.clientWidth * dpr); cv.height = Math.round((H + MORE) * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    requestAnimationFrame(frame);
  }
  async function refresh() {
    const said = top.querySelector(text), was = said.textContent, from = view, say = s => { said.textContent = s; };
    busy = true; say('Je regarde la mer…');
    await wait(1400);   // le temps de voir l'eau monter, même si la réponse arrive tout de suite
    await reload(); busy = false;
    if (from === 'profil' || from === 'sessions') { say(was); return; }
    const s = SPOTS.find(x => x.data); if (from === 'home' && s && !s.data.stale) { useSpot(s); said.textContent += ` ${badge()}.`; }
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
  /* La vague d'abord : le reste attend que son premier affichage soit parti */
  await Promise.race([new Promise(r => requestAnimationFrame(() => setTimeout(r))), wait(300)]);
  /* Mesure lisible sur le téléphone, en bas de Sources. Le temps que met l'iPhone à lancer l'appli, avant la page, n'y est pas */
  const nav = performance.getEntriesByType('navigation')[0];
  el('speed').textContent = `Dernière ouverture : page lue en ${Math.round(nav ? nav.responseEnd : 0)} ms, vague affichée à ${Math.round(performance.now())} ms.`;
  /* Une nouvelle version du site est arrivée (message de sw.js) : elle s'installe dès que l'appli passe à l'arrière-plan,
     jamais sous les yeux ni en pleine saisie. Au retour, on regarde s'il y a du nouveau */
  let news = false;
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'nouvelle version') news = true; });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) fetch('./').catch(() => {}); else if (news && !TASK.includes(view)) location.reload(); });
  /* Pendant que la vague se forme, on ne fait que télécharger. Construire l'accueil occupe le téléphone et la ferait saccader : ça attend qu'elle soit formée */
  const load = loadAll();
  SPOTS.forEach(s => { new Image().src = `img/${s.img}.webp`; });
  await Promise.race([OPENING.done, wait(3000)]);
  history.scrollRestoration = 'manual';
  drawBanners(); bind(); bindAdd(); bindProfil(); bindNotes(); bindSheet();
  bindPull(el('home'), () => el('home').querySelector('.welcome'), '#sea'); bindPull(el('spot'), () => el('hero'), '#badge');
  bindPull(el('profil'), () => el('profil').querySelector('.mehead'), 'p'); bindPull(el('sessions'), () => el('sessions').querySelector('.mehead'), 'p');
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
  /* L'icône de l'écran d'accueil rouvre toujours l'adresse où elle a été créée, souvent #moi/prenom, la première question.
     Une fois le profil rempli, on n'ouvre donc jamais l'appli sur une question ni sur l'ajout d'un spot */
  if (PROFIL && TASK.includes(location.hash.slice(1).split('/')[0])) history.replaceState(null, '', '#home');
  addEventListener('hashchange', show); show();
  const data = load.then(redraw);
  const photos = Promise.all([...document.querySelectorAll('#home .photo img')].map(i => i.decode().catch(() => {})));
  /* 4,5 s de plus au maximum : au-delà, l'accueil s'affiche et se remplit ensuite */
  await Promise.race([wait(4500), Promise.all([data, photos])]);
  splash.classList.add('off'); setTimeout(OPENING.stop, 500);
  document.querySelector('meta[name="theme-color"]').content = '#0e4358';
  /* Retour dans l'appli après une demi-heure : les prévisions se mettent à jour sur place, sans repasser par l'écran d'ouverture */
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !loading && Date.now() - loadedAt > 30 * 60000) reload(); });
  /* Garde l'appli dans le téléphone : elle s'ouvre sans attendre le réseau (voir sw.js) */
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
