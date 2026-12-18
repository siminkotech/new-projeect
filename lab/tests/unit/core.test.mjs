import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { luhnValid, containsCardNumber, validate, buildMessage, waUrl, telUrl, clean } from '../../src/core/whatsapp.js';
import { pickLang, makeT, dirOf } from '../../src/core/i18n.js';
import { format, convert, parseAmount } from '../../src/core/money.js';
import { search, sorted, norm, byCode, ALIASES } from '../../src/core/countries.js';
import { prefs, idb } from '../../src/core/store.js';
import { esc } from '../../src/core/dom.js';

const J = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8'));
const fr = J('../../i18n/fr.json'), en = J('../../i18n/en.json'), data = J('../../data/countries.json'), cur = J('../../data/currencies.json'), fx = J('../../config/fx-demo.json');
const tf = makeT(fr), te = makeT(en);

test('mention d’essai : texte identique au prompt (FR et EN)', () => {
  assert.equal(fr['trial.lead'] + ' ' + fr['trial.text'], "VERSION D'ESSAI. Cette démonstration est une simulation : données, tarifs et disponibilités sont fictifs. En cas de commande, tout est réalisé sur mesure, selon les besoins de votre activité. Écrivez-nous sur WhatsApp.");
  assert.equal(en['trial.lead'] + ' ' + en['trial.text'], 'TRIAL VERSION. This demo is a simulation: data, prices and availability are fictitious. If you order, everything is built to your business needs. Write to us on WhatsApp.');
});
test('traductions : mêmes clés en FR et EN, aucune valeur vide', () => {
  assert.deepEqual(Object.keys(fr).sort(), Object.keys(en).sort());
  for (const [k, v] of Object.entries({ ...fr, ...en })) assert.ok(String(v).trim(), 'vide : ' + k);
});
test('traductions : mêmes variables {…} dans les deux langues', () => {
  for (const k of Object.keys(fr)) assert.deepEqual((fr[k].match(/\{\w+\}/g) || []).sort(), (en[k].match(/\{\w+\}/g) || []).sort(), k);
});
test('i18n : priorité préférence > paramètre > navigateur, clé manquante visible', () => {
  assert.equal(pickLang('en', 'fr', 'fr-FR'), 'en'); assert.equal(pickLang(null, 'en', 'fr'), 'en'); assert.equal(pickLang(null, null, 'en-US'), 'en');
  assert.equal(pickLang(null, null, 'fr-GN'), 'fr'); assert.equal(pickLang('xx', 'yy', 'de'), 'fr');
  assert.equal(tf('inexistante'), '[[inexistante]]'); assert.equal(dirOf('fr'), 'ltr'); assert.equal(dirOf('ar'), 'rtl');
  assert.equal(tf('country.count', { n: 249 }), '249 pays disponibles');
});

test('Luhn et détection de numéro de carte', () => {
  assert.ok(luhnValid('4111111111111111')); assert.ok(!luhnValid('4111111111111112')); assert.ok(!luhnValid('123'));
  assert.ok(containsCardNumber('ma carte 4111 1111 1111 1111 merci')); assert.ok(containsCardNumber('4111-1111-1111-1111'));
  assert.ok(!containsCardNumber('Appelez le +224 627 59 35 00')); assert.ok(!containsCardNumber('200 élèves, 3 établissements'));
});
test('validation : champs obligatoires, description courte, nombres, téléphone, carte', () => {
  const r = validate({});
  assert.deepEqual(Object.keys(r.errors).sort(), ['description', 'logiciel', 'nom', 'pays']);
  assert.equal(validate({ nom: 'A', pays: 'Guinée', logiciel: 'X', description: 'court' }).errors.description, 'form.err.short');
  const ok = { nom: 'Diallo', pays: 'Guinée', logiciel: 'Gestion scolaire', description: 'Un lycée de 800 élèves à Conakry.' };
  assert.ok(validate(ok).ok);
  assert.equal(validate({ ...ok, utilisateurs: '12a' }).errors.utilisateurs, 'form.err.number');
  assert.equal(validate({ ...ok, telephone: 'abc' }).errors.telephone, 'form.err.phone');
  assert.ok(validate({ ...ok, telephone: '+224 627 59 35 00' }).ok);
  assert.equal(validate({ ...ok, description: 'Ma carte est 4111 1111 1111 1111 ok' }).errors.description, 'form.err.card');
  assert.equal(validate({ ...ok, nom: 'x'.repeat(81) }).errors.nom, 'form.err.long');
  assert.equal(clean('  a\u0000b\r\nc  '), 'ab\nc');
});
test('message WhatsApp : ouverture selon démo disponible, champs vides omis, clôture imposée', () => {
  const v = { nom: 'Diallo', prenom: '', pays: 'Guinée', logiciel: 'Gestion scolaire', description: 'Besoin de bulletins.' };
  const viewed = buildMessage(v, tf, { demoAvailable: false }), tried = buildMessage(v, tf, { demoAvailable: true });
  assert.ok(viewed.startsWith("Bonjour SIMINKOTECH, j'ai consulté la présentation de Gestion scolaire"));
  assert.ok(tried.startsWith("Bonjour SIMINKOTECH, j'ai essayé la version d'essai de Gestion scolaire et je souhaite une version adaptée à mon activité."));
  assert.ok(!/Prénom/.test(tried)); assert.ok(/Nom : Diallo/.test(tried)); assert.ok(/Pays : Guinée/.test(tried));
  assert.ok(tried.endsWith('Prix et délais à confirmer au devis.'));
  assert.ok(buildMessage(v, te, { demoAvailable: true }).startsWith('Hello SIMINKOTECH, I tried the trial version of Gestion scolaire'));
});
test('lien WhatsApp : encodage réversible, numéro nettoyé ; lien tel', () => {
  const m = "Bonjour\nÇa va ? & « test » 100% #1";
  const u = waUrl('216 51 555 603', m);
  assert.ok(u.startsWith('https://wa.me/21651555603?text='));
  assert.equal(decodeURIComponent(u.split('?text=')[1]), m); assert.ok(!u.includes('\n'));
  assert.equal(telUrl('224627593500'), 'tel:+224627593500');
});

test('pays : 249 codes uniques, noms FR/EN présents, sources documentées', () => {
  assert.equal(data.countries.length, 249);
  assert.equal(new Set(data.countries.map((c) => c.c)).size, 249);
  for (const c of data.countries) { assert.match(c.c, /^[A-Z]{2}$/); assert.ok(c.fr && c.en); }
  for (const code of ['GN', 'SN', 'CI', 'ML', 'TN', 'MA', 'FR', 'NG', 'GH', 'CD']) assert.ok(byCode(data.countries, code), code);
  assert.ok(!byCode(data.countries, 'XK') && !byCode(data.countries, 'EU'), 'codes non ISO exclus');
  assert.ok(data.meta.sources.length >= 3);
});
test('recherche de pays : accents, deux langues, code, ordre de pertinence', () => {
  const C = data.countries;
  assert.ok(search(C, 'guin', 'fr').map((c) => c.c).includes('GN'));
  assert.equal(search(C, 'cote', 'fr')[0].c, 'CI'); assert.equal(search(C, 'ivory coast', 'en')[0].c, 'CI'); assert.equal(search(C, 'RDC', 'fr')[0].c, 'CD'); assert.equal(search(C, 'turkey', 'en')[0].c, 'TR');
  for (const code of Object.keys(ALIASES)) assert.ok(byCode(C, code), 'alias vers un code inconnu : ' + code);
  assert.equal(search(C, 'gn', 'fr')[0].c, 'GN'); assert.equal(search(C, 'TUNISIE', 'fr')[0].c, 'TN');
  assert.equal(search(C, 'zzzzz', 'fr').length, 0); assert.equal(search(C, '', 'fr').length, 249);
  assert.equal(norm('Côte d’Ivoire'), "cote d'ivoire");
  const s = sorted(C, 'fr'); assert.ok(s[0].fr.localeCompare(s[1].fr, 'fr') <= 0);
});
test('devises : 8 devises, XOF ≠ XAF, décimales (GNF/XOF/XAF = 0)', () => {
  assert.deepEqual(cur.currencies.map((c) => c.code).sort(), ['EUR', 'GHS', 'GNF', 'MAD', 'NGN', 'USD', 'XAF', 'XOF']);
  const d = Object.fromEntries(cur.currencies.map((c) => [c.code, c.digits]));
  assert.deepEqual([d.GNF, d.XOF, d.XAF, d.NGN, d.EUR], [0, 0, 0, 2, 2]);
  assert.ok(/fictifs/i.test(fx.avertissement)); for (const c of cur.currencies) assert.ok(c.code in fx.rates, c.code);
});
test('montants : formatage FR/EN, conversion arrondie, saisie', () => {
  assert.equal(format(1500000, 'GNF', 'fr'), '1 500 000 GNF'); assert.equal(format(1500000, 'GNF', 'en'), 'GNF 1,500,000');
  assert.ok(/^12,50 EUR$/.test(format(12.5, 'EUR', 'fr')));
  assert.equal(convert(9500, 'GNF', 'EUR', fx.rates, 2), 1); assert.equal(convert(1, 'EUR', 'GNF', fx.rates, 0), 9500);
  assert.equal(convert(100, 'USD', 'EUR', fx.rates, 2), 90.91); assert.throws(() => convert(1, 'EUR', 'JPY', fx.rates));
  assert.equal(parseAmount('12 000,50'), 12000.5); assert.equal(parseAmount('abc'), null); assert.equal(parseAmount('1e3'), null);
});
test('stockage : repli en mémoire quand le stockage local et IndexedDB sont indisponibles', async () => {
  assert.equal(prefs.persistent(), false);
  assert.equal(prefs.get('x', 'def'), 'def'); prefs.set('x', { a: 1 }); assert.deepEqual(prefs.get('x'), { a: 1 }); prefs.remove('x'); assert.equal(prefs.get('x', 'def'), 'def');
  assert.equal(await idb.get('k', 'vide'), 'vide'); await idb.set('k', [1, 2]); assert.deepEqual(await idb.get('k'), [1, 2]); await idb.remove('k'); assert.equal(await idb.get('k', 'vide'), 'vide');
  assert.equal(idb.backend(), 'memoire');
});
test('échappement HTML', () => { assert.equal(esc('<img onerror="x">&\'' ), '&lt;img onerror=&quot;x&quot;&gt;&amp;&#39;'); assert.equal(esc(null), ''); });
