// Gestion scolaire (démonstration) — logique pure, sans DOM : moyennes pondérées, classement, mentions, données fictives, saisie des notes.
import { mulberry32, fakeNames } from '../../core/demo.js';

export const SUBJECTS = [
  { id: 'fr', coef: 4 }, { id: 'ma', coef: 4 }, { id: 'pc', coef: 3 }, { id: 'en', coef: 2 }, { id: 'hg', coef: 2 }, { id: 'svt', coef: 2 }, { id: 'eps', coef: 1 }
];
export const EVALS = 2; // notes par matière (Devoir 1, Devoir 2)
// EXEMPLE, À VALIDER PAR UN PROFESSIONNEL LOCAL : barème sur 20, seuils de mention, moyenne de passage.
export const DEFAULT_RULES = { scale: 20, passMark: 10, thresholds: [{ min: 16, key: 'excellent' }, { min: 14, key: 'tresbien' }, { min: 12, key: 'bien' }, { min: 10, key: 'passable' }] };
export const CLASSES = [{ id: 'c6a', name: '6e A', n: 14, seed: 6101 }, { id: 'c3b', name: '3e B', n: 16, seed: 3202 }, { id: 'ctl', name: 'Tle S1', n: 12, seed: 1303 }];

// Arrondi au centième, demi vers le haut (corrige les cas binaires comme 1,005).
export const round2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;

export function parseGrade(text, scale) {
  const s = String(text == null ? '' : text).trim().replace(',', '.');
  if (s === '') return { ok: true, value: null };
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(s)) return { ok: false, value: null };
  const v = Number(s); return v >= 0 && v <= (scale || 20) ? { ok: true, value: v } : { ok: false, value: null };
}
export function subjectAverage(grades) {
  const g = (grades || []).filter((x) => typeof x === 'number');
  return g.length ? round2(g.reduce((a, b) => a + b, 0) / g.length) : null;
}
// Moyenne générale pondérée par les coefficients, sur les matières qui ont au moins une note.
export function generalAverage(student, subjects) {
  let sum = 0, coefs = 0;
  for (const s of subjects) { const a = subjectAverage(student.grades[s.id]); if (a != null) { sum += a * s.coef; coefs += s.coef; } }
  return coefs ? round2(sum / coefs) : null;
}
export function mentionKey(avg, rules) {
  if (avg == null) return 'none';
  for (const t of rules.thresholds) if (avg >= t.min) return t.key;
  return 'insuffisant';
}
// Classement « 1, 2, 2, 4 » : deux élèves à égalité ont le même rang ; sans moyenne : pas de rang.
export function rank(students, subjects) {
  const rows = students.map((s) => ({ student: s, avg: generalAverage(s, subjects) }));
  const ranked = rows.filter((r) => r.avg != null).sort((a, b) => b.avg - a.avg || a.student.name.localeCompare(b.student.name, 'fr'));
  let prev = null, prevRank = 0;
  ranked.forEach((r, i) => { r.rank = r.avg === prev ? prevRank : i + 1; prev = r.avg; prevRank = r.rank; });
  return ranked.concat(rows.filter((r) => r.avg == null).map((r) => ({ ...r, rank: null })));
}
export function classStats(rows, rules) {
  const a = rows.filter((r) => r.avg != null).map((r) => r.avg);
  if (!a.length) return { count: rows.length, graded: 0, mean: null, best: null, worst: null, passRate: null };
  return { count: rows.length, graded: a.length, mean: round2(a.reduce((x, y) => x + y, 0) / a.length), best: Math.max(...a), worst: Math.min(...a), passRate: Math.round((a.filter((x) => x >= rules.passMark).length / a.length) * 100) };
}

// Jeu de données fictif reproductible : mêmes élèves et mêmes notes à chaque réinitialisation.
export function initialData() {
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
export function sanitizeData(raw) {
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
