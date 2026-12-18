// Finance scolaire (démonstration) — logique pure, sans DOM : barème, échéancier, répartition des paiements, impayés, rapports, données fictives.
// Toutes les sommes sont des entiers en GNF (devise de l'établissement fictif). AUCUNE opération financière réelle.
import { mulberry32 } from '/lab/core.f18606d8b0.js';
import { rosterData } from '/lab/core.f18606d8b0.js';
import { containsCardNumber } from '/lab/core.f18606d8b0.js';
import { parseAmount } from '/lab/core.f18606d8b0.js';

const DEMO_TODAY = '2026-12-18';
// EXEMPLE, À VALIDER PAR UN PROFESSIONNEL LOCAL : montants fictifs par classe, dates des échéances, tranches égales.
const FEES = { c6a: { reg: 150000, tuition: 900000 }, c3b: { reg: 150000, tuition: 1200000 }, ctl: { reg: 200000, tuition: 1500000 } };
const REG_DUE = '2026-09-01';
const TRANCHE_DUES = ['2026-10-15', '2027-01-15', '2027-04-15'];
const METHODS = ['cash', 'momo', 'card', 'transfer'];
const EXP_CATS = ['salaries', 'supplies', 'maintenance', 'energy', 'other'];
const MAX_AMOUNT = 1000000000;

function isDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s))) return false;
  const [y, m, d] = String(s).split('-').map(Number), dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d && y >= 2000 && y <= 2100;
}
function addDays(s, n) { const [y, m, d] = s.split('-').map(Number), dt = new Date(Date.UTC(y, m - 1, d + n)); return dt.toISOString().slice(0, 10); }
const students = () => rosterData().flatMap((c) => c.students);
const studentById = (id) => students().find((s) => s.id === id) || null;

// Scolarité nette = scolarité − remise (en %, arrondie à l'entier) − bourse (montant, plafonnée au reste à payer). Jamais négative.
function netTuition(fee, remisePct, bourse) {
  const pct = Math.min(100, Math.max(0, Math.floor(Number(remisePct) || 0))), remise = Math.round((fee.tuition * pct) / 100);
  const bours = Math.min(Math.max(0, Math.floor(Number(bourse) || 0)), fee.tuition - remise);
  return { remise, bourse: bours, net: fee.tuition - remise - bours };
}
// Échéancier : inscription, puis 3 tranches ; le reliquat de la division va à la dernière tranche (la somme est toujours exacte).
function schedule(student, data) {
  const fee = FEES[student.classId], n = netTuition(fee, data.remise[student.id], data.bourse[student.id]), q = Math.floor(n.net / 3);
  return [{ key: 'reg', due: REG_DUE, amount: fee.reg }, { key: 't1', due: TRANCHE_DUES[0], amount: q }, { key: 't2', due: TRANCHE_DUES[1], amount: q }, { key: 't3', due: TRANCHE_DUES[2], amount: n.net - 2 * q }];
}
// Les paiements remboursent les échéances dans l'ordre (la plus ancienne d'abord).
function allocate(items, totalPaid) {
  let left = totalPaid;
  const out = items.map((it) => { const p = Math.min(it.amount, left); left -= p; return { ...it, paid: p, balance: it.amount - p }; });
  return { items: out, credit: left };
}
function itemStatus(it, today) { return it.balance === 0 ? 'paid' : it.due < today ? 'overdue' : it.paid > 0 ? 'partial' : 'due'; }
function account(student, data, today) {
  const day = today || data.today, pays = data.payments.filter((p) => p.studentId === student.id), totalPaid = pays.reduce((a, p) => a + p.amount, 0);
  const a = allocate(schedule(student, data), totalPaid), billed = a.items.reduce((x, i) => x + i.amount, 0);
  const items = a.items.map((i) => ({ ...i, status: itemStatus(i, day) })), overdue = items.filter((i) => i.status === 'overdue').reduce((x, i) => x + i.balance, 0);
  const balance = billed - totalPaid + a.credit; // a.credit > 0 si la bourse a été augmentée après paiement : le solde vaut alors 0
  return { student, items, billed, paid: totalPaid, balance: Math.max(0, balance), overdue, credit: a.credit, status: balance <= 0 ? 'ok' : overdue > 0 ? 'late' : 'pending', payments: pays };
}
function accounts(data) { return students().map((s) => account(s, data)); }
function overdueList(data) { return accounts(data).filter((a) => a.overdue > 0).sort((x, y) => y.overdue - x.overdue || x.student.name.localeCompare(y.student.name, 'fr')); }

function classReport(data) {
  const acc = accounts(data);
  return rosterData().map((c) => {
    const rows = acc.filter((a) => a.student.classId === c.id), billed = rows.reduce((x, a) => x + a.billed, 0), paid = rows.reduce((x, a) => x + Math.min(a.paid, a.billed), 0);
    return { id: c.id, name: c.name, count: rows.length, billed, paid, balance: billed - paid, overdue: rows.reduce((x, a) => x + a.overdue, 0), late: rows.filter((a) => a.status === 'late').length, rate: billed ? Math.round((paid / billed) * 100) : 0 };
  });
}
function byMethod(data) { const m = {}; for (const k of METHODS) m[k] = 0; for (const p of data.payments) m[p.method] += p.amount; return m; }
function byCategory(data) { const m = {}; for (const k of EXP_CATS) m[k] = 0; for (const e of data.expenses) m[e.cat] += e.amount; return m; }
// Flux par mois (AAAA-MM), trié : encaissements (paiements) et dépenses.
function monthlyFlows(data) {
  const m = new Map(), get = (k) => { if (!m.has(k)) m.set(k, { month: k, in: 0, out: 0 }); return m.get(k); };
  for (const p of data.payments) get(p.date.slice(0, 7)).in += p.amount;
  for (const e of data.expenses) get(e.date.slice(0, 7)).out += e.amount;
  return [...m.values()].sort((a, b) => a.month.localeCompare(b.month));
}
function totals(data) {
  const acc = accounts(data), billed = acc.reduce((x, a) => x + a.billed, 0), collected = data.payments.reduce((x, p) => x + p.amount, 0), spent = data.expenses.reduce((x, e) => x + e.amount, 0);
  return { billed, collected, balance: acc.reduce((x, a) => x + a.balance, 0), overdue: acc.reduce((x, a) => x + a.overdue, 0), spent, net: collected - spent, rate: billed ? Math.round((Math.min(collected, billed) / billed) * 100) : 0, late: acc.filter((a) => a.status === 'late').length, students: acc.length };
}

// Aucun numéro de carte ni de compte : détection d'un numéro de carte valide (Luhn) ou de toute suite de 13 chiffres ou plus.
function looksSensitive(text) { const s = String(text == null ? '' : text); return containsCardNumber(s) || /\d(?:[ -]?\d){12,}/.test(s); }
const cleanText = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max || 60);
const wholeAmount = (text) => { const v = parseAmount(text); return v != null && Number.isInteger(v) && v > 0 && v <= MAX_AMOUNT ? v : null; };

// Retourne { ok, errors: { champ: clé }, value }. Le paiement ne peut pas dépasser le solde de l'élève.
function validatePayment(input, data) {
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
function validateExpense(input) {
  const errors = {}, amount = wholeAmount(input.amount), label = cleanText(input.label, 60);
  if (amount == null) errors.amount = 'fin.err.amount';
  if (!isDate(input.date)) errors.date = 'fin.err.date';
  if (!EXP_CATS.includes(input.cat)) errors.cat = 'fin.err.method';
  if (!label) errors.label = 'fin.err.label'; else if (looksSensitive(label)) errors.label = 'fin.err.sensitive';
  return { ok: !Object.keys(errors).length, errors, value: { date: input.date, cat: input.cat, label, amount } };
}
// Remise (0 à 100 %, entier) et bourse (entier, de 0 à la scolarité) ; retourne la valeur propre ou null.
function parseDiscount(text) { const s = String(text == null ? '' : text).trim(); if (s === '') return 0; return /^\d{1,3}$/.test(s) && Number(s) <= 100 ? Number(s) : null; }
function parseBursary(text, classId) { const s = String(text == null ? '' : text).trim(); if (s === '') return 0; const v = parseAmount(s); return v != null && Number.isInteger(v) && v >= 0 && v <= FEES[classId].tuition ? v : null; }
const receiptNo = (p) => 'REC-' + p.date.slice(0, 4) + '-' + p.id.replace(/\D/g, '').padStart(4, '0');

// Jeu de données fictif reproductible : mêmes paiements et mêmes dépenses à chaque réinitialisation.
function initialData() {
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
function sanitizeData(raw) {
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

import { h, clear } from '/lab/core.f18606d8b0.js';
import { idb } from '/lab/core.f18606d8b0.js';
import { loadScript, saveBlob, toCsv, slug } from '/lab/core.f18606d8b0.js';
import { createPdf } from '/lab/core.f18606d8b0.js';
import { format } from '/lab/core.f18606d8b0.js';

const KEY = 'finance:v1', PAGE = 10, TABS = ['dash', 'students', 'payments', 'expenses', 'reports'], PARENT_STUDENT = 'DEMO-3B-001';

export async function mount(root, ctx) {
  const t = (k, v) => ctx.t(k, v), L = () => ctx.lang();
  let data = sanitizeData(await idb.get(KEY, null)) || initialData();
  let role = 'compta', tab = 'dash', sel = null, armed = null, armTimer = null, saveTimer = null, status = { kind: '', text: '' };
  const flt = { q: '', cls: '', st: '', page: 1, mpage: 1, method: '' }, pdraft = { studentId: '', amount: '', date: data.today, method: 'cash', ref: '' }, edraft = { date: data.today, cat: 'supplies', label: '', amount: '' };
  const money = (x) => format(x, 'GNF', L()), canWrite = () => role === 'compta';
  const tabsFor = () => (role === 'parent' ? ['students'] : TABS);
  const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  function setStatus(kind, text) { status = { kind, text }; const el = root.querySelector('#fin-status'); if (el) { el.setAttribute('data-kind', kind); el.textContent = text; } }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => { await idb.set(KEY, data); setStatus(idb.backend() === 'memoire' ? 'error' : 'ok', idb.backend() === 'memoire' ? t('fin.storage.warn') : t('fin.saved')); }, 250);
  }
  // Confirmation en deux clics pour les actions destructrices (4 secondes pour confirmer).
  function arm(id, btn, label, confirmLabel, action) {
    if (armed !== id) { armed = id; btn.textContent = confirmLabel; clearTimeout(armTimer); armTimer = setTimeout(() => { armed = null; btn.textContent = label; }, 4000); return; }
    clearTimeout(armTimer); armed = null; action();
  }
  const tbl = (caption, heads, rows, cls) => h('div', { class: 'tw' }, h('table', { class: 'dt' + (cls ? ' ' + cls : '') }, h('caption', {}, caption), h('thead', {}, h('tr', {}, heads.map((x) => h('th', { scope: 'col' }, x)))), h('tbody', {}, rows)));
  const td = (v, n) => h('td', { class: n ? 'n' : null }, v);
  const kpi = (k, v) => h('div', { class: 'kpi' }, h('span', { class: 'kpi-v' }, v), h('span', { class: 'kpi-l' }, t(k)));
  const pager = (total, page, set) => {
    const pages = Math.max(1, Math.ceil(total / PAGE));
    return h('div', { class: 'pager' }, h('button', { type: 'button', class: 'btn small ghost', disabled: page <= 1 ? true : null, onclick: () => set(page - 1) }, t('fin.page.prev')), h('span', { class: 'hint', 'aria-live': 'polite' }, t('fin.page.info', { page, pages, total })), h('button', { type: 'button', class: 'btn small ghost', disabled: page >= pages ? true : null, onclick: () => set(page + 1) }, t('fin.page.next')));
  };
  const field = (id, label, control, err) => h('div', { class: 'field' }, h('label', { for: id }, label), control, err ? h('p', { class: 'err', role: 'alert' }, t(err)) : null);
  const sel2 = (id, opts, value, onchange) => { const s = h('select', { id }, opts.map((o) => h('option', { value: o[0], selected: o[0] === value ? true : null }, o[1]))); s.addEventListener('change', () => onchange(s.value)); return s; };
  const meterRow = (label, value, max, text) => h('div', { class: 'mrow' }, h('span', { class: 'mlab' }, label), h('meter', { min: '0', max: String(Math.max(1, max)), value: String(Math.max(0, value)), 'aria-label': label + ' : ' + text }), h('span', { class: 'mval' }, text));

  // ---------- documents ----------
  async function openPdf(title, build, file) {
    setStatus('', t('fin.pdf.loading'));
    try {
      await loadScript(ctx.pdfUrl);
      const pdf = await createPdf(window.PDFLib, { title, fictionalLabel: t('doc.fictional'), trialText: t('trial.lead') + ' ' + t('trial.text'), footerLabel: t('doc.footer') });
      build(pdf); saveBlob(await pdf.save(), file, 'application/pdf'); setStatus('ok', t('fin.pdf.done', { file }));
    } catch (e) { console.error(e); setStatus('error', t('fin.pdf.error')); }
  }
  const head = (pdf, p, title, sub) => { let y = pdf.H - 78; pdf.text(p, title, pdf.M, y, { size: 20, bold: true }); y -= 20; pdf.text(p, sub, pdf.M, y, { size: 11, color: pdf.gray }); y -= 12; pdf.line(p, pdf.M, y, pdf.W - pdf.M, y); return y - 24; };
  function receiptPdf(pay) {
    const s = studentById(pay.studentId), a = account(s, data), cls = roster(s.classId);
    return openPdf(t('fin.pdf.receipt') + ' ' + receiptNo(pay), (pdf) => {
      const p = pdf.newPage(), { M, W } = pdf; let y = head(pdf, p, t('fin.pdf.receipt'), t('fin.school'));
      const row = (k, v, big) => { pdf.text(p, k, M, y, { size: 11, color: pdf.gray }); pdf.text(p, v, M + 170, y, { size: big ? 15 : 11, bold: !!big }); y -= big ? 26 : 19; };
      row(t('fin.pdf.number'), receiptNo(pay)); row(t('fin.col.date'), pay.date); row(t('fin.col.student'), s.name + ' (' + s.id + ')'); row(t('fin.col.class'), cls);
      row(t('fin.col.method'), t('fin.method.' + pay.method)); row(t('fin.col.ref'), pay.ref || '—'); y -= 6; row(t('fin.col.amount'), money(pay.amount), true);
      pdf.line(p, M, y, W - M, y); y -= 20; row(t('fin.pdf.balance'), money(a.balance)); y -= 10; pdf.lines(p, t('fin.pdf.note'), M, y, W - 2 * M, { size: 8, color: pdf.gray });
    }, t('fin.pdf.receipt.file') + '-' + receiptNo(pay) + '.pdf');
  }
  const roster = (classId) => ({ c6a: '6e A', c3b: '3e B', ctl: 'Tle S1' }[classId]);
  function invoicePdf(s) {
    const a = account(s, data), n = netTuition(FEES[s.classId], data.remise[s.id], data.bourse[s.id]);
    return openPdf(t('fin.pdf.invoice') + ' — ' + s.name, (pdf) => {
      const p = pdf.newPage(), { M, W } = pdf; let y = head(pdf, p, t('fin.pdf.invoice'), t('fin.school') + ' — ' + t('fin.year'));
      pdf.text(p, s.name + ' (' + s.id + ')', M, y, { size: 12, bold: true }); pdf.text(p, roster(s.classId), W - M - 70, y, { size: 11 }); y -= 28;
      const X = [M + 6, M + 190, M + 280, M + 370, M + 450]; pdf.rect(p, M, y - 6, W - 2 * M, 22, pdf.rgb(0.91, 0.95, 0.98));
      [t('fin.col.item'), t('fin.col.due'), t('fin.col.amount'), t('fin.col.paid'), t('fin.col.rest')].forEach((x, i) => pdf.text(p, x, X[i], y, { size: 10, bold: true })); y -= 24;
      for (const it of a.items) { pdf.text(p, t('fin.item.' + it.key), X[0], y, { size: 10 }); pdf.text(p, it.due, X[1], y, { size: 10 }); [it.amount, it.paid, it.balance].forEach((v, i) => pdf.text(p, money(v), X[2 + i], y, { size: 9 })); y -= 8; pdf.line(p, M, y, W - M, y); y -= 15; }
      y -= 8; if (n.remise) { pdf.text(p, t('fin.pdf.discount') + ' : ' + money(n.remise), M, y, { size: 10 }); y -= 15; } if (n.bourse) { pdf.text(p, t('fin.pdf.bursary') + ' : ' + money(n.bourse), M, y, { size: 10 }); y -= 15; }
      y -= 6; pdf.text(p, t('fin.pdf.total') + ' : ' + money(a.billed), M, y, { size: 12, bold: true }); y -= 18; pdf.text(p, t('fin.pdf.paid') + ' : ' + money(a.paid), M, y, { size: 12 }); y -= 18; pdf.text(p, t('fin.pdf.balance') + ' : ' + money(a.balance), M, y, { size: 13, bold: true }); y -= 28;
      pdf.lines(p, t('fin.pdf.rules'), M, y, W - 2 * M, { size: 8, color: pdf.gray });
    }, t('fin.pdf.invoice.file') + '-' + slug(s.name) + '.pdf');
  }
  function reportPdf() {
    const tt = totals(data), cr = classReport(data);
    return openPdf(t('fin.pdf.report'), (pdf) => {
      const p = pdf.newPage(), { M, W } = pdf; let y = head(pdf, p, t('fin.pdf.report'), t('fin.school') + ' — ' + t('fin.pdf.asof', { date: data.today }));
      for (const [k, v] of [['fin.kpi.billed', tt.billed], ['fin.kpi.collected', tt.collected], ['fin.kpi.balance', tt.balance], ['fin.kpi.overdue', tt.overdue], ['fin.kpi.spent', tt.spent], ['fin.kpi.net', tt.net]]) { pdf.text(p, t(k), M, y, { size: 11, color: pdf.gray }); pdf.text(p, money(v), M + 200, y, { size: 12, bold: true }); y -= 20; }
      pdf.text(p, t('fin.kpi.rate') + ' : ' + tt.rate + ' %', M, y, { size: 11 }); y -= 30;
      const X = [M + 6, M + 100, M + 240, M + 380]; pdf.rect(p, M, y - 6, W - 2 * M, 22, pdf.rgb(0.91, 0.95, 0.98));
      [t('fin.col.class'), t('fin.col.billed'), t('fin.col.paid'), t('fin.col.rate')].forEach((x, i) => pdf.text(p, x, X[i], y, { size: 10, bold: true })); y -= 24;
      for (const c of cr) { pdf.text(p, c.name, X[0], y, { size: 10 }); pdf.text(p, money(c.billed), X[1], y, { size: 10 }); pdf.text(p, money(c.paid), X[2], y, { size: 10 }); pdf.text(p, c.rate + ' %', X[3], y, { size: 10 }); y -= 18; }
      y -= 14; pdf.lines(p, t('fin.pdf.rules'), M, y, W - 2 * M, { size: 8, color: pdf.gray });
    }, t('fin.pdf.report.file') + '.pdf');
  }
  function csv(name, head2, body) { const file = t(name) + '.csv'; saveBlob(toCsv([head2].concat(body), L()), file, 'text/csv;charset=utf-8'); setStatus('ok', t('fin.csv.done', { file })); }
  const exportPayments = () => csv('fin.csv.payments', [t('fin.col.receipt'), t('fin.col.date'), t('fin.col.id'), t('fin.col.student'), t('fin.col.method'), t('fin.col.ref'), t('fin.col.amount')], [...data.payments].sort((a, b) => a.date.localeCompare(b.date)).map((p) => [receiptNo(p), p.date, p.studentId, studentById(p.studentId).name, t('fin.method.' + p.method), p.ref, p.amount]));
  const exportOverdue = () => csv('fin.csv.overdue', [t('fin.col.id'), t('fin.col.student'), t('fin.col.class'), t('fin.col.billed'), t('fin.col.paid'), t('fin.col.overdue'), t('fin.col.balance')], overdueList(data).map((a) => [a.student.id, a.student.name, roster(a.student.classId), a.billed, a.paid, a.overdue, a.balance]));

  // ---------- onglets ----------
  function dash() {
    const tt = totals(data), fl = monthlyFlows(data), max = Math.max(1, ...fl.flatMap((m) => [m.in, m.out])), od = overdueList(data).slice(0, 5);
    const box = h('div', {});
    box.append(h('div', { class: 'kpis' }, kpi('fin.kpi.billed', money(tt.billed)), kpi('fin.kpi.collected', money(tt.collected)), kpi('fin.kpi.balance', money(tt.balance)), kpi('fin.kpi.overdue', money(tt.overdue)), kpi('fin.kpi.rate', tt.rate + ' %'), kpi('fin.kpi.late', String(tt.late)), kpi('fin.kpi.spent', money(tt.spent)), kpi('fin.kpi.net', money(tt.net))));
    box.append(h('h4', {}, t('fin.chart.title')), h('div', { class: 'chart' }, fl.map((m) => h('div', { class: 'cmonth' }, h('strong', {}, m.month), meterRow(t('fin.chart.in'), m.in, max, money(m.in)), meterRow(t('fin.chart.out'), m.out, max, money(m.out))))));
    const notif = h('ul', { class: 'notifs' }, od.length ? od.map((a) => h('li', {}, t('fin.notif.item', { name: a.student.name, class: roster(a.student.classId), amount: money(a.overdue) }), ' ', canWrite() || role === 'direction' ? h('button', { type: 'button', class: 'linkish', onclick: () => go('students', a.student.id) }, t('fin.notif.view')) : null)) : [h('li', {}, t('fin.notif.none'))]);
    box.append(h('h4', {}, t('fin.notif.title')), notif);
    const sc = h('details', { class: 'rules', open: true }, h('summary', {}, t('fin.scen.title')), h('ol', {}, [1, 2, 3].map((n) => h('li', {}, t('fin.scen.' + n)))), canWrite() && od.length ? h('button', { type: 'button', class: 'btn small', id: 'fin-scen1', onclick: () => { const a = od[0]; Object.assign(pdraft, { studentId: a.student.id, amount: String(a.overdue), date: data.today, method: 'momo', ref: '' }); go('payments'); } }, t('fin.scen.go')) : null);
    box.append(sc);
    return box;
  }
  function students2() {
    const box = h('div', {}), list = accounts(data).filter((a) => (role !== 'parent' || a.student.id === PARENT_STUDENT) && (!flt.cls || a.student.classId === flt.cls) && (!flt.st || a.status === flt.st) && (!flt.q || norm(a.student.name + ' ' + a.student.id).includes(norm(flt.q))));
    if (role !== 'parent') {
      const q = h('input', { id: 'fin-q', type: 'search', value: flt.q, autocomplete: 'off', maxlength: '40' });
      q.addEventListener('input', () => { flt.q = q.value; flt.page = 1; renderPanel(true); });
      box.append(h('div', { class: 'demo-bar' }, field('fin-q', t('fin.filter.q'), q), field('fin-fc', t('fin.filter.class'), sel2('fin-fc', [['', t('fin.filter.all')]].concat(['c6a', 'c3b', 'ctl'].map((c) => [c, roster(c)])), flt.cls, (v) => { flt.cls = v; flt.page = 1; renderPanel(); })), field('fin-fs', t('fin.filter.status'), sel2('fin-fs', [['', t('fin.filter.all')], ['ok', t('fin.status.ok')], ['late', t('fin.status.late')], ['pending', t('fin.status.pending')]], flt.st, (v) => { flt.st = v; flt.page = 1; renderPanel(); }))));
    }
    const page = list.slice((flt.page - 1) * PAGE, flt.page * PAGE);
    box.append(list.length ? tbl(t('fin.students.caption'), ['id', 'name', 'class', 'billed', 'paid', 'balance', 'overdue', 'status', 'actions'].map((k) => t('fin.col.' + k)), page.map((a) => h('tr', { class: a.student.id === sel ? 'sel' : null }, td(a.student.id), h('th', { scope: 'row' }, a.student.name), td(roster(a.student.classId)), td(money(a.billed), 1), td(money(a.paid), 1), td(money(a.balance), 1), td(a.overdue ? money(a.overdue) : '—', 1), td(t('fin.status.' + a.status)), td(h('button', { type: 'button', class: 'btn small', 'aria-label': t('fin.btn.detail.for', { name: a.student.name }), onclick: () => { sel = a.student.id; renderPanel(); const d = root.querySelector('#fin-detail'); if (d) d.scrollIntoView({ block: 'nearest' }); } }, t('fin.btn.detail')))))) : h('p', { class: 'hint' }, t('fin.empty.students')));
    if (role !== 'parent') box.append(pager(list.length, flt.page, (p) => { flt.page = p; renderPanel(); }));
    const s = sel && studentById(sel); box.append(h('div', { id: 'fin-detail', class: 'editor' }, s ? detail(s) : h('p', { class: 'hint' }, t('fin.detail.none'))));
    return box;
  }
  function detail(s) {
    const a = account(s, data), n = netTuition(FEES[s.classId], data.remise[s.id], data.bourse[s.id]), box = h('div', {});
    box.append(h('h3', {}, t('fin.detail.title', { name: s.name })), tbl(t('fin.detail.caption'), ['item', 'due', 'amount', 'paid', 'rest', 'state'].map((k) => t('fin.col.' + k)), a.items.map((it) => h('tr', {}, h('th', { scope: 'row' }, t('fin.item.' + it.key)), td(it.due), td(money(it.amount), 1), td(money(it.paid), 1), td(money(it.balance), 1), td(t('fin.istate.' + it.status))))));
    const errD = h('p', { class: 'err', id: 'fin-derr', role: 'alert', hidden: true }), dis = h('input', { id: 'fin-disc', type: 'text', inputmode: 'numeric', maxlength: '3', class: 'gin', value: String(data.remise[s.id] || 0), disabled: canWrite() ? null : true }), bur = h('input', { id: 'fin-burs', type: 'text', inputmode: 'numeric', maxlength: '9', class: 'gin', value: String(data.bourse[s.id] || 0), disabled: canWrite() ? null : true });
    const apply = () => {
      const d = parseDiscount(dis.value), b = parseBursary(bur.value, s.classId);
      dis.toggleAttribute('aria-invalid', d == null); bur.toggleAttribute('aria-invalid', b == null);
      if (d == null || b == null) { errD.hidden = false; errD.textContent = t(d == null ? 'fin.err.discount' : 'fin.err.bursary'); return; }
      errD.hidden = true; if (d) data.remise[s.id] = d; else delete data.remise[s.id]; if (b) data.bourse[s.id] = b; else delete data.bourse[s.id]; save(); renderPanel(); setStatus('ok', t('fin.terms.updated'));
    };
    dis.addEventListener('change', apply); bur.addEventListener('change', apply);
    box.append(h('p', {}, t('fin.detail.summary', { billed: money(a.billed), paid: money(a.paid), balance: money(a.balance) })), h('div', { class: 'demo-bar' }, field('fin-disc', t('fin.discount'), dis), field('fin-burs', t('fin.bursary'), bur)), errD, h('p', { class: 'hint' }, t('fin.terms.hint', { remise: money(n.remise), bourse: money(n.bourse) })));
    const acts = h('div', { class: 'demo-bar' }, h('button', { type: 'button', class: 'btn ghost', id: 'fin-invoice', onclick: () => invoicePdf(s) }, t('fin.btn.invoice')));
    if (canWrite() && a.balance > 0) acts.append(h('button', { type: 'button', class: 'btn', id: 'fin-topay', onclick: () => { Object.assign(pdraft, { studentId: s.id, amount: String(a.overdue || a.balance), date: data.today, ref: '' }); go('payments'); } }, t('fin.btn.pay')));
    box.append(acts);
    if (a.payments.length) box.append(tbl(t('fin.detail.payments'), ['receipt', 'date', 'method', 'amount', 'actions'].map((k) => t('fin.col.' + k)), a.payments.map((p) => h('tr', {}, td(receiptNo(p)), td(p.date), td(t('fin.method.' + p.method)), td(money(p.amount), 1), td(h('button', { type: 'button', class: 'btn small ghost', onclick: () => receiptPdf(p) }, t('fin.btn.receipt')))))));
    return box;
  }
  function payments() {
    const box = h('div', {});
    if (canWrite()) {
      const errs = {}, inp = (id, k, o) => { const i = h('input', { id, type: 'text', value: pdraft[k], autocomplete: 'off', ...o }); i.addEventListener('input', () => { pdraft[k] = i.value; }); return i; };
      const studentSel = sel2('fin-p-student', [['', t('fin.opt.choose')]].concat(students().map((s) => [s.id, s.name + ' — ' + roster(s.classId)])), pdraft.studentId, (v) => { pdraft.studentId = v; const s = v && studentById(v); if (s) pdraft.amount = String(account(s, data).balance || ''); renderPanel(); });
      const mth = sel2('fin-p-method', METHODS.map((m) => [m, t('fin.method.' + m)]), pdraft.method, (v) => { pdraft.method = v; renderPanel(); });
      const err = h('p', { class: 'err', id: 'fin-perr', role: 'alert', hidden: true }), s0 = pdraft.studentId && studentById(pdraft.studentId), bal = s0 ? account(s0, data).balance : null;
      const form = h('form', { id: 'fin-pform', novalidate: true, class: 'inline-form' }, h('h4', {}, t('fin.form.title')),
        h('div', { class: 'grid2' }, field('fin-p-student', t('fin.f.student'), studentSel), field('fin-p-amount', t('fin.f.amount') + (bal != null ? ' (' + t('fin.f.max', { max: money(bal) }) + ')' : ''), inp('fin-p-amount', 'amount', { inputmode: 'numeric', maxlength: '12' }))),
        h('div', { class: 'grid3' }, field('fin-p-date', t('fin.f.date'), inp('fin-p-date', 'date', { maxlength: '10', placeholder: 'AAAA-MM-JJ' })), field('fin-p-method', t('fin.f.method'), mth), field('fin-p-ref', t('fin.f.ref'), inp('fin-p-ref', 'ref', { maxlength: '40', placeholder: 'MM-DEMO-0001' }))),
        pdraft.method === 'momo' || pdraft.method === 'card' || pdraft.method === 'transfer' ? h('p', { class: 'note' }, t('fin.method.sim')) : null, err,
        h('button', { type: 'submit', class: 'btn wa', id: 'fin-record' }, t('fin.btn.record')));
      form.addEventListener('submit', (e) => {
        e.preventDefault(); const r = validatePayment(pdraft, data);
        form.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
        if (!r.ok) { const k = Object.keys(r.errors)[0], idOf = { student: 'fin-p-student', amount: 'fin-p-amount', date: 'fin-p-date', method: 'fin-p-method', ref: 'fin-p-ref' }; err.hidden = false; err.textContent = t(r.errors[k]); for (const kk of Object.keys(r.errors)) form.querySelector('#' + idOf[kk]).setAttribute('aria-invalid', 'true'); form.querySelector('#' + idOf[k]).focus(); return; }
        data.seq.pay++; const p = { id: 'P-' + String(data.seq.pay).padStart(4, '0'), ...r.value, ref: r.value.ref || 'SIM-' + String(data.seq.pay).padStart(4, '0') };
        data.payments.push(p); Object.assign(pdraft, { amount: '', ref: '' }); save(); renderPanel(); setStatus('ok', t('fin.pay.done', { no: receiptNo(p) }));
      });
      box.append(form);
    }
    const list = [...data.payments].filter((p) => !flt.method || p.method === flt.method).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    box.append(h('div', { class: 'demo-bar' }, h('h4', {}, t('fin.journal.title')), field('fin-pm', t('fin.f.method'), sel2('fin-pm', [['', t('fin.filter.all')]].concat(METHODS.map((m) => [m, t('fin.method.' + m)])), flt.method, (v) => { flt.method = v; flt.mpage = 1; renderPanel(); })), h('button', { type: 'button', class: 'btn ghost', id: 'fin-csv-pay', onclick: exportPayments }, t('fin.btn.csv'))));
    const page = list.slice((flt.mpage - 1) * PAGE, flt.mpage * PAGE);
    box.append(list.length ? tbl(t('fin.journal.caption'), ['receipt', 'date', 'student', 'method', 'ref', 'amount', 'actions'].map((k) => t('fin.col.' + k)), page.map((p) => {
      const s = studentById(p.studentId), cancel = h('button', { type: 'button', class: 'btn small ghost', onclick: () => arm('pay-' + p.id, cancel, t('fin.btn.cancel'), t('fin.btn.cancel.confirm'), () => { data.payments = data.payments.filter((x) => x.id !== p.id); save(); renderPanel(); setStatus('ok', t('fin.pay.cancelled', { no: receiptNo(p) })); }) }, armed === 'pay-' + p.id ? t('fin.btn.cancel.confirm') : t('fin.btn.cancel'));
      return h('tr', {}, td(receiptNo(p)), td(p.date), h('th', { scope: 'row' }, s.name), td(t('fin.method.' + p.method)), td(p.ref || '—'), td(money(p.amount), 1), td([h('button', { type: 'button', class: 'btn small', onclick: () => receiptPdf(p) }, t('fin.btn.receipt')), canWrite() ? cancel : null]));
    })) : h('p', { class: 'hint' }, t('fin.empty.payments')), pager(list.length, flt.mpage, (p) => { flt.mpage = p; renderPanel(); }));
    return box;
  }
  function expenses() {
    const box = h('div', {}), inp = (id, k, o) => { const i = h('input', { id, type: 'text', value: edraft[k], autocomplete: 'off', ...o }); i.addEventListener('input', () => { edraft[k] = i.value; }); return i; };
    if (canWrite()) {
      const err = h('p', { class: 'err', id: 'fin-eerr', role: 'alert', hidden: true });
      const form = h('form', { id: 'fin-eform', novalidate: true, class: 'inline-form' }, h('h4', {}, t('fin.eform.title')), h('div', { class: 'grid2' }, field('fin-e-date', t('fin.f.date'), inp('fin-e-date', 'date', { maxlength: '10' })), field('fin-e-cat', t('fin.f.cat'), sel2('fin-e-cat', EXP_CATS.map((c) => [c, t('fin.cat.' + c)]), edraft.cat, (v) => { edraft.cat = v; }))), h('div', { class: 'grid2' }, field('fin-e-label', t('fin.f.label'), inp('fin-e-label', 'label', { maxlength: '60' })), field('fin-e-amount', t('fin.f.amount'), inp('fin-e-amount', 'amount', { inputmode: 'numeric', maxlength: '12' }))), err, h('button', { type: 'submit', class: 'btn', id: 'fin-erecord' }, t('fin.btn.addexp')));
      form.addEventListener('submit', (e) => {
        e.preventDefault(); const r = validateExpense(edraft); form.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
        if (!r.ok) { const idOf = { date: 'fin-e-date', cat: 'fin-e-cat', label: 'fin-e-label', amount: 'fin-e-amount' }, k = Object.keys(r.errors)[0]; err.hidden = false; err.textContent = t(r.errors[k]); for (const kk of Object.keys(r.errors)) form.querySelector('#' + idOf[kk]).setAttribute('aria-invalid', 'true'); form.querySelector('#' + idOf[k]).focus(); return; }
        data.seq.exp++; data.expenses.push({ id: 'E-' + String(data.seq.exp).padStart(3, '0'), ...r.value }); Object.assign(edraft, { label: '', amount: '' }); save(); renderPanel(); setStatus('ok', t('fin.exp.done'));
      });
      box.append(form);
    }
    const list = [...data.expenses].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)), cat = byCategory(data), total = Object.values(cat).reduce((a, b) => a + b, 0);
    box.append(h('h4', {}, t('fin.exp.cats')), h('div', { class: 'chart' }, EXP_CATS.map((c) => meterRow(t('fin.cat.' + c), cat[c], Math.max(...Object.values(cat)), money(cat[c])))), h('p', {}, h('strong', {}, t('fin.exp.total') + ' : ' + money(total))));
    box.append(list.length ? tbl(t('fin.exp.caption'), ['date', 'cat', 'label', 'amount', 'actions'].map((k) => t('fin.col.' + k)), list.slice(0, 30).map((x) => { const del = h('button', { type: 'button', class: 'btn small ghost', onclick: () => arm('exp-' + x.id, del, t('fin.btn.delete'), t('fin.btn.delete.confirm'), () => { data.expenses = data.expenses.filter((e) => e.id !== x.id); save(); renderPanel(); setStatus('ok', t('fin.exp.deleted')); }) }, armed === 'exp-' + x.id ? t('fin.btn.delete.confirm') : t('fin.btn.delete')); return h('tr', {}, td(x.date), td(t('fin.cat.' + x.cat)), h('th', { scope: 'row' }, x.label), td(money(x.amount), 1), td(canWrite() ? del : '—')); })) : h('p', { class: 'hint' }, t('fin.empty.expenses')));
    if (list.length > 30) box.append(h('p', { class: 'hint' }, t('fin.exp.more', { n: list.length - 30 })));
    return box;
  }
  function reports() {
    const box = h('div', {}), cr = classReport(data), bm = byMethod(data), fl = monthlyFlows(data), tt = totals(data);
    box.append(h('div', { class: 'demo-bar' }, h('button', { type: 'button', class: 'btn', id: 'fin-pdf-report', onclick: reportPdf }, t('fin.btn.pdfreport')), h('button', { type: 'button', class: 'btn ghost', id: 'fin-csv-od', onclick: exportOverdue }, t('fin.btn.csvoverdue')), h('button', { type: 'button', class: 'btn ghost', id: 'fin-csv-pay2', onclick: exportPayments }, t('fin.btn.csv'))));
    box.append(tbl(t('fin.rep.classes'), ['class', 'count', 'billed', 'paid', 'balance', 'overdue', 'late', 'rate'].map((k) => t('fin.col.' + k)), cr.map((c) => h('tr', {}, h('th', { scope: 'row' }, c.name), td(String(c.count), 1), td(money(c.billed), 1), td(money(c.paid), 1), td(money(c.balance), 1), td(money(c.overdue), 1), td(String(c.late), 1), td(c.rate + ' %', 1)))));
    box.append(h('h4', {}, t('fin.rep.methods')), h('div', { class: 'chart' }, METHODS.map((m) => meterRow(t('fin.method.' + m), bm[m], Math.max(1, ...Object.values(bm)), money(bm[m])))));
    box.append(tbl(t('fin.rep.account'), ['month', 'in', 'out', 'net'].map((k) => t('fin.col.' + k)), fl.map((m) => h('tr', {}, h('th', { scope: 'row' }, m.month), td(money(m.in), 1), td(money(m.out), 1), td(money(m.in - m.out), 1))).concat([h('tr', { class: 'sel' }, h('th', { scope: 'row' }, t('fin.rep.total')), td(money(tt.collected), 1), td(money(tt.spent), 1), td(money(tt.net), 1))])));
    return box;
  }
  const PANELS = { dash, students: students2, payments, expenses, reports };
  function go(newTab, studentId) { tab = newTab; if (studentId) sel = studentId; renderPanel(); const p = root.querySelector('#fin-panel'); if (p) p.scrollIntoView({ block: 'nearest' }); }
  function renderPanel(keepFocus) {
    const panel = root.querySelector('#fin-panel'); if (!panel) return;
    const focusId = keepFocus && document.activeElement && document.activeElement.id, pos = focusId && document.activeElement.selectionStart;
    clear(panel); panel.append(PANELS[tabsFor().includes(tab) ? tab : tabsFor()[0]]());
    root.querySelectorAll('#fin-tabs button').forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-tab') === tab)));
    if (focusId) { const el = root.querySelector('#' + focusId); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch { /* champ sans sélection */ } } }
  }
  function render() {
    clear(root); if (!tabsFor().includes(tab)) tab = tabsFor()[0];
    const profile = sel2('fin-role', ['compta', 'direction', 'parent'].map((r) => [r, t('fin.profile.' + r)]), role, (v) => { role = v; if (v === 'parent') sel = PARENT_STUDENT; else if (sel === PARENT_STUDENT) sel = null; tab = tabsFor()[0]; render(); });
    const reset = h('button', { type: 'button', class: 'btn ghost', id: 'fin-reset' }, t(armed === 'reset' ? 'fin.btn.reset.confirm' : 'fin.btn.reset'));
    reset.addEventListener('click', () => arm('reset', reset, t('fin.btn.reset'), t('fin.btn.reset.confirm'), async () => { data = initialData(); sel = role === 'parent' ? PARENT_STUDENT : null; Object.assign(flt, { q: '', cls: '', st: '', page: 1, mpage: 1, method: '' }); Object.assign(pdraft, { studentId: '', amount: '', date: data.today, method: 'cash', ref: '' }); await idb.remove(KEY); render(); setStatus('ok', t('fin.reset.done')); }));
    root.append(h('p', { class: 'note' }, t('fin.fiction')), h('h3', {}, t('fin.title')), h('p', { class: 'hint' }, t('fin.school') + ' — ' + t('fin.year') + ' — ' + t('fin.asof', { date: data.today })),
      h('div', { class: 'demo-bar' }, field('fin-role', t('fin.profile'), profile), reset), role === 'direction' ? h('p', { class: 'note' }, t('fin.readonly')) : role === 'parent' ? h('p', { class: 'note' }, t('fin.parent.hint')) : null,
      h('nav', { id: 'fin-tabs', class: 'tabs', 'aria-label': t('fin.tabs') }, tabsFor().map((k) => h('button', { type: 'button', class: 'tab', 'data-tab': k, 'aria-pressed': String(k === tab), onclick: () => { tab = k; renderPanel(); } }, t('fin.tab.' + k)))),
      h('div', { id: 'fin-panel' }), h('p', { id: 'fin-status', role: 'status', 'aria-live': 'polite', 'data-kind': status.kind }, status.text));
    renderPanel();
  }
  render();
  return { render };
}
