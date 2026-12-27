/* ═══════════════════════════════════════════════════════════════
   RÉPONSES DE VICTORIA & RAPHAËL → GOOGLE SHEET
   1. Crée un nouveau Google Sheet, rien que pour ce mariage.
   2. Menu Extensions > Apps Script : efface tout et colle ce fichier.
   3. Déployer > Nouveau déploiement > Application Web
        Exécuter en tant que : Moi
        Qui a accès : Tout le monde
   4. Copie l'adresse qui finit par /exec
      et colle-la dans js/config.js, dans SCRIPT_URL.
   ═══════════════════════════════════════════════════════════════ */
const COLONNES = ['Date', 'Prénom', 'Nom', 'Mairie', 'Henné', 'Houppa & Soirée', 'Message'];

function doPost(e) {
  const verrou = LockService.getScriptLock();
  try {
    verrou.waitLock(20000);
    const d = JSON.parse(e.postData.contents);
    if (!d.nom || !d.prenom) throw new Error('nom manquant');
    const f = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (f.getLastRow() === 0) { f.appendRow(COLONNES); f.setFrozenRows(1); f.getRange(1, 1, 1, COLONNES.length).setFontWeight('bold'); }
    const texte = v => { v = String(v || '').slice(0, 2000); return /^[=+\-@]/.test(v) ? "'" + v : v; };
    const nb = v => Math.max(0, Math.min(20, Number(v) || 0));     // 0 = ne vient pas
    f.appendRow([new Date(), texte(d.prenom), texte(d.nom), nb(d.mairie), nb(d.henne), nb(d.houppa), texte(d.message)]);
    return sortie({ status: 'ok' });
  } catch (err) {
    return sortie({ status: 'erreur', detail: String(err) });
  } finally { verrou.releaseLock(); }
}
function doGet() { return sortie({ status: 'ok' }); }
function sortie(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
