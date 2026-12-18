// Socle de données partagé (élèves FICTIFS) : mêmes classes, mêmes noms et mêmes matricules pour la gestion scolaire, la finance scolaire et les examens.
// Les noms viennent de combinaisons au hasard (core/demo.js) ; toute ressemblance avec une personne réelle est fortuite.
import { mulberry32, fakeNames } from './demo.js';
export const ROSTER_CLASSES = [{ id: 'c6a', name: '6e A', n: 14, seed: 6101 }, { id: 'c3b', name: '3e B', n: 16, seed: 3202 }, { id: 'ctl', name: 'Tle S1', n: 12, seed: 1303 }];
export function rosterData() {
  return ROSTER_CLASSES.map((c) => {
    const names = fakeNames(mulberry32(c.seed), c.n); // même appel que la gestion scolaire : mêmes noms
    return { id: c.id, name: c.name, students: names.map((name, i) => ({ id: 'DEMO-' + c.id.toUpperCase().slice(1) + '-' + String(i + 1).padStart(3, '0'), name, classId: c.id })) };
  });
}
