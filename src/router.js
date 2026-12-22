/* Navigation : l'adresse (#home, #spot, #sessions, #profil) dit quel écran afficher.
   Le bouton retour du navigateur et le geste retour de l'iPhone marchent donc sans code en plus. */
const VIEWS = ['home', 'spot', 'sessions', 'profil'];
let onSpot = null;      // rempli une fois les prévisions chargées
let view = null, homeY = 0, move = '', fromHome = false;
function show() {
  const $ = id => document.getElementById(id);
  const next = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
  if (next === view) return;
  if (view === 'home') homeY = scrollY;
  fromHome = view === 'home';
  VIEWS.forEach(v => { $(v).hidden = v !== next; $(v).classList.remove('fwd', 'back'); });
  if (move) $(next).classList.add(move);
  move = '';
  document.querySelectorAll('.tabs a').forEach(a => {
    if (a.dataset.t === (next === 'spot' ? 'home' : next)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  view = next;
  scrollTo(0, next === 'home' ? homeY : 0);
  if (next === 'spot' && onSpot) onSpot();
}
history.scrollRestoration = 'manual';
addEventListener('hashchange', show);
document.getElementById('open-spot').onclick = () => { move = 'fwd'; location.hash = 'spot'; };
document.getElementById('back').onclick = () => {
  move = 'back';
  /* revenir en arrière plutôt qu'empiler une visite de plus dans l'historique */
  if (fromHome) history.back(); else location.hash = 'home';
};
document.getElementById('add').onclick = () => {
  document.getElementById('sheet-t').textContent = 'Ajouter un spot';
  document.getElementById('sheet-p').innerHTML = '<p>C\'est la prochaine étape.</p><p>Tu pourras chercher une plage et la retrouver ici, avec son verdict.</p>';
  document.getElementById('sheet').showModal();
};
/* un clic sur le fond (le dialog lui-même, pas son contenu) ferme la feuille */
document.getElementById('sheet').onclick = e => { if (e.target.id === 'sheet' || e.target.closest('#sheet-x')) document.getElementById('sheet').close(); };
show();
