/* Le profil du surfeur : prénom, niveau, équipement. Il reste dans le téléphone, comme les spots. Aucun compte, aucun envoi.
   does : ce qu'on sait faire. size : la plus grosse vague où l'on reste à l'aise. Le palier retenu est le plus prudent des deux.
   suit : combinaison, ou null si aucune. board : 'long', 'short', 'both', ou null si aucune. */
const PROFIL_KEY = 'surf-profil';
const okProfil = p => p && typeof p.name === 'string' && p.name.trim() && [p.does, p.size].every(n => [1, 2, 3, 4].includes(n));
function readProfil() { try { const p = JSON.parse(localStorage.getItem(PROFIL_KEY) || 'null'); return okProfil(p) ? p : null; } catch (_) { return null; } }
function saveProfil(p) { PROFIL = p; LIM = limits(p); try { localStorage.setItem(PROFIL_KEY, JSON.stringify(p)); return true; } catch (_) { return false; } }

/* Hauteurs de houle, en mètres, par palier. En dessous de flat : Plat. De lo à hi : Go. Au-dessus de max : Trop costaud. Entre les deux : Correct.
   ideal : la hauteur préférée pour choisir le créneau. Le palier 2 est le réglage d'origine de Chris. Les autres sont PROPOSÉS, à recaler avec les sessions.
   Le vent fort, la tempête et la houle longue ne dépendent pas du niveau : ce sont des règles de sécurité, les mêmes pour tous. */
const LEVELS = {
  1: { flat: .3, lo: .3, hi: .7, max: 1, ideal: .5 },
  2: { flat: .3, lo: .5, hi: 1, max: 1.5, ideal: .8 },
  3: { flat: .4, lo: .7, hi: 1.5, max: 2, ideal: 1.1 },
  4: { flat: .5, lo: .9, hi: 2.2, max: 3, ideal: 1.5 }
};
const levelOf = p => Math.min(p.does, p.size);
/* Une planche longue part dans plus petit : on part plus tôt avec elle. Sans effet sur les paliers 1 et 2, déjà réglés pour les petites vagues. */
function limits(p) {
  const n = p ? levelOf(p) : 2, l = { ...LEVELS[n], n };
  if (p && (p.board === 'long' || p.board === 'both') && n > 2) { l.flat = +(l.flat - .1).toFixed(1); l.lo = +(l.lo - .2).toFixed(1); }
  return l;
}
let PROFIL = readProfil(), LIM = limits(PROFIL);

/* ---------- Les questions ---------- */
/* Des situations plutôt que « débutant » ou « expert » : on se juge mieux sur ce qu'on fait */
const DOES = [
  ['Je me lève dans la mousse', 'La vague a déjà cassé'],
  ['Je prends des vagues vertes', 'Avant qu\'elles cassent'],
  ['Je longe la vague', 'Et je passe la barre sans aide'],
  ['J\'enchaîne les virages', 'Même quand ça creuse']
];
/* Les hauteurs se lisent sur le surfeur de la photo : at = position de la ligne, en % de img/taille.webp. À refaire si la photo change. */
const SIZES = [['Aux genoux', 77], ['À la taille', 64], ['À la tête', 40.5], ['Au-dessus', 30]];
/* Chaque zone à toucher va jusqu'à mi-chemin des lignes voisines. --y : place de la ligne dans la zone. */
const zone = i => { const at = SIZES[i][1], lo = i ? (at + SIZES[i - 1][1]) / 2 : 92, hi = i < 3 ? (at + SIZES[i + 1][1]) / 2 : at - 4; return `top:${hi}%;height:${lo - hi}%;--y:${((at - hi) / (lo - hi) * 100).toFixed(1)}%`; };
const MINE = [['3/2', '3/2', 'Eau à 17° et plus'], ['4/3', '4/3', 'De 14 à 16°'], ['5/4', '5/4', '13° et moins'], [null, 'Aucune', 'Je loue ou j\'emprunte']];
const BOARDS = [['long', 'Longue', 'Mousse, longboard'], ['short', 'Courte', 'Shortboard, fish'], ['both', 'Les deux', 'Selon les vagues'], [null, 'Aucune', 'Je loue ou j\'emprunte']];
const kit = (key, list, a) => `<div class="kit">${list.map(([v, t, s]) => `<button type="button" data-k="${key}" data-v="${v || ''}" aria-pressed="${a[key] === v}"><b>${t}</b><small>${s}</small></button>`).join('')}</div>`;
/* arnaud -> Arnaud, jean-marc -> Jean-Marc. Le reste n'est pas touché : « McCoy » garde ses majuscules. */
const nice = n => n.trim().replace(/\s+/g, ' ').replace(/(^|[\s-])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase('fr'));

const known = () => { try { return SPOTS.length > 1 || !!localStorage.getItem('surf-hint'); } catch (_) { return false; } };
const ASKS = ['prenom', 'niveau', 'taille', 'combinaison', 'planche'], STEPS = [...ASKS, 'bilan', 'spot'];
let answers = null, ended = null, leaving = false;
const short = v => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const goRange = l => `${short(l.lo)} à ${short(l.hi)}${NB}m`;

/* Le barème est une vague : elle monte avec la hauteur de la houle, aux couleurs du verdict. Une découpe par zone, dans la même silhouette. */
function swell(l) {
  const W = 340, TOP = 3.9, H = 124, x = m => m / TOP * W;
  const zones = [[0, l.flat, 'plat'], [l.flat, l.lo, 'correct'], [l.lo, l.hi, 'go'], [l.hi, l.max, 'correct'], [l.max, TOP, 'costaud']].filter(([a, b]) => b > a);
  const mid = x((l.lo + l.hi) / 2).toFixed(1);
  return `<div class="swell"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Go de ${goRange(l)}, trop costaud au-dessus de ${short(l.max)} mètres"><clipPath id="wv"><path d="M0 74C96 73 168 62 220 34C256 14 300 2 334 22C308 20 292 32 294 50C296 66 316 74 340 74V${H - 22}H0Z"/></clipPath>
    <g clip-path="url(#wv)">${zones.map(([a, b, c]) => `<rect x="${x(a).toFixed(1)}" width="${(x(b) - x(a) - (b < TOP ? 2 : 0)).toFixed(1)}" height="${H}" style="fill:var(--${c})"/>`).join('')}</g>
    <text class="go" x="${mid}" y="${H - 32}">Go</text>${[...new Set([l.lo, l.hi, l.max])].map(m => `<text x="${(x(m) - 1).toFixed(1)}" y="${H - 5}">${short(m)}</text>`).join('')}</svg>
    <p class="key">${['plat', 'correct', 'go', 'costaud'].map(c => `<span style="${color(c)}"><i class="dot"></i>${LABEL[c]}</span>`).join('')}</p></div>`;
}

/* look : full = photo plein écran, half = photo en tête, sand = fond sable. b : texte du bouton ; sans b, le choix fait avancer. */
const SCREENS = {
  prenom: a => ({ look: 'full', img: 'debut', t: PROFIL ? 'Ton prénom' : 'Go, ou pas go ?', p: PROFIL ? '' : known() ? 'Le verdict s\'adapte maintenant à toi. Tes spots n\'ont pas bougé.' : 'Ça dépend de la mer, et surtout de toi. Cinq questions, une demi-minute.',
    h: `<label class="field"><input id="me" maxlength="20" placeholder="Ton prénom" aria-label="Ton prénom" autocomplete="given-name" autocapitalize="words" enterkeyhint="next" value="${esc(a.name || '')}"></label>`, b: 'C\'est parti' }),
  niveau: a => ({ look: 'sand', t: `Sur l'eau, le${NB}plus${NB}souvent…`, p: '',
    h: `<div class="bands">${DOES.map(([t, s], i) => `<button class="photo" type="button" data-k="does" data-v="${i + 1}" aria-pressed="${a.does === i + 1}"><img src="img/niveau-${i + 1}.webp" alt=""><span><b>${t}</b><small>${s}</small></span></button>`).join('')}</div>` }),
  taille: a => ({ look: 'full lines', img: 'taille', t: 'À l\'aise jusqu\'où ?', p: 'Touche la hauteur de ta vague.',
    h: `<div class="tall"><i class="sea"></i>${SIZES.map(([t, at], i) => `<button type="button" data-k="size" data-v="${i + 1}" aria-pressed="${a.size === i + 1}" style="${zone(i)}"><b>${t}</b></button>`).join('')}</div>` }),
  combinaison: a => ({ look: 'half', img: 'combi', t: 'Ta combinaison', p: 'Je te dirai si elle suffit pour l\'eau du jour.', h: kit('suit', MINE, a) }),
  planche: a => ({ look: 'half', img: 'planches', t: 'Ta planche', p: 'Une planche longue part dans de plus petites vagues.', h: kit('board', BOARDS, a) }),
  bilan: a => { const l = limits(a); return { look: 'half verdictlike', img: 'bilan', t: '', p: '',
    top: `<p>${esc(a.name)}, ton Go, c'est</p><h1 class="verdict">${goRange(l)}</h1>`,
    h: `<h2>Quand la houle monte, en mètres</h2>${swell(l)}${a.does !== a.size ? '<p class="note">Entre tes deux réponses sur le niveau, j\'ai gardé la plus prudente.</p>' : ''}
      <div class="care"><b>Une aide, pas une garantie</b><p>${l.n === 1 ? 'Choisis une plage surveillée, ou une école de surf. ' : ''}Le courant, les rochers et le monde à l'eau, ça se regarde sur place. Prends cinq minutes face à la mer. Un doute ? Reste au sec, il y aura d'autres vagues.</p></div>`,
    b: known() ? 'Voir mes spots' : 'Choisir mon premier spot' }; },
  spot: () => ({ look: 'sand', t: 'Et toi, tu surfes où ?', p: 'Un premier spot pour commencer. Les autres, tu les ajoutes quand tu veux.',
    h: `<button class="photo ban" type="button" data-first="pornichet"><img src="img/spot-pornichet.webp" alt=""><span class="nm">Pornichet</span></button><button class="add" type="button" data-first="other"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg><span>Une autre plage<small>Partout en France métropolitaine</small></span></button>` })
};

/* Une seule page pour toutes les étapes. Depuis l'onglet Profil, une seule étape s'ouvre, puis on revient. */
function drawStep(step) {
  if (ended) { const next = ended; ended = null; location.replace('#home'); next(); return; }
  leaving = false;
  if (!PROFIL && !answers) { answers = {}; if (step !== 'prenom') { location.replace('#moi/prenom'); return; } }
  if (PROFIL) answers = { ...PROFIL };
  if (!STEPS.includes(step)) { location.replace(PROFIL ? '#profil' : '#moi/prenom'); return; }
  const s = SCREENS[step](answers), k = ASKS.indexOf(step), box = el('moi');
  /* même élément d'une étape à l'autre : on relance l'animation de passage */
  const way = ['fwd', 'back'].find(c => box.classList.contains(c));
  box.className = `step ${s.look}`; box.offsetWidth; if (way) box.classList.add(way);
  el('moi-back').style.visibility = depth || PROFIL ? '' : 'hidden';
  el('moi-n').innerHTML = PROFIL || k < 0 ? '' : ASKS.map((_, i) => `<i${i <= k ? ' class="on"' : ''}></i>`).join('');
  el('moi-n').setAttribute('aria-label', PROFIL || k < 0 ? '' : `Question ${k + 1} sur ${ASKS.length}`);
  el('moi-img').hidden = !s.img; if (s.img) el('moi-img').src = `img/${s.img}.webp`;
  el('moi-top').innerHTML = s.top || ''; el('moi-t').hidden = !s.t;
  el('moi-t').textContent = fx(s.t); el('moi-p').textContent = fx(s.p); el('moi-p').hidden = !s.p;
  el('moi-h').innerHTML = s.h; el('moi-h').scrollTop = 0;
  if (step === 'taille' && answers.size) sea(answers.size);
  const b = el('moi-ok'); b.parentElement.hidden = !s.b; b.textContent = PROFIL ? 'Enregistrer' : s.b || '';
  b.disabled = step === 'prenom' && !answers.name;
  /* la photo de l'étape suivante est prête avant qu'on y arrive */
  const next = STEPS[STEPS.indexOf(step) + 1];
  if (!PROFIL) (next === 'niveau' ? [1, 2, 3, 4].map(n => `niveau-${n}`) : [{ taille: 'taille', combinaison: 'combi', planche: 'planches', bilan: 'bilan' }[next]]).forEach(n => { if (n) new Image().src = `img/${n}.webp`; });
}
const sea = n => { el('moi-h').querySelector('.sea').style.height = `${100 - SIZES[n - 1][1]}%`; };
/* Un choix suffit : il se marque, puis l'écran suivant arrive */
function choose(b) {
  if (leaving) return;
  leaving = true;
  const { k, v } = b.dataset; answers[k] = k === 'does' || k === 'size' ? +v : v || null;
  b.parentElement.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  if (k === 'size') sea(+v);
  const at = param; setTimeout(() => { leaving = false; if (view === 'moi' && param === at) nextStep(); }, k === 'size' ? 480 : 260);
}
function nextStep() {
  if (PROFIL) { keep(answers); back(); return; }
  const n = STEPS[STEPS.indexOf(param) + 1];
  if (n && (n !== 'spot' || !known())) goTo(`moi/${n}`); else finish(() => {});
}
function keep(p) {
  const { name, does, size, suit = null, board = null } = p;
  const saved = saveProfil({ v: 1, name: nice(name), does, size, suit, board });
  hello(); drawHome(!loading);
  if (!saved) sheet('Profil non enregistré', ['Ton téléphone refuse de l\'enregistrer, par exemple en navigation privée. Il faudra le remplir à nouveau.']);
}
/* Fin des questions : on enregistre et on vide l'historique des étapes, pour que le geste retour n'y ramène pas */
function finish(then) {
  keep(answers); answers = null;
  if (depth) { ended = then; history.go(-depth); } else { location.replace('#home'); then(); }
}
const hello = () => { el('hello').textContent = PROFIL ? `Hello ${PROFIL.name}` : 'Hello'; };

/* ---------- Le raccourci sur l'écran d'accueil (iPhone) ---------- */
/* Proposé sur l'accueil une fois qu'on a ouvert un spot, jamais avant. */
const TIP_KEY = 'surf-tip';
const canInstall = () => /iPhone|iPad/.test(navigator.userAgent) && !(navigator.standalone || matchMedia('(display-mode: standalone)').matches);
const tipDue = () => { try { return canInstall() && !!localStorage.getItem('surf-hint') && !localStorage.getItem(TIP_KEY); } catch (_) { return false; } };
const drawTip = () => { el('tip').hidden = !tipDue(); };
/* La mémoire de Safari et celle du raccourci sont séparées. Pendant que les étapes sont affichées, l'adresse transporte donc le profil et les spots :
   le raccourci s'ouvre sur cette adresse et les retrouve (unpack, dans spots.js). Rien ne part sur internet : ce qui suit le # reste dans le téléphone. */
function showInstall() {
  const before = location.hash, data = { p: PROFIL, s: SPOTS.filter(x => x !== PORNICHET).map(({ data: _, ...x }) => x), n: !SPOTS.includes(PORNICHET) };
  sheet('Garde l\'appli sous la main', ['Trois gestes dans Safari :', '1. Touche Partager, en bas de l\'écran ou derrière les trois points.', `2. Choisis «${NB}Sur l'écran d'accueil${NB}», puis «${NB}Ajouter${NB}».`, '3. Ouvre l\'appli depuis sa nouvelle icône.']);
  history.replaceState(history.state, '', `#ici/${btoa(encodeURIComponent(JSON.stringify(data)))}`);
  el('sheet').addEventListener('close', () => history.replaceState(history.state, '', before || '#home'), { once: true });
}

/* ---------- Onglet Profil ---------- */
function drawProfil() {
  if (!PROFIL) return;
  const p = PROFIL, name = (list, v) => list.find(x => x[0] === v)[1];
  const row = (step, t, v) => `<button class="row" type="button" data-step="${step}"><span><small>${t}</small><b>${esc(v)}</b></span>${CHEV}</button>`;
  el('me-box').innerHTML = `<header class="photo mehead"><img src="img/bilan.webp" alt=""><div><h1>${esc(p.name)}</h1><p>Go de ${goRange(LIM)}</p></div></header>
    <section class="mine"><h2>Quand la houle monte, en mètres</h2>${swell(LIM)}</section>
    <section class="mine"><h2>Ton profil</h2>${row('prenom', 'Prénom', p.name)}${row('niveau', 'Sur l\'eau', DOES[p.does - 1][0])}${row('taille', 'À l\'aise', p.size === 4 ? 'Au-dessus de la tête' : SIZES[p.size - 1][0])}${row('combinaison', 'Combinaison', name(MINE, p.suit))}${row('planche', 'Planche', name(BOARDS, p.board))}${canInstall() ? '<button class="row" type="button" data-install><span><b>Mettre l\'appli sur l\'écran d\'accueil</b></span>' + CHEV + '</button>' : ''}<p class="note">Tout reste dans ce téléphone. Personne d'autre ne le voit.</p></section>`;
}

function bindProfil() {
  hello(); drawTip();
  onShow.moi = drawStep; onShow.profil = drawProfil;
  el('moi').onsubmit = e => { e.preventDefault(); if (el('moi-ok').disabled) return; if (document.activeElement) document.activeElement.blur(); nextStep(); };
  el('moi-h').addEventListener('input', e => { if (e.target.id === 'me') { answers.name = nice(e.target.value); el('moi-ok').disabled = !answers.name; } });
  el('moi-h').onclick = e => {
    const c = e.target.closest('[data-k]'); if (c) { choose(c); return; }
    const b = e.target.closest('[data-first]'); if (!b) return;
    const other = b.dataset.first === 'other';
    if (other) { hidePornichet(); drawBanners(); }
    finish(() => { if (other) setTimeout(startAdding, 60); });
  };
  el('me-box').onclick = e => { const b = e.target.closest('[data-step]'); if (b) goTo(`moi/${b.dataset.step}`); else if (e.target.closest('[data-install]')) showInstall(); };
  el('tip-do').onclick = showInstall;
  el('tip-x').onclick = () => { try { localStorage.setItem(TIP_KEY, '1'); } catch (_) {} el('tip').hidden = true; };
}
