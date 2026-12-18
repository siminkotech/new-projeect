// Recherche et tri des pays (données : lab/data/countries.json).
// Noms d'usage courant absents des noms officiels : ils servent uniquement à retrouver le pays dans la recherche.
export const ALIASES = { CI: ['ivory coast', 'cote d ivoire'], CD: ['rdc', 'drc', 'dr congo', 'congo kinshasa', 'zaire'], CG: ['congo brazzaville'], SZ: ['swaziland'], CZ: ['czech republic'], MM: ['burma'], CV: ['cape verde'], MK: ['macedonia'], TR: ['turkey'], TL: ['east timor'], GB: ['uk', 'england', 'angleterre', 'royaume uni'], US: ['usa', 'etats unis', 'america'], AE: ['uae', 'emirats'], KR: ['south korea', 'coree du sud'], RU: ['russie'] };
export function norm(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, "'").toLowerCase().trim(); }
export function nameOf(country, lang) { return lang === 'en' ? country.en : country.fr; }
export function sorted(countries, lang) { return countries.slice().sort((a, b) => nameOf(a, lang).localeCompare(nameOf(b, lang), lang)); }
// Un pays correspond si la requête figure dans son nom français, anglais ou son code. Les noms qui commencent par la requête passent d'abord.
export function search(countries, query, lang) {
  const q = norm(query);
  if (!q) return sorted(countries, lang);
  const hit = [];
  for (const c of countries) {
    const names = [norm(c.fr), norm(c.en)].concat((ALIASES[c.c] || []).map(norm)), code = c.c.toLowerCase();
    let rank = -1;
    if (code === q) rank = 0; else if (names.some((n) => n.startsWith(q))) rank = 1; else if (names.some((n) => n.split(/[\s'-]+/).some((w) => w.startsWith(q)))) rank = 2; else if (names.some((n) => n.includes(q))) rank = 3;
    if (rank >= 0) hit.push([rank, c]);
  }
  return hit.sort((a, b) => a[0] - b[0] || nameOf(a[1], lang).localeCompare(nameOf(b[1], lang), lang)).map((x) => x[1]);
}
export function byCode(countries, code) { return countries.find((c) => c.c === code) || null; }
