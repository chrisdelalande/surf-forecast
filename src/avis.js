/* Donner son avis : une note, un point à améliorer, quelques mots. L'avis part vers le Google Sheet de Nalugo, rangé par retours/avis.gs.
   AVIS_URL : l'adresse du script une fois déployé. Elle est publique, comme tout ce fichier : elle permet d'envoyer un avis, pas de lire les autres.
   CONTACT : l'adresse mail pour faire effacer un avis. Tant que l'une des deux est vide, « Donner mon avis » n'apparaît pas. */
const AVIS_URL = 'https://script.google.com/macros/s/AKfycbxifjD4CUo3ymVjRfvpOakKwjFelJf3no4Kx3bxNA530gJHeY8PpxZctbK2psN41hcdaA/exec', CONTACT = 'contact@nalugo.fr';
const canAvis = () => !!(AVIS_URL && CONTACT);
const TOPICS = [['verdict', 'Le verdict, pas assez juste'], ['previsions', 'Les prévisions, dures à lire'], ['spots', 'La recherche de spots'], ['bug', 'Un bug'], ['autre', 'Autre chose'], ['rien', 'Rien, tout va bien']];
let avis = {};   // gardé si on ferme la feuille en cours de route, ou si l'envoi échoue

/* Une bouteille à la mer : même trait que les écrans vides. .d = les détails, en plus fin. L'eau cache le bas de la bouteille */
const BOTTLE = `<svg viewBox="3 30 300 160" aria-hidden="true"><path d="M24 112H120M190 112H284M214 112A23 23 0 0 1 260 112"/>
<g transform="translate(150 120) rotate(24)"><path d="M-20 52V-10C-20 -25 -8 -27 -8 -39V-51M8 -51V-39C8 -27 20 -25 20 -10V52"/><path d="M-8 -51H8C10.500 -51 10.500 -57 8 -57H-8C-10.500 -57 -10.500 -51 -8 -51Z"/><path class="d" d="M-5.500 -57L-6.300 -67C-6.300 -69 6.300 -69 6.300 -67L5.500 -57"/>
<path class="d" d="M-9 48V-9C-9 -13 9 -13 9 -9V48M-9 -9C-9 -5 9 -5 9 -9M-4 -9.200C-3 -10.800 3 -10.800 3.500 -9.200M-9 13C-4 15.500 4 15.500 9 13M-9 17C-4 19.500 4 19.500 9 17M15 -7V9"/></g>
<path fill="var(--sand)" d="M62 149C84 149 92 141 110 141C130 141 138 149 158 149C178 149 186 141 204 141C220 141 228 149 246 149V188H62Z"/>
<path d="M62 149C84 149 92 141 110 141C130 141 138 149 158 149C178 149 186 141 204 141C220 141 228 149 246 149"/>
<path class="d" d="M96 161C106 161 110 157 119 157C129 157 133 161 143 161M172 164C181 164 185 160 193 160C202 160 206 164 214 164M132 174C140 174 143 171 150 171C157 171 160 174 167 174M40 131H52M256 133H270"/>
<path class="d" d="M70 66C73 62.500 76 63 77.500 66C79 63 82 62.500 85 65.500M92 77C94 74.500 96.500 75 97.500 77C98.500 75 101 74.500 103 76.500"/></svg>`;

function askNote() {
  askStep({ i: 1, of: 3, title: 'Nalugo, ça te plaît ?', grid: true, list: ['1', '2', '3', '4', '5'], now: avis.note ? avis.note - 1 : -1 }, k => { avis.note = k + 1; askTopic(); });
  el('sheet-p').firstElementChild.classList.add('five');
  el('sheet-p').insertAdjacentHTML('beforeend', '<div class="ends"><span>Pas du tout</span><span>J\'adore</span></div>');
}
function askTopic() {
  askStep({ i: 2, of: 3, title: 'On améliore quoi en premier ?', list: TOPICS.map(t => t[1]), now: TOPICS.findIndex(t => t[0] === avis.point), back: askNote }, k => { avis.point = TOPICS[k][0]; askWords(); });
}
/* « Autre chose » : le texte devient la réponse, donc obligatoire. Partout ailleurs il est facultatif */
function askWords() {
  askStep({ i: 3, of: 3, title: 'Dis-nous en plus', list: [], back: askTopic }, () => {});
  const must = avis.point === 'autre', hint = must ? 'Ce que tu voudrais améliorer' : avis.point === 'bug' ? 'Ce que tu faisais, ce qui s\'est passé (facultatif)' : 'Facultatif';
  el('sheet-p').innerHTML = `<textarea id="avis" maxlength="1000" rows="4" aria-label="Dis-nous en plus" placeholder="${hint}">${esc(avis.texte || '')}</textarea>
    <p class="msg" id="avis-msg" role="status"></p><button class="cta" type="button">Envoyer</button><p class="legal">Ton avis est anonyme et nous aide à améliorer Nalugo. Il est conservé 1${NB}an.</p>`;
  const field = el('avis'), send = el('sheet-p').querySelector('.cta'), mine = avis;
  const ready = () => { send.disabled = must && !field.value.trim(); };
  ready();
  field.oninput = () => { mine.texte = field.value; ready(); };
  send.onclick = async () => {
    send.disabled = field.readOnly = true; send.textContent = 'J\'envoie…'; say('avis-msg', '');
    el('sheet-b').hidden = true;   // pas de retour en arrière pendant l'envoi
    const ok = await sendAvis(mine);
    if (ok && avis === mine) avis = {};
    if (!send.isConnected || !el('sheet').open) return;   // feuille fermée entre-temps : on ne la rouvre pas
    if (ok) { thanks(); return; }
    send.disabled = field.readOnly = false; send.textContent = 'Réessayer'; el('sheet-b').hidden = false;
    say('avis-msg', 'Ton avis n\'est pas parti. Ton texte est gardé, réessaie avec du réseau.', true);
  };
}
/* Vrai seulement si le script répond que l'avis est écrit. id : sert à ne pas compter deux fois un avis renvoyé, il change à chaque avis.
   text/plain : un autre format obligerait le navigateur à demander d'abord la permission, ce que le script de Google ne sait pas donner */
async function sendAvis(a) {
  a.id = a.id || Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(16).padStart(2, '0')).join('');
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(AVIS_URL, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctl.signal,
      body: JSON.stringify({ id: a.id, note: a.note, point: a.point, texte: (a.texte || '').trim(), version: '1' }) });
    return r.ok && (await r.json()).ok === true;
  } catch (_) { return false; } finally { clearTimeout(t); }
}
function thanks() {
  sheet('', ['Ça aide à choisir la suite.']);
  el('sheet').classList.add('quiz', 'mid', 'sent');
  el('sheet-t').innerHTML = `${BOTTLE}Merci, c'est envoyé`;
}
/* Le clavier de l'iPhone passe par-dessus la feuille : elle remonte d'autant */
function liftSheet() {
  const v = visualViewport, up = document.activeElement && document.activeElement.id === 'avis' ? innerHeight - v.height - v.offsetTop : 0;
  el('sheet').style.marginBottom = up > 80 ? `${Math.round(up)}px` : '';
}
if (window.visualViewport) ['resize', 'scroll'].forEach(t => visualViewport.addEventListener(t, liftSheet));
/* Ce que devient un avis, dans Mon profil */
const aboutAvis = () => !canAvis() ? '' : `<h2 class="move">Quand tu donnes ton avis</h2><p class="about">Ta note, ton choix et ton texte sont rangés dans un fichier Google, lu seulement par l'équipe de Nalugo. Ils servent à améliorer l'appli et sont effacés au bout d'un an.</p><p class="about">Ni ton prénom ni ton profil ne partent avec. Évite d'écrire un nom ou un numéro dans ton texte. Pour faire effacer un avis, écris à ${esc(CONTACT)} avec la date et les premiers mots.</p>`;
