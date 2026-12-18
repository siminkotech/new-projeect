// Données de démonstration : générateur pseudo-aléatoire reproductible et noms FICTIFS (combinaisons au hasard ; toute ressemblance est fortuite).
export function mulberry32(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const FIRST_NAMES = ['Mamadou', 'Aminata', 'Fatoumata', 'Ibrahima', 'Mariama', 'Ousmane', 'Kadiatou', 'Sékou', 'Aïssatou', 'Moussa', 'Fanta', 'Alpha', 'Hawa', 'Thierno', 'Nabintou', 'Boubacar', 'Salif', 'Mariame', 'Youssef', 'Salma', 'Amine', 'Nour', 'Karim', 'Lina', 'Cécile', 'Jean', 'Awa', 'Idrissa', 'Safiatou', 'Mohamed'];
export const LAST_NAMES = ['Diallo', 'Camara', 'Barry', 'Sow', 'Bah', 'Soumah', 'Keita', 'Touré', 'Condé', 'Sylla', 'Traoré', 'Bangoura', 'Kourouma', 'Sidibé', 'Cissé', 'Doumbouya', 'Fofana', 'Bakayoko', 'Haddad', 'Mansouri', 'Ben Salah', 'Trabelsi'];
export function pick(rand, list) { return list[Math.floor(rand() * list.length)]; }
// Retourne n noms uniques « Prénom NOM ».
export function fakeNames(rand, n) {
  const seen = new Set(), out = [];
  while (out.length < n) { const full = pick(rand, FIRST_NAMES) + ' ' + pick(rand, LAST_NAMES).toUpperCase(); if (!seen.has(full)) { seen.add(full); out.push(full); } }
  return out;
}
