/* Ajouter un spot : chercher une plage (IGN) ou la placer sur la carte, puis confirmer la direction du large. */
const IGN = 'https://data.geopf.fr';
/* Écrit un message sous un champ. bad : c'est une erreur, donc icône d'alerte et texte foncé */
function say(id, text, bad) { el(id).classList.toggle('err', !!bad); el(id).innerHTML = bad ? `${icon('alert')}<span>${esc(text)}</span>` : esc(text); }
const RAD = Math.PI / 180;
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111.32, (a.lon - b.lon) * 111.32 * Math.cos(a.lat * RAD));
const one = v => Array.isArray(v) ? v[0] : v || '';
const inFrance = p => p.lat > 41 && p.lat < 51.5 && p.lon > -5.7 && p.lon < 10;

/* Vue aérienne carrée, centrée sur le point, de `m` mètres de côté */
function aerial(p, m, px) {
  const x = p.lon * 20037508.34 / 180, y = Math.log(Math.tan((90 + p.lat) * RAD / 2)) / Math.PI * 20037508.34, d = m / 2 / Math.cos(p.lat * RAD);
  return `${IGN}/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&STYLES=&CRS=EPSG:3857&BBOX=${[x - d, y - d, x + d, y + d].map(v => v.toFixed(1))}&WIDTH=${px}&HEIGHT=${px}&FORMAT=image/jpeg`;
}

/* ---------- Recherche ---------- */
async function poi(q, category, near, limit) {
  const u = new URLSearchParams({ index: 'poi', q, category, limit, autocomplete: 1 });
  if (near) { u.set('lat', near.lat); u.set('lon', near.lon); }
  return ((await getJSON(`${IGN}/geocodage/search?${u}`)).features || []).map(f => {
    const [lon, lat] = f.geometry.coordinates, n = one(f.properties.name);
    return { id: `${lat.toFixed(4)},${lon.toFixed(4)}`, name: n && cap(n), city: one(f.properties.city), lat: +lat.toFixed(5), lon: +lon.toFixed(5) };
  }).filter(p => p.name && inFrance(p));
}
const beaches = async (q, near, limit) => (await poi(q, 'plage', near, limit)).filter(p => p.name !== 'Plage');
const cities = {};
async function cityOf(p) {
  if (p.city) return p.city;
  if (cities[p.id] === undefined) {
    cities[p.id] = '';
    for (const index of ['address', 'parcel']) {
      try { const f = (await getJSON(`${IGN}/geocodage/reverse?index=${index}&limit=1&lat=${p.lat}&lon=${p.lon}`)).features; if (f && f[0] && f[0].properties.city) { cities[p.id] = one(f[0].properties.city); break; } } catch (_) {}
    }
  }
  return cities[p.id];
}
let found = [], town = null, asked = 0, timer = 0;
const shortName = n => n.replace(/^Plages? de la /i, 'La ').replace(/^Plages? des /i, 'Les ').replace(/^Plages? du /i, 'Le ').replace(/^Plages? de l['’]/i, 'L\'').replace(/^Plages? (de |d['’])?/i, '').replace(/^./, c => c.toUpperCase()).slice(0, 28);

/* Une recherche par nom de plage, une par commune : « lacanau » n'est le nom d'aucune plage */
async function search() {
  const q = el('q').value.trim(), n = ++asked;
  el('clr').hidden = !q;
  if (q.length === 1 || q.length === 2) return;
  const home = SPOTS[0];
  try {
    let list, title = '';
    if (!q) { town = null; title = `Près de ${home.name}`; list = (await beaches('plage', home, 12)).sort((x, y) => km(home, x) - km(home, y)); } else {
      const [named, towns] = await Promise.all([beaches(q, null, 10), poi(q, 'commune', null, 1)]);
      town = towns.find(t => norm(t.name).startsWith(norm(q))) || null;
      const around = town ? (await beaches('plage', town, 12)).filter(p => km(p, town) < 15) : [];
      const start = p => norm(shortName(p.name)).startsWith(norm(q)) || norm(p.name).includes(norm(q));
      list = [...named.filter(start).sort((x, y) => km(home, x) - km(home, y)), ...around, ...named].filter((p, i, a) => a.findIndex(x => x.id === p.id) === i).slice(0, 12);
    }
    if (n !== asked) return;
    found = list; drawResults(title, list.length ? '' : `Aucune plage trouvée pour « ${q} ».`);
  } catch (_) { if (n === asked) { found = []; drawResults('', 'La recherche ne répond pas. Vérifie ta connexion, puis réessaie.', true); } }
}
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const distance = p => { const d = km(p, SPOTS[0]); return `à\u00A0${fr(d, d < 10 ? 1 : 0)}\u00A0km`; };
function drawResults(title, empty, bad) {
  el('res').innerHTML = `${title ? `<h2>${esc(title)}</h2>` : ''}${empty ? `<p class="none${bad ? ' err' : ''}">${bad ? icon('alert') : ''}<span>${esc(empty)}</span></p>` : ''}${found.map((p, i) => {
    const has = SPOTS.some(s => s.id === p.id);
    return `<button class="row" type="button" data-i="${i}"${has ? ' disabled' : ''}><img src="${aerial(p, 1100, 156)}" alt="" loading="lazy"><span><b>${esc(p.name)}</b><small>${has ? 'Déjà ajoutée' : distance(p)}</small></span>${has ? '' : CHEV}</button>`;
  }).join('')}<button class="row map" type="button" id="tomap"><i>${icon('pin')}</i><span><b>Placer sur la carte</b><small>Si ta plage n'est pas dans la liste</small></span>${CHEV}</button>`;
  el('res').scrollTop = 0;
  /* la commune arrive après : l'IGN ne la donne pas avec la plage */
  const list = found;
  list.forEach(async (p, i) => {
    const c = await cityOf(p), row = list === found && el('res').querySelector(`[data-i="${i}"] small`);
    if (c && row) row.textContent = `${c}, ${SPOTS.some(s => s.id === p.id) ? 'déjà ajoutée' : distance(p)}`;
  });
}
let pristine = true;
onShow.search = () => { if (pristine) { pristine = false; search(); } };
function startAdding() { el('q').value = ''; found = []; pristine = true; el('res').innerHTML = '<p class="none">Je cherche les plages…</p>'; goTo('search'); }

/* ---------- Carte : Leaflet, chargé seulement ici ---------- */
let map = null, leaflet = null;
function loadLeaflet() {
  leaflet = leaflet || new Promise((ok, ko) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'lib/leaflet.css';
    const js = document.createElement('script'); js.src = 'lib/leaflet.js'; js.onload = ok; js.onerror = () => { leaflet = null; js.remove(); ko(); };
    document.head.append(css, js);
  });
  return leaflet;
}
const tiles = (layer, format) => `${IGN}/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${layer}&STYLE=normal&TILEMATRIXSET=PM&FORMAT=${format}&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}`;
onShow.place = async () => {
  if (el('q').value && !el('nm').value) el('nm').value = cap(el('q').value.trim()).slice(0, 28);
  hint(''); checkName();
  try { await loadLeaflet(); } catch (_) { hint('La carte ne se charge pas. Vérifie ta connexion, puis réessaie.', true); return; }
  if (view !== 'place') return;
  if (!map) {
    map = L.map('map', { zoomControl: false, attributionControl: false, minZoom: 6, maxZoom: 18 });
    /* de loin le plan et ses noms, de près la photo aérienne */
    L.tileLayer(tiles('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', 'image/png'), { maxZoom: 13 }).addTo(map);
    L.tileLayer(tiles('ORTHOIMAGERY.ORTHOPHOTOS', 'image/jpeg'), { minZoom: 14, maxZoom: 18 }).addTo(map);
    map.on('movestart', () => { el('pan').classList.add('drag'); hint(''); });
    map.on('moveend', () => el('pan').classList.remove('drag'));
  }
  map.invalidateSize();
  const c = town || SPOTS[0];
  if (map.at !== c) { map.at = c; map.setView([c.lat, c.lon], town ? 12 : 13, { animate: false }); }
};
const hint = (t, bad) => say('ph', t, bad);
const checkName = () => { el('put').disabled = !el('nm').value.trim(); };

/* ---------- Direction du large ---------- */
/* On lit l'altitude de 72 points autour de la plage (IGN). Ceux au niveau de la mer donnent, en moyenne, la direction du large. */
async function guessFacing(p) {
  const pts = [300, 600, 1000].flatMap(r => Array.from({ length: 24 }, (_, k) => {
    const a = k * 15 * RAD;
    return { a, lat: p.lat + r * Math.cos(a) / 111320, lon: p.lon + r * Math.sin(a) / (111320 * Math.cos(p.lat * RAD)) };
  }));
  const list = k => pts.map(x => x[k].toFixed(5)).join('|');
  const z = (await getJSON(`${IGN}/altimetrie/1.0/calcul/alti/rest/elevation.json?resource=ign_rge_alti_wld&delimiter=%7C&zonly=true&lon=${encodeURIComponent(list('lon'))}&lat=${encodeURIComponent(list('lat'))}`)).elevations;
  if (!Array.isArray(z) || z.length !== pts.length) throw new Error('format');
  const sea = pts.filter((_, i) => z[i] < 0.5), sum = f => sea.reduce((t, x) => t + f(x.a), 0);
  return { share: sea.length / pts.length, facing: (Math.atan2(sum(Math.sin), sum(Math.cos)) / RAD + 360) % 360 };
}
let draft = null, ang = 0, turn = 0;
const FROM = ['Du nord', 'Du nord-est', 'D\'est', 'Du sud-est', 'Du sud', 'Du sud-ouest', 'D\'ouest', 'Du nord-ouest'];
const from = a => FROM[Math.round(((a % 360) + 360) % 360 / 45) % 8];
function setAngle(a, auto) {
  a = ((a % 360) + 360) % 360;
  turn += ((a - turn) % 360 + 540) % 360 - 180;   // par le plus court chemin
  ang = a;
  const d = el('dial'), k = el('knob');
  d.classList.toggle('auto', !!auto);
  el('rot').style.transform = `rotate(${turn}deg)`;
  k.style.transform = `rotate(${turn}deg) translateY(${-Math.min(118, d.clientHeight / 2 - 36)}px)`;
  k.setAttribute('aria-valuenow', Math.round(a)); k.setAttribute('aria-valuetext', `Houle ${from(a).toLowerCase()}`);
  if (el('f1').textContent !== from(a)) { el('f1').textContent = from(a); el('f2').textContent = from(a + 180); }
}
const FACE_OK = 'La flèche doit pointer vers le large. Je l\'ai déjà orientée, corrige-la si besoin.';
function openFace(p) {
  draft = p; goTo('face');
}
onShow.face = async () => {
  if (!draft) { location.replace('#search'); return; }
  const p = draft, d = el('dial');
  el('fn').textContent = p.name; say('fm', ''); el('ok').disabled = false; el('ok').textContent = 'Ajouter ce spot';
  el('air').src = aerial(p, 1500, 900);
  el('ft').textContent = 'Je cherche où est la mer…';
  turn = 225; setAngle(225); touched = false;
  if (p.facing === undefined) { try { const g = await guessFacing(p); p.facing = g.share > 0.05 && g.share < 1 ? g.facing : null; } catch (_) { p.facing = null; } }
  if (draft !== p || view !== 'face') return;
  el('ft').textContent = p.facing === null ? 'Je n\'ai pas pu deviner : tourne la flèche vers le large.' : FACE_OK;
  if (p.facing !== null && !touched) { d.offsetWidth; setAngle(p.facing, true); }
};
let touched = false;

/* Le spot n'est ajouté que si Open-Meteo prévoit une houle à cet endroit */
async function confirmSpot() {
  const p = draft, facing = ang;
  el('ok').disabled = true; el('ok').textContent = 'Je regarde la mer…'; say('fm', '');
  const probe = { id: p.id, lat: p.lat, lon: p.lon }, ok = await liveLoad(probe);
  if (draft !== p || view !== 'face') return;
  if (!ok) { el('ok').disabled = false; el('ok').textContent = 'Réessayer'; say('fm', 'Pas de prévision de houle pour ce spot. Vérifie ta connexion ou l\'endroit choisi.', true); return; }
  const { spot, saved } = addSpot({ ...p, facing, data: probe.data });
  draft = null; el('nm').value = ''; fresh = spot.id;
  drawBanners(); drawHome();
  back(Math.max(depth, 1));
  onShow.home = () => {
    onShow.home = null;
    const b = [...document.querySelectorAll('.ban')].pop();
    b.scrollIntoView({ block: 'center', behavior: REDUCED ? 'auto' : 'smooth' });
    if (!saved) sheet('Spot non enregistré', ['Ton téléphone refuse d\'enregistrer le spot, par exemple en navigation privée. Il disparaîtra à la fermeture.']);
  };
}

function bindAdd() {
  el('add').onclick = startAdding;
  el('q').oninput = () => { clearTimeout(timer); timer = setTimeout(search, 250); };
  el('q').onkeydown = e => { if (e.key === 'Enter') el('q').blur(); };
  el('clr').onclick = () => { el('q').value = ''; search(); el('q').focus(); };
  el('res').onclick = e => {
    const b = e.target.closest('.row'); if (!b) return;
    if (b.id === 'tomap') { el('nm').value = ''; goTo('place'); return; }
    const p = found[+b.dataset.i]; openFace({ id: p.id, name: shortName(p.name), lat: p.lat, lon: p.lon });
  };
  /* défiler les résultats range le clavier */
  el('res').addEventListener('touchmove', () => el('q').blur(), { passive: true });
  el('nm').oninput = checkName; el('nm').onkeydown = e => { if (e.key === 'Enter') el('nm').blur(); };
  el('zin').onclick = () => map && map.zoomIn(); el('zout').onclick = () => map && map.zoomOut();
  el('put').onclick = async () => {
    if (!map) return;
    const c = map.getCenter(), p = { lat: +c.lat.toFixed(5), lon: +c.lng.toFixed(5), name: el('nm').value.trim() };
    p.id = `${p.lat.toFixed(4)},${p.lon.toFixed(4)}`;
    if (SPOTS.some(s => s.id === p.id)) { hint('Ce spot est déjà dans ta liste.', true); return; }
    el('put').disabled = true; hint('Je cherche où est la mer…');
    let g = null; try { g = await guessFacing(p); } catch (_) {}
    checkName(); if (view !== 'place') return;
    if (g && g.share < 0.05) { hint('Pas de mer à moins de 1 km : rapproche le repère de la plage.', true); return; }
    if (g && g.share > 0.95) { hint('Tu es au large, ou hors de France : rapproche le repère de la plage.', true); return; }
    hint(''); openFace({ ...p, facing: g ? g.facing : null });
  };
  const d = el('dial'); let on = false;
  const set = e => { const r = d.getBoundingClientRect(); touched = true; setAngle(Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) / RAD); };
  d.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button) return; on = true; d.setPointerCapture(e.pointerId); set(e); });
  d.addEventListener('pointermove', e => { if (on) set(e); });
  ['pointerup', 'pointercancel'].forEach(t => d.addEventListener(t, () => { on = false; }));
  el('knob').onkeydown = e => { const k = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key]; if (k) { e.preventDefault(); touched = true; setAngle(ang + k); } };
  el('ok').onclick = confirmSpot;
}
