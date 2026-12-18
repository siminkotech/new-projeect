import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../../src/modules/finance/logic.js';
import * as S from '../../src/modules/scolaire/logic.js';
import { rosterData } from '../../src/core/roster.js';

const stu = (classId) => ({ id: 'X-1', classId });
const empty = () => ({ version: 1, today: '2026-12-18', remise: {}, bourse: {}, payments: [], expenses: [], seq: { pay: 0, exp: 0 } });

test('socle partagé : mêmes élèves et matricules que la gestion scolaire', () => {
  const sc = S.initialData().classes.map((c) => ({ id: c.id, names: c.students.map((s) => s.name), ids: c.students.map((s) => s.id) }));
  const ro = rosterData().map((c) => ({ id: c.id, names: c.students.map((s) => s.name), ids: c.students.map((s) => s.id) }));
  assert.deepEqual(ro, sc);
});
test('scolarité nette : remise en %, bourse plafonnée, jamais négative (calculs faits à la main)', () => {
  const fee = { tuition: 900000 };
  assert.deepEqual(F.netTuition(fee, 0, 0), { remise: 0, bourse: 0, net: 900000 });
  assert.deepEqual(F.netTuition(fee, 10, 100000), { remise: 90000, bourse: 100000, net: 710000 });
  assert.deepEqual(F.netTuition(fee, 100, 50000), { remise: 900000, bourse: 0, net: 0 });
  assert.deepEqual(F.netTuition(fee, 0, 5000000), { remise: 0, bourse: 900000, net: 0 });
  assert.equal(F.netTuition({ tuition: 1000 }, 33, 0).remise, 330);
});
test('échéancier : somme exacte, reliquat sur la dernière tranche', () => {
  const d = empty(); d.remise['X-1'] = 0;
  let it = F.schedule(stu('c6a'), d); assert.deepEqual(it.map((i) => i.amount), [150000, 300000, 300000, 300000]);
  d.bourse['X-1'] = 100000; it = F.schedule(stu('c6a'), d); // net 800000 → 266666 ×2 + 266668
  assert.deepEqual(it.map((i) => i.amount), [150000, 266666, 266666, 266668]); assert.equal(it.slice(1).reduce((a, i) => a + i.amount, 0), 800000);
});
test('répartition des paiements : la plus ancienne échéance d’abord, crédit si trop-perçu', () => {
  const items = [{ amount: 100, due: '2026-09-01' }, { amount: 300, due: '2026-10-15' }, { amount: 300, due: '2027-01-15' }];
  let a = F.allocate(items, 250); assert.deepEqual(a.items.map((i) => i.paid), [100, 150, 0]); assert.deepEqual(a.items.map((i) => i.balance), [0, 150, 300]); assert.equal(a.credit, 0);
  a = F.allocate(items, 800); assert.equal(a.credit, 100); assert.deepEqual(F.allocate(items, 0).items.map((i) => i.paid), [0, 0, 0]);
});
test('statuts des échéances et des comptes', () => {
  const T = '2026-12-18';
  assert.equal(F.itemStatus({ balance: 0, paid: 5, due: '2026-01-01' }, T), 'paid');
  assert.equal(F.itemStatus({ balance: 5, paid: 0, due: '2026-12-17' }, T), 'overdue');
  assert.equal(F.itemStatus({ balance: 5, paid: 2, due: '2026-12-18' }, T), 'partial'); // échéance aujourd’hui : pas encore en retard
  assert.equal(F.itemStatus({ balance: 5, paid: 0, due: '2027-01-01' }, T), 'due');
  const d = empty(), s = { id: 'DEMO-6A-001', classId: 'c6a' };
  let a = F.account(s, d); assert.equal(a.billed, 1050000); assert.equal(a.overdue, 450000); assert.equal(a.status, 'late'); // inscription + T1 échues
  d.payments.push({ id: 'P-0001', studentId: s.id, amount: 450000, date: '2026-09-02', method: 'cash', ref: '' });
  a = F.account(s, d); assert.equal(a.overdue, 0); assert.equal(a.balance, 600000); assert.equal(a.status, 'pending');
  d.payments.push({ id: 'P-0002', studentId: s.id, amount: 600000, date: '2026-09-03', method: 'momo', ref: '' });
  a = F.account(s, d); assert.equal(a.balance, 0); assert.equal(a.status, 'ok');
});
test('validation d’un paiement : montant entier, ≤ solde, date non future, méthode, aucun numéro de carte ou de compte', () => {
  const d = empty(), id = 'DEMO-6A-001', base = { studentId: id, amount: '100000', date: '2026-12-01', method: 'cash', ref: 'DEMO-1' };
  assert.equal(F.validatePayment(base, d).ok, true); assert.equal(F.validatePayment(base, d).value.amount, 100000);
  assert.equal(F.validatePayment({ ...base, amount: '1 050 000' }, d).ok, true); // solde exact
  assert.equal(F.validatePayment({ ...base, amount: '1050001' }, d).errors.amount, 'fin.err.over');
  for (const a of ['0', '-5', '12,5', 'abc', '']) assert.equal(F.validatePayment({ ...base, amount: a }, d).errors.amount, 'fin.err.amount', a);
  assert.equal(F.validatePayment({ ...base, date: '2026-12-19' }, d).errors.date, 'fin.err.date');
  assert.equal(F.validatePayment({ ...base, date: '2026-02-30' }, d).errors.date, 'fin.err.date');
  assert.equal(F.validatePayment({ ...base, method: 'bitcoin' }, d).errors.method, 'fin.err.method');
  assert.equal(F.validatePayment({ ...base, studentId: 'nope' }, d).errors.student, 'fin.err.student');
  assert.equal(F.validatePayment({ ...base, ref: '4111 1111 1111 1111' }, d).errors.ref, 'fin.err.sensitive'); // carte de test valide (Luhn)
  assert.equal(F.validatePayment({ ...base, ref: '1234567890123456' }, d).errors.ref, 'fin.err.sensitive'); // 16 chiffres : refusé même sans Luhn
  assert.equal(F.validatePayment({ ...base, ref: 'MM-2026-77' }, d).ok, true);
});
test('validation d’une dépense et des remises/bourses', () => {
  const ok = { date: '2026-12-01', cat: 'supplies', label: 'Ramettes', amount: '45 000' };
  assert.equal(F.validateExpense(ok).ok, true); assert.equal(F.validateExpense({ ...ok, label: '  ' }).errors.label, 'fin.err.label');
  assert.equal(F.validateExpense({ ...ok, label: 'carte 4111111111111111' }).errors.label, 'fin.err.sensitive');
  assert.equal(F.validateExpense({ ...ok, cat: 'x' }).ok, false);
  assert.equal(F.parseDiscount('15'), 15); assert.equal(F.parseDiscount(''), 0); assert.equal(F.parseDiscount('101'), null); assert.equal(F.parseDiscount('1.5'), null);
  assert.equal(F.parseBursary('100000', 'c6a'), 100000); assert.equal(F.parseBursary('900001', 'c6a'), null); assert.equal(F.parseBursary('x', 'c6a'), null);
});
test('rapports : totaux cohérents entre eux (classes, méthodes, mois, comptes)', () => {
  const d = F.initialData(), t = F.totals(d), cr = F.classReport(d);
  assert.equal(cr.reduce((a, c) => a + c.billed, 0), t.billed); assert.equal(cr.reduce((a, c) => a + c.count, 0), 42);
  assert.equal(cr.reduce((a, c) => a + c.overdue, 0), t.overdue);
  assert.equal(Object.values(F.byMethod(d)).reduce((a, b) => a + b, 0), t.collected);
  assert.equal(Object.values(F.byCategory(d)).reduce((a, b) => a + b, 0), t.spent);
  const fl = F.monthlyFlows(d); assert.equal(fl.reduce((a, m) => a + m.in, 0), t.collected); assert.equal(fl.reduce((a, m) => a + m.out, 0), t.spent);
  assert.deepEqual(fl.map((m) => m.month), [...fl.map((m) => m.month)].sort()); assert.equal(t.net, t.collected - t.spent);
  assert.equal(t.late, F.overdueList(d).length); assert.equal(t.balance, t.billed - F.accounts(d).reduce((a, x) => a + Math.min(x.paid, x.billed), 0));
});
test('données fictives : reproductibles, jamais de trop-perçu, variées', () => {
  const a = F.initialData(), b = F.initialData(); assert.deepEqual(a, b);
  for (const x of F.accounts(a)) { assert.equal(x.credit, 0); assert.ok(x.paid <= x.billed); }
  const st = new Set(F.accounts(a).map((x) => x.status)); assert.ok(st.has('late') && st.has('ok') || st.has('pending'), [...st].join());
  assert.ok(a.payments.length > 40 && a.expenses.length > 10); assert.equal(new Set(a.payments.map((p) => p.id)).size, a.payments.length);
  a.payments.forEach((p) => { assert.ok(F.isDate(p.date) && p.date <= a.today); assert.equal(F.looksSensitive(p.ref), false); });
});
test('stockage : un jeu valide revient identique ; une donnée corrompue est rejetée ou nettoyée', () => {
  const a = F.initialData(); assert.deepEqual(F.sanitizeData(JSON.parse(JSON.stringify(a))), a);
  assert.equal(F.sanitizeData(null), null); assert.equal(F.sanitizeData({ version: 2 }), null);
  const bad = JSON.parse(JSON.stringify(a)); bad.payments[0].studentId = 'inconnu'; assert.equal(F.sanitizeData(bad), null);
  const dup = JSON.parse(JSON.stringify(a)); dup.payments[1].id = dup.payments[0].id; assert.equal(F.sanitizeData(dup), null);
  const card = JSON.parse(JSON.stringify(a)); card.payments[0].ref = '4111111111111111'; assert.equal(F.sanitizeData(card).payments[0].ref, '');
});
test('dates et numéro de reçu', () => {
  assert.equal(F.isDate('2026-02-29'), false); assert.equal(F.isDate('2028-02-29'), true); assert.equal(F.isDate('26-1-1'), false);
  assert.equal(F.addDays('2026-12-30', 3), '2027-01-02'); assert.equal(F.receiptNo({ id: 'P-0012', date: '2026-10-05' }), 'REC-2026-0012');
});
import fs from 'node:fs';
const J = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8')), SRC = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
test('traductions : toute clé utilisée par le module existe (y compris les clés construites)', () => {
  const d = J('../../i18n/modules/finance.fr.json'), src = SRC('../../src/modules/finance/index.js') + SRC('../../src/modules/finance/logic.js');
  for (const m of src.matchAll(/'(fin\.[a-z0-9_.]+)'/g)) if (!m[1].endsWith('.')) assert.ok(m[1] in d, m[1]);
  const need = { 'fin.method.': F.METHODS, 'fin.cat.': F.EXP_CATS, 'fin.status.': ['ok', 'late', 'pending'], 'fin.istate.': ['paid', 'overdue', 'partial', 'due'], 'fin.item.': ['reg', 't1', 't2', 't3'], 'fin.scen.': ['1', '2', '3'], 'fin.profile.': ['compta', 'direction', 'parent'], 'fin.tab.': ['dash', 'students', 'payments', 'expenses', 'reports'] };
  for (const [p, ks] of Object.entries(need)) for (const k of ks) assert.ok(p + k in d, p + k);
  for (const k of ['id', 'name', 'class', 'billed', 'paid', 'balance', 'overdue', 'status', 'actions', 'item', 'due', 'amount', 'rest', 'state', 'receipt', 'date', 'student', 'method', 'ref', 'cat', 'label', 'count', 'late', 'rate', 'month', 'in', 'out', 'net']) assert.ok('fin.col.' + k in d, k);
});
