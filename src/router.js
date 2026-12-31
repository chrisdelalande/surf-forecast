/* Navigation : l'adresse dit quel écran afficher (#home, #spot/pornichet, #sessions, #profil, #reglages, #sources, #search, #place, #face, #moi/niveau).
   Le bouton retour du navigateur et le geste retour de l'iPhone marchent donc sans code en plus. */
const VIEWS = ['home', 'spot', 'sessions', 'profil', 'reglages', 'sources', 'search', 'place', 'face', 'moi'];
const TASK = ['search', 'place', 'face', 'moi'];   // l'ajout d'un spot et les questions du profil : plein écran, sans barre d'onglets
const onShow = {};                          // ce que chaque écran fait en s'ouvrant
let view = null, param = '', homeY = 0, move = '', depth = 0, pushed = false;   // depth : nombre d'écrans ouverts depuis l'accueil
function show() {
  const [name, arg = ''] = location.hash.slice(1).split('/');
  /* Sans profil, pas de verdict : on commence par les questions */
  if (!PROFIL && name !== 'moi') { location.replace('#moi/prenom'); return; }
  const next = VIEWS.includes(name) ? name : 'home', p = decodeURIComponent(arg);
  if (next === view && p === param) return;
  if (view === 'home') homeY = scrollY;
  /* la profondeur est notée dans l'historique : elle reste juste même après un geste retour */
  if (history.state && Number.isInteger(history.state.depth)) depth = history.state.depth;
  else { depth = pushed ? depth + 1 : 0; history.replaceState({ depth }, ''); }
  pushed = false;
  VIEWS.forEach(v => { el(v).hidden = v !== next; el(v).classList.remove('fwd', 'back'); });
  if (move) el(next).classList.add(move);
  move = '';
  document.body.classList.toggle('task', TASK.includes(next));
  document.querySelectorAll('.tabs a').forEach(a => {
    if (a.dataset.t === ({ spot: 'home', reglages: 'profil', sources: 'profil' }[next] || next)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  view = next; param = p;
  scrollTo(0, next === 'home' ? homeY : 0);
  if (next === 'home') drawTip();
  if (onShow[next]) onShow[next](p);
  drawDid();
}
function goTo(hash, from) { grow(from, 'fwd', () => { pushed = true; location.hash = hash; }); }
/* Revenir en arrière plutôt qu'empiler une visite de plus dans l'historique */
function back(n = 1) { grow(view === 'spot' && scrollY < el('hero').offsetHeight && el('hero'), 'back', () => { if (depth >= n) history.go(-n); else location.hash = 'home'; }); }

/* Entre une bannière et son spot, la photo grandit ou rétrécit d'un écran à l'autre. C'est le navigateur qui anime (Safari 18 et plus).
   Ailleurs, ou sans photo de départ, l'écran glisse comme avant. */
let growing = false;
function grow(from, slide, go) {
  if (growing) return;
  if (!from || !document.startViewTransition || REDUCED) { move = slide; go(); return; }
  growing = true;
  const mark = (e, on) => { if (e) e.style.viewTransitionName = on ? 'spot' : ''; };
  const id = param; let to;
  mark(from, true);
  const t = document.startViewTransition(() => new Promise(done => {
    setTimeout(done, 500);   // l'écran ne doit jamais rester figé si l'adresse ne change pas
    addEventListener('hashchange', () => {   // show() est déjà passé : le nouvel écran est en place
      mark(from, false);
      to = view === 'spot' ? el('hero') : view === 'home' ? document.querySelector(`.ban[data-spot="${CSS.escape(id)}"]`) : null;
      mark(to, true); done();
    }, { once: true });
    go();
  }));
  t.finished.catch(() => {}).then(() => { mark(from, false); mark(to, false); growing = false; });
}
