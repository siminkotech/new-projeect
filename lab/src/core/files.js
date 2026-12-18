// Exports et fichiers : CSV (avec protection contre l'injection de formules), téléchargement local, chargement paresseux d'un script du site.
export function csvCell(v, sep, dec) {
  if (v == null) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v).replace('.', dec) : '';
  let s = String(v).replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // neutralise l'ouverture d'une formule dans un tableur
  return /[;,"]/.test(s) && (s.includes(sep) || s.includes('"')) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
// FR : séparateur « ; » et virgule décimale (ouverture directe dans Excel français) ; EN : « , » et point décimal. BOM UTF-8 pour les accents.
export function toCsv(rows, lang) {
  const sep = lang === 'en' ? ',' : ';', dec = lang === 'en' ? '.' : ',';
  return '\ufeff' + rows.map((r) => r.map((c) => csvCell(c, sep, dec)).join(sep)).join('\r\n') + '\r\n';
}
export function saveBlob(data, filename, mime) {
  const url = URL.createObjectURL(new Blob([data], { type: mime }));
  const a = document.createElement('a'); a.href = url; a.download = filename; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
const loaded = new Map();
export function loadScript(url) {
  if (!loaded.has(url)) loaded.set(url, new Promise((resolve, reject) => { const s = document.createElement('script'); s.src = url; s.onload = resolve; s.onerror = () => { loaded.delete(url); reject(new Error('Chargement impossible : ' + url)); }; document.head.append(s); }));
  return loaded.get(url);
}
export function slug(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 60) || 'document'; }
