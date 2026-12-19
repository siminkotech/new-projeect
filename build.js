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
const MAJ = '2026-12-17';
const GH = /\.github\.io\//.test(BASE), HOST = GH ? 'github' : 'cloudflare';
const U = (f) => BASE + (GH ? f : f.replace(/\.html$/, '')); // Cloudflare Pages retire « .html » : l'adresse canonique est celle sans extension
const w = {}; vm.runInNewContext(fs.readFileSync('content.js', 'utf8'), { window: w }); const C = w.CONTENT;
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const wa = (t) => 'https://wa.me/' + String(C.numero).replace(/\D/g, '') + '?text=' + encodeURIComponent(t);
const day = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');
// ---- Prix : tout vient de prix-config.js (aucun montant n'est écrit à la main dans les pages) ----
const wpx = {}; vm.runInNewContext(fs.readFileSync('prix-config.js', 'utf8'), { window: wpx }); const PX = wpx.PRIX, DEF = PX.defaut, NB = '\u00A0';
const pfmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NB);
const pxEnt = (k) => (PX.services && PX.services[k]) || (PX.options && PX.options[k]) || null;
C.tarifs.filter((t) => !t.surDevis).map((t) => t.cle).concat(C.options.map((o) => o.cle)).forEach((k) => { const e = pxEnt(k); if (!e) throw new Error('prix-config.js : prix manquant pour « ' + k + ' »'); PX.devises.forEach((d) => { if (!(e[d] > 0)) throw new Error('prix-config.js : montant ' + d + ' manquant ou invalide pour « ' + k + ' »'); }); });
const pxN = (k, c) => pfmt(pxEnt(k)[c || DEF]);
const pxTxt = (k, c) => pxN(k, c) + NB + (c || DEF) + (pxEnt(k).mensuel ? ' / mois' : '');
const pxUnit = (k, c) => (c || DEF) + (pxEnt(k).mensuel ? '/mois' : '');
const pxAll = (k) => { const o = PX.devises.filter((d) => d !== DEF); return pxN(k) + NB + DEF + ' (' + o.map((d) => pxN(k, d) + NB + d).join(', ') + ')' + (pxEnt(k).mensuel ? ' / mois' : ''); };
const pxSpan = (k) => '<span data-px="' + k + '">' + pxTxt(k) + '</span>';
// {px:cle} = montant dans la devise choisie (GNF par défaut) ; {pxall:cle} = GNF d'abord, puis les autres devises
const tplPlain = (s, all) => String(s).replace(/\{pxall:(\w+)\}/g, (m, k) => pxAll(k)).replace(/\{px:(\w+)\}/g, (m, k) => (all ? pxAll(k) : pxTxt(k))).replace(/\u00A0/g, ' ');
const tplHtml = (s) => esc(s).replace(/\{px:(\w+)\}/g, (m, k) => pxSpan(k));
// remet à jour tous les montants écrits dans une page (data-px, data-px-n, data-px-u) d'après prix-config.js
const pxRefresh = (html) => html.replace(/(<(\w+)[^>]*\sdata-px="(\w+)"[^>]*>)[^<]*(<\/\2>)/g, (m, o, t, k, c) => o + pxTxt(k) + c).replace(/(<(\w+)[^>]*\sdata-px-n="(\w+)"[^>]*>)[^<]*(<\/\2>)/g, (m, o, t, k, c) => o + pxN(k) + c).replace(/(<(\w+)[^>]*\sdata-px-u="(\w+)"[^>]*>)[^<]*(<\/\2>)/g, (m, o, t, k, c) => o + pxUnit(k) + c);
// ---- Contacts : appels (Guinée) et WhatsApp (Tunisie) sont deux numéros distincts ----
const digits = (x) => String(x || '').replace(/\D/g, '');
const fmtTel = (n) => { const d = digits(n); return /^224\d{9}$/.test(d) ? '+224 ' + d.slice(3, 6) + ' ' + d.slice(6, 8) + ' ' + d.slice(8, 10) + ' ' + d.slice(10) : /^216\d{8}$/.test(d) ? '+216 ' + d.slice(3, 5) + ' ' + d.slice(5, 8) + ' ' + d.slice(8) : '+' + d; };
const APPEL = digits(C.appel), TELAPPEL = fmtTel(APPEL), TELWA = fmtTel(C.numero), AD = C.adresse || {};
if (!/^224\d{9}$/.test(APPEL)) throw new Error('content.js > appel : numéro guinéen attendu (ex. 224627593500)');
const ADRESSE = [AD.rue, AD.commune ? 'commune de ' + AD.commune : '', AD.ville, AD.pays].filter(Boolean).join(', ');
const callLink = (cls) => '<a' + (cls ? ' class="' + cls + '"' : '') + ' href="tel:+' + APPEL + '">Appeler</a>';
const footAddr = '<address class="faddr">' + esc(ADRESSE) + '<br>Appels : ' + esc(TELAPPEL) + ' · ' + callLink() + '<br>WhatsApp : <a href="https://wa.me/' + digits(C.numero) + '" target="_blank" rel="noopener noreferrer">' + esc(TELWA) + '</a></address>';
const contactBlock = '<div class="coord"><div><span>Adresse</span><address>' + esc(ADRESSE) + '</address></div><div><span>Appels directs</span><p>' + esc(TELAPPEL) + '</p>' + callLink('btn btn-cyan') + '</div></div>';
// champs communs des données structurées de l'entreprise (page d'accueil et page Guinée)
const orgFields = () => ({ telephone: TELAPPEL, areaServed: ['Guinée', 'Afrique de l’Ouest', 'Afrique', 'Europe'],
  address: { '@type': 'PostalAddress', streetAddress: AD.rue + ', commune de ' + AD.commune, addressLocality: AD.ville, addressCountry: AD.codePays },
  contactPoint: [{ '@type': 'ContactPoint', contactType: 'customer service', telephone: TELAPPEL, areaServed: AD.codePays, availableLanguage: 'fr' }, { '@type': 'ContactPoint', contactType: 'customer service', name: 'WhatsApp', telephone: TELWA, availableLanguage: 'fr' }] });
let h = fs.readFileSync('index.html', 'utf8');
{ const prev = (h.match(/<link rel="canonical" href="([^"]+)"/) || [])[1]; if (prev && prev !== BASE) h = h.split(prev).join(BASE); } // canonical, og:url, og:image, JSON-LD suivent SITE_URL
// Données structurées de l'entreprise : e-mail ajouté seulement s'il existe dans content.js ; téléphone synchronisé ; l'adresse n'est JAMAIS inventée.
h = h.replace(/(<script type="application\/ld\+json">)(\{"@context":\s*"https:\/\/schema.org",\s*"@type":\s*"ProfessionalService"[\s\S]*?\})(<\/script>)/, (m, a, json, z) => { const o = JSON.parse(json); Object.assign(o, orgFields()); o.description = 'Siminkotech crée des sites web et des boutiques en ligne, gère les réseaux sociaux, lance les publicités Facebook et Instagram et réalise des applications de gestion sur mesure, pour les activités de Guinée, d’Afrique et d’Europe.'; o.knowsAbout = Array.from(new Set((o.knowsAbout || []).concat(['Création site web Guinée', 'Site web entreprise Conakry']))); if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(C.email || '')) o.email = C.email; else delete o.email; const sa = (C.reseaux || []).map((r) => r && r.url).filter((u) => /^https:\/\//i.test(u || '')); if (sa.length) o.sameAs = sa; else delete o.sameAs; return a + JSON.stringify(o).replace(/</g, '\\u003c') + z; });
// FAQ : le même texte alimente la section visible et les données structurées (GNF en premier, puis FCFA et USD)
h = h.replace(/(<script type="application\/ld\+json">)\{"@context":\s*"https:\/\/schema.org",\s*"@type":\s*"FAQPage"[\s\S]*?(<\/script>)/, (m, a, z) => a + JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: C.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: tplPlain(f.a, true) } })) }).replace(/</g, '\\u003c') + z);
// référencement de l'accueil (titre, description, partage) : content.js > seo > accueil
{ const S = C.seo.accueil, T = esc(S.titre), Dsc = esc(tplPlain(S.description)), set = (re, v) => { if (!re.test(h)) throw new Error('Balise SEO introuvable : ' + re); h = h.replace(re, (m, a, z) => a + v + z); };
  set(/(<title>)[^<]*(<\/title>)/, T); set(/(<meta name="description" content=")[^"]*(")/, Dsc);
  set(/(<meta property="og:title" content=")[^"]*(")/, T); set(/(<meta property="og:description" content=")[^"]*(")/, Dsc);
  set(/(<meta name="twitter:title" content=")[^"]*(")/, T); set(/(<meta name="twitter:description" content=")[^"]*(")/, Dsc); }
const mark = (name, html) => { const a = '<!--' + name + '-->', b = '<!--/' + name + '-->', i = h.indexOf(a), j = h.indexOf(b); if (i < 0 || j < 0) throw new Error('Repère manquant : ' + name); h = h.slice(0, i + a.length) + html + h.slice(j); };
const SVC = { 'Publicité Facebook & Instagram': 'Publicité Facebook et Instagram', 'Maintenance et support': 'Maintenance', 'Site vitrine': 'Création de site vitrine' };
const IC = [...h.matchAll(/<a class="mt"[^>]*>(<svg[\s\S]*?<\/svg>)/g)].map((m) => m[1]);
const K = [['Site Vitrine','Créer votre site'],['Boutique en Ligne','Lancer votre boutique'],['Réseaux Sociaux','Booster votre présence'],['Publicité Digitale','Accroître vos ventes'],['Création Graphique','Commander'],['Maintenance','Assurer votre site']];
mark('K', C.tarifs.filter((t) => !t.surDevis).map((t, i) => '<article>' + (IC[i] || '') + '<h3>' + esc((K[i] || [t.nom])[0]) + '</h3><small>À partir de</small><p><b data-px-n="' + t.cle + '">' + pxN(t.cle) + '</b> <span data-px-u="' + t.cle + '">' + pxUnit(t.cle) + '</span></p><a href="#contact">' + esc((K[i] || [0, 'Commander'])[1]) + ' →</a></article>').join(''));
mark('T', C.tarifs.map((t) => '<tr><td><b>' + esc(t.nom) + '</b></td><td>' + esc(t.inclus) + '</td><td class="px"><span>' + (t.surDevis ? 'Sur devis' : 'À partir de ' + pxSpan(t.cle)) + '</span><a class="rowcta" href="#contact" data-s="' + esc(SVC[t.nom] || t.nom) + '">Demander un devis</a></td></tr>').join(''));
// questions fréquentes (content.js > faq)
mark('FAQ', C.faq.map((f) => '<details><summary>' + esc(f.q) + '</summary><p>' + tplHtml(f.a) + '</p></details>').join('\n      '));
// coordonnées : appels directs (Guinée) et adresse, dans la section contact et dans le pied de page
mark('CT', contactBlock);
mark('FB', footAddr);
// image locale (fichier du projet) ou photo téléversée depuis admin.html
const imgOk = (u) => /^data:image\/(webp|jpeg|png);base64,/i.test(u || '') || (/^[\w\-.]+\.(webp|jpe?g|png)$/i.test(u || '') && fs.existsSync(u));
const dims = (f) => { try { const d = fs.readFileSync(f); const t = d.toString('ascii', 12, 16);
  if (t === 'VP8 ') return [d.readUInt16LE(26) & 0x3fff, d.readUInt16LE(28) & 0x3fff];
  if (t === 'VP8L') { const n = d.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  if (t === 'VP8X') return [d.readUIntLE(24, 3) + 1, d.readUIntLE(27, 3) + 1]; } catch (e) { } return null; };
const imgTag = (u, alt) => { const d = dims(u); return '<img src="' + esc(u) + '" alt="' + esc(alt) + '"' + (d ? ' width="' + d[0] + '" height="' + d[1] + '"' : '') + ' loading="lazy" decoding="async">'; };
// section équipe : page de présentation (hero, 4 profils, expertises, appel à l'action) + modale des fiches ; tout vient de content.js > equipe (rien n'est inventé)
const EQ = C.equipe || {}, okImg = (u) => /^[\w\-\/.]+\.(webp|jpe?g|png)$/i.test(u || '') && fs.existsSync(u), eqWarn = [];
const membres = (EQ.membres || []).filter((m) => m && String(m.nom || '').trim());
const initiales = (n) => String(n).trim().split(/\s+/).slice(0, 2).map((x) => x[0].toUpperCase()).join('');
const svg = (d, n) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="' + (n || 26) + '" height="' + (n || 26) + '">' + d + '</svg>';
const ICO = {
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-6M2 20h20"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5.2a3.2 3.2 0 0 1 0 5.6M18 14.3c2 .7 3.5 2.7 3.5 5.7"/>',
  flow: '<rect x="3" y="3" width="7" height="6" rx="1.5"/><rect x="14" y="3" width="7" height="6" rx="1.5"/><rect x="8.5" y="15" width="7" height="6" rx="1.5"/><path d="M6.5 9v2.5a2 2 0 0 0 2 2H12M17.5 9v2.5a2 2 0 0 1-2 2H12M12 13.5V15"/>'
};
// décor « réseau » du hero : lignes, nœuds et formes géométriques (purement décoratif)
const NET = '<svg class="eq-net" viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs><linearGradient id="eqg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00C2FF" stop-opacity=".75"/><stop offset="1" stop-color="#17263D" stop-opacity=".1"/></linearGradient></defs>'
  + '<g fill="none" stroke="url(#eqg)" stroke-width="1.2"><path class="fl" d="M40 320 L190 210 L330 260 L480 130 L640 190 L770 70"/><path class="fl" d="M120 60 L250 120 L330 260 M480 130 L520 320 L690 300 L640 190"/><rect x="560" y="40" width="90" height="90" rx="14" transform="rotate(14 605 85)"/><circle cx="110" cy="250" r="64"/><path d="M690 330l40-70 40 70z"/></g>'
  + '<g fill="#00C2FF">' + [[40, 320], [190, 210], [330, 260], [480, 130], [640, 190], [770, 70], [120, 60], [250, 120], [520, 320], [690, 300]].map((p, i) => '<circle class="nd" style="--i:' + i + '" cx="' + p[0] + '" cy="' + p[1] + '" r="4"/>').join('') + '</g></svg>';
const cards = membres.map((m, i) => {
  const img = okImg(m.photo); if (!img) eqWarn.push('photo introuvable pour ' + m.nom + ' (' + (m.photo || 'champ vide') + ')');
  const resp = (m.resp || []).map((r) => '<li>' + esc(r) + '</li>').join(''), tags = (m.competences || []).slice(0, 4).map((t) => '<li>' + esc(t) + '</li>').join('');
  return '<article class="pcard" id="profil-' + esc(m.id || 'm' + i) + '"><div class="pph">' + (img ? '<img src="' + esc(m.photo) + '" width="' + (+m.w || 800) + '" height="' + (+m.h || 1000) + '" loading="lazy" decoding="async" alt="' + esc(m.alt || 'Portrait de ' + m.nom) + '" style="--op:' + esc(m.pos || '50% 20%') + '">' : '<b aria-hidden="true">' + esc(initiales(m.nom)) + '</b>') + '<span class="pn" aria-hidden="true">0' + (i + 1) + '</span></div>'
    + '<div class="pbody"><h3>' + esc(m.affiche || m.nom) + '</h3><p class="prole">' + esc(m.role) + '</p>' + (m.bio ? '<p class="pbio">' + esc(m.bio) + '</p>' : '')
    + (resp ? '<ul class="presp" aria-label="Principales responsabilités">' + resp + '</ul>' : '') + (tags ? '<ul class="ptags" aria-label="Compétences">' + tags + '</ul>' : '')
    + '<button class="btn btn-line pbtn" type="button" data-profil="' + esc(m.id || 'm' + i) + '" aria-haspopup="dialog">Découvrir le profil <span class="ar" aria-hidden="true">→</span><span class="sr"> de ' + esc(m.affiche || m.nom) + '</span></button></div></article>';
}).join('');
const doms = (EQ.domaines || []).map((d) => '<article class="dom"><span class="di">' + svg(ICO[d.icone] || ICO.code) + '</span><h3>' + esc(d.titre) + '</h3><p>' + esc(d.texte) + '</p></article>').join('');
const cta = EQ.cta || {};
let eqHtml = '', eqNav = '';
if (membres.length) {
  eqHtml = '<section class="eq" id="equipe" aria-labelledby="eq-titre">'
    + '<div class="eq-hero dark">' + NET + '<div class="wrap"><span class="tag">' + esc(EQ.badge || 'NOTRE ÉQUIPE') + '</span><h2 id="eq-titre">' + esc(EQ.titre || 'Notre équipe') + '</h2>' + (EQ.sous ? '<p>' + esc(EQ.sous) + '</p>' : '') + '</div></div>'
    + '<div class="eq-profils"><div class="wrap"><div class="pgrid">' + cards + '</div></div></div>'
    + (doms ? '<div class="eq-dom"><div class="wrap"><div class="head"><h2>' + esc(EQ.domainesTitre || 'Nos domaines d’expertise') + '</h2>' + (EQ.domainesSous ? '<p>' + esc(EQ.domainesSous) + '</p>' : '') + '</div><div class="doms">' + doms + '</div></div></div>' : '')
    + (cta.titre ? '<div class="eq-cta dark"><div class="wrap"><h2>' + esc(cta.titre) + '</h2><p>' + esc(cta.texte || '') + '</p><div class="eq-btns"><a class="btn btn-cyan" data-wa="' + esc(cta.wa || 'Bonjour, je voudrais démarrer un projet avec Siminkotech.') + '" href="' + esc(wa(cta.wa || 'Bonjour, je voudrais démarrer un projet avec Siminkotech.')) + '" target="_blank" rel="noopener noreferrer">Démarrer un projet</a><a class="btn btn-white" href="#contact">Nous contacter</a></div></div></div>' : '')
    + '</section>'
    + '<div class="pm" id="pm" hidden><div class="pm-bg" data-close></div><div class="pm-box" role="dialog" aria-modal="true" aria-labelledby="pm-nom" tabindex="-1"><button class="pm-x" type="button" data-close aria-label="Fermer la fiche">' + svg('<path d="M6 6l12 12M18 6 6 18"/>', 22) + '</button>'
    + '<div class="pm-ph"><img id="pm-img" alt="" width="800" height="1000"></div><div class="pm-tx"><p class="prole" id="pm-role"></p><h3 id="pm-nom"></h3><p class="pm-pos" id="pm-pos"></p><p id="pm-bio"></p><h4>Responsabilités</h4><ul class="pm-resp" id="pm-resp"></ul><h4>Compétences</h4><ul class="ptags" id="pm-tags"></ul><p class="pm-lk" id="pm-lk"></p></div></div></div>';
  eqNav = '<li><a href="#equipe">Équipe</a></li>';
}
mark('E', eqHtml);
mark('EN', eqNav);
// colonne « Suivez-nous » du pied de page : liens pris dans content.js > reseaux (jamais inventés)
mark('S', (C.reseaux || []).filter((r) => r && String(r.label || '').trim() && safeUrl(r.url)).map((r) => '<a href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(r.label + ' de Siminkotech') + '">' + esc(r.label) + '</a>').join(''));
// section Guinée, témoignages et formulaire de devis par secteur : voir accueil.js
const A = require('./accueil')({ C, esc, wa, APPEL, imgTag });
mark('GN', A.guinee);
mark('TM', A.temoignages);
mark('DQ', A.formulaire);
if (!membres.length) console.log('ℹ Section équipe masquée : renseignez content.js > equipe (noms, fonctions, photos) pour l’afficher.');
eqWarn.forEach((w) => console.log('⚠ Équipe : ' + w));
mark('G', C.galerie.filter((g) => imgOk(g.image)).map((g) => '<figure class="proj">' + imgTag(g.image, 'Aperçu du projet ' + g.titre) + (g.bientot ? '<figcaption class="pj-soon">En construction</figcaption>' : '') + '</figure>').join(''));
mark('P', C.blog.filter((p) => p.titre && p.titre.trim()).map((p) => '<article class="post">' + (imgOk(p.image) ? '<div class="po-img">' + imgTag(p.image, p.imageAlt || '') + '</div>' : '') + '<div class="po-txt"><p class="po-meta">' + (p.categorie ? '<span>' + esc(p.categorie) + '</span>' : '') + '<time datetime="' + esc(p.date) + '">' + day(p.date) + '</time></p><h3>' + esc(p.titre) + '</h3><p>' + esc(p.resume) + '</p><a href="' + esc(p.slug) + '.html">Lire l’article<span class="sr"> : ' + esc(p.titre) + '</span></a></div></article>').join(''));
// textes éditables (data-t) et liens WhatsApp visibles sans JavaScript
h = h.replace(/(<(\w+)[^>]*\sdata-t="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/g, (m, open, tag, key, old, close) => { if (C.textes[key] == null) return m; const v = String(C.textes[key]), o = open.replace(/\sdata-tpl="[^"]*"/, ''); return (/\{px:/.test(v) ? o.replace(/>$/, ' data-tpl="' + esc(v) + '">') : o) + esc(tplPlain(v).replace(/ (GNF|FCFA|USD)/g, NB + '$1')) + close; });
h = pxRefresh(h); // tous les montants écrits dans la page d'accueil viennent de prix-config.js
h = h.replace(/(<a [^>]*data-wa="([^"]*)"[^>]*?)href="[^"]*"/g, (m, pre, t) => pre + 'href="' + esc(wa(t.replace(/&amp;/g, '&').replace(/&#39;/g, "'"))) + '"');
h = h.replace(/href="tel:\+\d+"/g, 'href="tel:+' + APPEL + '"').replace(/(Appels en Guinée : )\+[\d ]+/, (m, a) => a + TELAPPEL).replace(/(Contact WhatsApp : )\+[\d ]+/, (m, a) => a + TELWA); // numéros : toujours ceux de content.js
fs.writeFileSync('index.html', h);
// pages d'articles
const posts = C.blog.filter((p) => p.titre && p.slug);
const X = require('./pages')({ C, esc, wa, BASE, U, HOST, MAJ, footAddr, callLink, ADRESSE, TELAPPEL, TELWA, APPEL }); // modèle commun à toutes les pages (articles, pages légales, 404)
const page = (p) => { const url = U(p.slug + '.html'), paras = String(p.texte).split('\n').filter(Boolean).map((t) => '<p>' + tplHtml(t) + '</p>').join('\n'), prix = /\{px:/.test(p.texte);
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: p.titre, description: tplPlain(p.resume), datePublished: p.date, dateModified: p.date, inLanguage: 'fr', mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Siminkotech' }, publisher: { '@type': 'Organization', name: 'Siminkotech', logo: { '@type': 'ImageObject', url: BASE + 'logo-header.png' } }, image: BASE + 'og-image-v2.jpg' }).replace(/</g, '\\u003c');
  const inner = '<a class="back" href="./#blog">← Tous les articles</a>\n<h1>' + esc(p.titre) + '</h1><small>' + day(p.date) + '</small>\n' + (imgOk(p.image) ? '<figure class="art-img">' + imgTag(p.image, p.imageAlt || '') + '</figure>\n' : '') + (prix ? '<div class="devise" data-devise></div>\n' : '') + paras + '\n<div class="cta"><a class="btn btn-wa" href="' + esc(wa('Bonjour, je voudrais un devis après avoir lu « ' + p.titre + ' ».')) + '" target="_blank" rel="noopener noreferrer">Demander un devis sur WhatsApp</a><a class="btn btn-line" href="./#tarifs">Voir nos tarifs</a></div>\n<h2>À lire aussi</h2><ul>' + posts.filter((x) => x !== p).map((x) => '<li><a href="' + esc(x.slug) + '.html">' + esc(x.titre) + '</a></li>').join('') + '</ul>';
  // le modèle ajoute « | Siminkotech » au titre ; og:type « article » et données structurées Article
  return X.shell(p.slug + '.html', p.titre, p.resume, inner, { type: 'article', prix, ld, wa: 'Bonjour, je viens de lire votre article « ' + p.titre + ' ».', fab: 'Bonjour, je viens de lire votre article « ' + p.titre + ' ».' }); };
posts.forEach((p) => fs.writeFileSync(p.slug + '.html', page(p)));
['a-propos.html', 'realisations.html'].forEach((f) => { if (fs.existsSync(f)) fs.unlinkSync(f); }); // pages supprimées (fusionnées dans l'accueil)
const extra = Object.assign({}, X.pages, require('./guinee')({ C, esc, wa, BASE, U, X, pxN, pxTxt, pxUnit, pxAll, pxSpan, pxRefresh, tplPlain, orgFields, ADRESSE, TELAPPEL, TELWA, APPEL, callLink, contactBlock, PX })); let todo = 0;
Object.keys(extra).forEach((f) => { fs.writeFileSync(f, extra[f]); todo += (extra[f].match(/À COMPLÉTER/g) || []).length; });
fs.writeFileSync('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + [[BASE, MAJ]].concat(['guinee.html', 'mentions-legales.html', 'confidentialite.html', 'cookies.html', 'temoignages.html'].map((f) => [U(f), MAJ])).concat(posts.map((p) => [U(p.slug + '.html'), p.date])).map((u) => '  <url><loc>' + u[0] + '</loc><lastmod>' + u[1] + '</lastmod></url>').join('\n') + '\n</urlset>\n');
fs.writeFileSync('robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: ' + BASE + 'sitemap.xml\n');
if (todo) console.log('⚠ ' + todo + ' information(s) légale(s) à compléter dans pages.js avant publication (repère : À COMPLÉTER).');
// Dossier publié (Cloudflare Pages : « Build output directory » = dist) : uniquement les fichiers du site, jamais build.js, worker/, notes ni brouillons.
{
  const OUT = 'dist', SKIP = new Set(['LISEZMOI.txt', 'admin.html', 'equipe.png', 'hero-siminkotech-640.webp']), KEEP = /\.(html|css|webp|png|jpe?g|svg|ico|mp4|webmanifest|xml|txt)$/i;
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const cp = (f) => fs.copyFileSync(f, OUT + '/' + f);
  fs.readdirSync('.').filter((f) => fs.statSync(f).isFile() && !SKIP.has(f) && (KEEP.test(f) || f === 'content.js' || f === 'site.js' || f === 'js-flag.js' || f === 'prix-config.js' || f === 'prix.js' || f === '_headers' || f === '_redirects')).forEach(cp);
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
if (fs.existsSync('lab/build-lab.js')) require('./lab/build-lab.js')({ OUT: 'dist', BASE, C, MAJ }); // SIMINKOTECH LAB : dist/lab/ (n'ajoute rien aux pages existantes)
console.log('OK : ' + posts.length + ' articles, ' + C.tarifs.length + ' tarifs, sitemap.xml et robots.txt générés.');
// Google tag : présent sur toutes les pages HTML, y compris celles générées lors du build.
{
  const tag = '\n  <!-- Google tag -->\n  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-KPMVFGW9"></script>\n  <script>\n    window.dataLayer = window.dataLayer || [];\n    function gtag(){dataLayer.push(arguments);}\n    gtag(\'js\', new Date());\n  </script>\n';
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const p = dir + '/' + e.name;
    if (e.isDirectory()) return walk(p);
    if (!e.isFile() || !/\.html$/i.test(e.name) || /googleee2861f28e15620a\.html$/i.test(e.name)) return;
    let s = fs.readFileSync(p, 'utf8');
    if (s.includes('GTM-KPMVFGW9')) return;
    s = s.replace(/(<head\b[^>]*>)/i, '$1' + tag);
    fs.writeFileSync(p, s);
  });
  walk('.');
}
