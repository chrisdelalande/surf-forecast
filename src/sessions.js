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
/* Un toucher suffit et l'étape suivante arrive. La flèche revient en arrière, la croix ferme. i sur of : la barre de progression */
function askStep({ i, of, at, title, list, now, back, grid }, then) {
  const box = clearSheet();
  box.classList.add('quiz', 'steps');
  el('sheet-b').hidden = !back; el('sheet-b').onclick = back || null;
  el('sheet-n').innerHTML = Array.from({ length: of }, (_, k) => `<i${k < i ? ' class="on"' : ''}></i>`).join('');
  el('sheet-t').innerHTML = `<small>Étape ${i} sur ${of}${at ? `, ${esc(at)}` : ''}</small>${fx(esc(title))}`;
  el('sheet-p').innerHTML = `<div class="pickone${grid ? ' grid' : ''}">${list.map((t, k) => `<button type="button" data-i="${k}" aria-pressed="${now === k}">${esc(t)}</button>`).join('')}</div>`;
  let done = false;
  el('sheet-p').firstElementChild.onclick = e => {
    const b = e.target.closest('button'); if (!b || done) return;
    done = true;
    b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    setTimeout(() => { if (box.open && b.isConnected) then(+b.dataset.i); }, 180);   // le temps de voir son choix, sauf si la feuille a été fermée
  };
  if (!box.open) box.showModal();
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
  askStep({ i: lead, of: 3 + lead, at: s.name, title: 'C\'était quel jour ?', grid: true, back: lead > 1 && askSpot,
    list: l.map(o => o.iso === now ? 'Auj.' : o.iso === addDays(now, -1) ? 'Hier' : `${DAYS3[o.date.getUTCDay()]} ${o.date.getUTCDate()}`) }, k => askHour(s, l[k], lead));
}
/* lead : le nombre d'étapes déjà passées. n : la note en cours, quand on revient en arrière */
function askHour(s, o, lead, n) {
  askStep({ i: 1 + lead, of: 3 + lead, at: whenWord(o.iso), title: 'Tu as surfé à quelle heure ?', grid: true, back: lead && (() => askDay(s)),
    list: o.done.map(x => `${x.h}h`), now: n ? o.done.findIndex(x => x.h === n.h) : -1 }, k => {
    const x = o.done[k], h = x.h, hr = o.hr;
    const note = { spot: s.id, name: s.name, img: s.img, iso: o.iso, h, v: { c: x.c, r: x.r }, sea: { sh: hr.sh[h], sp: hr.sp[h], sd: hr.sd[h], w: hr.w[h], wd: hr.wd[h], g: hr.g[h] }, level: LIM.n };
    const old = NOTES.find(y => sameHour(y, note)) || n || {};   // heure déjà notée : on repart de son avis
    askLike({ ...note, like: old.like, size: old.size }, 1 + lead, y => askHour(s, o, lead, y));
  });
}
/* before : le nombre d'étapes déjà passées, 0 quand on corrige une note */
function askLike(n, before, back) {
  const at = `${whenWord(n.iso)} à ${n.h}h`;
  askStep({ i: before + 1, of: before + 2, at, title: 'C\'était comment ?', list: [...LIKE].reverse(), now: 2 - n.like, back: back && (() => back(n)) }, k => askSize({ ...n, like: 2 - k }, before, back));
}
function askSize(n, before, back) {
  askStep({ i: before + 2, of: before + 2, at: `${whenWord(n.iso)} à ${n.h}h`, title: 'Et les vagues, pour toi ?', list: SIZE, now: n.size, back: () => askLike(n, before, back) }, k => {
    const note = { ...n, size: k }, saved = saveNotes([...NOTES.filter(x => !sameHour(x, note)), note]);
    refreshNotes(); noted(note, saved);
  });
}
function noted(n, saved) {
  if (!saved) { sheet('Session non enregistrée', ['Ton téléphone refuse de l\'enregistrer, par exemple en navigation privée. Elle disparaîtra à la fermeture.']); return; }
  const box = clearSheet();
  box.classList.add('quiz');
  el('sheet-t').textContent = 'C\'est noté';
  el('sheet-p').innerHTML = `<p>${esc(noteTitle(n))}</p><p class="tight">${noteText(n)}</p><button class="cta" type="button">Voir mes sessions</button>`;
  el('sheet-p').querySelector('.cta').onclick = () => { box.close(); if (view !== 'sessions') goTo('sessions'); };
  if (!box.open) box.showModal();
}

/* ---------- Mes sessions ---------- */
function drawNotes() {
  const l = newestFirst(NOTES), k = l.filter(n => n.like === 2).length, s = x => x > 1 ? 's' : '';
  el('ses-p').textContent = l.length ? `${l.length} session${s(l.length)} notée${s(l.length)}${k ? `, dont ${k} gros kiff${s(k)}` : ''}.` : 'Raconte ta dernière, tant qu\'elle est fraîche.';
  el('ses-l').innerHTML = l.map(n => `<button class="row" type="button" data-n="${NOTES.indexOf(n)}"><img src="img/${esc(n.img)}.webp" alt=""><span><b>${esc(noteTitle(n))}</b><small>${LIKE[n.like]}</small></span>${CHEV}</button>`).join('');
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
