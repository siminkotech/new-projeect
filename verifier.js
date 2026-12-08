'use strict';
// Siminkotech : vérifie les liens, ancres, images, alt, titres/descriptions et le sitemap. Usage : node verifier.js
const fs = require('fs'), path = require('path');
const files = ['index.html'].concat(fs.readdirSync('.').filter((f) => /\.html$/.test(f) && f !== 'index.html'), fs.existsSync('blog') ? fs.readdirSync('blog').map((f) => 'blog/' + f) : []);
const probs = [], miss = new Set(); let links = 0;
const ids = (h) => new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
for (const f of files) {
  const h = fs.readFileSync(f, 'utf8'), dir = path.dirname(f), mine = ids(h);
  if (!/<title>[^<]{10,}<\/title>/.test(h)) probs.push(f + ' : titre absent ou trop court');
  if (!/<meta name="description" content="[^"]{50,}/.test(h)) probs.push(f + ' : description absente ou trop courte');
  if (f !== '404.html' && !/<link rel="canonical"/.test(h)) probs.push(f + ' : canonical absent');
  const dup = [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]).filter((x, i, a) => a.indexOf(x) !== i); if (dup.length) probs.push(f + ' : id en double : ' + [...new Set(dup)].join(', '));
  for (const m of h.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(m[0])) probs.push(f + ' : image sans alt : ' + m[0].slice(0, 60));
  for (const m of h.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    const u = m[1]; if (!u || /^(https?:|mailto:|tel:|data:|javascript:)/.test(u)) continue; links++;
    if (u[0] === '#') { if (u.length > 1 && !mine.has(u.slice(1))) probs.push(f + ' : ancre introuvable ' + u); continue; }
    const [p, a] = u.split('#'), t = path.normalize(path.join(dir, p || '.'));
    const real = fs.existsSync(t) && fs.statSync(t).isDirectory() ? path.join(t, 'index.html') : t;
    if (!fs.existsSync(real)) { (/\.(png|jpe?g|webp|svg|ico)$/i.test(p) ? miss : { add: (x) => probs.push(f + ' : lien cassé ' + u) }).add(p); continue; }
    if (a && /\.html$/.test(real) && !ids(fs.readFileSync(real, 'utf8')).has(a)) probs.push(f + ' : ancre introuvable ' + u);
  }
}
if (fs.existsSync('sitemap.xml')) for (const m of fs.readFileSync('sitemap.xml', 'utf8').matchAll(/<loc>(https:\/\/[^<]+)<\/loc>/g)) { const u = new URL(m[1]), base = (fs.readFileSync('index.html', 'utf8').match(/<link rel="canonical" href="([^"]+)"/) || [])[1], rel = decodeURIComponent(u.pathname).slice(new URL(base).pathname.length), p = rel === '' ? 'index.html' : (/\.html$/.test(rel) ? rel : rel + '.html'); if (!fs.existsSync(p)) probs.push('sitemap.xml : page introuvable ' + m[1]); }
const c = fs.readFileSync('content.js', 'utf8'); if (/\s{2,}[,.;]|\s[,;.](?=\S)|  +\w/.test(c.replace(/^\s+/gm, '')) === false) {}
console.log(files.length + ' pages, ' + links + ' liens locaux vérifiés.');
console.log(probs.length ? 'PROBLÈMES (' + probs.length + ') :\n- ' + probs.join('\n- ') : 'Aucun lien cassé, aucune ancre manquante, aucune image sans alt.');
if (miss.size) console.log('Images attendues dans le dépôt (absentes de ce dossier) : ' + [...miss].join(', '));
process.exit(probs.length ? 1 : 0);
