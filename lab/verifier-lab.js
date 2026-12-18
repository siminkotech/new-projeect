'use strict';
// Vérifie dist/lab/ : liens et fichiers référencés, titres, descriptions, clés de traduction (FR et EN), absence de code en ligne (politique de sécurité).
const fs = require('fs'), path = require('path');
module.exports = function verifyLab(dist) {
  const root = path.resolve(dist), lab = path.join(root, 'lab'), probs = []; let pages = 0, links = 0, keys = 0;
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const files = walk(lab), htmls = files.filter((f) => f.endsWith('.html'));
  const dicts = { fr: null, en: null };
  for (const l of ['fr', 'en']) { const f = files.find((x) => path.basename(x).startsWith(l + '.') && x.endsWith('.json') && x.includes('i18n')); if (!f) probs.push('lab : dictionnaire ' + l + ' absent'); else dicts[l] = JSON.parse(fs.readFileSync(f, 'utf8')); }
  if (dicts.fr && dicts.en) { const a = Object.keys(dicts.fr), b = Object.keys(dicts.en); a.filter((k) => !(k in dicts.en)).forEach((k) => probs.push('lab : clé absente en anglais : ' + k)); b.filter((k) => !(k in dicts.fr)).forEach((k) => probs.push('lab : clé absente en français : ' + k)); [...a, ...b].forEach((k) => { if (!String((dicts.fr[k] ?? dicts.en[k])).trim()) probs.push('lab : texte vide : ' + k); }); }
  const exists = (u) => { const p = path.join(root, decodeURIComponent(u)); if (fs.existsSync(p)) return fs.statSync(p).isDirectory() ? fs.existsSync(path.join(p, 'index.html')) : true; return fs.existsSync(p + '.html'); };
  for (const f of htmls) {
    pages++; const rel = path.relative(root, f), h = fs.readFileSync(f, 'utf8'), ids = [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    if (!/<title>[^<]{10,}<\/title>/.test(h)) probs.push(rel + ' : titre absent ou trop court');
    if (!/<meta name="description" content="[^"]{50,}/.test(h)) probs.push(rel + ' : description absente ou trop courte');
    if (!/<link rel="canonical"/.test(h)) probs.push(rel + ' : canonical absent');
    if ((h.match(/<h1[\s>]/g) || []).length !== 1) probs.push(rel + ' : il doit y avoir exactement un h1');
    ids.filter((x, i) => ids.indexOf(x) !== i).forEach((x) => probs.push(rel + ' : id en double : ' + x));
    for (const m of h.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(m[0])) probs.push(rel + ' : image sans alt');
    if (/<script(?![^>]*\b(?:src=|type="application\/json"))[^>]*>/.test(h)) probs.push(rel + ' : script en ligne (interdit par la politique de sécurité)');
    if (/\son[a-z]+\s*=/.test(h.replace(/data-[a-z-]+="[^"]*"/g, ''))) probs.push(rel + ' : gestionnaire d’événement en ligne (interdit)');
    if (/\sstyle="/.test(h)) probs.push(rel + ' : attribut style en ligne');
    for (const m of h.matchAll(/data-i18n="([^"]+)"/g)) { keys++; if (dicts.fr && !(m[1] in dicts.fr)) probs.push(rel + ' : clé inconnue ' + m[1]); }
    for (const m of h.matchAll(/data-i18n-attr="([^"]+)"/g)) m[1].split(';').forEach((p) => { const k = p.split(':')[1]; keys++; if (dicts.fr && !(k in dicts.fr)) probs.push(rel + ' : clé inconnue ' + k); });
    const scan = h.replace(/<link rel="canonical"[^>]*>/, '').replace(/<meta property="og:url"[^>]*>/, '');
    for (const m of scan.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
      const u = m[1]; if (!u || /^(mailto:|tel:|data:)/.test(u) || u === '#') continue; links++;
      if (/^https?:/.test(u)) { if (!/^https:\/\/wa\.me\//.test(u)) probs.push(rel + ' : lien externe non prévu ' + u); continue; }
      if (u[0] === '#') { if (!ids.includes(u.slice(1))) probs.push(rel + ' : ancre introuvable ' + u); continue; }
      const [pq, a] = u.split('#'), p = pq.split('?')[0]; if (!p.startsWith('/')) { probs.push(rel + ' : lien relatif non prévu ' + u); continue; }
      if (!exists(p)) probs.push(rel + ' : lien cassé ' + u);
      else if (a && p.startsWith('/lab/') && !p.match(/\.(js|css|json)$/)) { const t = path.join(root, p, 'index.html'); if (fs.existsSync(t) && !new RegExp('\\sid="' + a + '"').test(fs.readFileSync(t, 'utf8'))) probs.push(rel + ' : ancre introuvable ' + u); }
    }
    const man = h.match(/<script type="application\/json" id="lab-manifest">([^<]*)<\/script>/);
    if (!man) probs.push(rel + ' : manifeste absent'); else { const j = JSON.parse(man[1]); [j.dict.fr, j.dict.en, j.countries, j.currencies, j.fx, j.pdflib].forEach((u) => { if (!exists(u)) probs.push(rel + ' : fichier du manifeste absent ' + u); });
      for (const [id, d] of Object.entries(j.demos || {})) {
        [d.js, d.dict.fr, d.dict.en].forEach((u) => { if (!exists(u)) probs.push(rel + ' : fichier de démonstration absent ' + u); });
        if (exists(d.dict.fr) && exists(d.dict.en)) {
          const a = JSON.parse(fs.readFileSync(path.join(root, d.dict.fr), 'utf8')), b = JSON.parse(fs.readFileSync(path.join(root, d.dict.en), 'utf8'));
          Object.keys(a).filter((k) => !(k in b)).forEach((k) => probs.push(id + ' : clé absente en anglais : ' + k)); Object.keys(b).filter((k) => !(k in a)).forEach((k) => probs.push(id + ' : clé absente en français : ' + k));
          [...Object.values(a), ...Object.values(b)].forEach((v) => { if (!String(v).trim()) probs.push(id + ' : texte vide'); });
          for (const k of Object.keys(a)) if (k in dicts.fr) probs.push(id + ' : clé en conflit avec le dictionnaire commun : ' + k);
        }
      } if (!/^\d{8,15}$/.test(j.numero) || !/^\d{8,15}$/.test(j.appel)) probs.push(rel + ' : numéros invalides'); }
    if (!/trial/.test(h) || !/VERSION D(?:'|&#39;)ESSAI\./.test(h)) probs.push(rel + ' : mention « VERSION D’ESSAI » absente');
  }
  const sm = path.join(root, 'sitemap.xml'); if (fs.existsSync(sm)) { const t = fs.readFileSync(sm, 'utf8'); htmls.forEach((f) => { const rel = path.relative(lab, path.dirname(f)).split(path.sep).join('/'); const needle = '/lab/' + (rel ? rel + '/' : '') + '</loc>'; if (!t.includes(needle)) probs.push('sitemap.xml : page du Lab absente ' + needle); }); }
  const hd = path.join(root, '_headers'); if (fs.existsSync(hd)) { const t = fs.readFileSync(hd, 'utf8'); files.filter((f) => /\.[0-9a-f]{10}\.(js|css|json)$/.test(f)).forEach((f) => { if (!t.includes('/' + path.relative(root, f).split(path.sep).join('/') + '\n  Cache-Control: public, max-age=31536000, immutable')) probs.push('_headers : cache long absent pour ' + path.basename(f)); }); }
  return { probs, pages, links, keys };
};
