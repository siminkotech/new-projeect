"use strict";

// --- dom.js
// Outils DOM minimaux. Tout texte passe par textContent : jamais d'innerHTML avec des données saisies.
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return el;
}
function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
// Échappement pour les cas (rares) où une chaîne doit être placée dans du HTML. Préférer textContent.
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// --- store.js
// Préférences du visiteur (langue, pays, devise, favoris) : stockage local avec repli en mémoire si indisponible.
// Données de démonstration plus volumineuses : IndexedDB (idb), avec repli sur le stockage local puis la mémoire.
const NS = 'siminkotech-lab:';
const mem = new Map();
let backend = 'memoire';

function ls() { try { const s = globalThis.localStorage; const k = NS + '__t'; s.setItem(k, '1'); s.removeItem(k); return s; } catch { return null; } }

const prefs = {
  get(key, fallback) {
    const s = ls();
    try { const raw = s ? s.getItem(NS + key) : mem.get(key); return raw == null ? fallback : JSON.parse(raw); } catch { return fallback; }
  },
  set(key, value) {
    const raw = JSON.stringify(value), s = ls();
    try { if (s) s.setItem(NS + key, raw); else mem.set(key, raw); return true; } catch { mem.set(key, raw); return false; }
  },
  remove(key) { const s = ls(); try { if (s) s.removeItem(NS + key); } catch { /* ignoré */ } mem.delete(key); },
  persistent() { return !!ls(); }
};

const DB = 'siminkotech-lab', STORE = 'kv';
function openDb() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new Error('indexedDB indisponible'));
    let req; try { req = indexedDB.open(DB, 1); } catch (e) { return reject(e); }
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('indexedDB bloquée'));
  });
}
function tx(mode, fn) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode), st = t.objectStore(STORE), r = fn(st);
    t.oncomplete = () => { db.close(); resolve(r && 'result' in r ? r.result : undefined); };
    t.onerror = () => { db.close(); reject(t.error); };
    t.onabort = () => { db.close(); reject(t.error); };
  }));
}
const idb = {
  async get(key, fallback) {
    try { const v = await tx('readonly', (s) => s.get(key)); backend = 'indexeddb'; return v === undefined ? fallback : v; }
    catch { backend = prefs.persistent() ? 'localstorage' : 'memoire'; return prefs.get('idb:' + key, fallback); }
  },
  async set(key, value) {
    try { await tx('readwrite', (s) => s.put(value, key)); backend = 'indexeddb'; return true; }
    catch { backend = prefs.persistent() ? 'localstorage' : 'memoire'; return prefs.set('idb:' + key, value); }
  },
  async remove(key) {
    try { await tx('readwrite', (s) => s.delete(key)); } catch { prefs.remove('idb:' + key); }
  },
  backend() { return backend; }
};

// --- i18n.js
// Traductions : les textes vivent dans lab/i18n/*.json ; ce module ne contient aucune phrase.
const LANGS = ['fr', 'en'];
const RTL = ['ar']; // arabe prévu : l'interface bascule en droite-à-gauche, les fichiers de traduction viendront plus tard
function pickLang(stored, urlParam, navigatorLang) {
  const ok = (x) => LANGS.includes(x) ? x : null;
  return ok(stored) || ok(urlParam) || (/^en\b/i.test(navigatorLang || '') ? 'en' : 'fr');
}
function dirOf(lang) { return RTL.includes(lang) ? 'rtl' : 'ltr'; }
function makeT(dict) {
  return function t(key, vars) {
    let s = dict && dict[key];
    if (s == null) return '[[' + key + ']]'; // clé manquante visible (et détectée par les tests)
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] == null ? m : String(vars[k])));
    return s;
  };
}
// Applique les traductions aux éléments data-i18n (texte), data-i18n-attr="attr:clé;attr2:clé2" (attributs).
function applyDom(root, t) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.getAttribute('data-i18n-attr').split(';').forEach((p) => { const [a, k] = p.split(':'); if (a && k) el.setAttribute(a.trim(), t(k.trim())); });
  });
}

// --- money.js
// Montants : formatage selon la langue (Intl), conversion avec des taux FICTIFS de démonstration (lab/config/fx-demo.json).
function format(amount, code, lang) {
  return new Intl.NumberFormat(lang === 'en' ? 'en' : 'fr', { style: 'currency', currency: code, currencyDisplay: 'code' }).format(amount).replace(/[\u00a0\u202f]/g, ' ');
}
// rates : unités de chaque devise pour 1 unité de la devise de base. digits : décimales de la devise cible.
function convert(amount, from, to, rates, digits) {
  if (!(from in rates) || !(to in rates)) throw new Error('Devise inconnue : ' + from + ' ou ' + to);
  const v = (amount / rates[from]) * rates[to], f = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * f) / f;
}
function parseAmount(text) {
  const s = String(text == null ? '' : text).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s); return Number.isFinite(n) ? n : null;
}

// --- countries.js
// Recherche et tri des pays (données : lab/data/countries.json).
// Noms d'usage courant absents des noms officiels : ils servent uniquement à retrouver le pays dans la recherche.
const ALIASES = { CI: ['ivory coast', 'cote d ivoire'], CD: ['rdc', 'drc', 'dr congo', 'congo kinshasa', 'zaire'], CG: ['congo brazzaville'], SZ: ['swaziland'], CZ: ['czech republic'], MM: ['burma'], CV: ['cape verde'], MK: ['macedonia'], TR: ['turkey'], TL: ['east timor'], GB: ['uk', 'england', 'angleterre', 'royaume uni'], US: ['usa', 'etats unis', 'america'], AE: ['uae', 'emirats'], KR: ['south korea', 'coree du sud'], RU: ['russie'] };
function norm(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, "'").toLowerCase().trim(); }
function nameOf(country, lang) { return lang === 'en' ? country.en : country.fr; }
function sorted(countries, lang) { return countries.slice().sort((a, b) => nameOf(a, lang).localeCompare(nameOf(b, lang), lang)); }
// Un pays correspond si la requête figure dans son nom français, anglais ou son code. Les noms qui commencent par la requête passent d'abord.
function search(countries, query, lang) {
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
function byCode(countries, code) { return countries.find((c) => c.c === code) || null; }

// --- whatsapp.js
// Formulaire « Demander mon logiciel » : validation, message prérempli, lien WhatsApp. Rien n'est envoyé à un serveur.
const FIELDS = ['nom', 'prenom', 'organisation', 'pays', 'telephone', 'categorie', 'logiciel', 'utilisateurs', 'etablissements', 'fonctions', 'hebergement', 'installation', 'formation', 'budget', 'description'];
const REQUIRED = ['nom', 'pays', 'logiciel', 'description'];
const MAX = { nom: 80, prenom: 80, organisation: 120, pays: 80, telephone: 30, categorie: 60, logiciel: 80, utilisateurs: 7, etablissements: 5, fonctions: 600, hebergement: 60, installation: 60, formation: 60, budget: 40, description: 1200 };
const MIN_DESCRIPTION = 10;

function clean(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/\r\n?/g, '\n').trim(); }

function luhnValid(digits) {
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0, dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) { let d = digits.charCodeAt(i) - 48; if (dbl) { d *= 2; if (d > 9) d -= 9; } sum += d; dbl = !dbl; }
  return sum % 10 === 0;
}
// Détecte un numéro de carte (13 à 19 chiffres, séparés ou non par espaces/tirets) qui passe le contrôle de Luhn.
function containsCardNumber(text) {
  for (const m of String(text || '').matchAll(/\d(?:[ -]?\d){12,18}/g)) if (luhnValid(m[0].replace(/[ -]/g, ''))) return true;
  return false;
}

// t : fonction de traduction. Retourne { ok, errors: { champ: clé de message } }.
function validate(values) {
  const v = {}, errors = {};
  for (const k of FIELDS) v[k] = clean(values[k]);
  for (const k of REQUIRED) if (!v[k]) errors[k] = 'form.err.required';
  if (v.description && v.description.length < MIN_DESCRIPTION) errors.description = 'form.err.short';
  for (const k of FIELDS) if (v[k].length > MAX[k]) errors[k] = 'form.err.long';
  for (const k of ['utilisateurs', 'etablissements']) if (v[k] && !/^\d{1,7}$/.test(v[k])) errors[k] = 'form.err.number';
  if (v.telephone && !/^\+?[\d\s().-]{6,30}$/.test(v.telephone)) errors.telephone = 'form.err.phone';
  if (v.budget && !/^[\d\s.,]+ ?[A-Z]{0,3}$/.test(v.budget)) errors.budget = 'form.err.number';
  for (const k of FIELDS) if (!errors[k] && containsCardNumber(v[k])) errors[k] = 'form.err.card';
  return { ok: Object.keys(errors).length === 0, errors, values: v };
}

// opts : { demoAvailable } — si la démonstration n'existe pas encore, le message ne prétend pas qu'elle a été essayée.
function buildMessage(values, t, opts) {
  const v = {}; for (const k of FIELDS) v[k] = clean(values[k]);
  const name = v.logiciel || t('msg.nosoft');
  const lines = [t((opts && opts.demoAvailable) ? 'msg.opening.tried' : 'msg.opening.viewed', { logiciel: name }), ''];
  for (const k of FIELDS) { if (v[k]) lines.push(t('form.label.' + k) + ' : ' + v[k]); }
  lines.push('', t('msg.closing'));
  return lines.join('\n');
}
function waUrl(numero, message) { return 'https://wa.me/' + String(numero).replace(/\D/g, '') + '?text=' + encodeURIComponent(message); }
function telUrl(appel) { return 'tel:+' + String(appel).replace(/\D/g, ''); }

// --- ui.js


// Sélecteur de pays avec recherche (clavier et tactile), groupe « Favoris » et liste complète.
// opts : { mount, id, getCountries(), getLang(), t, getFavs(), toggleFav(code), onChange(code|null), required }
function createCountryPicker(opts) {
  const { mount, id, t } = opts;
  let value = null, open = false, active = -1, items = [];
  const input = h('input', { id, class: 'cp-input', type: 'text', role: 'combobox', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-expanded': 'false', 'aria-controls': id + '-list', 'aria-autocomplete': 'list', 'aria-required': opts.required ? 'true' : null });
  const list = h('ul', { id: id + '-list', class: 'cp-list', role: 'listbox', hidden: true });
  const fav = h('button', { type: 'button', class: 'cp-fav', 'aria-pressed': 'false' }, h('span', { 'aria-hidden': 'true' }, '☆'), h('span', { class: 'sr' }));
  const box = h('div', { class: 'cp-box' }, input, fav, list);
  mount.append(box);

  const countries = () => opts.getCountries() || [];
  const lang = () => opts.getLang();
  const favs = () => opts.getFavs() || [];

  function setText() { const c = value && byCode(countries(), value); input.value = c ? nameOf(c, lang()) : ''; }
  function paintFav() {
    const on = !!value && favs().includes(value);
    fav.disabled = !value; fav.setAttribute('aria-pressed', String(on));
    fav.firstChild.textContent = on ? '★' : '☆';
    fav.lastChild.textContent = t(on ? 'prefs.fav.remove' : 'prefs.fav.add');
  }
  function render(query) {
    clear(list); items = [];
    const all = countries(), res = search(all, query, lang());
    const add = (c) => { const li = h('li', { id: id + '-o-' + c.c, role: 'option', class: 'cp-opt', 'aria-selected': String(c.c === value), 'data-code': c.c }, h('span', { class: 'cp-code' }, c.c), ' ', nameOf(c, lang())); items.push(li); return li; };
    if (!res.length) { list.append(h('li', { class: 'cp-empty', role: 'presentation' }, t('country.none'))); return; }
    const fv = !query ? res.filter((c) => favs().includes(c.c)) : [];
    if (fv.length) { list.append(h('li', { class: 'cp-h', role: 'presentation' }, t('country.favs'))); fv.forEach((c) => list.append(add(c))); list.append(h('li', { class: 'cp-h', role: 'presentation' }, t('country.all'))); }
    res.forEach((c) => list.append(add(c)));
    active = Math.max(0, items.findIndex((li) => li.getAttribute('data-code') === value));
    if (query) active = 0;
    paintActive(false);
  }
  function paintActive(scroll) {
    items.forEach((li, i) => li.classList.toggle('on', i === active));
    const cur = items[active];
    if (cur) { input.setAttribute('aria-activedescendant', cur.id); if (scroll) cur.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
  }
  function show(query) { render(query); list.hidden = false; open = true; input.setAttribute('aria-expanded', 'true'); paintActive(true); }
  function hide() { list.hidden = true; open = false; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
  function choose(code) { value = code; setText(); paintFav(); hide(); if (opts.onChange) opts.onChange(code); }

  input.addEventListener('focus', () => { input.select(); });
  input.addEventListener('input', () => show(input.value));
  input.addEventListener('click', () => { if (!open) show(''); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) show(''); else { active = Math.min(items.length - 1, active + 1); paintActive(true); } }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (open) { active = Math.max(0, active - 1); paintActive(true); } }
    else if (e.key === 'Home' && open) { e.preventDefault(); active = 0; paintActive(true); }
    else if (e.key === 'End' && open) { e.preventDefault(); active = items.length - 1; paintActive(true); }
    else if (e.key === 'Enter') { if (open && items[active]) { e.preventDefault(); choose(items[active].getAttribute('data-code')); } }
    else if (e.key === 'Escape') { if (open) { e.preventDefault(); hide(); setText(); } }
  });
  input.addEventListener('blur', () => {
    const q = norm(input.value), exact = countries().find((c) => norm(c.fr) === q || norm(c.en) === q || c.c.toLowerCase() === q);
    if (exact && exact.c !== value) choose(exact.c); else { if (!input.value.trim() && value) { value = null; paintFav(); if (opts.onChange) opts.onChange(null); } hide(); setText(); }
  });
  list.addEventListener('pointerdown', (e) => { e.preventDefault(); });
  list.addEventListener('click', (e) => { const li = e.target.closest('li[data-code]'); if (li) choose(li.getAttribute('data-code')); });
  fav.addEventListener('click', () => { if (value) { opts.toggleFav(value); paintFav(); } });

  setText(); paintFav();
  return {
    input,
    value: () => value,
    setValue(code) { value = code && byCode(countries(), code) ? code : null; setText(); paintFav(); },
    refresh() { input.setAttribute('placeholder', t('country.placeholder')); setText(); paintFav(); if (open) show(input.value); }
  };
}

// --- demo.js
// Données de démonstration : générateur pseudo-aléatoire reproductible et noms FICTIFS (combinaisons au hasard ; toute ressemblance est fortuite).
function mulberry32(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const FIRST_NAMES = ['Mamadou', 'Aminata', 'Fatoumata', 'Ibrahima', 'Mariama', 'Ousmane', 'Kadiatou', 'Sékou', 'Aïssatou', 'Moussa', 'Fanta', 'Alpha', 'Hawa', 'Thierno', 'Nabintou', 'Boubacar', 'Salif', 'Mariame', 'Youssef', 'Salma', 'Amine', 'Nour', 'Karim', 'Lina', 'Cécile', 'Jean', 'Awa', 'Idrissa', 'Safiatou', 'Mohamed'];
const LAST_NAMES = ['Diallo', 'Camara', 'Barry', 'Sow', 'Bah', 'Soumah', 'Keita', 'Touré', 'Condé', 'Sylla', 'Traoré', 'Bangoura', 'Kourouma', 'Sidibé', 'Cissé', 'Doumbouya', 'Fofana', 'Bakayoko', 'Haddad', 'Mansouri', 'Ben Salah', 'Trabelsi'];
function pick(rand, list) { return list[Math.floor(rand() * list.length)]; }
// Retourne n noms uniques « Prénom NOM ».
function fakeNames(rand, n) {
  const seen = new Set(), out = [];
  while (out.length < n) { const full = pick(rand, FIRST_NAMES) + ' ' + pick(rand, LAST_NAMES).toUpperCase(); if (!seen.has(full)) { seen.add(full); out.push(full); } }
  return out;
}

// --- roster.js
// Socle de données partagé (élèves FICTIFS) : mêmes classes, mêmes noms et mêmes matricules pour la gestion scolaire, la finance scolaire et les examens.
// Les noms viennent de combinaisons au hasard (core/demo.js) ; toute ressemblance avec une personne réelle est fortuite.

const ROSTER_CLASSES = [{ id: 'c6a', name: '6e A', n: 14, seed: 6101 }, { id: 'c3b', name: '3e B', n: 16, seed: 3202 }, { id: 'ctl', name: 'Tle S1', n: 12, seed: 1303 }];
function rosterData() {
  return ROSTER_CLASSES.map((c) => {
    const names = fakeNames(mulberry32(c.seed), c.n); // même appel que la gestion scolaire : mêmes noms
    return { id: c.id, name: c.name, students: names.map((name, i) => ({ id: 'DEMO-' + c.id.toUpperCase().slice(1) + '-' + String(i + 1).padStart(3, '0'), name, classId: c.id })) };
  });
}

// --- files.js
// Exports et fichiers : CSV (avec protection contre l'injection de formules), téléchargement local, chargement paresseux d'un script du site.
function csvCell(v, sep, dec) {
  if (v == null) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v).replace('.', dec) : '';
  let s = String(v).replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // neutralise l'ouverture d'une formule dans un tableur
  return /[;,"]/.test(s) && (s.includes(sep) || s.includes('"')) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
// FR : séparateur « ; » et virgule décimale (ouverture directe dans Excel français) ; EN : « , » et point décimal. BOM UTF-8 pour les accents.
function toCsv(rows, lang) {
  const sep = lang === 'en' ? ',' : ';', dec = lang === 'en' ? '.' : ',';
  return '\ufeff' + rows.map((r) => r.map((c) => csvCell(c, sep, dec)).join(sep)).join('\r\n') + '\r\n';
}
function saveBlob(data, filename, mime) {
  const url = URL.createObjectURL(new Blob([data], { type: mime }));
  const a = document.createElement('a'); a.href = url; a.download = filename; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
const loaded = new Map();
function loadScript(url) {
  if (!loaded.has(url)) loaded.set(url, new Promise((resolve, reject) => { const s = document.createElement('script'); s.src = url; s.onload = resolve; s.onerror = () => { loaded.delete(url); reject(new Error('Chargement impossible : ' + url)); }; document.head.append(s); }));
  return loaded.get(url);
}
function slug(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 60) || 'document'; }

// --- pdf.js
// Documents PDF de démonstration (pdf-lib, chargé à la demande). Chaque page porte : bandeau + filigrane « DOCUMENT FICTIF », mention d'essai, pied de page.
const SYMBOLS = { '≥': '>=', '≤': '<=', '→': '->', '←': '<-', '✓': 'OK', '✗': 'X', '×': 'x', '…': '...', '\u202f': ' ', '\u00a0': ' ', '\u2009': ' ' };
// Les polices standard PDF n'écrivent que l'encodage WinAnsi (français et anglais compris). Tout autre caractère est remplacé, jamais refusé.
function toWinAnsi(s, allowed) {
  let out = '';
  for (const ch of String(s == null ? '' : s)) { const cp = ch.codePointAt(0); out += (cp >= 32 && cp < 127) || allowed.has(cp) ? ch : (SYMBOLS[ch] != null ? SYMBOLS[ch] : (cp < 32 ? ' ' : '?')); }
  return out;
}
function wrapText(text, widthOf, maxWidth) {
  const lines = [];
  for (const para of String(text).split('\n')) {
    let cur = '';
    for (const word of para.split(/\s+/).filter(Boolean)) { const t = cur ? cur + ' ' + word : word; if (widthOf(t) <= maxWidth || !cur) cur = t; else { lines.push(cur); cur = word; } }
    lines.push(cur);
  }
  return lines;
}
// PL : le module pdf-lib (global PDFLib dans le navigateur). opts : { title, fictionalLabel, trialText, footerLabel }
async function createPdf(PL, opts) {
  const { PDFDocument, StandardFonts, rgb, degrees } = PL;
  const doc = await PDFDocument.create();
  doc.setTitle(opts.title); doc.setAuthor('SIMINKOTECH LAB'); doc.setProducer('SIMINKOTECH LAB — document de démonstration'); doc.setCreator('SIMINKOTECH LAB');
  const font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const allowed = new Set(font.getCharacterSet());
  const W = 595.28, H = 841.89, M = 40, ink = rgb(0.043, 0.07, 0.125), gray = rgb(0.42, 0.45, 0.5);
  const san = (s) => toWinAnsi(s, allowed);
  const width = (s, size, b) => (b ? bold : font).widthOfTextAtSize(san(s), size);
  const pages = [];
  function newPage() {
    const page = doc.addPage([W, H]); pages.push(page);
    page.drawRectangle({ x: 0, y: H - 34, width: W, height: 34, color: ink });
    page.drawText(san(opts.fictionalLabel), { x: M, y: H - 22, size: 10, font: bold, color: rgb(1, 1, 1) });
    const wm = san(opts.fictionalLabel), size = 21, w = bold.widthOfTextAtSize(wm, size), d = w * Math.SQRT1_2;
    page.drawText(wm, { x: (W - d) / 2, y: (H - d) / 2, size, font: bold, color: rgb(0.55, 0.58, 0.62), opacity: 0.16, rotate: degrees(45) });
    const foot = wrapText(opts.trialText, (t) => width(t, 7), W - 2 * M);
    foot.forEach((l, i) => page.drawText(san(l), { x: M, y: 46 - i * 9, size: 7, font, color: gray }));
    page.drawText(san(opts.footerLabel), { x: M, y: 18, size: 8, font: bold, color: ink });
    return page;
  }
  function text(page, str, x, y, o) { const f = o && o.bold ? bold : font, size = (o && o.size) || 10; page.drawText(san(str), { x, y, size, font: f, color: (o && o.color) || ink }); return width(str, size, o && o.bold); }
  function lines(page, str, x, y, maxWidth, o) { const size = (o && o.size) || 10, ls = wrapText(san(str), (t) => width(t, size, o && o.bold), maxWidth); ls.forEach((l, i) => text(page, l, x, y - i * size * 1.35, o)); return ls.length; }
  function line(page, x1, y1, x2, y2, c) { page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 0.6, color: c || rgb(0.78, 0.82, 0.87) }); }
  function rect(page, x, y, w, h, c) { page.drawRectangle({ x, y, width: w, height: h, color: c }); }
  return { doc, W, H, M, ink, gray, rgb, newPage, text, lines, line, rect, width, san, pageCount: () => pages.length, save: () => doc.save() };
}

export { h, clear, esc, prefs, idb, LANGS, RTL, pickLang, dirOf, makeT, applyDom, format, convert, parseAmount, ALIASES, norm, nameOf, sorted, search, byCode, FIELDS, REQUIRED, MAX, clean, luhnValid, containsCardNumber, validate, buildMessage, waUrl, telUrl, createCountryPicker, mulberry32, FIRST_NAMES, LAST_NAMES, pick, fakeNames, ROSTER_CLASSES, rosterData, csvCell, toCsv, saveBlob, loadScript, slug, toWinAnsi, wrapText, createPdf };
