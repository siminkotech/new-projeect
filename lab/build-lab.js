'use strict';
// SIMINKOTECH LAB — génère dist/lab/ (pages, scripts, styles, données) après le build du site.
// Aucune dépendance npm. Appelé par build.js : require('./lab/build-lab.js')({ OUT, BASE, C, MAJ }).
const fs = require('fs'), path = require('path'), crypto = require('crypto');

module.exports = function buildLab({ OUT = 'dist', BASE, C, MAJ }) {
  const L = __dirname, out = path.join(OUT, 'lab');
  const rd = (p) => fs.readFileSync(p, 'utf8');
  const hash = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 10);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  fs.rmSync(out, { recursive: true, force: true });
  for (const d of ['', 'i18n', 'data', 'vendor']) fs.mkdirSync(path.join(out, d), { recursive: true });
  const emitted = []; // fichiers à empreinte : cache long
  const emit = (dir, base, ext, content) => { const f = (dir ? dir + '/' : '') + base + '.' + hash(content) + '.' + ext; fs.writeFileSync(path.join(out, f), content); emitted.push('/lab/' + f); return '/lab/' + f; };

  // ---- 1. socle JavaScript : un seul fichier module, noms uniques vérifiés ----
  const CORE = ['dom', 'store', 'i18n', 'money', 'countries', 'whatsapp', 'ui', 'demo', 'roster', 'files', 'pdf'];
  const names = []; let core = '"use strict";\n';
  for (const f of CORE) {
    let src = rd(path.join(L, 'src/core', f + '.js')).replace(/^import[^;]*;\s*$/gm, '');
    src = src.replace(/^export\s+(async\s+function|function|const|let|class)\s+([A-Za-z0-9_$]+)/gm, (m, kw, n) => { if (names.includes(n)) throw new Error('Nom exporté en double : ' + n); names.push(n); return kw + ' ' + n; });
    if (/^export\s/m.test(src)) throw new Error('Export non géré dans ' + f + '.js');
    core += '\n// --- ' + f + '.js\n' + src;
  }
  core += '\nexport { ' + names.join(', ') + ' };\n';
  const coreUrl = emit('', 'core', 'js', core);
  const page = rd(path.join(L, 'src/pages/page.js')).replace(/from '\.\.\/core\/[a-z0-9]+\.js'/g, "from '" + coreUrl + "'");
  const pageUrl = emit('', 'page', 'js', page);
  const cssUrl = emit('', 'lab', 'css', rd(path.join(L, 'src/lab.css')));

  // ---- 2. traductions et données ----
  const cfg = JSON.parse(rd(path.join(L, 'config/modules.json')));
  const dict = { fr: JSON.parse(rd(path.join(L, 'i18n/fr.json'))), en: JSON.parse(rd(path.join(L, 'i18n/en.json'))) };
  const dictUrl = { fr: emit('i18n', 'fr', 'json', JSON.stringify(dict.fr)), en: emit('i18n', 'en', 'json', JSON.stringify(dict.en)) };
  const countriesUrl = emit('data', 'countries', 'json', rd(path.join(L, 'data/countries.json')));
  const currenciesUrl = emit('data', 'currencies', 'json', rd(path.join(L, 'data/currencies.json')));
  const fxUrl = emit('data', 'fx', 'json', rd(path.join(L, 'config/fx-demo.json')));
  // bibliothèque PDF (chargée seulement au premier export) et démonstrations disponibles
  const pdflibUrl = emit('vendor', 'pdf-lib', 'js', rd(path.join(L, 'vendor/pdf-lib.min.js')));
  const demos = {};
  for (const m of cfg.modules.filter((x) => x.demoAvailable)) {
    const dir = path.join(L, 'src/modules', m.id), strip = (src) => src.replace(/^import[^;]*from '\.\/[^']+';\s*$/gm, '');
    const logic = strip(rd(path.join(dir, 'logic.js'))).replace(/^export\s+(?=(async\s+function|function|const|let|class)\b)/gm, '');
    const js = (logic + '\n' + strip(rd(path.join(dir, 'index.js')))).replace(/from '\.\.\/\.\.\/core\/[a-z0-9]+\.js'/g, "from '" + coreUrl + "'");
    const md = (l) => JSON.stringify(JSON.parse(rd(path.join(L, 'i18n/modules', m.id + '.' + l + '.json'))));
    demos[m.id] = { js: emit('', 'demo-' + m.id, 'js', js), dict: { fr: emit('i18n', m.id + '.fr', 'json', md('fr')), en: emit('i18n', m.id + '.en', 'json', md('en')) } };
  }
  const manifest = { pdflib: pdflibUrl, demos, dict: dictUrl, countries: countriesUrl, currencies: currenciesUrl, fx: fxUrl, numero: String(C.numero), appel: String(C.appel), modules: cfg.modules.map((m) => ({ id: m.id, demoAvailable: !!m.demoAvailable })) };

  // ---- 3. pages ----
  const tf = (k, v) => String(dict.fr[k]).replace(/\{(\w+)\}/g, (m, n) => (v && v[n] != null ? v[n] : m));
  const T = (k, tag, attrs) => '<' + tag + (attrs ? ' ' + attrs : '') + ' data-i18n="' + k + '">' + esc(tf(k)) + '</' + tag + '>';
  let logo = { w: 0, h: 0 }; try { const b = fs.readFileSync(path.join(OUT, 'logo-header.png')); logo = { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; } catch (e) { /* logo absent : dimensions omises */ }
  const mods = cfg.modules, slugOf = (m) => '/lab/' + m.slug + '/';

  const head = (title, desc, canon, bodyAttrs) => '<!doctype html>\n<html lang="fr" dir="ltr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(title) + '</title>\n<meta name="description" content="' + esc(desc) + '">\n<link rel="canonical" href="' + esc(canon) + '">\n<meta name="theme-color" content="#0B1220">\n<meta property="og:type" content="website">\n<meta property="og:title" content="' + esc(title) + '">\n<meta property="og:description" content="' + esc(desc) + '">\n<meta property="og:url" content="' + esc(canon) + '">\n<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="stylesheet" href="' + cssUrl + '">\n<script type="application/json" id="lab-manifest">' + JSON.stringify(manifest).replace(/</g, '\\u003c') + '</script>\n<script type="module" src="' + pageUrl + '"></script>\n</head>\n<body ' + bodyAttrs + '>\n';
  const top = '<a class="skip" href="#main"' + ' data-i18n="nav.skip">' + esc(tf('nav.skip')) + '</a>\n<div class="trial" role="note"><p><strong data-i18n="trial.lead">' + esc(tf('trial.lead')) + '</strong> <span data-i18n="trial.text">' + esc(tf('trial.text')) + '</span></p></div>\n<header class="top"><div class="wrap bar">\n<a class="brand" href="/lab/"><img src="/logo-header.png"' + (logo.w ? ' width="' + logo.w + '" height="' + logo.h + '"' : '') + ' alt="Siminkotech"><span>LAB</span></a>\n<a class="site" href="/" data-i18n="nav.site">' + esc(tf('nav.site')) + '</a>\n<div class="lang" role="group" aria-label="' + esc(tf('lang.label')) + '" data-i18n-attr="aria-label:lang.label"><button type="button" data-lang="fr" aria-pressed="true">FR</button><button type="button" data-lang="en" aria-pressed="false">EN</button></div>\n</div></header>\n<main id="main" class="wrap">\n';
  const foot = '</main>\n<footer class="foot"><div class="wrap">\n<p class="notice" data-i18n="local.notice">' + esc(tf('local.notice')) + '</p>\n<nav aria-label="Liens"><a href="/mentions-legales" data-i18n="footer.legal">' + esc(tf('footer.legal')) + '</a> <a href="/confidentialite" data-i18n="footer.privacy">' + esc(tf('footer.privacy')) + '</a> <a href="/cookies" data-i18n="footer.cookies">' + esc(tf('footer.cookies')) + '</a> <a href="/lab/credits/" data-i18n="footer.credits">' + esc(tf('footer.credits')) + '</a></nav>\n<noscript><p class="notice">' + esc(tf('footer.noscript')) + '</p></noscript>\n</div></footer>\n</body>\n</html>\n';

  const catOf = (m) => m.category;
  const select = (id, opts) => '<select id="' + id + '" name="' + id + '">' + opts.map((o) => '<option value="' + o[0] + '"' + (o[2] || '') + ' data-i18n="' + o[1] + '">' + esc(tf(o[1])) + '</option>').join('') + '</select>';
  const field = (k, control, extra) => '<div class="field"><label for="' + (extra && extra.labelFor || 'f-' + k) + '"><span data-i18n="form.label.' + k + '">' + esc(tf('form.label.' + k)) + '</span>' + (extra && extra.req ? ' <span class="req" aria-hidden="true">*</span><span class="sr"> (<span data-i18n="form.required">' + esc(tf('form.required')) + '</span>)</span>' : '') + '</label>' + control + (extra && extra.hint || '') + '<p class="err" id="e-' + k + '" hidden></p></div>';
  const formHtml = () => {
    const input = (k, attrs, type, max) => '<input id="f-' + k + '" name="f-' + k + '" type="' + (type || 'text') + '" maxlength="' + (max || 80) + '" ' + (attrs || '') + '>';
    const area = (k, n) => '<textarea id="f-' + k + '" name="f-' + k + '" rows="' + n + '" maxlength="' + (k === 'description' ? 1200 : 600) + '"></textarea>';
    const soft = '<select id="f-logiciel" name="f-logiciel" aria-required="true"><option value="" data-i18n="form.opt.choose">' + esc(tf('form.opt.choose')) + '</option>' + cfg.categories.map((c) => '<optgroup data-cat="' + c + '" label="' + esc(tf('cat.' + c)) + '">' + mods.filter((m) => catOf(m) === c).map((m) => '<option value="' + m.id + '" data-mod="' + m.id + '" data-cat="' + c + '">' + esc(tf('mod.' + m.id + '.name')) + '</option>').join('') + '</optgroup>').join('') + '<option value="autre" data-i18n="form.opt.other">' + esc(tf('form.opt.other')) + '</option></select>';
    const yn = (k) => select('f-' + k, [['', 'form.opt.choose'], ['yes', 'form.opt.yes'], ['no', 'form.opt.no'], ['discuss', 'form.opt.discuss']]);
    return '<section id="demande" class="sec" aria-labelledby="demande-t">\n<h2 id="demande-t" data-i18n="form.title">' + esc(tf('form.title')) + '</h2>\n' + T('form.intro', 'p') + '\n<form id="demande-form" novalidate>\n' +
      '<div class="grid2">' + field('nom', input('nom', 'autocomplete="family-name" aria-required="true"'), { req: 1 }) + field('prenom', input('prenom', 'autocomplete="given-name"')) + '</div>\n' +
      field('organisation', input('organisation', 'autocomplete="organization"', 'text', 120)) + '\n' +
      '<div class="grid2">' + field('pays', '<div class="cpm" data-country-mount="f-pays-pick" data-required></div>', { req: 1, labelFor: 'f-pays-pick' }) + field('telephone', input('telephone', 'inputmode="tel" autocomplete="tel"', 'tel', 30), { hint: '<p class="hint" data-i18n="form.hint.telephone">' + esc(tf('form.hint.telephone')) + '</p>' }) + '</div>\n' +
      field('logiciel', soft, { req: 1 }) + '\n' +
      '<div class="grid2">' + field('utilisateurs', input('utilisateurs', 'inputmode="numeric"', 'text', 7)) + field('etablissements', input('etablissements', 'inputmode="numeric"', 'text', 5)) + '</div>\n' +
      field('fonctions', area('fonctions', 3)) + '\n' +
      '<div class="grid3">' + field('hebergement', select('f-hebergement', [['', 'form.opt.choose'], ['host.1', 'form.opt.host.1'], ['host.2', 'form.opt.host.2'], ['discuss', 'form.opt.discuss']])) + field('installation', yn('installation')) + field('formation', yn('formation')) + '</div>\n' +
      '<div class="grid2">' + field('budget', input('budget', 'inputmode="decimal" autocomplete="off"', 'text', 40), { hint: '<p class="hint" data-budget-hint></p><p class="hint" id="budget-eq"></p>' }) + '<div class="field"><label for="f-currency" data-i18n="prefs.currency">' + esc(tf('prefs.currency')) + '</label><select id="f-currency" data-currency></select></div></div>\n' +
      field('description', area('description', 5), { req: 1, hint: '<p class="hint" data-i18n="form.hint.description">' + esc(tf('form.hint.description')) + '</p>' }) + '\n' +
      '<p class="hint" data-i18n="form.note">' + esc(tf('form.note')) + '</p>\n' +
      '<h3 data-i18n="form.preview">' + esc(tf('form.preview')) + '</h3><pre id="msg-preview" class="preview" tabindex="0" aria-label="' + esc(tf('form.draft')) + '" data-i18n-attr="aria-label:form.draft"></pre>\n' +
      '<div class="actions"><button type="submit" class="btn wa" id="btn-submit" data-i18n="form.submit">' + esc(tf('form.submit')) + '</button><button type="button" class="btn ghost" id="btn-copy" data-i18n="form.copy">' + esc(tf('form.copy')) + '</button><a class="btn ghost" id="call-link" href="tel:+' + esc(C.appel) + '" data-i18n="btn.call">' + esc(tf('btn.call')) + '</a></div>\n' +
      '<p id="form-status" role="status" aria-live="polite"></p>\n<p><a id="wa-link" class="again" href="#" target="_blank" rel="noopener noreferrer" hidden data-i18n="form.again">' + esc(tf('form.again')) + '</a></p>\n</form>\n</section>\n';
  };

  const pages = []; // { url, file, html }
  // Accueil
  const card = (m) => '<article class="card" id="card-' + m.id + '"><p class="chip" data-i18n="cat.' + m.category + '">' + esc(tf('cat.' + m.category)) + '</p><h3><a href="' + slugOf(m) + '" data-i18n="mod.' + m.id + '.name">' + esc(tf('mod.' + m.id + '.name')) + '</a></h3>' + T('mod.' + m.id + '.promise', 'p') + '<div class="actions">' + (m.demoAvailable ? '<a class="btn" href="' + slugOf(m) + '#demo" data-i18n="btn.try">' + esc(tf('btn.try')) + '</a>' : '<span class="btn off" data-i18n="btn.soon">' + esc(tf('btn.soon')) + '</span>') + '<a class="btn wa" href="#demande" data-select="' + m.id + '" data-i18n="btn.ask">' + esc(tf('btn.ask')) + '</a></div></article>\n';
  const home = head(tf('home.title'), tf('home.desc'), BASE + 'lab/', 'data-page="home" data-title-key="home.title" data-desc-key="home.desc"') + top +
    '<section class="hero"><h1 data-i18n="home.h1">' + esc(tf('home.h1')) + '</h1>' + T('site.slogan', 'p', 'class="slogan"') + T('home.intro', 'p') +
    '<div class="prefs"><div class="field"><label for="pref-country" data-i18n="prefs.country">' + esc(tf('prefs.country')) + '</label><div class="cpm" data-country-mount="pref-country"></div><p class="hint" id="country-count"></p></div><div class="field"><label for="pref-currency" data-i18n="prefs.currency">' + esc(tf('prefs.currency')) + '</label><select id="pref-currency" data-currency></select><p class="hint" data-i18n="prefs.fx">' + esc(tf('prefs.fx')) + '</p></div></div>' +
    '<p><a class="btn wa" href="#demande" data-i18n="btn.askfull">' + esc(tf('btn.askfull')) + '</a></p></section>\n' +
    '<section class="sec" aria-labelledby="how-t"><h2 id="how-t" data-i18n="home.how.title">' + esc(tf('home.how.title')) + '</h2><ol class="steps">' + [1, 2, 3].map((n) => '<li><strong data-i18n="home.how.' + n + '.t">' + esc(tf('home.how.' + n + '.t')) + '</strong><span data-i18n="home.how.' + n + '.d">' + esc(tf('home.how.' + n + '.d')) + '</span></li>').join('') + '</ol></section>\n' +
    '<section class="sec" aria-labelledby="cards-t"><h2 id="cards-t" data-i18n="home.cards.title">' + esc(tf('home.cards.title')) + '</h2><div class="cards">\n' + mods.map(card).join('') + '</div></section>\n' +
    '<section class="sec custom" aria-labelledby="custom-t"><h2 id="custom-t" data-i18n="custom.title">' + esc(tf('custom.title')) + '</h2>' + T('custom.text', 'p') + '</section>\n' + formHtml() + foot;
  pages.push({ url: BASE + 'lab/', file: 'index.html', html: home });

  // Fiches
  for (const m of mods) {
    const title = tf('fiche.title', { name: tf('mod.' + m.id + '.name') }), desc = tf('fiche.desc', { promise: tf('mod.' + m.id + '.promise') });
    const html = head(title, desc, BASE + 'lab/' + m.slug + '/', 'data-page="fiche" data-module="' + m.id + '" data-title-key="fiche.title" data-title-name="mod.' + m.id + '.name" data-title-promise="mod.' + m.id + '.promise" data-desc-key="fiche.desc"') + top +
      '<nav class="crumbs" aria-label="' + esc(tf('nav.crumbs')) + '" data-i18n-attr="aria-label:nav.crumbs"><a href="/lab/" data-i18n="nav.lab">' + esc(tf('nav.lab')) + '</a> <span aria-hidden="true">›</span> <span data-i18n="mod.' + m.id + '.name">' + esc(tf('mod.' + m.id + '.name')) + '</span></nav>\n' +
      '<section class="hero"><p class="chip" data-i18n="cat.' + m.category + '">' + esc(tf('cat.' + m.category)) + '</p><h1 data-i18n="mod.' + m.id + '.name">' + esc(tf('mod.' + m.id + '.name')) + '</h1>' + T('mod.' + m.id + '.promise', 'p', 'class="slogan"') + '<p><a class="btn wa" href="#demande" data-select="' + m.id + '" data-i18n="btn.askfull">' + esc(tf('btn.askfull')) + '</a></p></section>\n' +
      '<section class="sec"><h2 data-i18n="fiche.who">' + esc(tf('fiche.who')) + '</h2>' + T('mod.' + m.id + '.who', 'p') + '</section>\n' +
      '<section class="sec"><h2 data-i18n="fiche.features">' + esc(tf('fiche.features')) + '</h2><ul class="list">' + [1, 2, 3, 4].map((n) => '<li data-i18n="mod.' + m.id + '.f' + n + '">' + esc(tf('mod.' + m.id + '.f' + n)) + '</li>').join('') + '</ul></section>\n' +
      '<section class="sec" id="demo"><h2 data-i18n="fiche.demo.title">' + esc(tf('fiche.demo.title')) + '</h2>' + (m.demoAvailable ? '<div id="demo-root" class="demo-root" data-demo="' + m.id + '"><p class="hint" data-i18n="demo.loading">' + esc(tf('demo.loading')) + '</p></div>' : T('fiche.demo.soon', 'p')) + '</section>\n' +
      '<section class="sec custom"><h2 data-i18n="fiche.cust.title">' + esc(tf('fiche.cust.title')) + '</h2>' + T('custom.text', 'p') + '</section>\n' + formHtml() + foot;
    pages.push({ url: BASE + 'lab/' + m.slug + '/', file: m.slug + '/index.html', html });
  }
  // Crédits
  pages.push({ url: BASE + 'lab/credits/', file: 'credits/index.html', html: head(tf('credits.title'), tf('credits.desc'), BASE + 'lab/credits/', 'data-page="credits" data-title-key="credits.title" data-desc-key="credits.desc"') + top +
    '<section class="hero"><h1 data-i18n="credits.h1">' + esc(tf('credits.h1')) + '</h1>' + T('credits.intro', 'p') + '</section>\n<section class="sec"><ul class="list">' + ['countries', 'currencies', 'fx', 'unicode', 'noreal'].map((k) => '<li data-i18n="credits.' + k + '">' + esc(tf('credits.' + k)) + '</li>').join('') + '</ul></section>\n' + foot });

  for (const p of pages) { const f = path.join(out, p.file); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, p.html); }

  // ---- 4. sitemap et en-têtes de cache (dans dist/ uniquement) ----
  const sm = path.join(OUT, 'sitemap.xml');
  if (fs.existsSync(sm)) fs.writeFileSync(sm, rd(sm).replace('</urlset>', pages.map((p) => '  <url><loc>' + p.url + '</loc><lastmod>' + MAJ + '</lastmod></url>\n').join('') + '</urlset>'));
  const hd = path.join(OUT, '_headers');
  const rules = pages.map((p) => '/lab/' + p.file.replace(/index\.html$/, '')).map((r) => r + '\n  Cache-Control: public, max-age=0, must-revalidate')
    .concat(emitted.map((u) => u + '\n  Cache-Control: public, max-age=31536000, immutable'));
  fs.appendFileSync(hd, '\n# SIMINKOTECH LAB : pages revalidées ; fichiers à empreinte (nom = contenu) mis en cache un an\n' + rules.join('\n') + '\n');
  console.log('Lab : ' + pages.length + ' pages, ' + emitted.length + ' fichiers à empreinte dans dist/lab/');
  return { pages, emitted };
};
