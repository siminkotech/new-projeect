import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import * as L from '../../src/modules/scolaire/logic.js';
import { toCsv, csvCell, slug } from '../../src/core/files.js';
import { toWinAnsi, wrapText, createPdf } from '../../src/core/pdf.js';
import { mulberry32, fakeNames } from '../../src/core/demo.js';
import { makeT } from '../../src/core/i18n.js';
const require = createRequire(import.meta.url);
const J = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8'));

test('moyennes : par matière et générale pondérée (calcul vérifié à la main)', () => {
  assert.equal(L.subjectAverage([12, 15]), 13.5); assert.equal(L.subjectAverage([null, 14]), 14); assert.equal(L.subjectAverage([null, null]), null);
  const subjects = [{ id: 'a', coef: 3 }, { id: 'b', coef: 1 }];
  // (12×3 + 16×1) / 4 = 13
  assert.equal(L.generalAverage({ grades: { a: [10, 14], b: [16, 16] } }, subjects), 13);
  // matière sans note : ignorée, pas comptée comme zéro
  assert.equal(L.generalAverage({ grades: { a: [10, 14], b: [null, null] } }, subjects), 12);
  assert.equal(L.generalAverage({ grades: { a: [null, null], b: [null, null] } }, subjects), null);
  assert.equal(L.round2(12.345), 12.35); assert.equal(L.round2(1.005), 1.01); assert.equal(L.round2(9.994), 9.99); assert.equal(L.round2(13), 13);
});
test('saisie des notes : virgule ou point, bornes 0–20, vide autorisé', () => {
  assert.deepEqual(L.parseGrade('12,5', 20), { ok: true, value: 12.5 }); assert.deepEqual(L.parseGrade(' 7.25 ', 20), { ok: true, value: 7.25 });
  assert.deepEqual(L.parseGrade('', 20), { ok: true, value: null }); assert.equal(L.parseGrade('21', 20).ok, false); assert.equal(L.parseGrade('-1', 20).ok, false);
  assert.equal(L.parseGrade('abc', 20).ok, false); assert.equal(L.parseGrade('12.555', 20).ok, false); assert.equal(L.parseGrade('1e1', 20).ok, false);
});
test('mentions : seuils configurables, valeur limite incluse', () => {
  const r = L.DEFAULT_RULES;
  assert.deepEqual([16, 15.99, 14, 12, 10, 9.99, null].map((x) => L.mentionKey(x, r)), ['excellent', 'tresbien', 'tresbien', 'bien', 'passable', 'insuffisant', 'none']);
});
test('classement : égalités au même rang (1, 2, 2, 4), élèves sans moyenne à la fin sans rang', () => {
  const mk = (name, v) => ({ name, grades: { a: [v, v] } }), subj = [{ id: 'a', coef: 1 }];
  const r = L.rank([mk('D', 10), mk('A', 15), mk('B', 12), mk('C', 12), { name: 'Z', grades: { a: [null, null] } }], subj);
  assert.deepEqual(r.map((x) => x.student.name + ':' + x.rank), ['A:1', 'B:2', 'C:2', 'D:4', 'Z:null']);
});
test('statistiques de classe et taux de réussite selon la moyenne de passage', () => {
  const rows = [{ avg: 8 }, { avg: 10 }, { avg: 12 }, { avg: 16 }, { avg: null }];
  assert.deepEqual(L.classStats(rows, { passMark: 10 }), { count: 5, graded: 4, mean: 11.5, best: 16, worst: 8, passRate: 75 });
  assert.equal(L.classStats(rows, { passMark: 12 }).passRate, 50); assert.equal(L.classStats([{ avg: null }], { passMark: 10 }).mean, null);
});
test('données fictives : reproductibles, noms et matricules uniques, notes dans les bornes', () => {
  const a = L.initialData(), b = L.initialData(); assert.deepEqual(a, b);
  assert.deepEqual(a.classes.map((c) => c.students.length), [14, 16, 12]);
  const ids = a.classes.flatMap((c) => c.students.map((s) => s.id)); assert.equal(new Set(ids).size, ids.length); ids.forEach((i) => assert.match(i, /^DEMO-/));
  for (const c of a.classes) assert.equal(new Set(c.students.map((s) => s.name)).size, c.students.length);
  for (const c of a.classes) for (const s of c.students) for (const sub of L.SUBJECTS) { assert.equal(s.grades[sub.id].length, L.EVALS); s.grades[sub.id].forEach((g) => assert.ok(g >= 0 && g <= 20)); }
  const rand = mulberry32(1); assert.notEqual(rand(), rand()); assert.equal(fakeNames(mulberry32(5), 20).length, 20);
});
test('données lues du stockage : rejet de la structure invalide, bornes corrigées', () => {
  assert.equal(L.sanitizeData(null), null); assert.equal(L.sanitizeData({ version: 2 }), null); assert.equal(L.sanitizeData({ version: 1, classes: [] }), null);
  const d = L.initialData(); d.classes[0].students[0].grades.fr[0] = 99; d.classes[0].students[0].absences = -4; d.rules.passMark = 'x';
  const ok = L.sanitizeData(JSON.parse(JSON.stringify(d)));
  assert.equal(ok.classes[0].students[0].grades.fr[0], null); assert.equal(ok.classes[0].students[0].absences, 0); assert.equal(ok.rules.passMark, 10);
  d.classes[0].students[0].name = '<img src=x onerror=alert(1)>'; assert.equal(L.sanitizeData(JSON.parse(JSON.stringify(d))).classes[0].students[0].name, L.initialData().classes[0].students[0].name);
});
test('CSV : BOM, séparateur et décimale selon la langue, citations, protection contre les formules', () => {
  assert.equal(toCsv([['a', 1.5, 'x;y']], 'fr'), '\ufeffa;1,5;"x;y"\r\n'); assert.equal(toCsv([['a', 1.5, 'x,y']], 'en'), '\ufeffa,1.5,"x,y"\r\n');
  assert.equal(csvCell('=SOMME(A1)', ';', ','), "'=SOMME(A1)"); assert.equal(csvCell('+33 1', ';', ','), "'+33 1"); assert.equal(csvCell('@x', ';', ','), "'@x"); assert.equal(csvCell(-3.5, ';', ','), '-3,5');
  assert.equal(csvCell('dit "oui"', ';', ','), '"dit ""oui"""'); assert.equal(csvCell(null, ';', ','), ''); assert.equal(csvCell(NaN, ';', ','), ''); assert.equal(csvCell('a\nb', ';', ','), 'a b');
  assert.equal(slug('Awa DIALLO'), 'awa-diallo'); assert.equal(slug('Sékou Ben Salah'), 'sekou-ben-salah'); assert.equal(slug('???'), 'document');
});
test('PDF : caractères hors WinAnsi remplacés, jamais refusés ; retour à la ligne', () => {
  const PL = require('/opt/npm-tools/node_modules/pdf-lib'); const allowed = new Set([0xe9, 0x2019, 0x153]);
  assert.equal(toWinAnsi('Moyenne ≥ 10 → ok ✓ é’œ', allowed), 'Moyenne >= 10 -> ok OK é’œ'); assert.equal(toWinAnsi('日本', allowed), '??'); assert.equal(toWinAnsi(null, allowed), '');
  assert.deepEqual(wrapText('un deux trois quatre', (t) => t.length, 9), ['un deux', 'trois', 'quatre']);
});
test('bulletin PDF : fichier valide contenant la mention fictive, la mention d’essai et le nom de l’élève', async (t) => {
  const have = spawnSync('pdftotext', ['-v']).error == null; if (!have) return t.skip('pdftotext absent');
  const PL = require('/opt/npm-tools/node_modules/pdf-lib'), fr = J('../../i18n/fr.json'), tr = makeT(fr);
  const pdf = await createPdf(PL, { title: 'Bulletin', fictionalLabel: tr('doc.fictional'), trialText: tr('trial.lead') + ' ' + tr('trial.text'), footerLabel: tr('doc.footer') });
  const p = pdf.newPage(); pdf.text(p, 'Élève : Awa DIALLO — Moyenne ≥ 10', 40, 700, { size: 12 });
  const f = path.join(os.tmpdir(), 'bulletin-test.pdf'); fs.writeFileSync(f, await pdf.save());
  const txt = execFileSync('pdftotext', [f, '-']).toString().replace(/\s+/g, ' ');
  assert.ok(txt.includes('DOCUMENT FICTIF — DÉMONSTRATION SIMINKOTECH')); assert.ok(txt.includes("VERSION D'ESSAI.")); assert.ok(txt.includes('Élève : Awa DIALLO')); assert.ok(txt.includes('>= 10'));
  assert.equal(pdf.pageCount(), 1); assert.match(execFileSync('pdfinfo', [f]).toString(), /Page size:\s+595\.\d+ x 841\.\d+ pts \(A4\)/);
});
test('traductions des modules : mêmes clés FR/EN, mêmes variables, pas de conflit avec le dictionnaire commun', () => {
  const dir = new URL('../../i18n/modules/', import.meta.url), common = J('../../i18n/fr.json');
  for (const id of new Set(fs.readdirSync(dir).map((f) => f.split('.')[0]))) {
    const a = J('../../i18n/modules/' + id + '.fr.json'), b = J('../../i18n/modules/' + id + '.en.json');
    assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), id);
    for (const k of Object.keys(a)) { assert.ok(!(k in common), 'conflit ' + k); assert.deepEqual((a[k].match(/\{\w+\}/g) || []).sort(), (b[k].match(/\{\w+\}/g) || []).sort(), k); }
    if (id === 'scolaire') { for (const sub of L.SUBJECTS) assert.ok(('sco.subj.' + sub.id) in a); for (const t of L.DEFAULT_RULES.thresholds) assert.ok(('sco.m.' + t.key) in a); }
  }
});
