/* Les spots. Pornichet est réglé à la main ; les autres viennent de l'écran d'ajout et restent dans le téléphone.
   swellIdeal : d'où vient la houle qui rentre bien. offshore : d'où vient le vent de terre. En degrés, 0 = nord.
   swellRange : écart accepté autour de swellIdeal. 30° pour Pornichet, réglé à la main. 50° pour un spot ajouté, dont on ne connaît que
   l'orientation : à Pornichet, le réglage accepte déjà une houle jusqu'à 53° de l'axe de la plage. Proposition à recaler avec les sessions.
   tide : vrai si la marée idéale (basse à mi-montante) est connue pour ce spot. */
const PORNICHET = { id: 'pornichet', name: 'Pornichet', lat: 47.26, lon: -2.34, swellIdeal: 258, swellRange: 30, offshore: 55, tide: true, img: 'spot-pornichet' };
const SPOTS_KEY = 'surf-spots', RANGE = 50;
const BANNERS = ['spot-rochers', 'spot-large'];
const okSpot = s => s && typeof s.id === 'string' && typeof s.name === 'string' && [s.lat, s.lon, s.swellIdeal, s.offshore].every(Number.isFinite);
function readSpots() {
  try { const l = JSON.parse(localStorage.getItem(SPOTS_KEY) || '[]'); return Array.isArray(l) ? l.filter(okSpot).map(s => ({ ...s, swellRange: RANGE })) : []; } catch (_) { return []; }
}
/* Vrai si l'appli est ouverte depuis l'écran d'accueil, faux dans un navigateur */
const onHomeScreen = () => !!(navigator.standalone || matchMedia('(display-mode: standalone)').matches);
/* Tout ce que le téléphone sait de la personne, en un texte : le profil, les spots, les sessions. Sert à l'installation et au changement d'adresse ou de téléphone.
   notes : le nombre de sessions emportées, les plus récentes d'abord. */
const pack = (notes = Infinity) => btoa(encodeURIComponent(JSON.stringify({ p: PROFIL, s: SPOTS.filter(x => x !== PORNICHET).map(({ data: _, ...x }) => x), n: !SPOTS.includes(PORNICHET), j: newestFirst(NOTES).slice(0, notes) })));
const unpacked = text => JSON.parse(decodeURIComponent(atob(text)));
/* Remplace ce que contient ce téléphone. Le profil en dernier : s'il manque de la place, l'appli ne se croit pas prête */
function take(d) {
  localStorage.setItem(SPOTS_KEY, JSON.stringify(d.s));
  if (Array.isArray(d.j)) localStorage.setItem('surf-sessions', JSON.stringify(d.j));
  if (d.n) localStorage.setItem('surf-sans-pornichet', '1'); else localStorage.removeItem('surf-sans-pornichet');
  localStorage.setItem('surf-profil', JSON.stringify(d.p));
}
/* Première ouverture du raccourci iPhone : l'adresse contient le profil et les spots remplis dans Safari (voir showInstall, profil.js).
   Lu une seule fois, si ce téléphone n'a pas encore de profil, et jamais dans un navigateur : un ami qui reçoit ce lien doit créer le sien.
   readSpots et readProfil vérifient ensuite le contenu. */
(function unpack() {
  if (!location.hash.startsWith('#ici/')) return;
  try {
    if (onHomeScreen() && !localStorage.getItem('surf-profil')) take(unpacked(location.hash.slice(5)));
  } catch (_) {}
  history.replaceState(null, '', '#home');
})();
/* Pornichet est le spot d'origine de Chris. Une nouvelle personne ne le voit pas : elle choisit le sien (voir profil.js). */
const NO_PORNICHET = 'surf-sans-pornichet';
const withPornichet = () => { try { return !localStorage.getItem(NO_PORNICHET); } catch (_) { return true; } };
const SPOTS = [...(withPornichet() ? [PORNICHET] : []), ...readSpots()];
function hidePornichet() {
  const i = SPOTS.indexOf(PORNICHET); if (i >= 0) SPOTS.splice(i, 1);
  try { localStorage.setItem(NO_PORNICHET, '1'); } catch (_) {}
}
/* Renvoie faux si le téléphone refuse d'enregistrer (navigation privée, mémoire pleine) */
function saveSpots() {
  try {
    localStorage.setItem(SPOTS_KEY, JSON.stringify(SPOTS.filter(s => s !== PORNICHET).map(({ id, name, lat, lon, swellIdeal, offshore, img }) => ({ id, name, lat, lon, swellIdeal, offshore, img }))));
    return true;
  } catch (_) { return false; }
}
/* facing : direction du large. La houle idéale vient du large, le vent de terre vient de l'opposé. */
function addSpot({ id, name, lat, lon, facing, data }) {
  const used = SPOTS.map(s => s.img), img = BANNERS.find(b => !used.includes(b)) || BANNERS[SPOTS.length % BANNERS.length];
  const s = { id, name, lat, lon, swellIdeal: Math.round(facing) % 360, swellRange: RANGE, offshore: Math.round(facing + 180) % 360, img, data };
  SPOTS.push(s);
  return { spot: s, saved: saveSpots() };
}
function removeSpot(id) {
  const i = SPOTS.findIndex(s => s.id === id);
  if (i < 0 || SPOTS[i] === PORNICHET) return;
  SPOTS.splice(i, 1); saveSpots();
  try { localStorage.removeItem(`surf-cache-${id}`); } catch (_) {}
}
