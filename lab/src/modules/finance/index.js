import { h, clear } from '../../core/dom.js';
import { idb } from '../../core/store.js';
import { loadScript, saveBlob, toCsv, slug } from '../../core/files.js';
import { createPdf } from '../../core/pdf.js';
import { format } from '../../core/money.js';
import { students, studentById, account, accounts, overdueList, classReport, byMethod, byCategory, monthlyFlows, totals, validatePayment, validateExpense, parseDiscount, parseBursary, receiptNo, netTuition, FEES, METHODS, EXP_CATS, initialData, sanitizeData } from './logic.js';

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
