// Statistiques de l'Atelier monture 3D : script à coller dans le Google Sheet (Extensions → Apps Script).
// Chaque agent d'impression envoie une ligne par fichier créé ou impression lancée ; le script l'ajoute
// à l'onglet « Impressions ». L'onglet « Synthèse » compte par point de vente et par mois.
//
// Mise en place (une seule fois) :
//  1. Coller ce code à la place du contenu de Code.gs, enregistrer.
//  2. Choisir la fonction « installer » puis Exécuter (autoriser l'accès à la feuille).
//  3. Déployer → Nouveau déploiement → type « Application web » ; Exécuter en tant que : moi ;
//     Qui a accès : tout le monde → Déployer, puis copier l'adresse de l'application web (…/exec).

const ENTETES = ['Date', 'Mois', 'Point de vente', 'PC', 'Mode', 'Imprimante', 'Machine', 'Qualité', 'Pièces',
  'Référence', 'Job', 'Taille branches', 'Durée estimée (min)', 'PLA (g)', 'Version agent'];
const PIECES = { all: 'Face + branches', face: 'Face seule', temples: 'Branches seules' };

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return texte('refusé'); }
  if (!d || !d.date || !d.store) return texte('refusé');
  const date = new Date(d.date);
  feuille().appendRow([date, Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM'), String(d.store).slice(0, 60),
    d.pc || '', d.mode || '', d.printer || '', d.machine || '', d.quality || '', PIECES[d.parts] || d.parts || '',
    d.ref || '', d.job || '', d.size || '', d.minutes ?? '', d.grams ?? '', d.agent || '']);
  return texte('ok');
}

function texte(t) { return ContentService.createTextOutput(t); }

function feuille() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName('Impressions');
  if (!sh) {
    sh = ss.insertSheet('Impressions');
    sh.appendRow(ENTETES);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, ENTETES.length).setFontWeight('bold');
    sh.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm');
  }
  return sh;
}

// À lancer une fois : crée les onglets « Impressions » et « Synthèse ».
function installer() {
  feuille();
  const ss = SpreadsheetApp.getActive();
  let sy = ss.getSheetByName('Synthèse');
  if (!sy) sy = ss.insertSheet('Synthèse', 0);
  sy.clear();
  sy.getRange('A1').setValue('Par point de vente').setFontWeight('bold');
  sy.getRange('A2').setFormula('=QUERY(Impressions!A:O,"select C, count(A), sum(N), sum(M) where A is not null group by C order by count(A) desc label C \'Point de vente\', count(A) \'Impressions\', sum(N) \'PLA (g)\', sum(M) \'Minutes\'",1)');
  sy.getRange('G1').setValue('Par mois (nombre d\'impressions)').setFontWeight('bold');
  sy.getRange('G2').setFormula('=QUERY(Impressions!A:O,"select C, count(A) where A is not null group by C pivot B label C \'Point de vente\'",1)');
  sy.getRange('A20').setValue('Par mode').setFontWeight('bold');
  sy.getRange('A21').setFormula('=QUERY(Impressions!A:O,"select E, count(A) where A is not null group by E label E \'Mode\', count(A) \'Nombre\'",1)');
}
