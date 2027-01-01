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
  openBox();
}

/* ---------- Mes sessions ---------- */
/* Liste vide : le surfeur rentre, la vague du barème derrière lui. Silhouette détourée de la photo d'accueil (accueil.webp), cheveux ajoutés */
const BACK_HOME = `<div class="empty"><svg viewBox="0 0 340 212" aria-hidden="true"><path fill="#e6e9e8" d="M73 206C95 206 103 204 112 202C139 196 148 155 162 117C178 72 218 46 257 49C287 52 306 75 311 103C294 91 275 88 257 94C232 103 219 133 223 161C229 191 260 201 301 201C327 201 336 206 340 206Z"/>
  <g transform="translate(38 20) scale(.283)"><path fill="#c3c9c9" d="M32 97C110 100 200 130 278 187L345 235C390 290 415 350 404 395C398 425 380 437 345 432C290 415 150 300 100 235C65 190 40 140 32 97ZM362 304L414 326C415 331 412 333 408 332L372 322ZM356 368L418 408C418 412 414 413 410 412L360 394Z"/>
  <path fill="#626c70" d="M249 659C248 659 244 658 241 658C238 658 234 657 231 657C228 657 222 657 206 656C184 656 184 656 182 654C180 651 182 649 186 649C193 649 205 644 213 639C215 637 219 635 221 634C228 630 228 630 236 620C241 613 245 602 248 587C248 585 249 582 249 581C250 577 250 571 250 556C251 540 251 534 252 530C254 521 254 500 252 491C252 488 252 486 252 486C252 485 251 483 251 480C250 475 250 471 252 466C252 462 253 458 253 454C253 453 253 450 254 449C254 446 254 444 253 442C251 437 252 435 255 430C258 424 259 422 261 414C261 412 262 410 262 408C265 400 265 398 263 393C260 388 260 386 262 380C263 376 263 375 264 370C264 362 264 360 266 355C268 352 268 352 268 326C269 296 269 297 268 296C266 292 258 292 249 297C248 298 245 299 243 300C239 301 239 302 236 304C232 306 230 307 226 308C219 308 219 309 208 318C198 327 196 328 186 330C179 331 176 330 171 326C166 320 166 319 169 316C171 314 172 312 172 310C172 308 174 301 175 299C176 296 177 295 184 293C194 289 194 290 203 290C208 290 212 290 212 289C214 289 228 282 231 281C233 280 235 278 237 278C240 276 241 275 245 272C246 271 250 269 253 267C261 262 262 261 267 256C272 252 271 252 274 244C276 239 276 238 276 233C276 230 277 227 277 225C278 219 278 197 276 191C275 188 275 187 278 179C281 168 284 162 289 153C292 146 293 146 299 143C307 140 307 139 307 132C306 126 305 125 300 123C294 122 294 121 294 113C295 108 295 107 296 105C298 102 298 102 295 93C295 93 294 91 294 90C291 87 292 85 295 81C300 76 301 75 301 70C302 69 302 67 303 64C304 62 305 61 305 58C306 53 307 51 311 44C313 41 317 40 324 39C327 39 330 38 332 38C335 38 336 38 341 39C346 39 347 39 351 42C352 42 353 43 355 43C362 44 362 44 366 50C372 57 373 60 373 69C373 81 372 85 368 93C366 98 366 99 357 108C350 117 351 128 359 134C360 136 362 137 363 139C364 141 366 144 368 145C374 152 377 160 381 176C382 180 382 190 381 195C380 201 379 207 378 210C376 215 375 221 375 227C375 232 375 233 374 236C373 239 373 240 372 248C372 251 371 254 371 256C370 257 370 261 370 264C370 269 370 270 368 273C368 275 367 278 366 281C366 283 365 287 364 289C363 294 363 303 365 306C367 311 367 311 367 316C367 320 367 320 366 324C365 328 365 328 365 332C366 343 364 355 362 363C361 366 361 368 362 371C363 374 362 375 359 378C356 382 350 395 348 403C348 405 347 408 347 409C346 412 346 413 347 415C348 418 348 419 347 422C347 424 346 427 346 430C345 433 345 437 344 438C344 441 344 444 344 448C344 452 344 454 343 456C342 460 342 460 344 464C344 466 345 469 346 471C347 479 352 488 358 496C364 502 369 510 371 515C372 518 373 519 375 521C378 524 379 526 380 530C380 534 381 535 382 538C384 539 384 541 385 543C385 544 386 546 386 548C387 549 388 553 388 555C388 558 389 560 389 561C389 562 389 564 390 565C390 567 390 569 391 570C391 571 392 573 392 574C393 578 394 580 398 584C402 589 403 590 406 595C407 597 409 600 411 602C422 616 424 623 421 630C420 634 414 637 408 638C404 638 395 641 392 643C391 644 389 645 387 646C384 647 382 649 381 650C377 654 374 654 366 653C364 652 361 652 354 652C344 652 342 652 341 651C339 649 340 648 344 646C363 638 365 637 370 629C378 616 378 613 374 604C373 602 372 600 372 598C371 594 370 592 365 583C356 564 355 562 346 552C343 550 341 547 336 540C334 538 326 524 324 520C323 519 321 516 320 513C318 511 316 507 315 505C314 504 312 501 311 499C310 498 308 494 307 492C302 482 301 482 297 489C295 495 294 496 296 502C297 506 297 520 296 529C295 532 294 536 294 538C293 543 292 549 290 553C289 556 287 560 286 563C284 566 283 570 282 572C281 574 280 578 277 586C277 587 275 591 274 594C270 604 267 617 267 622C267 624 267 627 266 629C266 633 266 634 266 637C268 649 268 656 265 658C262 659 253 660 249 659ZM308 60C306 38 324 28 346 29C366 31 379 46 380 70C381 92 390 106 408 116C402 121 395 122 389 120C393 129 401 136 411 139C403 146 393 146 385 142C386 149 383 156 378 161C364 159 353 150 345 136C342 118 338 98 328 80Z"/></g></svg>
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
