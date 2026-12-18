// Traductions : les textes vivent dans lab/i18n/*.json ; ce module ne contient aucune phrase.
export const LANGS = ['fr', 'en'];
export const RTL = ['ar']; // arabe prévu : l'interface bascule en droite-à-gauche, les fichiers de traduction viendront plus tard
export function pickLang(stored, urlParam, navigatorLang) {
  const ok = (x) => LANGS.includes(x) ? x : null;
  return ok(stored) || ok(urlParam) || (/^en\b/i.test(navigatorLang || '') ? 'en' : 'fr');
}
export function dirOf(lang) { return RTL.includes(lang) ? 'rtl' : 'ltr'; }
export function makeT(dict) {
  return function t(key, vars) {
    let s = dict && dict[key];
    if (s == null) return '[[' + key + ']]'; // clé manquante visible (et détectée par les tests)
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] == null ? m : String(vars[k])));
    return s;
  };
}
// Applique les traductions aux éléments data-i18n (texte), data-i18n-attr="attr:clé;attr2:clé2" (attributs).
export function applyDom(root, t) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.getAttribute('data-i18n-attr').split(';').forEach((p) => { const [a, k] = p.split(':'); if (a && k) el.setAttribute(a.trim(), t(k.trim())); });
  });
}
