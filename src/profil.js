/* Le profil du surfeur : prénom, niveau, équipement. Il reste dans le téléphone, comme les spots. Aucun compte, aucun envoi.
   does : ce qu'on sait faire. size : la plus grosse vague où l'on reste à l'aise. Le palier retenu est le plus prudent des deux.
   suit : combinaison, ou null si aucune. board : 'long', 'short', 'both', ou null si aucune. */
const PROFIL_KEY = 'surf-profil';
const okProfil = p => p && typeof p.name === 'string' && p.name.trim() && [p.does, p.size].every(n => [1, 2, 3, 4].includes(n));
function readProfil() { try { const p = JSON.parse(localStorage.getItem(PROFIL_KEY) || 'null'); return okProfil(p) ? p : null; } catch (_) { return null; } }
function saveProfil(p) { PROFIL = p; LIM = limits(p); try { localStorage.setItem(PROFIL_KEY, JSON.stringify(p)); return true; } catch (_) { return false; } }

/* Hauteurs de houle, en mètres, par palier. En dessous de flat : Plat. De lo à hi : Go. Au-dessus de max : Trop costaud. Entre les deux : Correct.
   ideal : la hauteur préférée pour choisir le créneau. Le palier 2 est le réglage de Chris : pas de Correct sous 0,5 m, Go de 0,8 à 1 m (02/01/2027). Les autres sont PROPOSÉS, à recaler avec les sessions.
   Le vent fort, le vent trop fort et la houle longue ne dépendent pas du niveau : ce sont des règles de sécurité, les mêmes pour tous. */
const LEVELS = {
  1: { flat: .3, lo: .3, hi: .7, max: 1, ideal: .5 },
  2: { flat: .5, lo: .8, hi: 1, max: 1.5, ideal: .9 },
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
const ASKS = ['prenom', 'niveau', 'taille', 'combinaison', 'planche'], STEPS = [...ASKS, 'bilan'];
let answers = null, ended = null, leaving = false;
const short = v => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const goRange = l => `${short(l.lo)} à ${short(l.hi)}${NB}m`;

/* Le barème : la hauteur de la houle se lit de bas en haut, comme sur l'eau. La vague de l'icône (dernière pose de wave.js) traverse les zones
   et en prend les couleurs. L'échelle suit le niveau : la zone Trop costaud commence toujours aux trois quarts. */
let swells = 0;
function swell(l) {
  const W = 340, H = 212, BASE = 206, K = 196 / (l.max * 1.35), y = m => +(BASE - m * K).toFixed(1);
  const zones = [[0, l.flat, 'plat'], [l.flat, l.lo, 'correct'], [l.lo, l.hi, 'go'], [l.hi, l.max, 'correct'], [l.max, l.max * 1.35, 'costaud']].filter(([a, b]) => b > a);
  const sx = .49, sy = l.max * 1.25 * K / 314;
  const wave = [[-90, 392, 'L'], [-40, 392, 'C'], [-20, 388], [0, 384], [62, 372, 'C'], [84, 290], [116, 214], [154, 124, 'C'], [246, 72], [338, 78], [408, 83, 'C'], [450, 130], [463, 186],
    [424, 162, 'C'], [378, 156], [338, 168], [278, 186, 'C'], [248, 246], [259, 302], [271, 362, 'C'], [345, 382], [440, 382]].map(([a, b, c = '']) => `${c}${(112 + a * sx).toFixed(1)} ${(BASE - (392 - b) * sy).toFixed(1)}`).join(' ');
  const id = `wv${++swells}`;   // un identifiant par dessin : le bilan et l'onglet Profil peuvent coexister dans la page
  return `<div class="swell"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Go de ${goRange(l)}, trop costaud au-dessus de ${short(l.max)} mètres">
    ${zones.slice(1).map(([a]) => `<path class="ln" d="M44 ${y(a)}H${W}"/><text x="0" y="${y(a) + 5}">${short(a)}${NB}m</text>`).join('')}
    <clipPath id="${id}"><path d="M0 ${BASE}${wave}L${W} ${BASE - 10 * sy}V${BASE}Z"/></clipPath>
    <g clip-path="url(#${id})">${zones.map(([a, b, c]) => `<rect y="${a === l.max ? 0 : y(b) + 1}" width="${W}" height="${(a === l.max ? y(a) - 1 : y(a) - y(b) - (a ? 2 : 1)).toFixed(1)}" style="fill:var(--${c})"/>`).join('')}</g>
    ${zones.map(([a, b, c]) => `<text${c === 'go' ? ' class="go"' : ''} x="54" y="${((y(a) + y(b)) / 2 + (c === 'go' ? 7 : 5)).toFixed(1)}">${LABEL[c]}</text>`).join('')}</svg></div>`;
}

/* look : full = photo plein écran, half = photo en tête, sand = fond sable. b : texte du bouton ; sans b, le choix fait avancer. */
const SCREENS = {
  /* « J'ai déjà mes données » ne s'affiche que dans le raccourci : c'est là qu'on arrive après un changement d'adresse. Un ami qui ouvre le lien ne le voit pas.
     Le prénom s'écrit sur la photo, à la suite du titre et dans les mêmes lettres */
  prenom: a => ({ look: PROFIL ? 'full hello' : 'full hello big', img: 'debut', t: PROFIL ? 'Ton prénom' : known() ? 'Du nouveau pour toi,' : `Bienvenue à${NB}l'eau,`, p: '',
    h: `<label class="me"><input id="me" maxlength="20" placeholder="Ton prénom" aria-label="Ton prénom" autocomplete="given-name" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="next" value="${esc(a.name || '')}"><i></i></label>
      ${PROFIL ? '' : `<p>${known() ? 'Le verdict s\'adapte maintenant à ton niveau. Tes spots n\'ont pas bougé.' : 'Moi, c\'est Nalugo. Dis-moi comment tu surfes, je te dirai quand y aller. Ta plage, ta vague, ton moment.'}</p>`}${!PROFIL && onHomeScreen() ? '<button class="again" type="button" data-paste>J\'ai déjà mes données</button>' : ''}`, b: 'C\'est parti' }),
  niveau: a => ({ look: 'sand', t: `Sur l'eau, le${NB}plus${NB}souvent…`, p: '',
    h: `<div class="bands">${DOES.map(([t, s], i) => `<button class="photo" type="button" data-k="does" data-v="${i + 1}" aria-pressed="${a.does === i + 1}"><img src="img/niveau-${i + 1}.webp" alt=""><span><b>${t}</b><small>${s}</small></span></button>`).join('')}</div>` }),
  taille: a => ({ look: 'full lines', img: 'taille', t: 'À l\'aise jusqu\'où ?', p: 'Touche la hauteur de ta vague.',
    h: `<div class="tall"><i class="sea"><svg viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0 16C38 16 40 2 50 2S62 16 100 16S140 2 150 2S162 16 200 16S240 2 250 2S262 16 300 16S340 2 350 2S362 16 400 16V24H0Z"/></svg></i>${SIZES.map(([t, at], i) => `<button type="button" data-k="size" data-v="${i + 1}" aria-pressed="${a.size === i + 1}" style="${zone(i)}"><b>${t}</b></button>`).join('')}</div>` }),
  combinaison: a => ({ look: 'half', img: 'combi', t: 'Ta combinaison', p: 'Je te dirai si elle suffit pour l\'eau du jour.', h: kit('suit', MINE, a) }),
  planche: a => ({ look: 'half', img: 'planches', t: 'Ta planche', p: 'Une planche longue part dans de plus petites vagues.', h: kit('board', BOARDS, a) }),
  bilan: a => { const l = limits(a); return { look: 'half verdictlike', img: 'bilan', t: '', p: '',
    top: `<p>${esc(a.name)}, ton Go, c'est</p><h1 class="verdict">${goRange(l)}</h1>`,
    h: `<h2>Quand la houle monte</h2>${swell(l)}${a.does !== a.size ? '<p class="note">Entre tes deux réponses sur le niveau, j\'ai gardé la plus prudente.</p>' : ''}
      <div class="care"><b>Une aide, pas une garantie</b><p>${l.n === 1 ? 'Choisis une plage surveillée, ou une école de surf. ' : ''}Le courant, les rochers et le monde à l'eau, ça se regarde sur place. Prends cinq minutes face à la mer. Un doute ? Reste au sec, il y aura d'autres vagues.</p></div>`,
    b: known() ? 'Voir mes spots' : 'Choisir mon premier spot' }; }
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
  if (step === 'prenom') fitName();
  const b = el('moi-ok'); b.parentElement.hidden = !s.b; b.textContent = PROFIL ? 'Enregistrer' : step === 'prenom' ? goLabel() : s.b || '';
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
  const at = param; setTimeout(() => { leaving = false; if (view === 'moi' && param === at) nextStep(); }, k === 'size' && !REDUCED ? 1150 : 260);   // la vague a le temps de monter
}
/* La plus grande des trois tailles de titre qui tient sur une ligne */
const ruler = document.createElement('canvas').getContext('2d');
function nameSize(n) {
  const room = Math.min(innerWidth, 480) - 40;
  return ['--t-verdict', '--t-title', '--t-step'].find(t => {
    const px = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(t));
    ruler.font = `700 ${px}px "Helvetica Neue", Helvetica, Roboto, Arial, sans-serif`;
    return ruler.measureText(n).width - n.length * px * .05 <= room;
  }) || '--t-step';
}
const fitName = () => { el('me').style.fontSize = `var(${nameSize(el('me').value || el('me').placeholder)})`; };
/* Le clavier de l'iPhone passe par-dessus la page : le bouton remonte d'autant */
function overKeyboard() {
  const v = visualViewport, up = view === 'moi' && param === 'prenom' && document.activeElement === el('me') ? Math.max(0, innerHeight - v.height - v.offsetTop) : 0;
  el('moi-ok').parentElement.style.transform = up > 80 ? `translateY(-${Math.round(up)}px)` : '';
}
const goLabel = () => `C'est parti${answers.name ? `, ${answers.name}` : ''}`;
function nextStep() {
  if (PROFIL) { keep(answers); back(); return; }
  const n = STEPS[STEPS.indexOf(param) + 1];
  if (n) { goTo(`moi/${n}`); return; }
  if (known()) { finish(() => {}); return; }
  /* Nouvelle personne : on ne sait rien d'elle, donc aucun spot n'est proposé. Elle cherche le sien. */
  hidePornichet(); drawBanners();
  finish(() => addEventListener('hashchange', startAdding, { once: true }));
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
const canInstall = () => /iPhone|iPad/.test(navigator.userAgent) && !onHomeScreen();
const tipDue = () => { try { return canInstall() && !!localStorage.getItem('surf-hint') && !localStorage.getItem(TIP_KEY); } catch (_) { return false; } };
const drawTip = () => { el('tip').hidden = !tipDue(); };
/* La mémoire de Safari et celle du raccourci sont séparées. Pendant que les étapes sont affichées, l'adresse transporte donc le profil, les spots et les dernières sessions :
   le raccourci s'ouvre sur cette adresse et les retrouve (unpack, dans spots.js). Ce qui suit le # n'est pas envoyé au site, mais part avec le lien si on le partage : unpack l'ignore alors. */
function showInstall() {
  const before = location.hash, data = pack(10);   // 10 sessions au plus : une adresse trop longue pourrait être refusée
  sheet('Garde Nalugo sous la main', ['Trois gestes dans Safari :', '1. Touche Partager, en bas de l\'écran ou derrière les trois points.', `2. Choisis «${NB}Sur l'écran d'accueil${NB}», puis «${NB}Ajouter${NB}».`, '3. Ouvre l\'appli depuis sa nouvelle icône.']);
  history.replaceState(history.state, '', `#ici/${data}`);
  el('sheet').addEventListener('close', () => history.replaceState(history.state, '', before || '#home'), { once: true });
}

/* ---------- Changer d'adresse ou de téléphone ---------- */
/* La mémoire du téléphone est rangée par adresse de site : à une nouvelle adresse, l'appli repart de zéro. On copie donc tout ici, et on le colle là-bas.
   Contrairement au lien d'installation, le presse-papiers n'a pas de limite de longueur : toutes les sessions suivent. */
const CODE = 'SURF1.';   // reconnaît nos données, et permettra de changer de format un jour
const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const inside = (spots, notes) => `${plural(spots, 'spot')}, ${plural(notes, 'session')} et ton profil`;
const codeField = v => `<label class="field"><input id="code" inputmode="none" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Tes données" placeholder="Appui long, puis Coller" value="${esc(v)}"></label>`;
function copyAll() {
  const code = CODE + pack(), what = inside(SPOTS.length, NOTES.length);
  navigator.clipboard.writeText(code).then(
    () => sheet('Tes données sont copiées', [`${what}.`, 'Colle-les tout de suite dans une note, pour ne pas les perdre.', `Là où tu veux les retrouver : onglet Profil, «${NB}Mon profil${NB}», puis «${NB}Reprendre mes données${NB}».`]),
    () => { sheet('Copie tes données', [`${what}. Appuie longtemps sur le champ, puis «${NB}Tout sélectionner${NB}» et «${NB}Copier${NB}».`]); el('sheet-p').insertAdjacentHTML('beforeend', codeField(code)); el('code').readOnly = true; });
}
/* Lit ce qui a été collé. Renvoie null si ce ne sont pas nos données, ou s'il en manque un bout */
function readCode(text) {
  const t = text.replace(/\s/g, '');
  if (!t.startsWith(CODE)) return null;
  try { const d = unpacked(t.slice(CODE.length)); return okProfil(d.p) && Array.isArray(d.s) && Array.isArray(d.j) ? { p: d.p, s: d.s.filter(okSpot), j: d.j.filter(okNote), n: !!d.n } : null; } catch (_) { return null; }
}
function pasteAll() {
  sheet('Reprendre mes données', [`Copie d'abord tes données là où elles sont : onglet Profil, «${NB}Mon profil${NB}», «${NB}Copier mes données${NB}».`, ...(PROFIL ? ['Elles remplaceront ce qui est dans ce téléphone à cette adresse.'] : [])]);
  el('sheet-p').insertAdjacentHTML('beforeend', '<div id="by-hand" hidden></div><p class="msg" id="code-msg" aria-live="polite"></p><button class="cta" type="button">Coller mes données</button>');
  const byHand = el('by-hand'), use = text => {
    const d = readCode(text);
    if (!d) { ask('Ce ne sont pas tes données, ou il en manque un bout. Copie-les à nouveau.'); return; }
    try { take(d); } catch (_) { ask('Ton téléphone refuse de les enregistrer, par exemple en navigation privée.'); return; }
    history.replaceState(null, '', '#home'); location.reload();
  };
  /* Le champ n'apparaît que si le collage direct échoue : pas de clavier par-dessus la feuille */
  const ask = why => { if (byHand.hidden) { byHand.innerHTML = codeField(''); byHand.hidden = false; } say('code-msg', why, true); };
  el('sheet-p').querySelector('.cta').onclick = () => {
    if (!byHand.hidden && el('code').value) { use(el('code').value); return; }
    Promise.resolve().then(() => navigator.clipboard.readText()).then(use, () => ask('Le téléphone n\'a pas donné accès à ce que tu as copié. Colle-le dans le champ.'));
  };
}

/* ---------- Onglet Profil : qui je suis et mon barème. Le reste est rangé derrière deux entrées, #reglages et #sources. ---------- */
const DO = ['Tu te lèves dans la mousse', 'Tu prends des vagues vertes', 'Tu longes la vague', 'Tu enchaînes les virages'];
const UPTO = ['jusqu\'aux genoux', 'jusqu\'à la taille', 'jusqu\'à la tête', 'même au-dessus de la tête'];
function drawProfil() {
  if (!PROFIL) return;
  const p = PROFIL;
  const entry = (attr, i, t, s) => `<button class="row" type="button" ${attr}><i>${icon(i)}</i><span><b>${t}</b><small>${s}</small></span>${CHEV}</button>`;
  el('me-box').innerHTML = `<header class="photo mehead"><img src="img/profil.webp" alt=""><div><h1 style="font-size:var(${nameSize(p.name)})">${esc(p.name)}</h1><p>${fx(`${DO[p.does - 1]}, à l'aise ${UPTO[p.size - 1]}.`)}</p></div></header>
    <section class="mine"><h2>Quand la houle monte</h2>${swell(LIM)}</section>
    <section class="mine">${canAvis() ? entry('data-avis', 'chat', 'Donner mon avis', 'Trois questions, moins d\'une minute') : ''}${entry('data-go="reglages"', 'user', 'Mon profil', 'Prénom, niveau, combinaison, planche')}${entry('data-go="sources"', 'info', 'Sources', 'Prévisions, cartes et photos')}${canInstall() ? entry('data-install', 'plus', 'Sur l\'écran d\'accueil', 'Pour ouvrir l\'appli en un geste') : ''}</section>`;
}
function drawReglages() {
  if (!PROFIL) return;
  const p = PROFIL, name = (list, v) => list.find(x => x[0] === v)[1];
  const entry = (attr, t, s) => `<button class="row" type="button" ${attr}><span><b>${t}</b><small>${s}</small></span>${CHEV}</button>`;
  const row = (step, t, v) => `<button class="row" type="button" data-go="moi/${step}"><span><small>${t}</small><b>${esc(v)}</b></span>${CHEV}</button>`;
  el('set-box').innerHTML = `${row('prenom', 'Prénom', p.name)}${row('niveau', 'Sur l\'eau', DOES[p.does - 1][0])}${row('taille', 'À l\'aise', p.size === 4 ? 'Au-dessus de la tête' : SIZES[p.size - 1][0])}${row('combinaison', 'Combinaison', name(MINE, p.suit))}${row('planche', 'Planche', name(BOARDS, p.board))}<p class="note">${canAvis() ? 'Ton profil, tes spots et tes sessions restent dans ce téléphone.' : 'Tout reste dans ce téléphone.'} Personne d'autre ne ${canAvis() ? 'les' : 'le'} voit.</p>
    <h2 class="move">Changer d'adresse ou de téléphone</h2>${entry('data-copy', 'Copier mes données', 'Spots, sessions et profil')}${entry('data-paste', 'Reprendre mes données', 'Celles que tu as copiées ailleurs')}${aboutAvis()}`;
}

function bindProfil() {
  hello(); drawTip();
  onShow.moi = drawStep; onShow.profil = drawProfil; onShow.reglages = drawReglages;
  el('moi').onsubmit = e => { e.preventDefault(); if (el('moi-ok').disabled) return; if (document.activeElement) document.activeElement.blur(); nextStep(); };
  el('moi-h').addEventListener('input', e => { if (e.target.id === 'me') { answers.name = nice(e.target.value); el('moi-ok').disabled = !answers.name; if (!PROFIL) el('moi-ok').textContent = goLabel(); fitName(); } });
  el('moi-h').onclick = e => {
    const c = e.target.closest('[data-k]'); if (c) choose(c); else if (e.target.closest('[data-paste]')) pasteAll();
  };
  /* toucher la photo suffit pour écrire son prénom */
  el('moi').addEventListener('click', e => { if (param === 'prenom' && !e.target.closest('button')) el('me').focus(); });
  if (window.visualViewport) ['resize', 'scroll'].forEach(t => visualViewport.addEventListener(t, overKeyboard));
  el('moi').addEventListener('focusout', () => { el('moi-ok').parentElement.style.transform = ''; });
  el('me-box').onclick = el('set-box').onclick = e => { const b = e.target.closest('[data-go]'); if (b) goTo(b.dataset.go); else if (e.target.closest('[data-avis]')) askNote(); else if (e.target.closest('[data-install]')) showInstall(); else if (e.target.closest('[data-copy]')) copyAll(); else if (e.target.closest('[data-paste]')) pasteAll(); };
  el('tip-do').onclick = showInstall;
  el('tip-x').onclick = () => { try { localStorage.setItem(TIP_KEY, '1'); } catch (_) {} el('tip').hidden = true; };
}
