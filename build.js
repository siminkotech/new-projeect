'use strict';
// Siminkotech : prépare les pages pour Google. Usage : node build.js
// Lit content.js et (re)génère : le contenu visible sans JavaScript dans index.html, les pages des articles (à la racine), sitemap.xml et robots.txt.
// À relancer après chaque changement de content.js, puis déposer les fichiers sur GitHub.
const fs = require('fs'), vm = require('vm');
// Adresse publique du site : SITE_URL (ex. https://siminkotech.pages.dev) ; sinon l'adresse GitHub Pages historique.
if (process.env.CF_PAGES && !process.env.SITE_URL) { console.error('ERREUR : ajoutez la variable SITE_URL dans Cloudflare Pages (Settings > Variables), ex. https://siminkotech.pages.dev'); process.exit(1); }
if (process.env.SITE_URL && !/^https:\/\/[a-z0-9.-]+\/?$/i.test(process.env.SITE_URL)) { console.error('ERREUR : SITE_URL doit être de la forme https://domaine (sans chemin).'); process.exit(1); }
const BASE = (process.env.SITE_URL || 'https://siminkotech.com/').replace(/\/*$/, '/');
// Date de dernière modification réelle du site (AAAA-MM-JJ) : sert au sitemap et aux pages légales. À changer quand le contenu change vraiment.
const MAJ = '2026-12-15';
const GH = /\.github\.io\//.test(BASE), HOST = GH ? 'github' : 'cloudflare';
const U = (f) => BASE + (GH ? f : f.replace(/\.html$/, '')); // Cloudflare Pages retire « .html » : l'adresse canonique est celle sans extension
const w = {}; vm.runInNewContext(fs.readFileSync('content.js', 'utf8'), { window: w }); const C = w.CONTENT;
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const wa = (t) => 'https://wa.me/' + String(C.numero).replace(/\D/g, '') + '?text=' + encodeURIComponent(t);
const fmt = (n) => Number(n).toLocaleString('fr-FR'), day = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');
let h = fs.readFileSync('index.html', 'utf8');
{ const prev = (h.match(/<link rel="canonical" href="([^"]+)"/) || [])[1]; if (prev && prev !== BASE) h = h.split(prev).join(BASE); } // canonical, og:url, og:image, JSON-LD suivent SITE_URL
// Données structurées de l'entreprise : e-mail ajouté seulement s'il existe dans content.js ; téléphone synchronisé ; l'adresse n'est JAMAIS inventée.
h = h.replace(/(<script type="application\/ld\+json">)(\{"@context":\s*"https:\/\/schema.org",\s*"@type":\s*"ProfessionalService"[\s\S]*?\})(<\/script>)/, (m, a, json, z) => { const o = JSON.parse(json), tel = '+' + String(C.numero).replace(/\D/g, '').replace(/^(216)(\d{2})(\d{3})(\d{3})$/, '$1 $2 $3 $4'); o.telephone = tel; if (o.contactPoint) o.contactPoint.telephone = tel; if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(C.email || '')) o.email = C.email; else delete o.email; const sa = (C.reseaux || []).map((r) => r && r.url).filter((u) => /^https:\/\//i.test(u || '')); if (sa.length) o.sameAs = sa; else delete o.sameAs; return a + JSON.stringify(o).replace(/</g, '\\u003c') + z; });
const mark = (name, html) => { const a = '<!--' + name + '-->', b = '<!--/' + name + '-->', i = h.indexOf(a), j = h.indexOf(b); if (i < 0 || j < 0) throw new Error('Repère manquant : ' + name); h = h.slice(0, i + a.length) + html + h.slice(j); };
const SVC = { 'Publicité Facebook & Instagram': 'Publicité Facebook et Instagram', 'Maintenance et support': 'Maintenance', 'Site vitrine': 'Création de site vitrine' };
const IC = [...h.matchAll(/<a class="mt"[^>]*>(<svg[\s\S]*?<\/svg>)/g)].map((m) => m[1]);
const K = [['Site Vitrine','Créer votre site'],['Boutique en Ligne','Lancer votre boutique'],['Réseaux Sociaux','Booster votre présence'],['Publicité Digitale','Accroître vos ventes'],['Création Graphique','Commander'],['Maintenance','Assurer votre site']];
mark('K', C.tarifs.filter((t) => !t.surDevis).map((t, i) => '<article>' + (IC[i] || '') + '<h3>' + esc((K[i] || [t.nom])[0]) + '</h3><small>À partir de</small><p><b>' + fmt(t.prix) + '</b> ' + esc(t.unite.replace(' / ', '/')) + '</p><a href="#contact">' + esc((K[i] || [0, 'Commander'])[1]) + ' →</a></article>').join(''));
mark('T', C.tarifs.map((t) => '<tr><td><b>' + esc(t.nom) + '</b></td><td>' + esc(t.inclus) + '</td><td class="px"><span>' + (t.surDevis ? 'Sur devis' : 'À partir de ' + fmt(t.prix) + ' ' + esc(t.unite)) + '</span><a class="rowcta" href="#contact" data-s="' + esc(SVC[t.nom] || t.nom) + '">Demander un devis</a></td></tr>').join(''));
// section équipe : n'apparaît que si au moins un membre a un nom dans content.js > equipe (rien n'est inventé)
const EQ = C.equipe || {}, okImg = (u) => /^[\w\-\/.]+\.(webp|jpe?g|png)$/i.test(u || '') && fs.existsSync(u), eqWarn = [];
const membres = (EQ.membres || []).filter((m) => m && String(m.nom || '').trim());
const initiales = (n) => String(n).trim().split(/\s+/).slice(0, 2).map((x) => x[0].toUpperCase()).join('');
let eqHtml = '', eqNav = '';
const g = EQ.groupe || {}, gOk = okImg(g.photo);
if (membres.length || gOk) {
  const cartes = membres.map((m) => {
    const liens = (Array.isArray(m.liens) ? m.liens : []).filter((l) => l && String(l.label || '').trim() && safeUrl(l.url)); const img = okImg(m.photo); if (!img) eqWarn.push('photo introuvable pour ' + m.nom + ' (' + (m.photo || 'champ vide') + ')');
    return '<article class="member"><div class="ph">' + (img ? '<img src="' + esc(m.photo) + '" width="800" height="1000" loading="lazy" decoding="async" alt="' + esc(m.alt || 'Portrait de ' + m.nom) + '">' : '<b aria-hidden="true">' + esc(initiales(m.nom)) + '</b>') + '</div><h3>' + esc(m.nom) + '</h3>' + (m.role ? '<p class="role">' + esc(m.role) + '</p>' : '') + (m.bio ? '<p class="bio">' + esc(m.bio) + '</p>' : '') + (m.signature ? '<p class="sig">' + esc(m.signature) + '</p>' : '') + (liens.length ? '<p class="lk">' + liens.map((l) => '<a href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(l.label + ' de ' + m.nom) + '">' + esc(l.label) + '</a>').join('') + '</p>' : '') + '</article>';
  }).join('');
  if (g.photo && !gOk) eqWarn.push('photo collective introuvable (' + g.photo + ')');
  eqHtml = '<section class="soft" id="equipe"><div class="wrap"><div class="head"><h2>' + esc(EQ.titre || 'Notre équipe') + '</h2>' + (EQ.sous ? '<p>' + esc(EQ.sous) + '</p>' : '') + '</div>' + (membres.length ? '<div class="team">' + cartes + '</div>' : '') + (gOk ? '<figure class="group"><img src="' + esc(g.photo) + '" width="1200" height="675" loading="lazy" decoding="async" alt="' + esc(g.alt || "L’équipe Siminkotech") + '">' + (g.legende ? '<figcaption>' + esc(g.legende) + '</figcaption>' : '') + '</figure>' : '') + '</div></section>';
  eqNav = '<li><a href="#equipe">Équipe</a></li>';
}
mark('E', eqHtml);
mark('EN', eqNav);
// colonne « Suivez-nous » du pied de page : liens pris dans content.js > reseaux (jamais inventés)
mark('S', (C.reseaux || []).filter((r) => r && String(r.label || '').trim() && safeUrl(r.url)).map((r) => '<a href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(r.label + ' de Siminkotech') + '">' + esc(r.label) + '</a>').join(''));
// avis clients : la section n'apparaît que s'il y a de vrais avis dans content.js > temoignages (rien n'est inventé)
{ const TM = (C.temoignages || []).filter((t) => t && String(t.nom || '').trim() && String(t.texte || '').trim());
  mark('TM', TM.length ? '<section class="soft" id="avis"><div class="wrap"><div class="head"><h2>Ce que disent nos clients</h2></div><div class="tms">' + TM.map((t) => '<figure class="tm"><blockquote>“' + esc(t.texte) + '”</blockquote><figcaption><b>' + esc(t.nom) + '</b>' + (t.role ? '<span>' + esc(t.role) + '</span>' : '') + '</figcaption></figure>').join('') + '</div><p class="tmnote">Les clients du programme de lancement ont bénéficié d’une remise de 20 % en échange de leur avis.</p><p class="more"><a href="temoignages.html">Voir la page témoignages</a></p></div></section>' : '<section class="soft" id="avis"><div class="wrap"><div class="head"><h2>Offre de lancement : 20 % de remise</h2><p>Siminkotech est nouveau : nos 4 premiers clients bénéficient de 20 % de remise en acceptant de témoigner.</p><p><a class="btn btn-cyan" href="temoignages.html">Découvrir l’offre</a></p></div></div></section>'); }
if (!membres.length && !gOk) console.log('ℹ Section équipe masquée : renseignez content.js > equipe (noms, fonctions, photos) pour l’afficher.');
eqWarn.forEach((w) => console.log('⚠ Équipe : ' + w));
mark('G', C.galerie.map((g) => '<div class="item' + (g.bientot ? ' soon' : '') + '"><div class="pic">' + (okImg(g.image) ? '<img src="' + esc(g.image) + '" alt="' + esc(g.titre) + '" loading="lazy" decoding="async">' : esc(g.emoji || '🌐')) + '</div><div class="txt"><h3>' + esc(g.titre) + '</h3><p>' + esc(g.texte) + '</p>' + [['Besoin', g.besoin], ['Solution', g.solution], ['Technologies', g.tech]].filter((x) => x[1]).map((x) => '<p><b>' + x[0] + ' :</b> ' + esc(x[1]) + '</p>').join('') + (safeUrl(g.lien) ? '<a href="' + esc(g.lien) + '" target="_blank" rel="noopener noreferrer">Voir le projet</a>' : '') + '</div></div>').join(''));
mark('P', C.blog.filter((p) => p.titre && p.titre.trim()).map((p) => '<article class="post"><small>' + day(p.date) + '</small><h3>' + esc(p.titre) + '</h3><p>' + esc(p.resume) + '</p><a href="' + esc(p.slug) + '.html">Lire l’article</a></article>').join(''));
// textes éditables (data-t) et liens WhatsApp visibles sans JavaScript
h = h.replace(/(<(\w+)[^>]*\sdata-t="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/g, (m, open, tag, key, old, close) => (C.textes[key] != null ? open + esc(C.textes[key]) + close : m));
h = h.replace(/(<a [^>]*data-wa="([^"]*)"[^>]*?)href="[^"]*"/g, (m, pre, t) => pre + 'href="' + esc(wa(t.replace(/&amp;/g, '&').replace(/&#39;/g, "'"))) + '"');
fs.writeFileSync('index.html', h);
// pages d'articles
const posts = C.blog.filter((p) => p.titre && p.slug);
const X = require('./pages')({ C, esc, wa, BASE, U, HOST, MAJ }); // modèle commun à toutes les pages (articles, pages légales, 404)
const page = (p) => { const url = U(p.slug + '.html'), paras = String(p.texte).split('\n').filter(Boolean).map((t) => '<p>' + esc(t) + '</p>').join('\n');
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: p.titre, description: p.resume, datePublished: p.date, dateModified: p.date, inLanguage: 'fr', mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Siminkotech' }, publisher: { '@type': 'Organization', name: 'Siminkotech', logo: { '@type': 'ImageObject', url: BASE + 'logo-header.png' } }, image: BASE + 'og-image.jpg' }).replace(/</g, '\\u003c');
  const inner = '<a class="back" href="./#blog">← Tous les articles</a>\n<h1>' + esc(p.titre) + '</h1><small>' + day(p.date) + '</small>\n' + paras + '\n<div class="cta"><a class="btn btn-wa" href="' + esc(wa('Bonjour, je voudrais un devis après avoir lu « ' + p.titre + ' ».')) + '" target="_blank" rel="noopener noreferrer">Demander un devis sur WhatsApp</a><a class="btn btn-line" href="./#tarifs">Voir nos tarifs</a></div>\n<h2>À lire aussi</h2><ul>' + posts.filter((x) => x !== p).map((x) => '<li><a href="' + esc(x.slug) + '.html">' + esc(x.titre) + '</a></li>').join('') + '</ul>';
  // le modèle ajoute « | Siminkotech » au titre ; og:type « article » et données structurées Article
  return X.shell(p.slug + '.html', p.titre, p.resume, inner, { type: 'article', ld, wa: 'Bonjour, je viens de lire votre article « ' + p.titre + ' ».', fab: 'Bonjour, je viens de lire votre article « ' + p.titre + ' ».' }); };
posts.forEach((p) => fs.writeFileSync(p.slug + '.html', page(p)));
['a-propos.html', 'realisations.html'].forEach((f) => { if (fs.existsSync(f)) fs.unlinkSync(f); }); // pages supprimées (fusionnées dans l'accueil)
const extra = X.pages; let todo = 0;
Object.keys(extra).forEach((f) => { fs.writeFileSync(f, extra[f]); todo += (extra[f].match(/À COMPLÉTER/g) || []).length; });
fs.writeFileSync('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + [[BASE, MAJ]].concat(['mentions-legales.html', 'confidentialite.html', 'cookies.html', 'temoignages.html'].map((f) => [U(f), MAJ])).concat(posts.map((p) => [U(p.slug + '.html'), p.date])).map((u) => '  <url><loc>' + u[0] + '</loc><lastmod>' + u[1] + '</lastmod></url>').join('\n') + '\n</urlset>\n');
fs.writeFileSync('robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: ' + BASE + 'sitemap.xml\n');
if (todo) console.log('⚠ ' + todo + ' information(s) légale(s) à compléter dans pages.js avant publication (repère : À COMPLÉTER).');
// Dossier publié (Cloudflare Pages : « Build output directory » = dist) : uniquement les fichiers du site, jamais build.js, worker/, notes ni brouillons.
{
  const OUT = 'dist', SKIP = new Set(['LISEZMOI.txt', 'admin.html', 'equipe.png', 'hero-siminkotech.webp', 'hero-siminkotech-640.webp']), KEEP = /\.(html|css|webp|png|jpe?g|svg|ico|mp4|webmanifest|xml|txt)$/i;
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const cp = (f) => fs.copyFileSync(f, OUT + '/' + f);
  fs.readdirSync('.').filter((f) => fs.statSync(f).isFile() && !SKIP.has(f) && (KEEP.test(f) || f === 'content.js' || f === 'site.js' || f === 'js-flag.js' || f === '_headers' || f === '_redirects')).forEach(cp);
  // Réglages du formulaire modifiables sans toucher au code : variables FORM_ENDPOINT et TURNSTILE_SITE_KEY (Cloudflare Pages > Variables)
  let cj = fs.readFileSync(OUT + '/content.js', 'utf8');
  const setKey = (k, v) => { if (!v) return; if (k === 'formEndpoint' && !/^https:\/\/[^\s"']+$/.test(v)) throw new Error('FORM_ENDPOINT doit commencer par https://'); if (k === 'turnstileSiteKey' && !/^[\w-]{8,60}$/.test(v)) throw new Error('TURNSTILE_SITE_KEY invalide'); const re = new RegExp('("' + k + '"\\s*:\\s*)"[^"]*"'); if (!re.test(cj)) throw new Error(k + ' introuvable dans content.js'); cj = cj.replace(re, (m, a) => a + JSON.stringify(v)); };
  setKey('formEndpoint', process.env.FORM_ENDPOINT); setKey('turnstileSiteKey', process.env.TURNSTILE_SITE_KEY);
  fs.writeFileSync(OUT + '/content.js', cj);
  // Sécurité : connect-src = uniquement le site et l'adresse EXACTE du Worker de contact (jamais de joker *.workers.dev). Sans Worker : connect-src 'self'.
  { const ep = (cj.match(/"formEndpoint"\s*:\s*"(https:\/\/[^"]+)"/) || [])[1]; let o = ''; try { o = ep ? new URL(ep).origin : ''; } catch (e) { }
    const CONNECT = "connect-src 'self'" + (o ? ' ' + o : '');
    for (const f of ['index.html', '_headers']) fs.writeFileSync(OUT + '/' + f, fs.readFileSync(OUT + '/' + f, 'utf8').replace(/connect-src 'self'[^;]*/g, CONNECT)); }
  // Les pages HTML sont revalidées à chaque visite (les images, elles, restent en cache). Adresses avec et sans « .html ».
  { const pages = fs.readdirSync(OUT).filter((f) => /\.html$/.test(f) && f !== 'index.html'), rules = ['/'].concat(pages.map((f) => '/' + f), pages.map((f) => '/' + f.replace(/\.html$/, '')));
    fs.appendFileSync(OUT + '/_headers', '\n# Pages HTML : toujours revalider\n' + rules.map((r) => r + '\n  Cache-Control: public, max-age=0, must-revalidate').join('\n') + '\n'); }
  console.log('dist/ : ' + fs.readdirSync(OUT).length + ' fichiers à la racine (' + HOST + ', ' + BASE + ')');
}
console.log('OK : ' + posts.length + ' articles, ' + C.tarifs.length + ' tarifs, sitemap.xml et robots.txt générés.');
