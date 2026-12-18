// SIMINKOTECH LAB — génère lab/data/countries.json et lab/data/currencies.json.
// À relancer seulement pour mettre à jour les données (le résultat est versionné, le build ne dépend pas de cette machine).
// Sources : liste des codes pays = tzdata iso3166.tab (domaine public), recoupée avec iso-codes iso_3166-1.json (249 entrées) ;
// noms FR/EN, devises et décimales = CLDR via ICU de Node ; fuseaux par pays = tzdata zone.tab ; codes numériques ISO 4217 = iso-codes.
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const read = (p) => fs.readFileSync(p, 'utf8');
const tab = (p) => read(p).split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split('\t'));

const iso3166 = tab('/usr/share/zoneinfo/iso3166.tab').map((r) => r[0]);
const isoCodes = JSON.parse(read('/usr/share/iso-codes/json/iso_3166-1.json'))['3166-1'].map((x) => x.alpha_2);
const same = iso3166.length === isoCodes.length && iso3166.every((c) => isoCodes.includes(c));
if (iso3166.length !== 249 || !same) throw new Error('Les deux listes ISO 3166-1 ne concordent pas (' + iso3166.length + ' / ' + isoCodes.length + ')');

const zones = {};
for (const r of tab('/usr/share/zoneinfo/zone.tab')) (zones[r[0]] ||= []).push(r[2]);

const fr = new Intl.DisplayNames('fr', { type: 'region' }), en = new Intl.DisplayNames('en', { type: 'region' });
const countries = iso3166.map((c) => ({ c, fr: fr.of(c), en: en.of(c), tz: zones[c] || [] }))
  .sort((a, b) => a.en.localeCompare(b.en, 'en'));
if (countries.some((x) => !x.fr || !x.en || x.fr === x.c || x.en === x.c)) throw new Error('Nom de pays manquant');

const dpkg = (p) => { try { return execSync('dpkg-query -W -f=\'${Version}\' ' + p).toString(); } catch { return 'inconnue'; } };
const meta = {
  genere_le: '2026-12-18',
  sources: [
    { nom: 'tzdata (iso3166.tab, zone.tab)', version: dpkg('tzdata'), licence: 'domaine public' },
    { nom: 'iso-codes (iso_3166-1.json, iso_4217.json)', version: dpkg('iso-codes'), licence: 'LGPL-2.1+ (données ; les codes ISO sont d’usage libre selon l’ISO)' },
    { nom: 'Unicode CLDR via ICU de Node ' + process.version, version: 'CLDR ' + process.versions.cldr + ', ICU ' + process.versions.icu, licence: 'Unicode License v3' }
  ],
  note: 'Aucun indicatif téléphonique : jeu de données non encore vérifié (voir docs/SOURCES.md).'
};
fs.writeFileSync('lab/data/countries.json', JSON.stringify({ meta, countries }));

const WANTED = ['GNF', 'XOF', 'XAF', 'NGN', 'GHS', 'MAD', 'USD', 'EUR'];
const iso4217 = Object.fromEntries(JSON.parse(read('/usr/share/iso-codes/json/iso_4217.json'))['4217'].map((x) => [x.alpha_3, x.numeric]));
const cfr = new Intl.DisplayNames('fr', { type: 'currency' }), cen = new Intl.DisplayNames('en', { type: 'currency' });
const currencies = WANTED.map((code) => {
  if (!iso4217[code]) throw new Error('Devise absente de ISO 4217 : ' + code);
  const digits = new Intl.NumberFormat('en', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits;
  return { code, numeric: iso4217[code], digits, fr: cfr.of(code), en: cen.of(code) };
});
fs.writeFileSync('lab/data/currencies.json', JSON.stringify({ meta: { ...meta, note: 'XOF (franc CFA BCEAO) et XAF (franc CFA BEAC) sont deux devises distinctes.' }, currencies }));
console.log('pays:', countries.length, '| devises:', currencies.map((x) => x.code + '(' + x.digits + ')').join(' '));
console.log('exemples:', ['GN', 'TN', 'CI', 'FR'].map((c) => { const x = countries.find((y) => y.c === c); return c + '=' + x.fr + '/' + x.en + ' ' + x.tz.join(','); }).join(' ; '));
