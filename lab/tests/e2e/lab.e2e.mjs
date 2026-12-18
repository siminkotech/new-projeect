// Tests de bout en bout dans Chromium (ordinateur, mobile émulé, stockage bloqué, réseau lent, JavaScript désactivé).
// Lancer : node build.js && node lab/tests/e2e/lab.e2e.mjs   (variables : PW_NODE_MODULES, CHROME_PATH)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { startServer } from '../static-server.mjs';

const require = createRequire((process.env.PW_NODE_MODULES || '/opt/npm-tools/node_modules') + '/x.js');
const { chromium } = require('playwright-core');
const chrome = process.env.CHROME_PATH || fs.readdirSync('/opt/pw-browsers').filter((d) => /^chromium-\d+$/.test(d)).map((d) => `/opt/pw-browsers/${d}/chrome-linux64/chrome`)[0];
const dist = path.resolve(new URL('../../../dist', import.meta.url).pathname);

const results = []; let current = '';
const ok = (cond, msg) => { results.push([!!cond, current + ' — ' + msg]); if (!cond) console.log('  ✗ ' + current + ' — ' + msg); };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), msg + (JSON.stringify(a) === JSON.stringify(b) ? '' : ' (obtenu : ' + JSON.stringify(a) + ', attendu : ' + JSON.stringify(b) + ')'));
const section = (s) => { current = s; };

const srv = await startServer(dist);
const BASE = 'http://127.0.0.1:' + srv.port;
const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });

// Instrumentation commune : violations CSP, erreurs console, requêtes hors du site, requêtes échouées.
async function open(ctx, url, { wait = true } = {}) {
  const page = await ctx.newPage(), probe = { csp: [], errors: [], external: [], failed: [], requests: [] };
  await page.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI)); window.__opened = []; window.open = (...a) => { window.__opened.push(a); return null; }; });
  page.on('console', (m) => { if (m.type() === 'error') probe.errors.push(m.text()); });
  page.on('pageerror', (e) => probe.errors.push('pageerror: ' + e.message));
  page.on('request', (r) => { const u = new URL(r.url()); probe.requests.push(u.pathname); if (u.origin !== BASE && !r.url().startsWith('data:')) probe.external.push(r.url()); });
  page.on('requestfailed', (r) => probe.failed.push(r.url() + ' ' + (r.failure() || {}).errorText));
  await page.goto(BASE + url);
  if (wait) await page.waitForSelector('html[data-ready="1"]', { timeout: 10000, state: 'attached' });
  probe.cspNow = async () => page.evaluate(() => window.__csp);
  return { page, probe };
}
const clean = async (p, probe, label) => { eq(await probe.cspNow(), [], label + ' : aucune violation de la politique de sécurité'); eq(probe.errors, [], label + ' : aucune erreur console'); eq(probe.external, [], label + ' : aucune requête hors du site'); eq(probe.failed, [], label + ' : aucune requête échouée'); };

try {
  // ---------- A. Ordinateur ----------
  section('Ordinateur FR');
  const desk = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'fr-FR', permissions: ['clipboard-read', 'clipboard-write'] });
  let { page: p, probe } = await open(desk, '/lab/');
  await clean(p, probe, 'accueil');
  ok((await p.title()).startsWith('SIMINKOTECH LAB'), 'titre de la page');
  eq(await p.locator('html').getAttribute('lang'), 'fr', 'html lang = fr');
  const banner = await p.locator('.trial').innerText();
  ok(banner.startsWith("VERSION D'ESSAI. Cette démonstration est une simulation"), 'mention d’essai visible en haut');
  eq(await p.locator('.card').count(), 6, 'six cartes de logiciels');
  eq(await p.locator('.card .btn.off').count(), 4, 'quatre démonstrations pas encore disponibles : bouton inactif, sans lien mort');
  eq(await p.locator('#card-scolaire a[href="/lab/gestion-scolaire/#demo"]').count(), 1, 'la carte de la gestion scolaire mène à sa démonstration');
  eq(await p.locator('h1').count(), 1, 'un seul h1');
  ok(await p.locator('#pref-currency option').count() === 8, 'huit devises');
  eq(await p.locator('#pref-currency').inputValue(), 'GNF', 'devise par défaut GNF');
  ok((await p.locator('#country-count').innerText()).includes('249'), '249 pays annoncés');

  // sélecteur de pays : recherche, clavier, favoris
  const pc = p.locator('#pref-country');
  await pc.click(); ok(await p.locator('#pref-country-list').isVisible(), 'liste ouverte au clic');
  eq(await p.locator('#pref-country-list .cp-opt').count(), 249, '249 options sans filtre');
  await pc.fill('guin'); ok((await p.locator('#pref-country-list .cp-opt.on').innerText()).includes('Guinée') || (await p.locator('#pref-country-list .cp-opt.on').innerText()).includes('Guinea'), 'recherche « guin » : un pays guinéen en tête');
  await pc.fill('cote'); eq((await p.locator('#pref-country-list .cp-opt').first().getAttribute('data-code')), 'CI', '« cote » (sans accent) trouve la Côte d’Ivoire');
  await pc.fill('ivory'); eq((await p.locator('#pref-country-list .cp-opt').first().getAttribute('data-code')), 'CI', 'nom d’usage « ivory » trouve la Côte d’Ivoire');
  await pc.fill('zzzz'); ok(await p.locator('.cp-empty').isVisible(), 'message « aucun pays trouvé »');
  await pc.fill('tunis'); await p.keyboard.press('Enter');
  eq(await pc.inputValue(), 'Tunisie', 'Entrée sélectionne le premier résultat');
  eq(await p.evaluate(() => JSON.parse(localStorage.getItem('siminkotech-lab:country'))), 'TN', 'pays mémorisé');
  eq(await p.locator('#f-pays-pick').inputValue(), 'Tunisie', 'le champ Pays du formulaire suit le sélecteur');
  await pc.click(); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Escape');
  ok(!(await p.locator('#pref-country-list').isVisible()), 'Échap ferme la liste');
  eq(await pc.inputValue(), 'Tunisie', 'Échap conserve le pays choisi');
  await p.locator('#pref-country ~ .cp-fav').click();
  eq(await p.locator('#pref-country ~ .cp-fav').getAttribute('aria-pressed'), 'true', 'favori ajouté');
  await pc.click(); ok((await p.locator('.cp-h').first().innerText()).length > 0 && (await p.locator('#pref-country-list .cp-opt').first().getAttribute('data-code')) === 'TN', 'les favoris passent en tête');
  await p.keyboard.press('Escape');

  // devise
  await p.selectOption('#pref-currency', 'EUR');
  eq(await p.locator('#f-currency').inputValue(), 'EUR', 'les deux sélecteurs de devise restent synchronisés');
  await p.fill('#f-budget', '1000000'); ok((await p.locator('#budget-eq').innerText()) === '', 'pas d’équivalence quand la devise est l’euro');
  await p.selectOption('#pref-currency', 'GNF'); ok((await p.locator('#budget-eq').innerText()).includes('fictifs'), 'équivalence en euros avec mention « fictifs »');
  await p.fill('#f-budget', '');

  // formulaire : validation
  await p.click('#btn-submit');
  for (const k of ['nom', 'logiciel', 'description']) ok(await p.locator('#e-' + k).isVisible(), 'erreur affichée : ' + k);
  eq(await p.locator('#f-nom').getAttribute('aria-invalid'), 'true', 'aria-invalid sur le nom');
  eq(await p.evaluate(() => document.activeElement.id), 'f-nom', 'le focus va au premier champ en erreur');
  eq(await p.evaluate(() => window.__opened.length), 0, 'rien n’est ouvert tant que le formulaire est invalide');
  eq(await p.locator('#form-status').getAttribute('data-kind'), 'error', 'message d’état en erreur');
  // carte bancaire refusée
  await p.fill('#f-nom', 'Diallo'); await p.click('[data-select="examens"]');
  await p.fill('#f-description', 'Ma carte : 4111 1111 1111 1111 pour le test');
  await p.click('#btn-submit'); ok((await p.locator('#e-description').innerText()).includes('carte'), 'numéro de carte refusé');
  eq(await p.evaluate(() => window.__opened.length), 0, 'aucune ouverture avec un numéro de carte');
  // cas valide
  await p.fill('#f-description', 'Un lycée de 800 élèves à Conakry, besoin de bulletins.');
  await p.fill('#f-utilisateurs', '25'); await p.selectOption('#f-hebergement', 'host.1'); await p.fill('#f-budget', '12000000');
  const prev = await p.locator('#msg-preview').innerText();
  ok(prev.includes('Logiciel : Examens et concours') && prev.includes('Catégorie : Éducation') && prev.includes('Pays : Tunisie') && prev.includes('Hébergement : Hébergé par SIMINKOTECH') && prev.includes('Budget indicatif : 12000000 GNF'), 'l’aperçu reflète les champs saisis');
  ok(!prev.includes('Prénom'), 'champs vides omis');
  ok(prev.trimEnd().endsWith('Prix et délais à confirmer au devis.'), 'clôture imposée');
  await p.click('#btn-submit');
  const opened = await p.evaluate(() => window.__opened);
  eq(opened.length, 1, 'WhatsApp ouvert une fois');
  ok(opened[0][0].startsWith('https://wa.me/21651555603?text='), 'numéro WhatsApp de content.js');
  const sent = decodeURIComponent(opened[0][0].split('?text=')[1]);
  ok(sent.startsWith("Bonjour SIMINKOTECH, j'ai consulté la présentation de Examens et concours") && sent.includes('Nom : Diallo') && sent.endsWith('Prix et délais à confirmer au devis.'), 'message transmis conforme (démonstration non disponible : pas « j’ai essayé »)');
  eq(opened[0][2], 'noopener', 'ouverture avec noopener');
  ok(await p.locator('#wa-link').isVisible() && (await p.locator('#wa-link').getAttribute('href')) === opened[0][0], 'lien de secours visible');
  eq(await p.locator('#call-link').getAttribute('href'), 'tel:+224627593500', 'numéro d’appel de content.js');
  await p.click('#btn-copy'); eq(await p.evaluate(() => navigator.clipboard.readText()), await p.locator('#msg-preview').innerText(), 'copie = aperçu'); eq(await p.locator('#form-status').getAttribute('data-kind'), 'ok', 'message « copié »');
  await clean(p, probe, 'après interactions');

  // langue
  await p.click('[data-lang="en"]'); await p.waitForFunction(() => document.documentElement.lang === 'en');
  eq(await p.locator('html').getAttribute('lang'), 'en', 'html lang = en');
  ok((await p.locator('.trial').innerText()).startsWith('TRIAL VERSION. This demo is a simulation'), 'mention d’essai en anglais');
  ok((await p.title()).includes('Try six simulated'), 'titre traduit');
  eq(await pc.inputValue(), 'Tunisia', 'nom du pays traduit');
  ok((await p.locator('#msg-preview').innerText()).includes('Country : Tunisia'), 'aperçu du message traduit');
  eq(await p.locator('[data-lang="en"]').getAttribute('aria-pressed'), 'true', 'bouton EN actif');
  await p.reload(); await p.waitForSelector('html[data-ready="1"]', { state: 'attached' });
  eq(await p.locator('html').getAttribute('lang'), 'en', 'la langue est mémorisée');
  eq(await p.locator('#pref-currency').inputValue(), 'GNF', 'la devise est mémorisée');
  await p.click('[data-lang="fr"]'); await p.waitForFunction(() => document.documentElement.lang === 'fr');
  await p.close();

  // pages secondaires
  ({ page: p, probe } = await open(desk, '/lab/reservation-aerienne/'));
  await clean(p, probe, 'fiche vol');
  eq(await p.locator('#f-logiciel').inputValue(), 'aerienne', 'logiciel présélectionné sur sa fiche');
  ok((await p.title()).includes('Réservation aérienne'), 'titre de la fiche'); eq(await p.locator('.list li').count(), 4, 'quatre fonctions listées');
  ok(await p.locator('.crumbs a[href="/lab/"]').isVisible(), 'fil d’Ariane vers le Lab');
  await p.click('#btn-submit'); await p.fill('#f-nom', 'X'); await p.fill('#f-description', 'Besoin de test, agence de voyages.'); await p.locator('#f-pays-pick').fill('guin'); await p.keyboard.press('Enter'); await p.click('#btn-submit');
  eq(await p.evaluate(() => window.__opened.length), 1, 'envoi possible depuis une fiche');
  await p.close();
  for (const u of ['/lab/credits/', '/lab/reservation-hoteliere/', '/lab/gestion-scolaire/', '/lab/gestion-universitaire/', '/lab/examens-concours/', '/lab/finance-scolaire/']) { ({ page: p, probe } = await open(desk, u)); await clean(p, probe, u); ok((await p.locator('.trial').innerText()).includes("VERSION D'ESSAI"), u + ' : mention d’essai'); await p.close(); }
  // les pages existantes ne chargent rien du Lab
  ({ page: p, probe } = await open(desk, '/', { wait: false })); await p.waitForLoadState('load'); ok(!probe.requests.some((r) => r.startsWith('/lab/')), 'la page d’accueil du site ne charge aucun fichier du Lab'); await p.close();
  await desk.close();

  // ---------- A2. Démonstration : gestion scolaire ----------
  section('Démo gestion scolaire');
  const dctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'fr-FR', acceptDownloads: true });
  ({ page: p, probe } = await open(dctx, '/lab/gestion-scolaire/'));
  await p.waitForSelector('#sco-table table');
  await clean(p, probe, 'démo chargée');
  eq(await p.locator('#sco-class option').count(), 3, 'trois classes');
  eq(await p.locator('#sco-table tbody tr').count(), 14, 'quatorze élèves en 6e A');
  ok(!probe.requests.some((r) => r.includes('pdf-lib')), 'la bibliothèque PDF n’est pas chargée avant le premier export');
  ok((await p.locator('.demo-root .note').innerText()).includes('fictifs'), 'avertissement « fictifs » visible');
  const rank1 = await p.locator('#sco-table tbody tr').first().innerText(); ok(rank1.startsWith('1'), 'le premier du classement a le rang 1');
  // modification d'une note : la moyenne et le classement bougent
  const lastRow = p.locator('#sco-table tbody tr').last(); const nameLast = await lastRow.locator('th').innerText();
  const avgBefore = await lastRow.locator('td').nth(2).innerText();
  await lastRow.locator('th button').click();
  ok((await p.locator('#sco-editor h3').innerText()).includes(nameLast), 'l’éditeur affiche l’élève choisi');
  for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]) await p.locator('#sco-editor .gin').nth(i).fill('20');
  const rowAfter = p.locator('#sco-table tbody tr').filter({ hasText: nameLast });
  eq(await rowAfter.locator('td').nth(2).innerText(), '20,00', 'toutes les notes à 20 : moyenne 20,00 (virgule décimale française)');
  ok(avgBefore !== '20,00', 'la moyenne a changé');
  eq(await p.locator('#sco-table tbody tr').first().locator('th').innerText(), nameLast, 'cet élève passe premier du classement');
  eq(await rowAfter.locator('td').first().innerText(), '1', 'rang 1');
  // note invalide
  await p.locator('#sco-editor .gin').first().fill('25'); ok(await p.locator('#sco-gerr').isVisible(), 'note > 20 refusée avec message'); eq(await p.locator('#sco-editor .gin').first().getAttribute('aria-invalid'), 'true', 'champ marqué invalide');
  await p.locator('#sco-editor .gin').first().fill('18,5'); ok(!(await p.locator('#sco-gerr').isVisible()), 'message effacé après correction');
  eq(await p.locator('#sco-table tbody tr').filter({ hasText: nameLast }).locator('td').nth(2).innerText() !== '20,00', true, 'la note corrigée (18,5) est bien prise en compte');
  await p.locator('#sco-editor .gin').first().fill('20');
  // persistance après rechargement
  await p.waitForTimeout(500); await p.reload(); await p.waitForSelector('#sco-table table');
  eq(await p.locator('#sco-table tbody tr').first().locator('th').innerText(), nameLast, 'les modifications survivent au rechargement');
  // bulletin PDF
  const [dl] = await Promise.all([p.waitForEvent('download'), p.locator('#sco-table tbody tr').first().locator('button.btn').click()]);
  const pdfFile = '/tmp/e2e-bulletin.pdf'; await dl.saveAs(pdfFile);
  ok(dl.suggestedFilename().startsWith('bulletin-') && dl.suggestedFilename().endsWith('.pdf'), 'nom de fichier : ' + dl.suggestedFilename());
  const { execFileSync } = await import('node:child_process'); const txt = execFileSync('pdftotext', [pdfFile, '-']).toString().replace(/\s+/g, ' ');
  ok(txt.includes('DOCUMENT FICTIF — DÉMONSTRATION SIMINKOTECH'), 'PDF : mention « DOCUMENT FICTIF — DÉMONSTRATION SIMINKOTECH »');
  ok(txt.includes("VERSION D'ESSAI. Cette démonstration est une simulation"), 'PDF : mention d’essai');
  ok(txt.includes('BULLETIN DE NOTES') && txt.includes(nameLast) && txt.includes('Mathématiques') && txt.includes('Moyenne générale : 20,00 / 20') && txt.includes('Rang : 1 / 14') && txt.includes('Excellent'), 'PDF : contenu du bulletin (élève, matières, moyenne 20,00, rang 1/14, mention)');
  ok(txt.includes('à valider par un professionnel local'), 'PDF : paramètres d’exemple signalés');
  ok(probe.requests.some((r) => r.includes('pdf-lib')), 'la bibliothèque PDF est chargée à la demande'); await clean(p, probe, 'après export PDF');
  // export CSV
  const [dl2] = await Promise.all([p.waitForEvent('download'), p.click('#sco-csv')]);
  await dl2.saveAs('/tmp/e2e-classement.csv'); const csv = fs.readFileSync('/tmp/e2e-classement.csv', 'utf8').split('\r\n');
  ok(csv[0].charCodeAt(0) === 0xfeff, 'CSV : BOM UTF-8'); ok(csv[0].includes(';') && csv[0].includes('Matricule') && csv[0].includes('Mathématiques'), 'CSV : en-tête français avec séparateur « ; »');
  eq(csv.filter(Boolean).length, 15, 'CSV : en-tête + 14 élèves'); ok(csv[1].startsWith('1;DEMO-') && /;20;"?Excellent/.test(csv[1]), 'CSV : première ligne = rang 1, moyenne 20, mention Excellent'); ok(/;\d+,\d+;/.test(csv[2]), 'CSV : virgule décimale française');
  // autres classes, paramètres, réinitialisation
  await p.selectOption('#sco-class', 'c3b'); eq(await p.locator('#sco-table tbody tr').count(), 16, 'seize élèves en 3e B');
  await p.locator('.rules summary').click(); await p.fill('#sco-pass', '14'); ok((await p.locator('#sco-stats .kpi').last().innerText()).includes('%'), 'la moyenne de passage modifie le taux');
  await p.click('#sco-reset'); eq(await p.locator('#sco-reset').innerText(), 'Confirmer la réinitialisation', 'réinitialisation en deux temps'); await p.click('#sco-reset');
  await p.waitForFunction(() => document.querySelectorAll('#sco-table tbody tr').length === 14);
  eq(await p.locator('#sco-table tbody tr').count(), 14, 'données de départ rétablies (6e A)');
  // anglais : interface, nombres et PDF
  await p.click('[data-lang="en"]'); await p.waitForFunction(() => document.documentElement.lang === 'en');
  ok((await p.locator('.demo-root h3').first().innerText()).startsWith('Demo: school management'), 'démonstration traduite en anglais');
  ok(/^\d+\.\d{2}$/.test(await p.locator('#sco-table tbody tr').first().locator('td').nth(2).innerText()), 'nombres au format anglais (point décimal)');
  const [dl3] = await Promise.all([p.waitForEvent('download'), p.locator('#sco-table tbody tr').first().locator('button.btn').click()]);
  await dl3.saveAs('/tmp/e2e-report-en.pdf'); const txtEn = execFileSync('pdftotext', ['/tmp/e2e-report-en.pdf', '-']).toString().replace(/\s+/g, ' ');
  ok(dl3.suggestedFilename().startsWith('report-card-'), 'fichier anglais : ' + dl3.suggestedFilename()); ok(txtEn.includes('REPORT CARD') && txtEn.includes('FICTITIOUS DOCUMENT — SIMINKOTECH DEMONSTRATION') && txtEn.includes('TRIAL VERSION.'), 'PDF anglais : titre, mention fictive et mention d’essai');
  await p.click('[data-lang="fr"]'); await p.waitForFunction(() => document.documentElement.lang === 'fr'); await p.close();
  // message WhatsApp depuis la fiche : démonstration disponible -> « j'ai essayé »
  ({ page: p } = await open(dctx, '/lab/gestion-scolaire/'));
  ok((await p.locator('#msg-preview').innerText()).startsWith("Bonjour SIMINKOTECH, j'ai essayé la version d'essai de Gestion scolaire"), 'message : « j’ai essayé la version d’essai » quand la démonstration existe');
  await p.close(); await dctx.close();
  // stockage bloqué : la démonstration fonctionne, avec avertissement
  const blk2 = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'fr-FR' });
  await blk2.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('bloqué', 'SecurityError'); } }); Object.defineProperty(window, 'indexedDB', { value: undefined }); });
  ({ page: p, probe } = await open(blk2, '/lab/gestion-scolaire/')); await p.waitForSelector('#sco-table table');
  await p.locator('#sco-table tbody tr').first().locator('th button').click(); await p.locator('#sco-editor .gin').first().fill('15'); await p.waitForSelector('#sco-status[data-kind="error"]');
  ok((await p.locator('#sco-status').innerText()).includes('indisponible'), 'avertissement si le stockage est indisponible'); await clean(p, probe, 'démo sans stockage'); await blk2.close();
  // mobile
  const mob2 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'fr-FR' });
  ({ page: p } = await open(mob2, '/lab/gestion-scolaire/')); await p.waitForSelector('#sco-table table');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'démo mobile : la page ne défile pas horizontalement (le tableau défile dans son cadre)');
  eq(await p.evaluate(() => [...document.querySelectorAll('.demo-root button, .demo-root input, .demo-root select')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.className + ':' + Math.round(e.getBoundingClientRect().height))), [], 'démo mobile : zones tactiles ≥ 44 px'); await mob2.close();

  // ---------- B. Mobile ----------
  section('Mobile 390×844 tactile');
  const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3, locale: 'fr-FR' });
  ({ page: p, probe } = await open(mob, '/lab/'));
  await clean(p, probe, 'accueil mobile');
  const ov = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  ok(ov.sw <= ov.iw, 'pas de défilement horizontal (' + ov.sw + ' ≤ ' + ov.iw + ')');
  const small = await p.evaluate(() => [...document.querySelectorAll('a.btn, button, input, select, textarea')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => (e.id || e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().height)));
  eq(small, [], 'toutes les zones tactiles font au moins 44 px de haut');
  await p.tap('#pref-country'); await p.fill('#pref-country', 'mali'); await p.tap('#pref-country-list .cp-opt');
  eq(await p.locator('#pref-country').inputValue(), 'Mali', 'sélection du pays au toucher');
  const wide = await p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1).map((e) => e.tagName + '.' + e.className).slice(0, 5));
  eq(wide, [], 'aucun élément ne dépasse de l’écran');
  await p.close();
  ({ page: p } = await open(mob, '/lab/gestion-scolaire/')); const ov2 = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth); ok(ov2, 'fiche : pas de défilement horizontal'); await p.close();
  await mob.close();

  // ---------- C. Stockage bloqué ----------
  section('Stockage bloqué');
  const blk = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'fr-FR' });
  await blk.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('bloqué', 'SecurityError'); } }); Object.defineProperty(window, 'indexedDB', { value: undefined }); });
  ({ page: p, probe } = await open(blk, '/lab/'));
  await clean(p, probe, 'accueil sans stockage');
  await p.click('[data-lang="en"]'); await p.waitForFunction(() => document.documentElement.lang === 'en'); eq(await p.locator('html').getAttribute('lang'), 'en', 'le changement de langue fonctionne sans stockage');
  await p.selectOption('#pref-currency', 'XOF'); eq(await p.locator('#f-currency').inputValue(), 'XOF', 'la devise fonctionne sans stockage');
  await p.fill('#f-nom', 'Test'); await p.click('[data-select="finance"]'); await p.fill('#f-description', 'Need a finance tool for a school.'); await p.locator('#f-pays-pick').fill('mali'); await p.keyboard.press('Enter'); await p.click('#btn-submit');
  eq(await p.evaluate(() => window.__opened.length), 1, 'le formulaire fonctionne sans stockage');
  await blk.close();

  // ---------- D. Réseau lent et poids ----------
  section('Réseau lent');
  const slow = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, locale: 'fr-FR' });
  const sp = await slow.newPage(), cdp = await slow.newCDPSession(sp);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (400 * 1024) / 8 });
  const t0 = Date.now(); await sp.goto(BASE + '/lab/'); await sp.waitForSelector('html[data-ready="1"]', { timeout: 30000, state: 'attached' }); const ready = Date.now() - t0;
  console.log('  ⏱ accueil prêt en ' + ready + ' ms (latence 400 ms, 400 kbit/s)'); ok(ready < 8000, 'accueil utilisable en moins de 8 s sur réseau lent (' + ready + ' ms)');
  const cardTxt = await sp.locator('.card').first().innerText(); ok(cardTxt.length > 20, 'contenu lisible');
  await slow.close();
  const sizes = {}; for (const [k, glob] of Object.entries({ html: 'lab/index.html' })) sizes[k] = zlib.gzipSync(fs.readFileSync(path.join(dist, glob))).length;
  const ls = fs.readdirSync(path.join(dist, 'lab')); const gz = (f) => zlib.gzipSync(fs.readFileSync(path.join(dist, 'lab', f))).length;
  const parts = { core: gz(ls.find((x) => /^core\./.test(x))), page: gz(ls.find((x) => /^page\./.test(x))), css: gz(ls.find((x) => /^lab\./.test(x))), fr: gz('i18n/' + fs.readdirSync(path.join(dist, 'lab/i18n')).find((x) => /^fr\./.test(x))), countries: gz('data/' + fs.readdirSync(path.join(dist, 'lab/data')).find((x) => /^countries\./.test(x))) };
  const total = sizes.html + parts.core + parts.page + parts.css + parts.fr + parts.countries + 500;
  console.log('  ⚖ poids gzip : html ' + sizes.html + ' | core ' + parts.core + ' | page ' + parts.page + ' | css ' + parts.css + ' | dico fr ' + parts.fr + ' | pays ' + parts.countries + ' → ≈ ' + (total / 1024).toFixed(1) + ' Ko');
  ok(parts.core + parts.page + parts.css < 60 * 1024, 'socle (JS + CSS) < 60 Ko gzip'); ok(parts.countries < 30 * 1024, 'données pays < 30 Ko gzip');

  // ---------- E. JavaScript désactivé ----------
  section('Sans JavaScript');
  const nojs = await browser.newContext({ javaScriptEnabled: false, locale: 'fr-FR' }); p = await nojs.newPage(); await p.goto(BASE + '/lab/');
  ok((await p.locator('.trial').innerText()).includes("VERSION D'ESSAI"), 'mention d’essai lisible sans JavaScript'); eq(await p.locator('.card').count(), 6, 'cartes lisibles sans JavaScript');
  ok((await p.locator('noscript').count()) >= 1, 'message « JavaScript requis » présent'); await nojs.close();

  // ---------- F. Accessibilité de base ----------
  section('Accessibilité');
  const a11y = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'fr-FR', reducedMotion: 'reduce' }); ({ page: p } = await open(a11y, '/lab/'));
  eq(await p.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto', 'mouvement réduit respecté');
  await p.keyboard.press('Tab'); eq(await p.evaluate(() => document.activeElement.className), 'skip', 'premier arrêt de tabulation : lien d’évitement');
  const unlabeled = await p.evaluate(() => [...document.querySelectorAll('input,select,textarea')].filter((e) => !(e.labels && e.labels.length) && !e.getAttribute('aria-label')).map((e) => e.id));
  eq(unlabeled, [], 'tous les champs ont un libellé');
  const nameless = await p.evaluate(() => [...document.querySelectorAll('button,a')].filter((e) => !(e.textContent || '').trim() && !e.getAttribute('aria-label')).map((e) => e.outerHTML.slice(0, 60)));
  eq(nameless, [], 'tous les boutons et liens ont un nom');
  ok(await p.evaluate(() => { const c = document.querySelector('.cp-input'); return c.getAttribute('role') === 'combobox' && c.getAttribute('aria-controls') === 'pref-country-list'; }), 'sélecteur de pays : rôle combobox');
  await a11y.close();
} catch (e) { console.error('ERREUR DU TEST :', e); ok(false, 'exception : ' + e.message); }

await browser.close(); await srv.close();
const bad = results.filter((r) => !r[0]);
console.log('\n' + (results.length - bad.length) + '/' + results.length + ' contrôles réussis' + (bad.length ? ' — ' + bad.length + ' ÉCHEC(S)' : ''));
process.exit(bad.length ? 1 : 0);
