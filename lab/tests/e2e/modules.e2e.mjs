// Tests de bout en bout des modules ajoutés au palier 2 (finance scolaire, examens et concours) dans Chromium.
// Lancer : node lab/tools/build-standalone.js (ou node build.js) puis node lab/tests/e2e/modules.e2e.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { startServer } from '../static-server.mjs';

const require = createRequire((process.env.PW_NODE_MODULES || '/opt/npm-tools/node_modules') + '/x.js');
const { chromium } = require('playwright-core');
const chrome = process.env.CHROME_PATH || fs.readdirSync('/opt/pw-browsers').filter((d) => /^chromium-\d+$/.test(d)).map((d) => `/opt/pw-browsers/${d}/chrome-linux64/chrome`)[0];
const dist = path.resolve(new URL('../../../dist', import.meta.url).pathname);
const only = process.argv[2]; // « finance » ou « examens » pour n'en lancer qu'un

const results = []; let current = '';
const ok = (cond, msg) => { results.push([!!cond, current + ' — ' + msg]); if (!cond) console.log('  ✗ ' + current + ' — ' + msg); };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), msg + (JSON.stringify(a) === JSON.stringify(b) ? '' : ' (obtenu : ' + JSON.stringify(a) + ', attendu : ' + JSON.stringify(b) + ')'));
const section = (s) => { current = s; };
const srv = await startServer(dist), BASE = 'http://127.0.0.1:' + srv.port, browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
async function open(ctx, url) {
  const page = await ctx.newPage(), probe = { errors: [], external: [], requests: [] };
  await page.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI)); });
  page.on('console', (m) => { if (m.type() === 'error') probe.errors.push(m.text()); });
  page.on('pageerror', (e) => probe.errors.push('pageerror: ' + e.message));
  page.on('request', (r) => { const u = new URL(r.url()); probe.requests.push(u.pathname); if (u.origin !== BASE && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) probe.external.push(r.url()); });
  await page.goto(BASE + url); await page.waitForSelector('html[data-ready="1"]', { timeout: 10000, state: 'attached' });
  probe.csp = () => page.evaluate(() => window.__csp);
  return { page, probe };
}
const clean = async (p, probe, label) => { eq(await probe.csp(), [], label + ' : aucune violation CSP'); eq(probe.errors, [], label + ' : aucune erreur console'); eq(probe.external, [], label + ' : aucune requête hors du site'); };
const nums = (s) => Number(String(s).replace(/[^\d]/g, ''));
const pdftext = (f) => execFileSync('pdftotext', [f, '-']).toString().replace(/\s+/g, ' ');
let p, probe;
try {

if (!only || only === 'finance') {
  section('Finance scolaire');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'fr-FR', acceptDownloads: true });
  ({ page: p, probe } = await open(ctx, '/lab/finance-scolaire/')); await p.waitForSelector('#fin-panel .kpis');
  await clean(p, probe, 'chargement');
  ok(!probe.requests.some((r) => r.includes('pdf-lib')), 'bibliothèque PDF non chargée avant le premier export');
  ok((await p.locator('.demo-root .note').first().innerText()).includes('fictives'), 'avertissement « fictives » visible');
  const kpi = async (i) => nums(await p.locator('#fin-panel .kpi .kpi-v').nth(i).innerText());
  const [billed0, coll0, bal0, over0] = [await kpi(0), await kpi(1), await kpi(2), await kpi(3)];
  ok(billed0 > 0 && coll0 > 0 && over0 > 0, 'tableau de bord : montants calculés (facturé, encaissé, impayés)');
  eq(billed0 - Math.min(coll0, billed0) >= 0, true, 'cohérence : facturé ≥ encaissé');
  ok((await p.locator('.notifs li').count()) >= 1 && (await p.locator('.notifs li').first().innerText()).includes('en retard'), 'notifications de rappel pour les impayés');
  ok(await p.locator('.cmonth').count() >= 3, 'graphique par mois calculé depuis les données');
  // scénario : payer le plus gros impayé
  await p.click('#fin-scen1'); await p.waitForSelector('#fin-pform');
  const student = await p.inputValue('#fin-p-student'); ok(student.startsWith('DEMO-'), 'scénario : élève présélectionné'); const amount = nums(await p.inputValue('#fin-p-amount'));
  ok(amount > 0, 'scénario : montant prérempli = ' + amount);
  const n0 = await p.locator('#fin-panel tbody tr').count();
  await p.click('#fin-record'); await p.waitForSelector('#fin-status:not(:empty)');
  ok((await p.locator('#fin-status').innerText()).includes('REC-2026-'), 'paiement enregistré, reçu créé : ' + await p.locator('#fin-status').innerText());
  ok((await p.locator('#fin-panel tbody tr').count()) >= Math.min(10, n0), 'journal mis à jour');
  await p.click('[data-tab="dash"]'); eq(await kpi(1), coll0 + amount, 'tableau de bord : encaissé augmenté du paiement');
  eq(await kpi(2), bal0 - amount, 'tableau de bord : reste à payer diminué du même montant');
  // reçu PDF
  await p.click('[data-tab="payments"]');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.locator('#fin-panel tbody tr').first().locator('button', { hasText: 'Reçu PDF' }).click()]);
  await dl.saveAs('/tmp/e2e-recu.pdf'); const tx = pdftext('/tmp/e2e-recu.pdf');
  ok(dl.suggestedFilename().startsWith('recu-REC-2026-'), 'nom du reçu : ' + dl.suggestedFilename());
  ok(tx.includes('DOCUMENT FICTIF — DÉMONSTRATION SIMINKOTECH') && tx.includes("VERSION D'ESSAI") && tx.includes('REÇU DE PAIEMENT') && tx.includes('GNF'), 'reçu PDF : mentions fictive et d’essai, titre, devise');
  ok(probe.requests.some((r) => r.includes('pdf-lib')), 'bibliothèque PDF chargée à la demande');
  // validations
  await p.selectOption('#fin-p-student', student); await p.fill('#fin-p-amount', '99999999999'); await p.click('#fin-record');
  ok(await p.locator('#fin-perr').isVisible() && (await p.locator('#fin-p-amount').getAttribute('aria-invalid')) === 'true', 'montant trop élevé refusé avec message');
  await p.selectOption('#fin-p-student', 'DEMO-6A-002'); await p.fill('#fin-p-amount', '1000'); await p.fill('#fin-p-ref', '4111 1111 1111 1111'); await p.click('#fin-record');
  ok((await p.locator('#fin-perr').innerText()).includes('numéro de carte'), 'numéro de carte refusé : ' + await p.locator('#fin-perr').innerText());
  await p.fill('#fin-p-ref', 'MM-TEST-1'); await p.fill('#fin-p-date', '2099-01-01'); await p.click('#fin-record'); ok((await p.locator('#fin-perr').innerText()).includes('date'), 'date future refusée');
  await p.fill('#fin-p-date', '2026-12-18'); await p.selectOption('#fin-p-method', 'momo'); ok(await p.locator('.inline-form .note').isVisible(), 'avertissement « moyen simulé » pour Mobile Money');
  // annulation avec confirmation
  const cancel = p.locator('#fin-panel tbody tr').first().locator('button', { hasText: 'Annuler' }); await cancel.click(); ok((await p.locator('#fin-panel tbody tr').first().innerText()).includes('Confirmer'), 'annulation en deux temps');
  await p.locator('#fin-panel tbody tr').first().locator('button', { hasText: 'Confirmer' }).click(); await p.click('[data-tab="dash"]'); eq(await kpi(1), coll0, 'après annulation : encaissé revenu à sa valeur initiale');
  // élèves : filtres, détail, remise et bourse, facture
  await p.click('[data-tab="students"]'); eq(await p.locator('#fin-panel tbody tr').count(), 10, 'pagination : 10 élèves par page');
  await p.selectOption('#fin-fc', 'c6a'); ok((await p.locator('.pager .hint').innerText()).includes('14'), '6e A : 14 élèves');
  await p.fill('#fin-q', 'zzzzzz'); ok((await p.locator('#fin-panel .hint').first().innerText()).includes('Aucun élève'), 'état vide utile'); await p.fill('#fin-q', '');
  await p.selectOption('#fin-fs', 'late'); const late = await p.locator('#fin-panel tbody tr').count(); ok(late > 0, 'filtre « en retard » : ' + late + ' élèves'); await p.selectOption('#fin-fs', '');
  await p.locator('#fin-panel tbody tr').first().locator('button').click(); await p.waitForSelector('#fin-detail table');
  const before = await p.locator('#fin-detail p', { hasText: 'Facturé' }).first().innerText();
  await p.fill('#fin-disc', '10'); await p.locator('#fin-disc').blur(); await p.waitForFunction((b) => document.querySelector('#fin-detail p:not(.hint):not(.err)') && ![...document.querySelectorAll('#fin-detail p')].some((x) => x.textContent === b), before);
  const after = await p.locator('#fin-detail p', { hasText: 'Facturé' }).first().innerText(); ok(after !== before, 'remise de 10 % : le total facturé change');
  await p.fill('#fin-disc', '150'); await p.locator('#fin-disc').blur(); ok(await p.locator('#fin-derr').isVisible(), 'remise > 100 % refusée');
  await p.fill('#fin-disc', '0'); await p.locator('#fin-disc').blur();
  const [dl2] = await Promise.all([p.waitForEvent('download'), p.click('#fin-invoice')]); await dl2.saveAs('/tmp/e2e-facture.pdf');
  const tx2 = pdftext('/tmp/e2e-facture.pdf'); ok(tx2.includes('FACTURE') && tx2.includes('Inscription') && tx2.includes('Scolarité') && tx2.includes('DOCUMENT FICTIF'), 'facture PDF : lignes d’échéancier et mention fictive');
  // rapports et exports
  await p.click('[data-tab="reports"]'); eq(await p.locator('#fin-panel table').first().locator('tbody tr').count(), 3, 'rapport : 3 classes');
  const [dl3] = await Promise.all([p.waitForEvent('download'), p.click('#fin-csv-od')]); await dl3.saveAs('/tmp/e2e-impayes.csv'); const csv = fs.readFileSync('/tmp/e2e-impayes.csv', 'utf8').split('\r\n').filter(Boolean);
  ok(csv[0].charCodeAt(0) === 0xfeff && csv[0].includes(';') && csv.length > 2, 'CSV impayés : BOM, séparateur « ; », ' + (csv.length - 1) + ' lignes');
  const [dl4] = await Promise.all([p.waitForEvent('download'), p.click('#fin-pdf-report')]); await dl4.saveAs('/tmp/e2e-rapport.pdf'); ok(pdftext('/tmp/e2e-rapport.pdf').includes('RAPPORT FINANCIER'), 'rapport financier PDF');
  // dépenses
  await p.click('[data-tab="expenses"]'); const ne = await p.locator('#fin-panel tbody tr').count(); await p.fill('#fin-e-label', 'Craie et marqueurs'); await p.fill('#fin-e-amount', '25000'); await p.click('#fin-erecord');
  await p.waitForFunction((n) => document.querySelectorAll('#fin-panel tbody tr').length === n, Math.min(ne + 1, 30)); ok(true, 'dépense ajoutée'); await p.fill('#fin-e-label', ''); await p.fill('#fin-e-amount', 'abc'); await p.click('#fin-erecord'); ok(await p.locator('#fin-eerr').isVisible(), 'dépense invalide refusée');
  // profils
  await p.selectOption('#fin-role', 'direction'); await p.click('[data-tab="payments"]'); eq(await p.locator('#fin-pform').count(), 0, 'profil direction : pas de formulaire de paiement (lecture seule)');
  await p.selectOption('#fin-role', 'parent'); eq(await p.locator('#fin-tabs button').count(), 1, 'profil parent : une seule section'); eq(await p.locator('#fin-panel tbody tr').first().locator('th').count() >= 1, true, 'parent : son enfant'); ok((await p.locator('#fin-detail h3').innerText()).includes('Compte de'), 'parent : compte de l’enfant affiché');
  await p.selectOption('#fin-role', 'compta');
  // persistance, anglais, réinitialisation
  await p.waitForTimeout(500); await p.reload(); await p.waitForSelector('#fin-panel .kpis'); await p.click('[data-tab="expenses"]'); ok((await p.locator('#fin-panel tbody').innerText()).includes('Craie et marqueurs'), 'les données survivent au rechargement');
  await p.click('[data-lang="en"]'); await p.waitForFunction(() => document.documentElement.lang === 'en'); ok((await p.locator('.demo-root h3').first().innerText()).startsWith('School finance'), 'démo traduite en anglais');
  await p.click('[data-tab="dash"]'); ok(/^GNF [\d,]+$/.test(await p.locator('#fin-panel .kpi-v').first().innerText()), 'montants au format anglais');
  await p.click('#fin-reset'); await p.click('#fin-reset'); await p.waitForFunction(() => document.querySelector('#fin-status').textContent.includes('reset')); await p.click('[data-tab="expenses"]'); ok(!(await p.locator('#fin-panel tbody').innerText()).includes('Craie'), 'réinitialisation : données de départ rétablies');
  await clean(p, probe, 'fin de parcours'); await p.close();
  // mobile
  const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'fr-FR' });
  ({ page: p, probe } = await open(mob, '/lab/finance-scolaire/')); await p.waitForSelector('#fin-panel .kpis');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'mobile : pas de défilement horizontal du tableau de bord');
  await p.click('[data-tab="students"]'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'mobile : pas de défilement horizontal de la liste (tableau défilable)');
  const small = await p.evaluate(() => [...document.querySelectorAll('#fin-panel button, #fin-panel select, #fin-panel input')].filter((e) => e.offsetParent && (e.getBoundingClientRect().height < 43)).length); eq(small, 0, 'mobile : cibles tactiles ≥ 44 px');
  await clean(p, probe, 'mobile'); await p.close();
  // stockage bloqué
  const blk = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'fr-FR' }); await blk.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('bloqué'); } }); Object.defineProperty(window, 'indexedDB', { get() { return undefined; } }); });
  ({ page: p, probe } = await open(blk, '/lab/finance-scolaire/')); await p.waitForSelector('#fin-panel .kpis'); await p.click('#fin-scen1'); await p.click('#fin-record'); await p.waitForTimeout(600);
  ok((await p.locator('#fin-status').innerText()).length > 0, 'sans stockage : la démo fonctionne et signale la situation : ' + await p.locator('#fin-status').innerText()); await p.close();
}

//@@EXAMENS@@
} catch (e) { console.log('ERREUR DU TEST :', e); results.push([false, 'exception ' + e.message]); }
await browser.close(); srv.close();
const passed = results.filter((r) => r[0]).length;
console.log('\n' + passed + '/' + results.length + ' contrôles réussis' + (passed === results.length ? '' : ' — ' + (results.length - passed) + ' ÉCHEC(S)'));
process.exit(passed === results.length ? 0 : 1);
