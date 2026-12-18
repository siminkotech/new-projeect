// Gestion scolaire (démonstration) — logique pure, sans DOM : moyennes pondérées, classement, mentions, données fictives, saisie des notes.
import { mulberry32, fakeNames } from '/lab/core.f18606d8b0.js';

const SUBJECTS = [
  { id: 'fr', coef: 4 }, { id: 'ma', coef: 4 }, { id: 'pc', coef: 3 }, { id: 'en', coef: 2 }, { id: 'hg', coef: 2 }, { id: 'svt', coef: 2 }, { id: 'eps', coef: 1 }
];
const EVALS = 2; // notes par matière (Devoir 1, Devoir 2)
// EXEMPLE, À VALIDER PAR UN PROFESSIONNEL LOCAL : barème sur 20, seuils de mention, moyenne de passage.
const DEFAULT_RULES = { scale: 20, passMark: 10, thresholds: [{ min: 16, key: 'excellent' }, { min: 14, key: 'tresbien' }, { min: 12, key: 'bien' }, { min: 10, key: 'passable' }] };
const CLASSES = [{ id: 'c6a', name: '6e A', n: 14, seed: 6101 }, { id: 'c3b', name: '3e B', n: 16, seed: 3202 }, { id: 'ctl', name: 'Tle S1', n: 12, seed: 1303 }];

// Arrondi au centième, demi vers le haut (corrige les cas binaires comme 1,005).
const round2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;

function parseGrade(text, scale) {
  const s = String(text == null ? '' : text).trim().replace(',', '.');
  if (s === '') return { ok: true, value: null };
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(s)) return { ok: false, value: null };
  const v = Number(s); return v >= 0 && v <= (scale || 20) ? { ok: true, value: v } : { ok: false, value: null };
}
function subjectAverage(grades) {
  const g = (grades || []).filter((x) => typeof x === 'number');
  return g.length ? round2(g.reduce((a, b) => a + b, 0) / g.length) : null;
}
// Moyenne générale pondérée par les coefficients, sur les matières qui ont au moins une note.
function generalAverage(student, subjects) {
  let sum = 0, coefs = 0;
  for (const s of subjects) { const a = subjectAverage(student.grades[s.id]); if (a != null) { sum += a * s.coef; coefs += s.coef; } }
  return coefs ? round2(sum / coefs) : null;
}
function mentionKey(avg, rules) {
  if (avg == null) return 'none';
  for (const t of rules.thresholds) if (avg >= t.min) return t.key;
  return 'insuffisant';
}
// Classement « 1, 2, 2, 4 » : deux élèves à égalité ont le même rang ; sans moyenne : pas de rang.
function rank(students, subjects) {
  const rows = students.map((s) => ({ student: s, avg: generalAverage(s, subjects) }));
  const ranked = rows.filter((r) => r.avg != null).sort((a, b) => b.avg - a.avg || a.student.name.localeCompare(b.student.name, 'fr'));
  let prev = null, prevRank = 0;
  ranked.forEach((r, i) => { r.rank = r.avg === prev ? prevRank : i + 1; prev = r.avg; prevRank = r.rank; });
  return ranked.concat(rows.filter((r) => r.avg == null).map((r) => ({ ...r, rank: null })));
}
function classStats(rows, rules) {
  const a = rows.filter((r) => r.avg != null).map((r) => r.avg);
  if (!a.length) return { count: rows.length, graded: 0, mean: null, best: null, worst: null, passRate: null };
  return { count: rows.length, graded: a.length, mean: round2(a.reduce((x, y) => x + y, 0) / a.length), best: Math.max(...a), worst: Math.min(...a), passRate: Math.round((a.filter((x) => x >= rules.passMark).length / a.length) * 100) };
}

// Jeu de données fictif reproductible : mêmes élèves et mêmes notes à chaque réinitialisation.
function initialData() {
  const classes = CLASSES.map((c) => {
    const rand = mulberry32(c.seed), names = fakeNames(rand, c.n);
    const level = 8 + rand() * 4; // niveau moyen de la classe, entre 8 et 12
    return { id: c.id, name: c.name, students: names.map((name, i) => {
      const talent = (rand() - 0.5) * 8, grades = {};
      for (const s of SUBJECTS) grades[s.id] = Array.from({ length: EVALS }, () => Math.round(Math.min(19.5, Math.max(2, level + talent + (rand() - 0.5) * 6)) * 4) / 4);
      return { id: 'DEMO-' + c.id.toUpperCase().slice(1) + '-' + String(i + 1).padStart(3, '0'), name, grades, absences: Math.floor(rand() * rand() * 12) };
    }) };
  });
  return { version: 1, rules: JSON.parse(JSON.stringify(DEFAULT_RULES)), classes };
}
// Données lues depuis le stockage : on ne fait confiance à rien (structure, bornes).
function sanitizeData(raw) {
  try {
    if (!raw || raw.version !== 1 || !Array.isArray(raw.classes) || raw.classes.length !== CLASSES.length) return null;
    const base = initialData();
    for (const c of raw.classes) { const b = base.classes.find((x) => x.id === c.id); if (!b || !Array.isArray(c.students) || c.students.length !== b.students.length) return null; }
    const pm = Number(raw.rules && raw.rules.passMark);
    return { version: 1, rules: { ...DEFAULT_RULES, thresholds: DEFAULT_RULES.thresholds, passMark: Number.isFinite(pm) && pm >= 0 && pm <= 20 ? pm : 10 }, classes: raw.classes.map((c) => ({ id: c.id, name: base.classes.find((x) => x.id === c.id).name, students: c.students.map((s, i) => {
      const grades = {}; for (const sub of SUBJECTS) grades[sub.id] = Array.from({ length: EVALS }, (_, k) => { const v = s.grades && s.grades[sub.id] && s.grades[sub.id][k]; return typeof v === 'number' && v >= 0 && v <= 20 ? v : null; });
      const ab = Number(s.absences); return { id: base.classes.find((x) => x.id === c.id).students[i].id, name: base.classes.find((x) => x.id === c.id).students[i].name, grades, absences: Number.isInteger(ab) && ab >= 0 && ab <= 999 ? ab : 0 };
    }) })) };
  } catch { return null; }
}

import { h, clear } from '/lab/core.f18606d8b0.js';
import { idb } from '/lab/core.f18606d8b0.js';
import { loadScript, saveBlob, toCsv, slug } from '/lab/core.f18606d8b0.js';
import { createPdf } from '/lab/core.f18606d8b0.js';

const KEY = 'scolaire:v1';

export async function mount(root, ctx) {
  const t = (k, v) => ctx.t(k, v), L = () => ctx.lang();
  let data = sanitizeData(await idb.get(KEY, null)) || initialData();
  let classId = data.classes[0].id, studentId = null, armed = false, armTimer = null, saveTimer = null, status = { kind: '', text: '' };
  const num = (x) => (x == null ? '—' : new Intl.NumberFormat(L() === 'en' ? 'en' : 'fr', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(x));
  const cls = () => data.classes.find((c) => c.id === classId);
  const rows = () => rank(cls().students, SUBJECTS);
  const mention = (avg) => t('sco.m.' + mentionKey(avg, data.rules));

  function setStatus(kind, text) { status = { kind, text }; const el = root.querySelector('#sco-status'); if (el) { el.setAttribute('data-kind', kind); el.textContent = text; } }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => { await idb.set(KEY, data); setStatus(idb.backend() === 'memoire' ? 'error' : 'ok', idb.backend() === 'memoire' ? t('sco.storage.warn') : t('sco.saved')); }, 250);
  }

  // ---------- documents ----------
  async function bulletin(row, all) {
    const s = row.student, c = cls(), st = classStats(all, data.rules);
    setStatus('', t('sco.pdf.loading'));
    try {
      await loadScript(ctx.pdfUrl);
      const pdf = await createPdf(window.PDFLib, { title: t('sco.pdf.title') + ' — ' + s.name, fictionalLabel: t('doc.fictional'), trialText: t('trial.lead') + ' ' + t('trial.text'), footerLabel: t('doc.footer') });
      const p = pdf.newPage(), { M, W, H } = pdf; let y = H - 78;
      pdf.text(p, t('sco.pdf.title'), M, y, { size: 20, bold: true }); y -= 22;
      pdf.text(p, t('sco.school'), M, y, { size: 11, color: pdf.gray }); y -= 14; pdf.line(p, M, y, W - M, y); y -= 22;
      pdf.text(p, t('sco.pdf.student', { name: s.name }), M, y, { size: 12, bold: true });
      pdf.text(p, t('sco.pdf.class', { class: c.name }), W - M - 130, y, { size: 11 }); y -= 17;
      pdf.text(p, t('sco.pdf.id', { id: s.id }), M, y, { size: 10 });
      pdf.text(p, t('sco.pdf.term', { term: t('sco.term'), scale: data.rules.scale }), W - M - 170, y, { size: 10 }); y -= 28;
      const X = [M + 6, M + 232, M + 292, M + 362, M + 440];
      pdf.rect(p, M, y - 6, W - 2 * M, 22, pdf.rgb(0.91, 0.95, 0.98));
      [t('sco.col.subject'), t('sco.col.coef'), t('sco.col.eval', { n: 1 }), t('sco.col.eval', { n: 2 }), t('sco.col.subavg')].forEach((hd, i) => pdf.text(p, hd, X[i], y, { size: 10, bold: true })); y -= 24;
      for (const sub of SUBJECTS) {
        const g = s.grades[sub.id];
        pdf.text(p, t('sco.subj.' + sub.id), X[0], y, { size: 10 }); pdf.text(p, String(sub.coef), X[1], y, { size: 10 });
        for (let k = 0; k < EVALS; k++) pdf.text(p, g[k] == null ? '—' : num(g[k]), X[2 + k], y, { size: 10 });
        pdf.text(p, num(subjectAverage(g)), X[4], y, { size: 10, bold: true }); y -= 8; pdf.line(p, M, y, W - M, y); y -= 15;
      }
      y -= 10; pdf.text(p, t('sco.pdf.avg') + ' : ' + num(row.avg) + ' / ' + data.rules.scale, M, y, { size: 14, bold: true }); y -= 22;
      const all2 = all.filter((r) => r.rank != null).length;
      pdf.text(p, row.rank == null ? t('sco.pdf.rank', { rank: '—', n: all2 }) : t('sco.pdf.rank', { rank: row.rank, n: all2 }), M, y, { size: 11 }); y -= 16;
      pdf.text(p, t('sco.pdf.classavg', { avg: num(st.mean) }), M, y, { size: 11 }); y -= 16;
      pdf.text(p, t('sco.pdf.abs', { n: s.absences }), M, y, { size: 11 }); y -= 16;
      pdf.text(p, t('sco.pdf.mention', { m: mention(row.avg) }), M, y, { size: 11, bold: true }); y -= 30;
      pdf.lines(p, t('sco.pdf.rules'), M, y, W - 2 * M, { size: 8, color: pdf.gray });
      const file = t('sco.pdf.file') + '-' + slug(s.name) + '.pdf';
      saveBlob(await pdf.save(), file, 'application/pdf'); setStatus('ok', t('sco.pdf.done', { file }));
    } catch (e) { console.error(e); setStatus('error', t('sco.pdf.error')); }
  }
  function exportCsv(all) {
    const head = [t('sco.col.rank'), t('sco.col.id'), t('sco.col.name')].concat(SUBJECTS.map((s) => t('sco.subj.' + s.id)), [t('sco.col.avg'), t('sco.col.mention'), t('sco.col.abs')]);
    const body = all.map((r) => [r.rank, r.student.id, r.student.name].concat(SUBJECTS.map((s) => subjectAverage(r.student.grades[s.id])), [r.avg, r.avg == null ? '' : mention(r.avg), r.student.absences]));
    const file = t('sco.csv.file') + '-' + slug(cls().name) + '.csv';
    saveBlob(toCsv([head].concat(body), L()), file, 'text/csv;charset=utf-8'); setStatus('ok', t('sco.csv.done', { file }));
  }

  // ---------- rendu ----------
  function renderStats(all) {
    const st = classStats(all, data.rules), box = root.querySelector('#sco-stats'); clear(box);
    const item = (k, v) => h('div', { class: 'kpi' }, h('span', { class: 'kpi-v' }, v), h('span', { class: 'kpi-l' }, t(k)));
    box.append(item('sco.stats.count', String(st.count)), item('sco.stats.mean', num(st.mean)), item('sco.stats.best', num(st.best)), item('sco.stats.worst', num(st.worst)), item('sco.stats.pass', st.passRate == null ? '—' : st.passRate + ' %'));
  }
  function renderTable(all) {
    const box = root.querySelector('#sco-table'); clear(box);
    const head = h('tr', {}, ['rank', 'id', 'name', 'avg', 'mention', 'abs', 'bulletin'].map((k) => h('th', { scope: 'col' }, t('sco.col.' + k))));
    const body = all.map((r) => h('tr', { class: r.student.id === studentId ? 'sel' : null },
      h('td', { class: 'n' }, r.rank == null ? '—' : String(r.rank)), h('td', {}, r.student.id),
      h('th', { scope: 'row' }, h('button', { type: 'button', class: 'linkish', 'aria-label': t('sco.btn.edit', { name: r.student.name }), onclick: () => { studentId = r.student.id; render(); const ed = root.querySelector('#sco-editor'); if (ed) ed.scrollIntoView({ block: 'nearest' }); } }, r.student.name)),
      h('td', { class: 'n' }, num(r.avg)), h('td', {}, r.avg == null ? '—' : mention(r.avg)), h('td', { class: 'n' }, String(r.student.absences)),
      h('td', {}, h('button', { type: 'button', class: 'btn small', 'aria-label': t('sco.btn.bulletin.for', { name: r.student.name }), onclick: () => bulletin(r, all) }, t('sco.btn.bulletin')))));
    box.append(h('div', { class: 'tw' }, h('table', { class: 'dt' }, h('caption', {}, t('sco.table.caption', { class: cls().name })), h('thead', {}, head), h('tbody', {}, body))));
  }
  function refreshResults() { const all = rows(); renderStats(all); renderTable(all); }
  function renderEditor() {
    const box = root.querySelector('#sco-editor'); clear(box);
    const s = studentId && cls().students.find((x) => x.id === studentId);
    if (!s) { box.append(h('p', { class: 'hint' }, t('sco.editor.none'))); return; }
    const err = h('p', { class: 'err', id: 'sco-gerr', role: 'alert', hidden: true }, t('sco.err.grade'));
    const avgCells = {};
    const trs = SUBJECTS.map((sub) => {
      const cells = [h('th', { scope: 'row' }, t('sco.subj.' + sub.id)), h('td', { class: 'n' }, String(sub.coef))];
      for (let k = 0; k < EVALS; k++) {
        const inp = h('input', { type: 'text', inputmode: 'decimal', class: 'gin', maxlength: '5', value: s.grades[sub.id][k] == null ? '' : String(s.grades[sub.id][k]).replace('.', L() === 'en' ? '.' : ','), 'aria-label': t('sco.col.eval', { n: k + 1 }) + ' — ' + t('sco.subj.' + sub.id) });
        inp.addEventListener('input', () => {
          const r = parseGrade(inp.value, data.rules.scale);
          if (!r.ok) { inp.setAttribute('aria-invalid', 'true'); err.hidden = false; return; }
          inp.removeAttribute('aria-invalid'); if (!box.querySelector('[aria-invalid]')) err.hidden = true;
          s.grades[sub.id][k] = r.value; avgCells[sub.id].textContent = num(subjectAverage(s.grades[sub.id])); refreshResults(); save();
        });
        cells.push(h('td', {}, inp));
      }
      avgCells[sub.id] = h('td', { class: 'n' }, num(subjectAverage(s.grades[sub.id]))); cells.push(avgCells[sub.id]);
      return h('tr', {}, cells);
    });
    const abs = h('input', { type: 'text', inputmode: 'numeric', class: 'gin', maxlength: '3', id: 'sco-abs', value: String(s.absences) });
    abs.addEventListener('input', () => { const n = Number(abs.value); if (/^\d{1,3}$/.test(abs.value.trim()) && Number.isInteger(n)) { abs.removeAttribute('aria-invalid'); s.absences = n; refreshResults(); save(); } else abs.setAttribute('aria-invalid', 'true'); });
    box.append(h('h3', {}, t('sco.editor.title', { name: s.name })), h('p', { class: 'hint' }, t('sco.editor.hint')), err,
      h('div', { class: 'tw' }, h('table', { class: 'dt' }, h('thead', {}, h('tr', {}, [t('sco.col.subject'), t('sco.col.coef'), t('sco.col.eval', { n: 1 }), t('sco.col.eval', { n: 2 }), t('sco.col.subavg')].map((x) => h('th', { scope: 'col' }, x)))), h('tbody', {}, trs))),
      h('div', { class: 'field' }, h('label', { for: 'sco-abs' }, t('sco.absences')), abs));
  }
  function render() {
    clear(root);
    const sel = h('select', { id: 'sco-class' }, data.classes.map((c) => h('option', { value: c.id, selected: c.id === classId ? true : null }, c.name)));
    sel.addEventListener('change', () => { classId = sel.value; studentId = null; render(); });
    const pass = h('input', { type: 'text', inputmode: 'decimal', id: 'sco-pass', class: 'gin', maxlength: '5', value: String(data.rules.passMark).replace('.', L() === 'en' ? '.' : ',') });
    pass.addEventListener('input', () => { const r = parseGrade(pass.value, 20); if (r.ok && r.value != null) { pass.removeAttribute('aria-invalid'); data.rules.passMark = r.value; refreshResults(); save(); } else pass.setAttribute('aria-invalid', 'true'); });
    const reset = h('button', { type: 'button', class: 'btn ghost', id: 'sco-reset' }, t(armed ? 'sco.btn.reset.confirm' : 'sco.btn.reset'));
    reset.addEventListener('click', async () => {
      if (!armed) { armed = true; reset.textContent = t('sco.btn.reset.confirm'); armTimer = setTimeout(() => { armed = false; reset.textContent = t('sco.btn.reset'); }, 4000); return; }
      clearTimeout(armTimer); armed = false; data = initialData(); studentId = null; classId = data.classes[0].id; await idb.remove(KEY); render(); setStatus('ok', t('sco.reset.done'));
    });
    const csv = h('button', { type: 'button', class: 'btn ghost', id: 'sco-csv', onclick: () => exportCsv(rows()) }, t('sco.btn.csv'));
    const list = data.rules.thresholds.map((x) => t('sco.m.' + x.key) + ' ≥ ' + x.min).join(', ');
    root.append(
      h('p', { class: 'note' }, t('sco.fiction')),
      h('h3', {}, t('sco.title')), h('p', { class: 'hint' }, t('sco.school') + ' — ' + t('sco.term')),
      h('div', { class: 'demo-bar' }, h('div', { class: 'field' }, h('label', { for: 'sco-class' }, t('sco.class')), sel), csv, reset),
      h('h4', {}, t('sco.stats.title')), h('div', { class: 'kpis', id: 'sco-stats' }),
      h('div', { id: 'sco-table' }), h('div', { id: 'sco-editor', class: 'editor' }),
      h('details', { class: 'rules' }, h('summary', {}, t('sco.rules.title')), h('div', { class: 'field' }, h('label', { for: 'sco-pass' }, t('sco.rules.pass') + ' / ' + data.rules.scale), pass), h('p', { class: 'hint' }, t('sco.rules.scale', { scale: data.rules.scale, list }))),
      h('p', { id: 'sco-status', role: 'status', 'aria-live': 'polite', 'data-kind': status.kind }, status.text));
    refreshResults(); renderEditor();
  }
  render();
  return { render };
}
