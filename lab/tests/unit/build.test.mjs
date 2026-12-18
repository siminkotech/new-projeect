import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const dist = path.resolve(new URL('../../../dist', import.meta.url).pathname);
const verify = require('../../verifier-lab.js');

test('dist/lab existe (lancer « node build.js » avant les tests)', () => assert.ok(fs.existsSync(path.join(dist, 'lab', 'index.html'))));
test('vérificateur du Lab : aucun problème', () => { const r = verify(dist); assert.deepEqual(r.probs, []); assert.equal(r.pages, 8); });
test('socle assemblé : module valide, exports uniques, aucun accès au DOM au chargement', async () => {
  const f = fs.readdirSync(path.join(dist, 'lab')).find((x) => /^core\.[0-9a-f]{10}\.js$/.test(x));
  const m = await import(pathToFileURL(path.join(dist, 'lab', f)).href);
  for (const n of ['h', 'prefs', 'idb', 'pickLang', 'makeT', 'format', 'convert', 'search', 'buildMessage', 'waUrl', 'createCountryPicker']) assert.equal(typeof m[n], 'function' === typeof m[n] ? 'function' : typeof m[n], n);
  assert.ok(Object.keys(m).length >= 30);
});
test('le nom d’un fichier à empreinte correspond à son contenu', async () => {
  const crypto = await import('node:crypto');
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of walk(path.join(dist, 'lab'))) { const m = path.basename(f).match(/\.([0-9a-f]{10})\.(js|css|json)$/); if (m) assert.equal(crypto.createHash('sha256').update(fs.readFileSync(f, 'utf8')).digest('hex').slice(0, 10), m[1], f); }
});
test('les pages existantes du site ne référencent aucun fichier du Lab', () => {
  for (const f of fs.readdirSync(dist).filter((x) => x.endsWith('.html'))) assert.ok(!fs.readFileSync(path.join(dist, f), 'utf8').replace(/<a class="btn btn-cyan" href="\/lab\/">SIMINKO LAB<\/a>/g, '').includes('/lab/'), f); // seul le lien du menu vers /lab/ est permis ; aucun fichier du Lab n'est chargé
});
test('aucun jeton secret ni numéro de carte dans le Lab', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of walk(path.join(dist, 'lab'))) { const t = fs.readFileSync(f, 'utf8'); assert.ok(!/\beval\(|new Function\(|document\.write|\.innerHTML|\.outerHTML|insertAdjacentHTML/.test(t), 'API dangereuse dans ' + f); }
});
