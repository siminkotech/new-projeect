// Finance scolaire (démonstration) — logique pure, sans DOM : barème, échéancier, répartition des paiements, impayés, rapports, données fictives.
// Toutes les sommes sont des entiers en GNF (devise de l'établissement fictif). AUCUNE opération financière réelle.
import { mulberry32 } from '../../core/demo.js';
import { rosterData } from '../../core/roster.js';
import { containsCardNumber } from '../../core/whatsapp.js';
import { parseAmount } from '../../core/money.js';

export const DEMO_TODAY = '2026-12-18';
// EXEMPLE, À VALIDER PAR UN PROFESSIONNEL LOCAL : montants fictifs par classe, dates des échéances, tranches égales.
export const FEES = { c6a: { reg: 150000, tuition: 900000 }, c3b: { reg: 150000, tuition: 1200000 }, ctl: { reg: 200000, tuition: 1500000 } };
export const REG_DUE = '2026-09-01';
export const TRANCHE_DUES = ['2026-10-15', '2027-01-15', '2027-04-15'];
export const METHODS = ['cash', 'momo', 'card', 'transfer'];
export const EXP_CATS = ['salaries', 'supplies', 'maintenance', 'energy', 'other'];
export const MAX_AMOUNT = 1000000000;

export function isDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s))) return false;
  const [y, m, d] = String(s).split('-').map(Number), dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d && y >= 2000 && y <= 2100;
}
export function addDays(s, n) { const [y, m, d] = s.split('-').map(Number), dt = new Date(Date.UTC(y, m - 1, d + n)); return dt.toISOString().slice(0, 10); }
export const students = () => rosterData().flatMap((c) => c.students);
export const studentById = (id) => students().find((s) => s.id === id) || null;

// Scolarité nette = scolarité − remise (en %, arrondie à l'entier) − bourse (montant, plafonnée au reste à payer). Jamais négative.
export function netTuition(fee, remisePct, bourse) {
  const pct = Math.min(100, Math.max(0, Math.floor(Number(remisePct) || 0))), remise = Math.round((fee.tuition * pct) / 100);
  const bours = Math.min(Math.max(0, Math.floor(Number(bourse) || 0)), fee.tuition - remise);
  return { remise, bourse: bours, net: fee.tuition - remise - bours };
}
// Échéancier : inscription, puis 3 tranches ; le reliquat de la division va à la dernière tranche (la somme est toujours exacte).
export function schedule(student, data) {
  const fee = FEES[student.classId], n = netTuition(fee, data.remise[student.id], data.bourse[student.id]), q = Math.floor(n.net / 3);
  return [{ key: 'reg', due: REG_DUE, amount: fee.reg }, { key: 't1', due: TRANCHE_DUES[0], amount: q }, { key: 't2', due: TRANCHE_DUES[1], amount: q }, { key: 't3', due: TRANCHE_DUES[2], amount: n.net - 2 * q }];
}
// Les paiements remboursent les échéances dans l'ordre (la plus ancienne d'abord).
export function allocate(items, totalPaid) {
  let left = totalPaid;
  const out = items.map((it) => { const p = Math.min(it.amount, left); left -= p; return { ...it, paid: p, balance: it.amount - p }; });
  return { items: out, credit: left };
}
export function itemStatus(it, today) { return it.balance === 0 ? 'paid' : it.due < today ? 'overdue' : it.paid > 0 ? 'partial' : 'due'; }
export function account(student, data, today) {
  const day = today || data.today, pays = data.payments.filter((p) => p.studentId === student.id), totalPaid = pays.reduce((a, p) => a + p.amount, 0);
  const a = allocate(schedule(student, data), totalPaid), billed = a.items.reduce((x, i) => x + i.amount, 0);
  const items = a.items.map((i) => ({ ...i, status: itemStatus(i, day) })), overdue = items.filter((i) => i.status === 'overdue').reduce((x, i) => x + i.balance, 0);
  const balance = billed - totalPaid + a.credit; // a.credit > 0 si la bourse a été augmentée après paiement : le solde vaut alors 0
  return { student, items, billed, paid: totalPaid, balance: Math.max(0, balance), overdue, credit: a.credit, status: balance <= 0 ? 'ok' : overdue > 0 ? 'late' : 'pending', payments: pays };
}
export function accounts(data) { return students().map((s) => account(s, data)); }
export function overdueList(data) { return accounts(data).filter((a) => a.overdue > 0).sort((x, y) => y.overdue - x.overdue || x.student.name.localeCompare(y.student.name, 'fr')); }

export function classReport(data) {
  const acc = accounts(data);
  return rosterData().map((c) => {
    const rows = acc.filter((a) => a.student.classId === c.id), billed = rows.reduce((x, a) => x + a.billed, 0), paid = rows.reduce((x, a) => x + Math.min(a.paid, a.billed), 0);
    return { id: c.id, name: c.name, count: rows.length, billed, paid, balance: billed - paid, overdue: rows.reduce((x, a) => x + a.overdue, 0), late: rows.filter((a) => a.status === 'late').length, rate: billed ? Math.round((paid / billed) * 100) : 0 };
  });
}
export function byMethod(data) { const m = {}; for (const k of METHODS) m[k] = 0; for (const p of data.payments) m[p.method] += p.amount; return m; }
export function byCategory(data) { const m = {}; for (const k of EXP_CATS) m[k] = 0; for (const e of data.expenses) m[e.cat] += e.amount; return m; }
// Flux par mois (AAAA-MM), trié : encaissements (paiements) et dépenses.
export function monthlyFlows(data) {
  const m = new Map(), get = (k) => { if (!m.has(k)) m.set(k, { month: k, in: 0, out: 0 }); return m.get(k); };
  for (const p of data.payments) get(p.date.slice(0, 7)).in += p.amount;
  for (const e of data.expenses) get(e.date.slice(0, 7)).out += e.amount;
  return [...m.values()].sort((a, b) => a.month.localeCompare(b.month));
}
export function totals(data) {
  const acc = accounts(data), billed = acc.reduce((x, a) => x + a.billed, 0), collected = data.payments.reduce((x, p) => x + p.amount, 0), spent = data.expenses.reduce((x, e) => x + e.amount, 0);
  return { billed, collected, balance: acc.reduce((x, a) => x + a.balance, 0), overdue: acc.reduce((x, a) => x + a.overdue, 0), spent, net: collected - spent, rate: billed ? Math.round((Math.min(collected, billed) / billed) * 100) : 0, late: acc.filter((a) => a.status === 'late').length, students: acc.length };
}

// Aucun numéro de carte ni de compte : détection d'un numéro de carte valide (Luhn) ou de toute suite de 13 chiffres ou plus.
export function looksSensitive(text) { const s = String(text == null ? '' : text); return containsCardNumber(s) || /\d(?:[ -]?\d){12,}/.test(s); }
export const cleanText = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max || 60);
const wholeAmount = (text) => { const v = parseAmount(text); return v != null && Number.isInteger(v) && v > 0 && v <= MAX_AMOUNT ? v : null; };

// Retourne { ok, errors: { champ: clé }, value }. Le paiement ne peut pas dépasser le solde de l'élève.
export function validatePayment(input, data) {
  const errors = {}, student = studentById(input.studentId);
  if (!student) errors.student = 'fin.err.student';
  const amount = wholeAmount(input.amount);
  if (amount == null) errors.amount = 'fin.err.amount';
  else if (student && amount > account(student, data).balance) errors.amount = 'fin.err.over';
  if (!isDate(input.date) || input.date > data.today) errors.date = 'fin.err.date';
  if (!METHODS.includes(input.method)) errors.method = 'fin.err.method';
  const ref = cleanText(input.ref, 40);
  if (looksSensitive(ref)) errors.ref = 'fin.err.sensitive';
  return { ok: !Object.keys(errors).length, errors, value: { studentId: input.studentId, amount, date: input.date, method: input.method, ref } };
}
export function validateExpense(input) {
  const errors = {}, amount = wholeAmount(input.amount), label = cleanText(input.label, 60);
  if (amount == null) errors.amount = 'fin.err.amount';
  if (!isDate(input.date)) errors.date = 'fin.err.date';
  if (!EXP_CATS.includes(input.cat)) errors.cat = 'fin.err.method';
  if (!label) errors.label = 'fin.err.label'; else if (looksSensitive(label)) errors.label = 'fin.err.sensitive';
  return { ok: !Object.keys(errors).length, errors, value: { date: input.date, cat: input.cat, label, amount } };
}
// Remise (0 à 100 %, entier) et bourse (entier, de 0 à la scolarité) ; retourne la valeur propre ou null.
export function parseDiscount(text) { const s = String(text == null ? '' : text).trim(); if (s === '') return 0; return /^\d{1,3}$/.test(s) && Number(s) <= 100 ? Number(s) : null; }
export function parseBursary(text, classId) { const s = String(text == null ? '' : text).trim(); if (s === '') return 0; const v = parseAmount(s); return v != null && Number.isInteger(v) && v >= 0 && v <= FEES[classId].tuition ? v : null; }
export const receiptNo = (p) => 'REC-' + p.date.slice(0, 4) + '-' + p.id.replace(/\D/g, '').padStart(4, '0');

// Jeu de données fictif reproductible : mêmes paiements et mêmes dépenses à chaque réinitialisation.
export function initialData() {
  const rand = mulberry32(8801), data = { version: 1, today: DEMO_TODAY, remise: {}, bourse: {}, payments: [], expenses: [], seq: { pay: 0, exp: 0 } };
  const all = students();
  for (const s of all) { const r = rand(); if (r < 0.1) data.remise[s.id] = rand() < 0.5 ? 10 : 20; else if (r < 0.16) data.bourse[s.id] = 100000 * (1 + Math.floor(rand() * 3)); }
  const methods = ['cash', 'cash', 'momo', 'momo', 'card', 'transfer'];
  const pay = (s, amount, date) => { if (amount <= 0) return; data.seq.pay++; data.payments.push({ id: 'P-' + String(data.seq.pay).padStart(4, '0'), studentId: s.id, amount, date, method: methods[Math.floor(rand() * methods.length)], ref: 'DEMO-' + String(data.seq.pay).padStart(4, '0') }); };
  for (const s of all) {
    const items = schedule(s, data), r = rand(), k = r < 0.15 ? 0 : r < 0.6 ? 1 : r < 0.85 ? 2 : 3, early = (due) => { const d = addDays(due, -Math.floor(rand() * 12)); return d > DEMO_TODAY ? DEMO_TODAY : d; };
    if (rand() < 0.92) pay(s, items[0].amount, addDays(REG_DUE, -Math.floor(rand() * 10)));
    for (let j = 0; j < k; j++) pay(s, items[1 + j].amount, early(items[1 + j].due));
    if (k < 3 && k > 0 && rand() < 0.25) pay(s, Math.floor(items[1 + k].amount / 2 / 1000) * 1000, DEMO_TODAY);
  }
  const labels = { salaries: 'Salaires du personnel (fictif)', supplies: 'Fournitures de bureau (fictif)', maintenance: 'Entretien des locaux (fictif)', energy: 'Électricité et eau (fictif)', other: 'Divers (fictif)' };
  const months = ['2026-09', '2026-10', '2026-11', '2026-12'];
  for (const mo of months) for (const cat of EXP_CATS) {
    if (cat !== 'salaries' && cat !== 'energy' && rand() < 0.45) continue;
    const base = { salaries: 3200000, supplies: 350000, maintenance: 600000, energy: 450000, other: 200000 }[cat];
    data.seq.exp++; data.expenses.push({ id: 'E-' + String(data.seq.exp).padStart(3, '0'), date: mo + '-' + String(5 + Math.floor(rand() * 20)).padStart(2, '0'), cat, label: labels[cat], amount: Math.round((base * (0.85 + rand() * 0.3)) / 5000) * 5000 });
  }
  data.payments.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  return data;
}
// Données lues depuis le stockage : on ne fait confiance à rien (structure, bornes, identifiants connus).
export function sanitizeData(raw) {
  try {
    if (!raw || raw.version !== 1 || !Array.isArray(raw.payments) || !Array.isArray(raw.expenses) || raw.payments.length > 5000 || raw.expenses.length > 5000) return null;
    const ids = new Set(students().map((s) => s.id)), byId = Object.fromEntries(students().map((s) => [s.id, s]));
    const data = { version: 1, today: isDate(raw.today) ? raw.today : DEMO_TODAY, remise: {}, bourse: {}, payments: [], expenses: [], seq: { pay: 0, exp: 0 } };
    for (const id of Object.keys(raw.remise || {})) if (ids.has(id)) { const v = Number(raw.remise[id]); if (Number.isInteger(v) && v > 0 && v <= 100) data.remise[id] = v; }
    for (const id of Object.keys(raw.bourse || {})) if (ids.has(id)) { const v = Number(raw.bourse[id]); if (Number.isInteger(v) && v > 0 && v <= FEES[byId[id].classId].tuition) data.bourse[id] = v; }
    const seen = new Set();
    for (const p of raw.payments) {
      if (!p || !ids.has(p.studentId) || !Number.isInteger(p.amount) || p.amount <= 0 || p.amount > MAX_AMOUNT || !isDate(p.date) || !METHODS.includes(p.method) || typeof p.id !== 'string' || !/^P-\d{4,}$/.test(p.id) || seen.has(p.id)) return null;
      seen.add(p.id); data.payments.push({ id: p.id, studentId: p.studentId, amount: p.amount, date: p.date, method: p.method, ref: looksSensitive(p.ref) ? '' : cleanText(p.ref, 40) });
    }
    const seenE = new Set();
    for (const e of raw.expenses) {
      if (!e || !Number.isInteger(e.amount) || e.amount <= 0 || e.amount > MAX_AMOUNT || !isDate(e.date) || !EXP_CATS.includes(e.cat) || typeof e.id !== 'string' || !/^E-\d{3,}$/.test(e.id) || seenE.has(e.id)) return null;
      seenE.add(e.id); data.expenses.push({ id: e.id, date: e.date, cat: e.cat, label: looksSensitive(e.label) ? '' : cleanText(e.label, 60), amount: e.amount });
    }
    data.seq.pay = Math.max(Number(raw.seq && raw.seq.pay) || 0, ...data.payments.map((p) => Number(p.id.slice(2))), 0);
    data.seq.exp = Math.max(Number(raw.seq && raw.seq.exp) || 0, ...data.expenses.map((e) => Number(e.id.slice(2))), 0);
    return data;
  } catch { return null; }
}
