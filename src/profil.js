/* Le profil du surfeur : prénom, niveau, équipement. Il reste dans le téléphone, comme les spots. Aucun compte, aucun envoi.
   does : ce qu'on sait faire. size : la plus grosse vague où l'on reste à l'aise. Le palier retenu est le plus prudent des deux.
   suit : combinaison, ou null. board : 'long', 'short' ou null. */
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
/* Une planche longue part dans plus petit. Sans effet sur les paliers 1 et 2, déjà réglés pour les petites vagues. */
function limits(p) {
  const n = p ? levelOf(p) : 2, l = { ...LEVELS[n], n };
  if (p && p.board === 'long' && n > 2) { l.flat = +(l.flat - .1).toFixed(1); l.lo = +(l.lo - .2).toFixed(1); }
  return l;
}
let PROFIL = readProfil(), LIM = limits(PROFIL);

/* ---------- Les questions ---------- */
/* Des situations plutôt que « débutant » ou « expert » : on se juge mieux sur ce qu'on fait */
const DOES = [
  ['Je me lève dans la mousse', 'L\'eau blanche, une fois la vague cassée'],
  ['Je prends des vagues vertes', 'Avant qu\'elles cassent, plutôt tout droit'],
  ['Je longe la vague', 'À droite comme à gauche, et je passe la barre sans aide'],
  ['J\'enchaîne les virages', 'Même quand la vague est rapide et creuse']
];
const SIZES = ['Aux genoux', 'À la taille', 'À la tête', 'Au-dessus de la tête'];
const MINE = [['3/2', '3/2'], ['4/3', '4/3'], ['5/4', '5/4'], [null, 'Pas la mienne']];
const BOARDS = [['long', 'Longue', 'Mousse, longboard'], ['short', 'Courte', 'Shortboard, fish'], [null, 'Ça dépend', 'Location, plusieurs']];
/* La silhouette fait toujours la même taille, seule l'eau monte */
const body = i => { const y = [47, 35, 13, 3][i]; return `<svg class="body" viewBox="0 0 44 60" aria-hidden="true"><path class="sea" d="M0 ${y}q5.500-4 11 0t11 0 11 0 11 0V60H0Z"/><circle cx="22" cy="14" r="5"/><path d="M22 23v17M14 30l8-6 8 6M22 40l-5 16M22 40l5 16"/></svg>`; };
const opt = (group, val, on, inner) => `<label class="opt"><input type="radio" name="${group}" value="${val === null ? '' : val}"${on ? ' checked' : ''}>${inner}</label>`;

/* Première ouverture sur iPhone : la mémoire de Safari et celle du raccourci sont séparées. Un profil rempli dans Safari serait à refaire. */
const standalone = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const mustInstall = () => /iPhone|iPad/.test(navigator.userAgent) && !standalone();
const known = () => { try { return SPOTS.length > 1 || !!localStorage.getItem('surf-hint'); } catch (_) { return false; } };
const STEPS = ['installer', 'prenom', 'niveau', 'taille', 'equipement', 'bilan', 'spot'];
let answers = null, ended = null, skipInstall = false;
const path = () => STEPS.filter(s => (s !== 'installer' || mustInstall()) && (s !== 'spot' || !known()));
const firstStep = () => mustInstall() && !skipInstall ? 'installer' : 'prenom';

/* Le barème en couleurs : les mêmes que le verdict */
function scale(l) {
  const TOP = 3.4, cuts = [[0, l.flat, 'plat'], [l.flat, l.lo, 'correct'], [l.lo, l.hi, 'go'], [l.hi, l.max, 'correct'], [l.max, TOP, 'costaud']].filter(([a, b]) => b > a);
  const marks = [...new Set([l.lo, l.hi, l.max])];
  return `<div class="scale" role="img" aria-label="Go de ${fr(l.lo)} à ${fr(l.hi)} mètre, trop costaud au-dessus de ${fr(l.max)} mètre"><div class="track">${cuts.map(([a, b, c]) => `<i style="${color(c)};flex:${(b - a).toFixed(2)}">${c === 'go' ? 'Go' : ''}</i>`).join('')}</div><div class="marks">${marks.map(m => `<span style="left:${(m / TOP * 100).toFixed(1)}%">${fr(m)}</span>`).join('')}</div></div>
    <p class="key"><span style="${color('go')}"><i class="dot"></i>Go de ${fr(l.lo)} à ${fr(l.hi)}${NB}m</span><span style="${color('costaud')}"><i class="dot"></i>Trop costaud au-dessus de ${fr(l.max)}${NB}m</span></p>`;
}

const SCREENS = {
  installer: () => ({ t: 'Mets d\'abord l\'appli sur ton écran d\'accueil', p: 'Ton profil et tes spots restent dans ton téléphone. Safari peut les effacer après une semaine sans visite. Le raccourci les garde.',
    h: '<ol class="how"><li>Touche <b>Partager</b>, en bas de Safari ou derrière les trois points.</li><li>Choisis <b>Sur l\'écran d\'accueil</b>, puis <b>Ajouter</b>.</li><li>Ouvre l\'appli depuis ce raccourci.</li></ol>', b: 'Continuer sans raccourci' }),
  prenom: a => ({ t: PROFIL ? 'Ton prénom' : 'J\'y vais, ou pas ?', p: PROFIL ? '' : known() ? 'Nouveau : le verdict s\'adapte à ton profil. Tes spots n\'ont pas bougé.' : 'La réponse dépend de toi. Quatre questions, et le verdict est à ta mesure.',
    h: `<label class="lab" for="me">Comment tu t'appelles ?</label><span class="field"><input id="me" maxlength="20" placeholder="Ton prénom" autocomplete="given-name" enterkeyhint="next" value="${esc(a.name || '')}"></span>`, ok: () => !!a.name }),
  niveau: a => ({ t: 'Qu\'est-ce que tu fais, la plupart du temps ?', p: 'Choisis ce que tu réussis souvent, pas ta meilleure vague.',
    h: `<div class="opts" role="radiogroup">${DOES.map(([t, s], i) => opt('does', i + 1, a.does === i + 1, `<span><b>${t}</b><small>${s}</small></span>`)).join('')}</div>`, ok: () => !!a.does }),
  taille: a => ({ t: 'Jusqu\'où tu restes à l\'aise ?', p: 'La hauteur de la vague quand tu es debout devant elle.',
    h: `<div class="opts" role="radiogroup">${SIZES.map((t, i) => opt('size', i + 1, a.size === i + 1, `${body(i)}<span><b>${t}</b></span>`)).join('')}</div>`, ok: () => !!a.size }),
  equipement: a => ({ t: 'Ton équipement', p: a.does && levelOf(a) > 2 ? 'La combinaison sert au conseil sur l\'eau. La planche change le verdict dans les petites vagues.' : 'Je te dirai si ta combinaison suffit pour la température de l\'eau.',
    h: `<p class="lab">Ta combinaison</p><div class="opts two" role="radiogroup">${MINE.map(([v, t]) => opt('suit', v, a.suit === v, `<span><b>${t}</b></span>`)).join('')}</div>${levelOf(a) > 2 ? `<p class="lab">Ta planche</p><div class="opts" role="radiogroup">${BOARDS.map(([v, t, s]) => opt('board', v, a.board === v, `<span><b>${t}</b><small>${s}</small></span>`)).join('')}</div>` : ''}`, ok: () => a.suit !== undefined }),
  bilan: a => ({ t: `${esc(a.name)}, voilà ton barème`, p: 'Hauteur de la houle au large, en mètres.',
    h: `${scale(limits(a))}${a.does !== a.size ? '<p class="note">Tes deux réponses ne donnaient pas le même niveau. J\'ai gardé la plus prudente.</p>' : ''}
      <div class="care"><b>Une aide, pas une garantie</b><p>${levelOf(a) === 1 ? 'Surfe dans une zone surveillée, ou avec une école. ' : ''}Je ne vois ni les courants, ni les rochers, ni le monde à l'eau. Regarde la mer avant d'entrer. Si tu hésites, n'y va pas.</p></div>`,
    b: known() ? 'Voir mes spots' : 'J\'ai compris' }),
  spot: () => ({ t: 'Où tu surfes ?', p: 'Ton premier spot. Tu en ajouteras d\'autres ensuite.',
    h: `<button class="row" type="button" data-first="pornichet"><img src="img/spot-pornichet.webp" alt=""><span><b>Pornichet</b><small>Loire-Atlantique</small></span>${CHEV}</button><button class="row" type="button" data-first="other"><i>${icon('pin')}</i><span><b>Une autre plage</b><small>Partout en France métropolitaine</small></span>${CHEV}</button>`, b: '' })
};

/* Une seule page pour toutes les étapes. Depuis l'onglet Profil, une seule étape s'ouvre, puis on revient. */
function drawStep(step) {
  if (ended) { const next = ended; ended = null; location.replace('#home'); next(); return; }
  if (!PROFIL && !answers) {
    answers = {};
    if (step !== firstStep()) { location.replace(`#moi/${firstStep()}`); return; }
  }
  if (PROFIL) answers = { ...PROFIL };
  if (!STEPS.includes(step)) { location.replace(PROFIL ? '#profil' : `#moi/${firstStep()}`); return; }
  const s = SCREENS[step](answers), all = path().filter(x => x !== 'installer'), k = all.indexOf(step);
  el('moi-back').style.visibility = depth || PROFIL ? '' : 'hidden';
  el('moi-n').innerHTML = PROFIL || k < 0 ? '' : all.map((_, i) => `<i${i <= k ? ' class="on"' : ''}></i>`).join('');
  el('moi-n').setAttribute('aria-label', PROFIL || k < 0 ? '' : `Étape ${k + 1} sur ${all.length}`);
  el('moi-t').innerHTML = s.t; el('moi-p').textContent = s.p; el('moi-p').hidden = !s.p;
  el('moi-h').innerHTML = s.h; el('moi-h').scrollTop = 0;
  const b = el('moi-ok'); b.hidden = s.b === ''; b.textContent = PROFIL ? 'Enregistrer' : s.b || 'Continuer';
  b.disabled = !!s.ok && !s.ok();
}
function nextStep() {
  if (el('moi-ok').disabled) return;
  if (PROFIL) { keep(answers); back(); return; }
  if (param === 'installer') skipInstall = true;
  const all = path(), n = all[all.indexOf(param) + 1];
  if (n) goTo(`moi/${n}`); else finish(() => {});
}
function keep(p) {
  const { name, does, size, suit = null, board = null } = p;
  const saved = saveProfil({ v: 1, name: name.trim(), does, size, suit, board });
  hello(); drawHome(!loading);
  if (!saved) sheet('Profil non enregistré', ['Ton téléphone refuse de l\'enregistrer, par exemple en navigation privée. Il faudra le remplir à nouveau.']);
}
/* Fin des questions : on enregistre et on vide l'historique des étapes, pour que le geste retour n'y ramène pas */
function finish(then) {
  keep(answers); answers = null;
  if (depth) { ended = then; history.go(-depth); } else { location.replace('#home'); then(); }
}
const hello = () => { el('hello').textContent = PROFIL ? `Hello ${PROFIL.name}` : 'Hello'; };

/* ---------- Onglet Profil ---------- */
function drawProfil() {
  if (!PROFIL) return;
  const p = PROFIL, row = (step, t, v) => `<button class="row" type="button" data-step="${step}"><span><small>${t}</small><b>${esc(v)}</b></span>${CHEV}</button>`;
  const kit = [p.suit ? `Combinaison ${p.suit}` : 'Pas de combinaison à toi', LIM.n > 2 && p.board ? `planche ${p.board === 'long' ? 'longue' : 'courte'}` : ''].filter(Boolean).join(', ');
  el('me-box').innerHTML = `<h1>${esc(p.name)}</h1><section class="mine"><h2>Ton barème</h2><p>Hauteur de la houle au large, en mètres.</p>${scale(LIM)}</section>
    <section class="mine"><h2>Tes réponses</h2>${row('prenom', 'Prénom', p.name)}${row('niveau', 'Ce que tu fais', DOES[p.does - 1][0])}${row('taille', 'À l\'aise', SIZES[p.size - 1])}${row('equipement', 'Équipement', kit)}<p class="note">Ton profil reste dans ce téléphone. Personne d'autre ne le voit.</p></section>`;
}

function bindProfil() {
  hello();
  onShow.moi = drawStep; onShow.profil = drawProfil;
  el('moi').onsubmit = e => { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); nextStep(); };
  el('moi-h').addEventListener('input', e => {
    const t = e.target, v = t.value;
    if (t.id === 'me') answers.name = v.trim();
    else if (t.name === 'does' || t.name === 'size') answers[t.name] = +v;
    else if (t.name) answers[t.name] = v || null;
    const s = SCREENS[param](answers); el('moi-ok').disabled = !!s.ok && !s.ok();
  });
  el('moi-h').onclick = e => {
    const b = e.target.closest('[data-first]'); if (!b) return;
    const other = b.dataset.first === 'other';
    if (other) { hidePornichet(); drawBanners(); }
    finish(() => { if (other) setTimeout(startAdding, 60); });
  };
  el('me-box').onclick = e => { const b = e.target.closest('[data-step]'); if (b) goTo(`moi/${b.dataset.step}`); };
}
