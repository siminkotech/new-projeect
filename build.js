'use strict';
// Siminkotech : prépare les pages pour Google. Usage : node build.js
// Lit content.js et (re)génère : le contenu visible sans JavaScript dans index.html, les pages blog/*.html, sitemap.xml et robots.txt.
// À relancer après chaque changement de content.js, puis déposer les fichiers sur GitHub.
const fs = require('fs'), vm = require('vm');
// Adresse publique du site : SITE_URL (ex. https://siminkotech.pages.dev) ; sinon l'adresse GitHub Pages historique.
if (process.env.CF_PAGES && !process.env.SITE_URL) { console.error('ERREUR : ajoutez la variable SITE_URL dans Cloudflare Pages (Settings > Variables), ex. https://siminkotech.pages.dev'); process.exit(1); }
if (process.env.SITE_URL && !/^https:\/\/[a-z0-9.-]+\/?$/i.test(process.env.SITE_URL)) { console.error('ERREUR : SITE_URL doit être de la forme https://domaine (sans chemin).'); process.exit(1); }
const BASE = (process.env.SITE_URL || 'https://new-projeect.santeviatunis216.workers.dev/').replace(/\/*$/, '/');
const GH = /\.github\.io\//.test(BASE), HOST = GH ? 'github' : 'cloudflare';
const U = (f) => BASE + (GH ? f : f.replace(/\.html$/, '')); // Cloudflare Pages retire « .html » : l'adresse canonique est celle sans extension
const w = {}; vm.runInNewContext(fs.readFileSync('content.js', 'utf8'), { window: w }); const C = w.CONTENT;
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const wa = (t) => 'https://wa.me/' + String(C.numero).replace(/\D/g, '') + '?text=' + encodeURIComponent(t);
const fmt = (n) => Number(n).toLocaleString('fr-FR'), day = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');
let h = fs.readFileSync('index.html', 'utf8');
{ const prev = (h.match(/<link rel="canonical" href="([^"]+)"/) || [])[1]; if (prev && prev !== BASE) h = h.split(prev).join(BASE); } // canonical, og:url, og:image, JSON-LD suivent SITE_URL
const mark = (name, html) => { const a = '<!--' + name + '-->', b = '<!--/' + name + '-->', i = h.indexOf(a), j = h.indexOf(b); if (i < 0 || j < 0) throw new Error('Repère manquant : ' + name); h = h.slice(0, i + a.length) + html + h.slice(j); };
const SVC = { 'Publicité Facebook & Instagram': 'Publicité Facebook et Instagram', 'Maintenance et support': 'Maintenance', 'Site vitrine': 'Création de site vitrine' };
mark('T', C.tarifs.map((t) => '<tr><td><b>' + esc(t.nom) + '</b></td><td>' + esc(t.inclus) + '</td><td class="px"><span>' + (t.surDevis ? 'Sur devis' : '<small>À partir de</small><b>' + fmt(t.prix) + ' ' + esc(t.unite) + '</b>') + '</span><a class="rowcta" href="#contact" data-s="' + esc(SVC[t.nom] || t.nom) + '">' + esc(t.cta || 'Demander un devis') + '</a></td></tr>').join(''));
// section équipe : n'apparaît que si au moins un membre a un nom dans content.js > equipe (rien n'est inventé)
const EQ = C.equipe || {}, okImg = (u) => /^[\w\-\/.]+\.(webp|jpe?g|png)$/i.test(u || '') && fs.existsSync(u), eqWarn = [];
const membres = (EQ.membres || []).filter((m) => m && String(m.nom || '').trim());
const initiales = (n) => String(n).trim().split(/\s+/).slice(0, 2).map((x) => x[0].toUpperCase()).join('');
let eqHtml = '', eqNav = '';
const g = EQ.groupe || {}, gOk = okImg(g.photo);
if (membres.length || gOk) {
  const cartes = membres.map((m) => {
    const img = okImg(m.photo); if (!img) eqWarn.push('photo introuvable pour ' + m.nom + ' (' + (m.photo || 'champ vide') + ')');
    return '<article class="member"><div class="ph">' + (img ? '<img src="' + esc(m.photo) + '" width="800" height="1000" loading="lazy" decoding="async" alt="' + esc(m.alt || 'Portrait de ' + m.nom) + '">' : '<b aria-hidden="true">' + esc(initiales(m.nom)) + '</b>') + '</div><h3>' + esc(m.nom) + '</h3>' + (m.role ? '<p class="role">' + esc(m.role) + '</p>' : '') + (m.bio ? '<p class="bio">' + esc(m.bio) + '</p>' : '') + '</article>';
  }).join('');
  if (g.photo && !gOk) eqWarn.push('photo collective introuvable (' + g.photo + ')');
  eqHtml = '<section class="soft" id="equipe"><div class="wrap"><div class="head"><h2>' + esc(EQ.titre || 'Notre équipe') + '</h2>' + (EQ.sous ? '<p>' + esc(EQ.sous) + '</p>' : '') + '</div>' + (membres.length ? '<div class="team">' + cartes + '</div>' : '') + (gOk ? '<figure class="group"><img src="' + esc(g.photo) + '" width="1200" height="675" loading="lazy" decoding="async" alt="' + esc(g.alt || "L’équipe Siminkotech") + '">' + (g.legende ? '<figcaption>' + esc(g.legende) + '</figcaption>' : '') + '</figure>' : '') + '</div></section>';
  eqNav = '<li><a href="#equipe">Équipe</a></li>';
}
mark('E', eqHtml);
mark('EN', eqNav);
if (!membres.length && !gOk) console.log('ℹ Section équipe masquée : renseignez content.js > equipe (noms, fonctions, photos) pour l’afficher.');
eqWarn.forEach((w) => console.log('⚠ Équipe : ' + w));
mark('G', C.galerie.map((g) => '<div class="item' + (g.bientot ? ' soon' : '') + '"><div class="pic">' + (/^[\w\-]+\.(webp|jpe?g|png)$/i.test(g.image || '') ? '<img src=\"' + esc(g.image) + '\" alt=\"' + esc(g.titre) + '\" width=\"300\" height=\"140\" loading=\"lazy\">' : esc(g.emoji || '🌐')) + '</div><div class="txt"><h3>' + esc(g.titre) + '</h3><p>' + esc(g.texte) + '</p>' + (safeUrl(g.lien) ? '<a href="' + esc(g.lien) + '" target="_blank" rel="noopener noreferrer">Voir le projet</a>' : '<a href="#contact">Me contacter</a>') + '</div></div>').join(''));
mark('P', C.blog.filter((p) => p.titre && p.titre.trim()).map((p) => '<article class="post"><small>' + day(p.date) + '</small><h3>' + esc(p.titre) + '</h3><p>' + esc(p.resume) + '</p><a href="blog/' + esc(p.slug) + '.html">Lire l’article</a></article>').join(''));
mark('APP', (C.application.points || []).map((p) => '<article class="card"><div class="ico">' + esc(p.emoji) + '</div><h3>' + esc(p.titre) + '</h3><p>' + esc(p.texte) + '</p></article>').join(''));
// textes éditables (data-t) et liens WhatsApp visibles sans JavaScript
h = h.replace(/(<(\w+)[^>]*\sdata-t="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/g, (m, open, tag, key, old, close) => (C.textes[key] != null ? open + esc(C.textes[key]) + close : m));
h = h.replace(/(<a [^>]*data-wa="([^"]*)"[^>]*?)href="[^"]*"/g, (m, pre, t) => pre + 'href="' + esc(wa(t.replace(/&amp;/g, '&').replace(/&#39;/g, "'"))) + '"');
fs.writeFileSync('index.html', h);
// pages d'articles
fs.mkdirSync('blog', { recursive: true });
const posts = C.blog.filter((p) => p.titre && p.slug);
const page = (p) => { const url = U('blog/' + p.slug + '.html'), paras = String(p.texte).split('\n').filter(Boolean).map((t) => '<p>' + esc(t) + '</p>').join('\n');
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: p.titre, description: p.resume, datePublished: p.date, dateModified: p.date, inLanguage: 'fr', mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Siminkotech' }, publisher: { '@type': 'Organization', name: 'Siminkotech', logo: { '@type': 'ImageObject', url: BASE + 'logo-header.png' } }, image: BASE + 'og-image.jpg' }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.titre)} | Siminkotech</title>
<meta name="description" content="${esc(p.resume)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#0B1220">
<link rel="canonical" href="${url}">
<link rel="icon" href="../favicon.ico" sizes="48x48"><link rel="icon" href="../favicon.svg" type="image/svg+xml"><link rel="icon" type="image/png" sizes="32x32" href="../favicon-32.png"><link rel="apple-touch-icon" href="../apple-touch-icon.png">
<meta property="og:type" content="article"><meta property="og:site_name" content="Siminkotech"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="${esc(p.titre)}"><meta property="og:description" content="${esc(p.resume)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${BASE}og-image.jpg">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(p.titre)}"><meta name="twitter:description" content="${esc(p.resume)}"><meta name="twitter:image" content="${BASE}og-image.jpg">
<script type="application/ld+json">${ld}</script>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../style.css">
</head>
<body>
<header><div class="wrap"><a class="brand" href="../"><img src="../logo-header.png" alt="Siminkotech" width="312" height="161"></a><a class="btn btn-wa" href="${esc(wa('Bonjour, je viens de lire votre article « ' + p.titre + ' ».'))}" target="_blank" rel="noopener noreferrer">Écrire sur WhatsApp</a></div></header>
<main><article class="art">
<a class="back" href="../#blog">← Tous les articles</a>
<h1>${esc(p.titre)}</h1><small>${day(p.date)}</small>
${paras}
<div class="cta"><a class="btn btn-wa" href="${esc(wa('Bonjour, je voudrais un devis après avoir lu « ' + p.titre + ' ».'))}" target="_blank" rel="noopener noreferrer">Demander un devis sur WhatsApp</a><a class="btn btn-line" href="../#tarifs">Voir nos tarifs</a></div>
<h2>À lire aussi</h2><ul>${posts.filter((x) => x !== p).map((x) => '<li><a href="' + esc(x.slug) + '.html">' + esc(x.titre) + '</a></li>').join('')}</ul>
</article></main>
<footer><div class="wrap"><div><a href="../mentions-legales${GH ? '.html' : ''}">Mentions légales</a><a href="../confidentialite${GH ? '.html' : ''}">Confidentialité</a><a href="../cookies${GH ? '.html' : ''}">Cookies</a></div><small>© ${new Date().getFullYear()} Siminkotech. Tous droits réservés.</small></div></footer>
</body>
</html>
`; };
posts.forEach((p) => fs.writeFileSync('blog/' + p.slug + '.html', page(p)));
['a-propos.html', 'realisations.html'].forEach((f) => { if (fs.existsSync(f)) fs.unlinkSync(f); }); // pages supprimées (fusionnées dans l'accueil)
const extra = require('./pages')({ C, esc, wa, BASE, U, HOST }); let todo = 0;
Object.keys(extra).forEach((f) => { fs.writeFileSync(f, extra[f]); todo += (extra[f].match(/À COMPLÉTER/g) || []).length; });
const LAST = posts.map((p) => p.date).sort().pop();
fs.writeFileSync('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + [[BASE, LAST]].concat(['mentions-legales.html', 'confidentialite.html', 'cookies.html'].map((f) => [U(f), LAST])).concat(posts.map((p) => [U('blog/' + p.slug + '.html'), p.date])).map((u) => '  <url><loc>' + u[0] + '</loc><lastmod>' + u[1] + '</lastmod></url>').join('\n') + '\n</urlset>\n');
fs.writeFileSync('robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: ' + BASE + 'sitemap.xml\n');
if (todo) console.log('⚠ ' + todo + ' information(s) légale(s) à compléter dans pages.js avant publication (repère : À COMPLÉTER).');
// Dossier publié (Cloudflare Pages : « Build output directory » = dist) : uniquement les fichiers du site, jamais build.js, worker/, notes ni brouillons.
{
  const OUT = 'dist', SKIP = new Set(['LISEZMOI.txt', 'admin.html']), KEEP = /\.(html|css|webp|png|jpe?g|svg|ico|mp4|webmanifest|xml|txt)$/i;
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT + '/blog', { recursive: true });
  const cp = (f) => fs.copyFileSync(f, OUT + '/' + f);
  fs.readdirSync('.').filter((f) => fs.statSync(f).isFile() && !SKIP.has(f) && (KEEP.test(f) || f === 'content.js' || f === '_headers')).forEach(cp);
  // Réglages du formulaire modifiables sans toucher au code : variables FORM_ENDPOINT et TURNSTILE_SITE_KEY (Cloudflare Pages > Variables)
  let cj = fs.readFileSync(OUT + '/content.js', 'utf8');
  const setKey = (k, v) => { if (!v) return; if (k === 'formEndpoint' && !/^https:\/\/[^\s"']+$/.test(v)) throw new Error('FORM_ENDPOINT doit commencer par https://'); if (k === 'turnstileSiteKey' && !/^[\w-]{8,60}$/.test(v)) throw new Error('TURNSTILE_SITE_KEY invalide'); const re = new RegExp('("' + k + '"\\s*:\\s*)"[^"]*"'); if (!re.test(cj)) throw new Error(k + ' introuvable dans content.js'); cj = cj.replace(re, (m, a) => a + JSON.stringify(v)); };
  setKey('formEndpoint', process.env.FORM_ENDPOINT); setKey('turnstileSiteKey', process.env.TURNSTILE_SITE_KEY);
  fs.writeFileSync(OUT + '/content.js', cj);
  // Si le Worker est sur votre propre domaine (hors workers.dev), sa première adresse est ajoutée aux règles de sécurité (connect-src).
  { const ep = (cj.match(/"formEndpoint"\s*:\s*"(https:\/\/[^"]+)"/) || [])[1]; let o = ''; try { o = ep ? new URL(ep).origin : ''; } catch (e) { }
    if (o && !/\.workers\.dev$/.test(new URL(o).hostname)) for (const f of ['index.html', '_headers']) fs.writeFileSync(OUT + '/' + f, fs.readFileSync(OUT + '/' + f, 'utf8').replace(/connect-src 'self' https:\/\/\*\.workers\.dev/g, "connect-src 'self' https://*.workers.dev " + o)); }
  fs.readdirSync('blog').filter((f) => /\.html$/.test(f)).forEach((f) => cp('blog/' + f));
  console.log('dist/ : ' + fs.readdirSync(OUT).length + ' fichiers à la racine + blog/ (' + HOST + ', ' + BASE + ')');
}
console.log('OK : ' + posts.length + ' articles, ' + C.tarifs.length + ' tarifs, sitemap.xml et robots.txt générés.');
