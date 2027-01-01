/* Reçoit les avis envoyés depuis Nalugo et les range dans ce Google Sheet.
   À coller dans Extensions > Apps Script, depuis le fichier. Lancer « installer » une fois, puis déployer.
   Aucune donnée secrète ici : le lien du fichier et les avis restent dans le compte Google. */

const POINTS = { verdict: 'Le verdict', previsions: 'Les prévisions', spots: 'La recherche de spots', bug: 'Un bug', autre: 'Autre chose', rien: 'Rien, tout va bien' };
const JOURS = 365;      // durée de conservation promise dans l'appli
const MAX = 5000;       // au-delà, on refuse : l'adresse du script est publique, quelqu'un pourrait envoyer de faux avis en masse

/* Crée les onglets et l'effacement automatique. Peut être relancé : les avis reçus ne bougent pas */
function installer() {
  const f = SpreadsheetApp.getActive();
  f.setSpreadsheetTimeZone('Europe/Paris');
  let a = f.getSheetByName('Avis');
  if (!a) {
    a = f.insertSheet('Avis');
    a.getRange(1, 1, 1, 5).setValues([['Date', 'Note', 'À améliorer', 'Texte', 'Version']]).setFontWeight('bold');
    a.setFrozenRows(1);
    a.setColumnWidth(3, 180).setColumnWidth(4, 480);
    a.getRange('A2:A').setNumberFormat('dd/MM/yyyy');
    a.getRange('D2:D').setWrap(true);
  }
  tableau(f);
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'effacer').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('effacer').timeBased().everyDays(1).atHour(4).create();
}

/* L'onglet de lecture : note moyenne, répartition, points à améliorer, et les avis du point choisi */
function tableau(f) {
  const old = f.getSheetByName('Tableau');
  const t = f.insertSheet(old ? 'Tableau neuf' : 'Tableau', 0);
  if (old) { f.deleteSheet(old); t.setName('Tableau'); }
  const points = Object.values(POINTS), gras = r => t.getRange(r).setFontWeight('bold');
  // Le point-virgule sépare les arguments dans toutes les langues de Google Sheets
  t.getRange('A1').setValue('Les avis sur Nalugo').setFontSize(18); gras('A1');
  t.getRange('A3:B3').setValues([['Note moyenne sur 5', 'Nombre d\'avis']]);
  t.getRange('A4').setFormula('=IFERROR(AVERAGE(Avis!B2:B);"-")').setNumberFormat('0.0');
  t.getRange('B4').setFormula('=COUNT(Avis!B2:B)');
  t.getRange('A4:B4').setFontSize(24).setHorizontalAlignment('left'); gras('A4:B4');
  t.getRange('A6:B6').setValues([['Note', 'Avis']]); gras('A6:B6');
  [5, 4, 3, 2, 1].forEach((n, i) => { t.getRange(7 + i, 1).setValue(n).setHorizontalAlignment('left'); t.getRange(7 + i, 2).setFormula(`=COUNTIF(Avis!B2:B;A${7 + i})`); });
  t.getRange('A13:B13').setValues([['À améliorer en premier', 'Avis']]); gras('A13:B13');
  points.forEach((p, i) => { t.getRange(14 + i, 1).setValue(p); t.getRange(14 + i, 2).setFormula(`=COUNTIF(Avis!C2:C;A${14 + i})`); });
  t.getRange('A22').setValue('Lire les avis sur :'); gras('A22');
  t.getRange('B22').setValue('Tous').setBackground('#fdf2cd').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Tous', ...points], true).build());
  t.getRange('A23:D23').setValues([['Date', 'Note', 'À améliorer', 'Texte']]); gras('A23:D23');
  t.getRange('A24').setFormula('=IFERROR(SORT(FILTER(Avis!A2:D;Avis!B2:B>0;(Avis!C2:C=B22)+(B22="Tous"));1;FALSE);"Aucun avis")');
  t.getRange('A24:A').setNumberFormat('dd/MM/yyyy').setHorizontalAlignment('left');
  t.getRange('B24:B').setHorizontalAlignment('left');
  t.getRange('D24:D').setWrap(true);
  t.setColumnWidth(1, 200).setColumnWidth(2, 180).setColumnWidth(3, 180).setColumnWidth(4, 480);
  t.setHiddenGridlines(true);
  const barres = (plage, titre, ligne) => t.insertChart(t.newChart().asBarChart().addRange(t.getRange(plage)).setTitle(titre).setColors(['#0e4358'])
    .setLegendPosition(Charts.Position.NONE).setOption('width', 480).setOption('height', 190).setPosition(ligne, 4, 0, 0).build());
  barres('A7:B11', 'Satisfaction', 1); barres('A14:B19', 'À améliorer en premier', 11);
}

/* Un avis arrive. On répond { ok: true } seulement quand il est écrit : l'appli s'en sert pour dire « c'est envoyé » */
function doPost(e) {
  const dire = ok => ContentService.createTextOutput(JSON.stringify({ ok })).setMimeType(ContentService.MimeType.JSON);
  const verrou = LockService.getScriptLock();
  try {
    const a = lire(e.postData.contents);
    if (!a) return dire(false);
    verrou.waitLock(10000);
    /* Le même avis renvoyé après une coupure de réseau ne compte qu'une fois. Ce numéro n'est pas gardé dans le fichier */
    const vus = CacheService.getScriptCache();
    if (vus.get(a.id)) return dire(true);
    const s = SpreadsheetApp.getActive().getSheetByName('Avis'), l = s.getLastRow() + 1;
    if (l > MAX) return dire(false);
    if (l > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), 100);
    const jour = new Date(); jour.setHours(0, 0, 0, 0);   // le jour suffit, l'heure rendrait l'avis moins anonyme
    // Texte d'abord, en texte pur : un avis qui commence par « = » ne doit pas devenir une formule
    const pur = x => SpreadsheetApp.newRichTextValue().setText(x).build();
    s.getRange(l, 4, 1, 2).setRichTextValues([[pur(a.texte), pur(a.version)]]);
    s.getRange(l, 1, 1, 3).setValues([[jour, a.note, POINTS[a.point]]]);
    SpreadsheetApp.flush();
    vus.put(a.id, '1', 21600);
    return dire(true);
  } catch (_) {
    return dire(false);
  } finally {
    verrou.releaseLock();
  }
}

/* N'accepte que ce que la fiche peut envoyer. Renvoie null sinon */
function lire(brut) {
  if (typeof brut !== 'string' || brut.length > 8000) return null;
  const a = JSON.parse(brut);
  if (!a || !/^[\w-]{8,40}$/.test(a.id) || ![1, 2, 3, 4, 5].includes(a.note) || !Object.keys(POINTS).includes(a.point)) return null;
  if (typeof a.texte !== 'string' || a.texte.length > 1000 || !/^[\w.-]{0,20}$/.test(a.version)) return null;
  const texte = a.texte.trim();
  return a.point === 'autre' && !texte ? null : { id: a.id, note: a.note, point: a.point, texte, version: a.version };
}

/* Chaque nuit : efface les avis de plus d'un an. Ils sont rangés par date, les plus vieux en haut */
function effacer() {
  const verrou = LockService.getScriptLock();
  verrou.waitLock(30000);
  try {
    const s = SpreadsheetApp.getActive().getSheetByName('Avis'), n = s.getLastRow() - 1;
    if (n < 1) return;
    const limite = Date.now() - JOURS * 864e5;
    const vieux = s.getRange(2, 1, n, 1).getValues().filter(([d]) => d instanceof Date && d.getTime() < limite).length;
    if (vieux) { s.insertRowsAfter(s.getMaxRows(), vieux); s.deleteRows(2, vieux); }
  } finally {
    verrou.releaseLock();
  }
}
