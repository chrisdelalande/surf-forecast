/* Les sessions notées : le spot, l'heure, si c'était bien, et si les vagues étaient à la taille du surfeur. Elles restent dans le téléphone, comme le profil.
   like : 0 décevante, 1 ça allait, 2 gros kiff. size : 0 trop petites, 1 à sa taille, 2 trop costaudes. Deux questions, car on peut aimer une session trop costaude.
   v : le verdict de l'appli pour cette heure. sea et level : la mer et le palier du moment, pour recaler un jour le barème sans dépendre des règles d'aujourd'hui. */
const NOTES_KEY = 'surf-sessions';
const LIKE = ['Décevante', 'Ça allait', 'Gros kiff'], SIZE = ['Trop petites', 'À ma taille', 'Trop costaudes'], SIZE_YOU = ['vagues trop petites', 'vagues à ta taille', 'vagues trop costaudes'];
const okNote = n => n && [n.spot, n.name, n.img].every(x => typeof x === 'string') && /^\d{4}-\d\d-\d\d$/.test(n.iso) && Number.isInteger(n.h) && [n.like, n.size].every(x => [0, 1, 2].includes(x)) && n.v && Object.hasOwn(LABEL, n.v.c);
function readNotes() { try { const l = JSON.parse(localStorage.getItem(NOTES_KEY) || '[]'); return Array.isArray(l) ? l.filter(okNote) : []; } catch (_) { return []; } }
let NOTES = readNotes();
function saveNotes(l) { NOTES = l; try { localStorage.setItem(NOTES_KEY, JSON.stringify(l)); return true; } catch (_) { return false; } }
const sameHour = (a, b) => a.spot === b.spot && a.iso === b.iso && a.h === b.h;
const newestFirst = l => [...l].sort((a, b) => b.iso.localeCompare(a.iso) || b.h - a.h);

/* « hier », « lundi 28 », « le 12 décembre » : compté depuis aujourd'hui, même si les prévisions affichées sont plus anciennes */
function whenWord(iso) {
  const now = parisNow().slice(0, 10), d = new Date(iso + 'T12:00:00Z');
  if (iso === now) return 'aujourd\'hui';
  if (iso === addDays(now, -1)) return 'hier';
  if (iso > addDays(now, -7)) return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()}`;
  return `le ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${iso.slice(0, 4) === now.slice(0, 4) ? '' : ` ${iso.slice(0, 4)}`}`;
}
const noteTitle = n => `${n.name}, ${whenWord(n.iso)} à ${n.h}h`;
const noteText = n => `${LIKE[n.like]}, ${SIZE_YOU[n.size]}`;

/* ---------- Le bouton flottant ---------- */
/* L'action principale de l'écran. Accueil : ajouter un spot. Mes sessions : en noter une, en demandant d'abord où et quand.
   Page d'un spot : il suit le jour choisi et disparaît sur un jour à venir */
const canNote = o => !!(o && o.done && o.done.length);
function drawDid() {
  const b = el('did'), o = view === 'spot' && SPOT.id === param && SPOT.data && days.find(d => d.iso === sel);
  const [label, run] = view === 'home' ? ['Ajouter un spot', startAdding]
    : view === 'sessions' && SPOTS.length ? ['Noter une session', askSpot]
    : canNote(o) ? [`J'ai surfé ${whenWord(o.iso)}`, () => askHour(SPOT, o, 0)] : [];
  b.hidden = !label;
  if (label) { b.lastElementChild.textContent = label; b.onclick = run; }
}

/* ---------- Les étapes ---------- */
/* Un toucher suffit et l'étape suivante arrive. La flèche revient en arrière, la croix ferme. i sur of : les tirets du haut, et un texte caché pour les lecteurs d'écran */
function askStep({ i, of, title, list, now, back, grid }, then) {
  const box = clearSheet();
  box.classList.add('quiz', 'steps');
  el('sheet-b').hidden = !back; el('sheet-b').onclick = back || null;
  el('sheet-n').innerHTML = Array.from({ length: of }, (_, k) => `<i${k < i ? ' class="on"' : ''}></i>`).join('');
  el('sheet-t').innerHTML = `<small>Étape ${i} sur ${of}, </small>${fx(esc(title))}`;
  el('sheet-p').innerHTML = `<div class="pickone${grid ? ' grid' : ''}">${list.map((t, k) => `<button type="button" data-i="${k}" aria-pressed="${now === k}">${esc(t)}</button>`).join('')}</div>`;
  let done = false;
  el('sheet-p').firstElementChild.onclick = e => {
    const b = e.target.closest('button'); if (!b || done) return;
    done = true;
    b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    setTimeout(() => { if (box.open && b.isConnected) then(+b.dataset.i); }, 180);   // le temps de voir son choix, sauf si la feuille a été fermée
  };
  openBox();
}
function askSpot() {
  if (SPOTS.length === 1) { askDay(SPOTS[0]); return; }
  const list = [...SPOTS];
  askStep({ i: 1, of: 5, title: 'Tu as surfé où ?', list: list.map(s => s.name) }, k => askDay(list[k]));
}
function askDay(s) {
  if (!s.data) { sheet('Pas de données', [`La houle et le vent de ${s.name} n'ont pas pu être chargés. Réessaie avec du réseau.`]); return; }
  useSpot(s);
  const l = [...pastDays(), ...days].filter(canNote).reverse(), lead = SPOTS.length > 1 ? 2 : 1, now = parisNow().slice(0, 10);
  if (!l.length) { sheet('Pas de données', ['Les jours passés ne sont pas encore chargés. Réessaie avec du réseau.']); return; }
  askStep({ i: lead, of: 3 + lead, title: 'C\'était quel jour ?', grid: true, back: lead > 1 && askSpot,
    list: l.map(o => o.iso === now ? 'Auj.' : o.iso === addDays(now, -1) ? 'Hier' : `${DAYS3[o.date.getUTCDay()]} ${o.date.getUTCDate()}`) }, k => askHour(s, l[k], lead));
}
/* lead : le nombre d'étapes déjà passées. n : la note en cours, quand on revient en arrière */
function askHour(s, o, lead, n) {
  const w = whenWord(o.iso), past = o.iso !== parisNow().slice(0, 10);   // un jour passé se dit dans la question, pour ne pas noter le mauvais
  askStep({ i: 1 + lead, of: 3 + lead, title: past ? `${w[0].toUpperCase()}${w.slice(1)}, tu as surfé à quelle heure ?` : 'Tu as surfé à quelle heure ?', grid: true, back: lead && (() => askDay(s)),
    list: o.done.map(x => `${x.h}h`), now: n ? o.done.findIndex(x => x.h === n.h) : -1 }, k => {
    const x = o.done[k], h = x.h, hr = o.hr;
    const note = { spot: s.id, name: s.name, img: s.img, iso: o.iso, h, v: { c: x.c, r: x.r }, sea: { sh: hr.sh[h], sp: hr.sp[h], sd: hr.sd[h], w: hr.w[h], wd: hr.wd[h], g: hr.g[h] }, level: LIM.n };
    const old = NOTES.find(y => sameHour(y, note)) || n || {};   // heure déjà notée : on repart de son avis
    askLike({ ...note, like: old.like, size: old.size }, 1 + lead, y => askHour(s, o, lead, y));
  });
}
/* before : le nombre d'étapes déjà passées, 0 quand on corrige une note */
function askLike(n, before, back) {
  askStep({ i: before + 1, of: before + 2, title: 'C\'était comment ?', list: [...LIKE].reverse(), now: 2 - n.like, back: back && (() => back(n)) }, k => askSize({ ...n, like: 2 - k }, before, back));
}
function askSize(n, before, back) {
  askStep({ i: before + 2, of: before + 2, title: 'Et les vagues, pour toi ?', list: SIZE, now: n.size, back: () => askLike(n, before, back) }, k => {
    const note = { ...n, size: k }, saved = saveNotes([...NOTES.filter(x => !sameHour(x, note)), note]);
    refreshNotes(); noted(note, saved);
  });
}
function noted(n, saved) {
  if (!saved) { sheet('Session non enregistrée', ['Ton téléphone refuse de l\'enregistrer, par exemple en navigation privée. Elle disparaîtra à la fermeture.']); return; }
  const box = clearSheet();
  box.classList.add('quiz', 'mid');
  el('sheet-t').textContent = 'C\'est noté';
  el('sheet-p').innerHTML = `<p>${esc(noteTitle(n))}</p><p class="tight">${noteText(n)}</p><button class="cta" type="button">Voir mes sessions</button>`;
  el('sheet-p').querySelector('.cta').onclick = () => { box.close(); if (view !== 'sessions') goTo('sessions'); };
  openBox();
}

/* ---------- Mes sessions ---------- */
/* Liste vide : deux planches plantées dans le sable, au trait. .d = les détails, en plus fin. Les traits s'arrêtent avant ce qui passe devant */
const BACK_HOME = `<div class="empty"><svg viewBox="3 8 300 192" aria-hidden="true"><path d="M22 128H93.5"/><path d="M210 128C224 128 229 113 241 109C251 106 259 111 260 119.500C254 115 246 117.5 246.5 123C247 127 252 128 260 128H284"/>
<path d="M166.4 65.5A26 26 0 1 1 176.4 103.2"/>
<g transform="translate(121 176) rotate(-5)"><path d="M-13 8C-16.5 -24 -18 -56 -18 -86C-18 -128 -12 -160 0 -160C12 -160 18 -128 18 -86C18.0 -77.5 17.9 -68.9 17.6 -60.2"/>
<path class="d" d="M0 -155V-121M0 -108V8M-16.8 -113C-6 -117.5 6 -117.5 16.8 -113M-17.3 -107C-6 -111.5 6 -111.5 17.3 -107"/></g>
<g transform="translate(144 178) rotate(10)"><path fill="#fff" d="M-12.5 8C-17.5 -16 -19 -40 -17.5 -62C-15.5 -86 -8 -102 -1 -111C-.4 -111.8 .4 -111.8 1 -111C8 -102 15.5 -86 17.5 -62C19 -40 17.5 -16 12.5 8"/><path d="M-12.5 8C-17.5 -16 -19 -40 -17.5 -62C-15.5 -86 -8 -102 -1 -111C-.4 -111.8 .4 -111.8 1 -111C8 -102 15.5 -86 17.5 -62C19 -40 17.5 -16 12.5 8"/>
<path class="d" d="M0 -105V-79M0 -68V8M13.4 -66C14.8 -48 14.2 -32 12 -14"/><circle class="d" cx="0" cy="-73.5" r="3"/></g>
<path fill="#fff" d="M58 181C78 181 90 177 106 175.500C120 174.2 132 174.5 146 176.500C158 178 172 177 186 179C200 181 216 181.5 240 181.5V198H58Z"/><path d="M58 181C78 181 90 177 106 175.500C120 174.2 132 174.5 146 176.500C158 178 172 177 186 179C200 181 216 181.5 240 181.5"/>
<path class="d" d="M156 182C168 183.5 184 187 184 192C184 196 176.5 196 176.5 191.5C176.5 187 186 186 194 187C202 188 206 190 213 189.5M84 187H90M97 191H99.500M116 186.500H118.5"/><ellipse class="d" cx="217" cy="189" rx="3.8" ry="2.2" transform="rotate(-8 217 189)"/></svg>
  <h2>Alors, c'était comment ?</h2><p>Raconte ta dernière session, tant qu'elle est fraîche.</p></div>`;
function drawNotes() {
  const l = newestFirst(NOTES), k = l.filter(n => n.like === 2).length, s = x => x > 1 ? 's' : '';
  el('ses-p').textContent = l.length ? `${l.length} session${s(l.length)} notée${s(l.length)}${k ? `, dont ${k} gros kiff${s(k)}` : ''}.` : '';
  el('ses-l').innerHTML = !l.length ? BACK_HOME : l.map(n => `<button class="row" type="button" data-n="${NOTES.indexOf(n)}"><img src="img/${esc(n.img)}.webp" alt=""><span><b>${esc(noteTitle(n))}</b><small>${LIKE[n.like]}</small></span>${CHEV}</button>`).join('');
}
function openNote(n) {
  sheet(noteTitle(n), []);
  el('sheet-p').innerHTML = `<div class="facts"><div>Toi<b>${noteText(n)}</b></div><div>L'appli<b style="${color(n.v.c)}"><i class="dot"></i>${LABEL[n.v.c]}</b></div></div><div class="two"><button class="cta soft" type="button">Supprimer</button><button class="cta" type="button">Changer mon avis</button></div>`;
  const [del, edit] = el('sheet-p').querySelectorAll('.cta');
  edit.onclick = () => askLike(n, 0);
  del.onclick = () => sheet('Supprimer cette session ?', ['Ta note disparaît, elle ne se récupère pas.'], { label: 'Supprimer', run: () => { saveNotes(NOTES.filter(x => !sameHour(x, n))); refreshNotes(); } });
}
/* Redessine la liste, ou la coche du jour, sans bouger la bande des jours */
function refreshNotes() {
  if (view === 'sessions') { drawNotes(); return; }
  if (view !== 'spot') return;
  const x = el('days').scrollLeft;
  drawDays(); pressDay(); el('days').scrollLeft = x;
}
function bindNotes() {
  onShow.sessions = drawNotes;
  el('ses-l').onclick = e => { const b = e.target.closest('[data-n]'); if (b) openNote(NOTES[+b.dataset.n]); };
}
