/* Le spot affiché et ses prévisions. useSpot() les change ; tous les calculs ci-dessous lisent ces variables. */
let SPOT = PORNICHET, D = null, ASOF_DATE = '', ASOF_H = 0;
const NB = '\u00A0';
const MONTHS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const DAYS = ['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const DAYS3 = ['Dim.','Lun.','Mar.','Mer.','Jeu.','Ven.','Sam.'];
const LABEL = { go: 'Go', correct: 'Correct', plat: 'Plat', costaud: 'Trop costaud' };
const RANK = { go: 3, correct: 2, plat: 1, costaud: 0 };
const fr = (n, d = 1) => Number(n).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const angdiff = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const el = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const addDays = (iso, k) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + k)).toISOString().slice(0, 10); };
const longDate = d => `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
const cap = s => s[0].toUpperCase() + s.slice(1);
const fx = s => String(s).replace(/ ([:;?!])/g, '\u00A0$1').replace(/ (km\/h|m|s)\b/g, '\u00A0$1');

/* Houle longue : plus les vagues sont espacées, plus elles sont puissantes à hauteur égale. Règle validée par Chris le 23/12/2026. */
const P_LONG = 14, P_MAX = 18;
/* Vent de mer : au-delà de W_SEA km/h, un vent à plus de SEA_FROM degrés du vent de terre hache la surface et retire le Go. Règle validée par Chris le 31/12/2026, seuil à recaler avec les sessions. */
const W_SEA = 15, SEA_FROM = 110;
const seaWind = (deg, v) => deg != null && v > W_SEA && angdiff(deg, SPOT.offshore) > SEA_FROM;
/* Vent de terre fort : au-delà de W_DRIFT km/h, un vent à W_LAND degrés ou moins du vent de terre pousse au large. Il ajoute une alerte, sans changer le verdict. Validé par Chris le 01/01/2027. 25 = le seuil du vent fort, pas un chiffre officiel. */
const W_DRIFT = 25, W_LAND = 45;
const landWind = (deg, v) => deg != null && v > W_DRIFT && angdiff(deg, SPOT.offshore) <= W_LAND;
/* Règles de verdict : voir doc 06. Les hauteurs (LIM) viennent du profil, voir profil.js. Vent, période et direction : les mêmes pour tous. La règle « storm » (35 et 60 km/h) est une limite prudente, gardée par Chris le 01/01/2027, pas une consigne officielle. À l'écran : « Vent trop fort », car une tempête commence bien plus haut pour Météo-France. */
/* hi : la hauteur du modèle le plus haut quand les modèles divergent (voir live_loader.js). On affiche la plus basse, mais un seul modèle au-dessus de la limite suffit à dire « Trop costaud ». */
/* wdir : d'où vient le vent. Absent pour les jours en tendance, où seul le vent maximum du jour compte. */
/* Comparé au chiffre arrondi, celui qu'on lit : « 0,5 m » ne peut pas être Plat si Plat s'arrête à 0,5. La limite de sécurité max, elle, n'est jamais arrondie. */
const dm = h => Math.round(h * 10), tooSmall = h => dm(h) < dm(LIM.flat), inGo = h => dm(h) >= dm(LIM.lo) && dm(h) <= dm(LIM.hi);
function classify(h, p, dir, wind, gust, wdir, hi = h) {
  if (wind > 35 || (gust || 0) > 60) return { c: 'costaud', r: ['storm'] };
  if (hi > LIM.max && h <= LIM.max) return { c: 'costaud', r: ['maybe'] };
  const drift = landWind(wdir, wind) ? ['drift'] : [];
  if (tooSmall(h)) return { c: 'plat', r: ['flat', ...drift] };
  if (h > LIM.max) return { c: 'costaud', r: ['big'] };
  if (p >= P_MAX) return { c: 'costaud', r: ['surge'] };
  let c = inGo(h) ? 'go' : 'correct';
  const r = drift;
  if (dm(h) < dm(LIM.lo)) r.push('small');
  if (dm(h) > dm(LIM.hi)) r.push('large');
  if (wind > 25) { c = 'correct'; r.push('wind'); }
  if (seaWind(wdir, wind)) { c = 'correct'; r.push('onshore'); }
  if (p < 8) { c = 'correct'; r.push('period'); }
  if (p >= P_LONG) { c = 'correct'; r.push('long'); }
  if (angdiff(dir, SPOT.swellIdeal) > SPOT.swellRange) { c = 'correct'; r.push('dir'); }
  return { c, r };
}
const PRIORITY = ['storm', 'maybe', 'big', 'surge', 'flat', 'drift', 'large', 'long', 'wind', 'onshore', 'period', 'dir', 'small'];
const REASON = {
  storm: 'Vent trop fort : on reste au sec.',
  drift: 'Ce vent de terre pousse au large : reste près du bord, jamais seul.',
  flat: 'Vagues trop petites : le déplacement ne vaut pas le coup.',
  big: 'Vagues trop grosses pour ton niveau : on reste sur le sable.',
  maybe: 'Les prévisions divergent ici, et ça peut être trop gros pour ton niveau.',
  surge: 'Houle très longue : des vagues trop puissantes pour ton niveau, même petites.',
  long: 'Houle longue : des vagues plus puissantes que leur taille, prudence.',
  large: 'Vagues costaudes pour ton niveau : prudence, reste près du bord.',
  wind: 'Vent fort : la surface sera hachée.',
  onshore: 'Vent de mer : la surface sera hachée.',
  period: 'Vagues trop rapprochées : la mer sera désordonnée.',
  dir: 'Houle mal orientée pour la plage : peu de vagues arriveront.',
  small: 'Petites vagues : tu en prendras quelques-unes, sans plus.'
};
function reasonText(c, r, wind) {
  if (c === 'go') return `Bonne taille pour ton niveau, vent ${wind > 15 ? 'modéré' : 'faible'}.`;
  const k = PRIORITY.find(x => r.includes(x));
  if (k === 'flat' && r.includes('drift')) return 'Vagues trop petites, et le vent de terre pousse au large.';
  if (k === 'large' && LIM.n > 2) return 'Vagues costaudes pour ton niveau : prudence.';
  return REASON[k] || '';
}

/* Un jour passé : le constat, sans conseil */
const WAS = {
  storm: 'Vent trop fort.', drift: 'Vent de terre fort, il poussait au large.', flat: 'Vagues trop petites.', big: 'Vagues trop grosses pour ton niveau.', maybe: 'Les prévisions divergeaient, peut-être trop gros pour ton niveau.', surge: 'Houle très longue, trop puissante pour ton niveau.',
  long: 'Houle longue, plus puissante que sa taille.', large: 'Vagues costaudes pour ton niveau.', wind: 'Vent fort, surface hachée.', onshore: 'Vent de mer, surface hachée.',
  period: 'Vagues trop rapprochées, mer désordonnée.', dir: 'Houle mal orientée pour la plage.', small: 'Petites vagues.'
};
const pastText = o => o.c === 'go' ? 'Bonne taille pour ton niveau.' : WAS[PRIORITY.find(x => o.r.includes(x))] || '';

/* Heure de Paris : +2 h entre le dernier dimanche de mars et celui d'octobre, sinon +1 h */
function parisOffset(date) {
  const y = date.getUTCFullYear();
  const lastSun = m => { const d = new Date(Date.UTC(y, m + 1, 0)); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d.getTime() + 3600000; };
  return (date.getTime() >= lastSun(2) && date.getTime() < lastSun(9)) ? 2 : 1;
}
/* Soleil : formule NOAA simplifiée */
function sunTimes(date) {
  const rad = Math.PI / 180;
  const N = Math.floor((date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86400000);
  const g = 2 * Math.PI / 365 * (N - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(SPOT.lat * rad) * Math.cos(dec)) - Math.tan(SPOT.lat * rad) * Math.tan(dec)) / rad;
  const tz = parisOffset(date);
  return { rise: (720 - 4 * (SPOT.lon + ha) - eq) / 60 + tz, set: (720 - 4 * (SPOT.lon - ha) - eq) / 60 + tz };
}

let sel = '';
/* Règle produit : quand le dernier créneau possible d'aujourd'hui est passé, le jour J disparaît de la semaine (on repart de demain). */
let START = '';

function buildDay(iso) {
  const date = new Date(iso + 'T12:00:00Z'), hr = iso <= addDays(START, 3) ? D.hourly[iso] : undefined, dl = D.daily[iso];
  const o = { iso, date, weekend: [0, 6].includes(date.getUTCDay()), sun: sunTimes(date), dl };
  if (hr) {
    const min = Math.min(...hr.t), max = Math.max(...hr.t);
    const first = Math.max(7, Math.ceil(o.sun.rise - 0.25));
    let slots = [];
    for (let h = first; h <= 19 && h + 1 <= o.sun.set; h++) {
      const cl = classify(hr.sh[h], hr.sp[h], hr.sd[h], hr.w[h], hr.g[h], hr.wd[h], hr.hi[h]);
      const lvl = (hr.t[h] - min) / (max - min);
      const slope = h < 23 ? hr.t[h + 1] - hr.t[h] : 0;
      const bonus = !SPOT.tide ? 0 : (lvl < 0.66 && slope > 0) ? 1.5 : (lvl < 0.35 ? 1 : 0);
      const score = RANK[cl.c] * 100 - Math.abs(hr.sh[h] - LIM.ideal) * 10 - hr.w[h] * 0.15 + bonus;
      slots.push({ h, c: cl.c, r: cl.r, score, lvl, slope });
    }
    /* done : les heures déjà passées, pour noter une session. La page n'affiche que la suite, sauf si toute la journée est passée */
    o.done = slots.filter(s => iso < ASOF_DATE || (iso === ASOF_DATE && s.h < ASOF_H));
    o.past = slots.length > 0 && o.done.length === slots.length;
    if (!o.past) slots = slots.filter(s => !o.done.includes(s));
    if (slots.length) {
      o.over = iso === ASOF_DATE && o.past;
      o.slots = slots; o.hr = hr;
      o.best = slots.reduce((a, b) => b.score > a.score ? b : a);
      o.c = o.best.c; o.r = o.best.r;
      return o;
    }
    o.over = true;
  }
  const cl = classify(dl.sh, dl.sp, dl.wd, dl.wm, dl.gm, null, dl.hi);
  o.c = cl.c; o.r = cl.r;
  return o;
}

function periodWord(p) { return p >= P_LONG ? 'très espacées, donc puissantes' : p >= 9 ? 'bien formées, bien espacées' : p >= 8 ? 'correctement espacées' : 'rapprochées, désordonnées'; }
function windWord(v) { return v < 5 ? 'quasi nul' : v <= 15 ? 'faible' : v <= 25 ? 'modéré' : v <= 35 ? 'fort' : 'très fort'; }
function windDirWord(deg, v) { if (v < 5) return ''; const d = angdiff(deg, SPOT.offshore); return d <= W_LAND ? `vient de la terre : surface lisse${v > W_DRIFT ? ', mais il pousse au large' : ''}` : d <= SEA_FROM ? 'vient de côté' : 'vient de la mer : surface hachée'; }
function tideWord(s) { const lv = s.lvl < 0.33 ? 'basse' : s.lvl < 0.66 ? 'mi-marée' : 'haute'; return `${lv}, ${s.slope >= 0 ? 'montante' : 'descendante'}`; }
const tidePhrase = s => { const t = tideWord(s); return t.startsWith('mi') ? cap(t) : `Marée ${t}`; };
const skyWord = c => c < 25 ? 'Ciel dégagé' : c < 60 ? 'Éclaircies' : c < 90 ? 'Ciel nuageux' : 'Couvert';
const rainWord = mm => mm < 0.2 ? 'sec' : mm < 1 ? 'quelques gouttes' : mm < 5 ? 'pluie faible' : 'pluie';

const SUITS = ['2 mm', '3/2', '4/3', '5/4', '6/5'];
/* mine : la combinaison du profil, ou null */
function gear(water, windy, mine) {
  let lo, hi, acc = [];
  if (water >= 20) { lo = 0; hi = 1; }
  else if (water >= 17) { lo = 1; hi = 1; }
  else if (water >= 14) { lo = 2; hi = 2; if (water <= 15) acc.push('chaussons'); }
  else if (water >= 11) { lo = 2; hi = 3; acc.push('chaussons'); if (water <= 12) acc.push('cagoule'); }
  else { lo = 3; hi = 4; acc.push('chaussons', 'gants', 'cagoule'); }
  if (windy) { lo = Math.min(4, lo + 1); hi = Math.min(4, hi + 1); }
  const own = SUITS.indexOf(mine);
  const rec = lo === hi ? SUITS[lo] : `${SUITS[lo]} à ${SUITS[hi]}`;
  const cmp = own < 0 ? '' : own >= lo && own <= hi ? 'adaptée' : own < lo ? 'un peu juste' : 'plus épaisse que nécessaire';
  return { rec, acc, cmp };
}

/* ---------- Rendu ---------- */
const icon = id => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;
const CHEV = icon('chev');
const color = c => `--c:var(--${c})`;
const slotEnd = o => Math.min(o.best.h + 2, Math.floor(o.sun.set), 20);
const surfable = o => o.best && (o.c === 'go' || o.c === 'correct');
let days = [], sheets = {}, hour = null;

/* Couleur d'un indicateur : mêmes seuils que classify(), pour ne jamais contredire le verdict */
function waveLevel(h, p, dir, hi = h) {
  if (hi > LIM.max) return 'costaud';
  if (tooSmall(h)) return 'plat';
  if ( p >= P_MAX) return 'costaud';
  return inGo(h) && p >= 8 && p < P_LONG && angdiff(dir, SPOT.swellIdeal) <= SPOT.swellRange ? 'go' : 'correct';
}
function windLevel(w, g, wd) { return w > 35 || (g || 0) > 60 ? 'costaud' : w > 25 || seaWind(wd, w) ? 'correct' : 'go'; }

function dayName(o) {
  const n = o.iso === ASOF_DATE ? 'Aujourd\'hui' : o.iso === addDays(ASOF_DATE, 1) ? 'Demain' : o.iso === addDays(ASOF_DATE, -1) ? 'Hier' : cap(DAYS[o.date.getUTCDay()]);
  return n;
}

/* La photo suit le verdict. Chaque image n'est téléchargée qu'à son premier affichage. */
function showPhoto(c) {
  document.querySelectorAll('#photos img').forEach(i => {
    if (i.dataset.v === c && !i.src) i.src = `img/${c}.webp`;
    i.classList.toggle('on', i.dataset.v === c);
  });
}

/* Passe sur un spot et calcule sa semaine */
function useSpot(s) {
  SPOT = s; D = s.data;
  ASOF_DATE = D.asof.slice(0, 10); ASOF_H = +D.asof.slice(11, 13) + +D.asof.slice(14, 16) / 60;
  START = ASOF_DATE;
  /* Quand le dernier créneau d'aujourd'hui est passé, la semaine repart de demain */
  if (D.daily[ASOF_DATE] && buildDay(ASOF_DATE).over) START = addDays(ASOF_DATE, 1);
  days = [];
  for (let k = 0; k < 7; k++) { const iso = addDays(START, k); if (D.daily[iso]) days.push(buildDay(iso)); }
}
/* Les 7 jours passés, à gauche de la semaine sur la page d'un spot. ahead : la place du premier jour à venir */
let ahead = 0;
function pastDays() {
  const l = [];
  for (let iso = addDays(ASOF_DATE, -PAST); iso < START; iso = addDays(iso, 1)) if (D.hourly[iso]) l.push(buildDay(iso));
  return l;
}
const badge = () => `${D.stale ? `Hors ligne, ${+D.asof.slice(8, 10)} ${SHORT_MONTHS[+D.asof.slice(5, 7) - 1]}` : 'À jour à'} ${+D.asof.slice(11, 13)}h${D.asof.slice(14, 16)}`;

function drawDays() {
  el('days').innerHTML = days.map((o, i) => {
    const h = o.best ? o.hr.sh[o.best.h] : o.dl.sh, trend = !o.slots, rated = NOTES.some(n => n.spot === SPOT.id && n.iso === o.iso);
    return `<button type="button" class="day${trend ? ' trend' : i < ahead ? ' past' : ''}" data-i="${i}" style="${color(o.c)}" aria-label="${longDate(o.date)} : ${LABEL[o.c]}, vagues ${fr(h)} m${trend ? ' (tendance)' : ''}${rated ? ', session notée' : ''}"><span class="j">${o.iso === ASOF_DATE ? 'Auj.' : DAYS3[o.date.getUTCDay()]}</span><span class="n">${o.date.getUTCDate()}</span><span class="bar"><i style="height:${Math.round(3 + Math.min(h, 2.7) * 8.5)}px"></i></span><span class="h">${fr(h)}${NB}m</span>${rated ? icon('check') : ''}</button>`;
  }).join('');
}

const pressDay = () => [...el('days').children].forEach((b, k) => b.setAttribute('aria-pressed', String(days[k].iso === sel)));
/* Le jour choisi se cale à gauche. Le bord du jour précédent dépasse, pour montrer qu'on peut remonter le temps */
function alignDay(i, smooth) {
  const c = el('days'), b = c.children[i];
  c.scrollTo({ left: b.offsetLeft - c.offsetLeft - 44, behavior: smooth && !REDUCED ? 'smooth' : 'auto' });
}

function pick(i, smooth = true) {
  if (i < 0 || i >= days.length) return;
  const prev = days.findIndex(d => d.iso === sel), o = days[i];
  sel = o.iso; hour = o.best ? o.best.h : null;
  document.body.style.setProperty('--dir', i < prev ? -1 : 1);
  pressDay();
  el('h-days').textContent = i < ahead ? 'Les jours passés' : `Les ${days.length - ahead} prochains jours`;
  el('prev').disabled = i === 0; el('next').disabled = i === days.length - 1;
  showPhoto(o.c);
  const when = `${dayName(o)}${surfable(o) ? `, ${o.best.h}h${NB}–${NB}${slotEnd(o)}h` : o.slots ? '' : ' (tendance)'}`;
  el('sum').innerHTML = `<p class="when in">${when}</p><h1 class="verdict in" style="--i:1">${LABEL[o.c]}</h1><p class="why in" style="--i:2">${fx(i < ahead ? pastText(o) : reasonText(o.c, o.r, o.best ? o.hr.w[o.best.h] : o.dl.wm))}${D.doubt[o.iso] && !o.r.includes('maybe') ? ' Prévision incertaine ici.' : ''}</p>`;
  drawZones(o); drawHours(o); alignDay(i, smooth); drawDid();
}

/* La marée du jour, de 6h à 22h : la courbe est la hauteur d'eau heure par heure, le point est le créneau conseillé */
function tideArt(hr, H) {
  const A = 6, B = 22, W = 150, T = 5, L = 34, t = hr.t.slice(A, B + 1), lo = Math.min(...t), hi = Math.max(...t);
  const p = t.map((v, i) => [i / (B - A) * W, L - (v - lo) / (hi - lo || 1) * (L - T)]), n = x => x.toFixed(1);
  let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  const m = p[Math.max(0, Math.min(p.length - 1, H - A))];
  return `<svg class="tide" viewBox="0 0 ${W} 40" aria-hidden="true"><path class="sea" d="${d}V40H0Z"/><path class="ln" d="${d}"/><path class="now" d="M${n(m[0])} ${n(m[1])}V40"/><circle cx="${n(m[0])}" cy="${n(m[1])}" r="6"/></svg>`;
}

/* Indicateurs : le chiffre clé sur la page, l'explication dans la feuille ouverte au clic */
function drawZones(o) {
  const H = o.best ? o.best.h : null, hr = o.hr, dl = o.dl, at = o.best;
  const v = at ? { sh: hr.sh[H], hi: hr.hi[H], sp: hr.sp[H], sd: hr.sd[H], w: hr.w[H], g: hr.g[H], wd: hr.wd[H] } : { sh: dl.sh, hi: dl.hi, sp: dl.sp, sd: dl.wd, w: dl.wm, g: dl.gm };
  const water = Math.round(at ? hr.sst[H] : D.sstWeek), suit = gear(water, v.w > 25, PROFIL && PROFIL.suit);
  const ref = at ? `Prévision pour ${H}h.` : 'Maximum de la journée, estimation grossière.';
  const dir = at ? windDirWord(hr.wd[H], v.w) : '';
  const off = angdiff(v.sd, SPOT.swellIdeal) > SPOT.swellRange;
  const list = [
    { t: 'Vagues', c: waveLevel(v.sh, v.sp, v.sd, v.hi), b: fr(v.sh), u: 'm', s: `Toutes les ${fr(v.sp, 0)} s`,
      p: [...(D.doubt[o.iso] ? [`Prévision incertaine ici : selon les modèles, de ${fr(v.sh)} à ${fr(v.hi)} m. Nalugo affiche le plus bas, car une plage abritée reçoit moins de vagues que le large. Regarde la mer avant de te décider.`] : D.solo[o.iso] ? ['Un seul modèle de vagues a répondu pour ce jour. Si la plage est abritée, la hauteur peut être trop haute.'] : []),
        `${fr(v.sh, 2)} m, une vague toutes les ${fr(v.sp)} s : ${periodWord(v.sp)}. ${off ? 'La houle est mal orientée pour la plage.' : 'La houle est bien orientée pour la plage.'} ${ref}`,
        `La hauteur est celle de la houle, avant qu'elle casse sur la plage. Pour toi, c'est Go de ${fr(LIM.lo)} à ${fr(LIM.hi)} m, et trop costaud au-dessus de ${fr(LIM.max)} m.`,
        'Au-dessus de 8 secondes entre deux vagues, elles sont bien formées. En dessous, elles s\'enchaînent et la mer est désordonnée. À partir de 14, elles sont plus puissantes qu\'elles n\'en ont l\'air.'] },
    { t: 'Vent', c: windLevel(v.w, v.g, v.wd), b: fr(v.w, 0), u: 'km/h', s: dir ? `Il ${dir.split(' :')[0]}` : cap(windWord(v.w)),
      p: [`Vent ${windWord(v.w)}${dir ? `, il ${dir}` : ''}. Rafales à ${fr(v.g || 0, 0)} km/h. ${ref}`,
        `Un vent qui vient de la terre lisse la surface, mais il pousse au large : au-dessus de ${W_DRIFT} km/h, reste près du bord, jamais seul. Un vent qui vient de la mer la hache : au-dessus de ${W_SEA} km/h, ce n'est plus Go.`,
        'Les rafales sont les pointes de vent. Avec 20 km/h de vent et des rafales à 40 km/h, tu ressens un vent fort.'] },
    { t: 'Marée', b: '–', art: at ? tideArt(hr, H) : '', s: at ? cap(tideWord(at)) : 'Pas encore connue',
      p: [at ? `${tidePhrase(at)} à ${H}h.` : 'La marée s\'affiche quand les prévisions heure par heure arrivent, à J+3.',
        SPOT.tide ? 'Pornichet marche mieux de la marée basse à la mi-montante. Ce critère ne change pas le verdict, il aide seulement à choisir le créneau.' : 'La meilleure marée pour ce spot n\'est pas encore connue. Elle n\'entre donc pas dans le choix du créneau.'] },
    { t: 'Eau', b: `${water}°`, s: `${suit.rec}${suit.acc.length ? ` et ${suit.acc[0]}` : ''}`,
      p: [`Combinaison conseillée : ${[suit.rec, ...suit.acc].join(', ')}.${suit.cmp ? ` Ta ${PROFIL.suit} est ${suit.cmp}.` : ''}`,
        `${v.w > 25 ? 'Avec ce vent fort, le conseil est monté d\'un cran. ' : ''}Température de l'eau prévue par Open-Meteo.`] }
  ];
  const rain = at ? hr.pr[H] + (hr.pr[H + 1] || 0) : dl.pr;
  const sky = at ? `${skyWord(hr.cl[H])}, ${fr(hr.tmp[H], 0)}°, ${rainWord(rain)}` : `${cap(rainWord(rain))}, ${fr(dl.tx, 0)}° au plus chaud`;
  sheets = Object.fromEntries(list.map(z => [z.t, z.p]));
  el('zones').innerHTML = list.map((z, i) => `<button type="button" class="zone in" data-sheet="${z.t}" style="--i:${i}${z.c ? `;${color(z.c)}` : ''}"><span class="l">${z.c ? '<i class="dot"></i>' : ''}${z.t}${CHEV}</span>${z.art || `<span class="big">${z.b}${z.u ? `<small>${z.u}</small>` : ''}</span>`}<span class="s">${fx(z.s)}</span></button>`).join('')
    + `<p class="sky in" style="--i:4"><b>Météo</b><span>${sky}</span></p>`;
}

function drawHours(o) {
  const box = el('hours');
  if (!o.slots) { box.innerHTML = '<p class="hnote">Les heures s\'affichent à J+3. D\'ici là, le verdict vient du maximum de la journée.</p>'; return; }
  const hr = o.hr, top = Math.max(1.8, ...o.slots.map(s => hr.sh[s.h])), end = slotEnd(o);
  box.innerHTML = `<p class="readout" id="readout" aria-live="polite"></p><div class="hb${o.slots.length > 10 ? ' many' : ''}" role="group" aria-label="Choisir une heure">${o.slots.map(s => {
    const h = s.h, best = surfable(o) && h >= o.best.h && h < end;
    return `<button type="button" data-h="${h}" class="${best ? 'best' : ''}" style="${color(s.c)}" aria-label="${h} heures : ${LABEL[s.c]}, vagues ${fr(hr.sh[h])} m"><span>${fr(hr.sh[h])}</span><i style="height:${Math.max(4, Math.round(hr.sh[h] / top * 62))}px"></i><span class="hh">${h}${o.slots.length > 10 ? '' : 'h'}</span></button>`;
  }).join('')}</div>`;
  pickHour(o, hour);
}
function pickHour(o, h) {
  hour = h;
  const s = o.slots.find(x => x.h === h), hr = o.hr;
  el('hours').querySelectorAll('.hb button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.h === h)));
  el('readout').innerHTML = `<b style="${color(s.c)}"><i class="dot"></i>${h}h, ${LABEL[s.c].toLowerCase()}</b> ${fx(`${fr(hr.sh[h], 2)} m toutes les ${fr(hr.sp[h], 0)} s. Vent ${fr(hr.w[h], 0)} km/h, rafales ${fr(hr.g[h], 0)}. ${s.r.includes('maybe') ? `Jusqu'à ${fr(hr.hi[h])} m selon un autre modèle. ` : ''}${landWind(hr.wd[h], hr.w[h]) ? 'Ce vent pousse au large. ' : ''}${tidePhrase(s)}.`)}`;
}

/* Glisser le doigt sur les barres change d'heure ; le scroll vertical reste libre (touch-action: pan-y) */
function bindScrub(box, day) {
  let drag = false;
  const set = e => {
    const o = day(), r = box.querySelector('.hb').getBoundingClientRect(), n = o.slots.length;
    const i = Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left) / r.width * n)));
    if (o.slots[i].h !== hour) pickHour(o, o.slots[i].h);
  };
  box.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button || !e.target.closest('.hb')) return;
    drag = true; box.setPointerCapture(e.pointerId); set(e);
  });
  box.addEventListener('pointermove', e => { if (drag) set(e); });
  ['pointerup', 'pointercancel'].forEach(t => box.addEventListener(t, () => { drag = false; }));
}

const openSheet = t => sheet(t, sheets[t]);

function bind() {
  const index = () => days.findIndex(d => d.iso === sel);
  el('days').onclick = e => { const b = e.target.closest('.day'); if (b) pick(+b.dataset.i); };
  el('prev').onclick = () => pick(index() - 1);
  el('next').onclick = () => pick(index() + 1);
  el('days').addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); pick(index() + (e.key === 'ArrowRight' ? 1 : -1)); el('days').children[index()].focus({ preventScroll: true });
  });
  el('zones').onclick = e => { const b = e.target.closest('.zone'); if (b) openSheet(b.dataset.sheet); };
  /* clic au clavier ou par un lecteur d'écran ; le doigt et la souris passent par bindScrub */
  el('hours').onclick = e => { const b = e.target.closest('[data-h]'); if (b) pickHour(days[index()], +b.dataset.h); };
  bindScrub(el('hours'), () => days[index()]);
  /* balayer la photo change de jour */
  let x0, y0;
  el('hero').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  el('hero').addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) pick(index() + (dx < 0 ? 1 : -1));
  });
}

/* À la première visite seulement, la bande bouge une fois pour montrer qu'elle glisse */
function hintOnce() {
  try { if (localStorage.getItem('surf-hint')) return; localStorage.setItem('surf-hint', '1'); } catch (_) { return; }
  el('days').classList.add('hint');
  el('days').addEventListener('pointerdown', () => el('days').classList.remove('hint'), { once: true });
}

/* ---------- Accueil ---------- */
/* Prochain créneau à montrer sur la bannière : le premier jour Go, sinon le premier Correct, sinon le verdict du premier jour.
   Seuls les jours détaillés heure par heure comptent, pour toujours pouvoir donner une heure. */
function nextDay() {
  const find = c => days.findIndex(o => o.slots && o.c === c);
  return [find('go'), find('correct'), 0].find(i => i >= 0);
}
const COMPASS = ['du nord', 'du nord-est', 'd\'est', 'du sud-est', 'du sud', 'du sud-ouest', 'd\'ouest', 'du nord-ouest'];
/* L'état de la mer en une phrase, sans choisir un spot : la houle du premier jour et la tendance du lendemain */
function seaPhrase() {
  const a = days[0].dl, b = days[1] && days[1].dl, today = days[0].iso === ASOF_DATE;
  const now = today ? 'aujourd\'hui' : 'demain', then = today ? 'demain' : 'après-demain';
  const trend = !b || Math.abs(b.sh - a.sh) < 0.3 ? '' : b.sh > a.sh ? `, plus de vagues ${then}` : `, plus calme ${then}`;
  if (a.sh < 0.3) return `Mer presque plate ${now}${trend}.`;
  return `${a.sh <= 1 ? 'Petite houle' : a.sh <= 1.5 ? 'Houle' : 'Grosse houle'} ${COMPASS[Math.round(a.wd / 45) % 8]} ${now}${trend}.`;
}
/* Les bannières s'affichent tout de suite, leur tag arrive avec les prévisions */
let fresh = '';
/* Aucun spot : une dune et ses oyats, au même trait que les planches de Mes sessions. .d = les détails, en plus fin */
const NO_SPOT = `<div class="empty"><svg viewBox="0 58 300 134" aria-hidden="true"><path d="M194 136H284M200 136A23 23 0 0 1 246 136"/><path d="M18 121C36 105 58 101 82 110"/><path d="M16 150C48 147 72 128 96 110C110 99.5 124 90 139 87C149 108 172 141 216 150"/>
  <path class="d" d="M137 90.5C126 103 142 112 129 126C120 135.5 104 139 95 150M146 109C150 119 158 129 170 138M138.5 123C143 132 152 140 164 145.5"/>
  <path class="d" d="M109.6 99.5Q108.8 93.6 104.5 91M111.3 98.4Q110 88.3 110.5 84M113 97.3Q113 84.9 119 79.5M114.7 96.3Q116.4 85.9 125.8 81.4M116.4 95.3Q119.8 88.2 131.7 85.1M45.3 105.8Q44.5 101.4 42.5 99.5M46.6 105.5Q46.3 98.2 48.8 95M48 105.3Q49.1 98.4 55 95.5M61.4 172.8Q60.3 164.8 54.5 161.3M63.7 172.6Q62 158.9 62.6 153M66 172.3Q66 155.4 74 148.2M68.3 172.1Q70.6 158 83.3 152M70.6 171.9Q75.2 162.2 91.3 158.1M90.3 171Q89.5 166.6 87.5 164.7M91.7 171Q91.3 163.6 93.8 160.5M93 171Q94.1 164.1 100 161.2"/>
  <path class="d" d="M190 76C193 72.5 196 73 197.5 76C199 73 202 72.5 205 75.5M196 161H204"/>
  <path d="M212 161C226 161 231 146 243 142C253 139 261 144 262 152.5C256 148 248 150.5 248.5 156C249 160 254 161 264 161H284"/>
  <path d="M38 178C74 169 112 171 146 176C182 181.5 222 184 264 177"/></svg>
  <h2>Elle est où, ta plage ?</h2><p>Cherche son nom,<br>ou touche-la sur la carte.</p></div>`;
function drawBanners() {
  el('h-spots').hidden = !SPOTS.length;
  el('banners').innerHTML = !SPOTS.length ? NO_SPOT : SPOTS.map(s => `<button class="photo ban${s.id === fresh ? ' new' : ''}" type="button" data-spot="${esc(s.id)}"><img src="img/${esc(s.img)}.webp" alt=""><span class="nm">${esc(s.name)}</span><span class="tag" hidden></span></button>`).join('');
  fresh = '';
}
function drawHome(done = true) {
  document.querySelectorAll('#banners .ban').forEach(b => {
    const s = SPOTS.find(x => x.id === b.dataset.spot), tag = b.querySelector('.tag');
    if (!s.data) { tag.hidden = !done; tag.style = color('plat'); tag.textContent = 'Prévisions indisponibles'; return; }
    useSpot(s);
    const o = days[nextDay()];
    tag.style = color(o.c);
    tag.innerHTML = `<i class="dot"></i><span><b>${LABEL[o.c]}</b> ${dayName(o).toLowerCase()}${surfable(o) ? ` ${o.best.h}h` : ''}</span>`;
    tag.hidden = false;
  });
  if (!SPOTS.length) { el('sea').textContent = 'Ajoute ton premier spot pour voir la mer.'; return; }
  const ref = SPOTS.find(s => s.data);
  if (ref) { useSpot(ref); el('sea').textContent = `${seaPhrase()}${D.stale ? ` ${badge()}.` : ''}`; } else if (done) {
    el('sea').innerHTML = `${NO_DATA}<br>${RETRY}`;
  }
}

/* ---------- Page d'un spot ---------- */
const NO_DATA = 'Impossible de joindre Open\u2011Meteo pour le moment.', RETRY = '<button class="retry" type="button">Réessayer</button>';
let loading = true;
function openSpot(id) {
  const s = SPOTS.find(x => x.id === id);
  if (!s) { location.replace('#home'); return; }
  el('spot-name').textContent = s.name;
  el('remove').hidden = s === PORNICHET; el('remove').dataset.spot = s.id;
  el('main').hidden = !s.data; el('badge').textContent = '';
  if (!s.data) {
    document.querySelectorAll('#photos img').forEach(i => i.classList.remove('on'));
    el('sum').innerHTML = loading ? '<p class="why">Je regarde la mer…</p>' : `<h1 class="fail">Pas de données</h1><p class="why">${NO_DATA}</p>${RETRY}`;
    return;
  }
  useSpot(s);
  el('badge').textContent = badge();
  const old = pastDays();
  ahead = old.length; days = [...old, ...days];
  drawDays();
  /* Le spot s'ouvre sur le premier jour : aujourd'hui, ou demain quand le dernier créneau d'aujourd'hui est passé.
     Il doit être visible pour caler la carte du jour. */
  pick(ahead, false); hintOnce();
}
