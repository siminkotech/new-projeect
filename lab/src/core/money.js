// Montants : formatage selon la langue (Intl), conversion avec des taux FICTIFS de démonstration (lab/config/fx-demo.json).
export function format(amount, code, lang) {
  return new Intl.NumberFormat(lang === 'en' ? 'en' : 'fr', { style: 'currency', currency: code, currencyDisplay: 'code' }).format(amount).replace(/[\u00a0\u202f]/g, ' ');
}
// rates : unités de chaque devise pour 1 unité de la devise de base. digits : décimales de la devise cible.
export function convert(amount, from, to, rates, digits) {
  if (!(from in rates) || !(to in rates)) throw new Error('Devise inconnue : ' + from + ' ou ' + to);
  const v = (amount / rates[from]) * rates[to], f = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * f) / f;
}
export function parseAmount(text) {
  const s = String(text == null ? '' : text).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s); return Number.isFinite(n) ? n : null;
}
