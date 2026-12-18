'use strict';
// Pages supplémentaires générées par build.js : Mentions légales, Confidentialité, Cookies.
// Les champs [À COMPLÉTER : …] sont des informations légales que seul le propriétaire connaît : build.js les signale.
module.exports = function (X) {
  const { C, esc, wa, BASE, U, HOST, MAJ, footAddr, callLink, ADRESSE, TELAPPEL } = X, MAIL = String(C.email || '').trim(), NUM = String(C.numero || '').replace(/\D/g, '');
  // Numéro affiché : construit depuis content.js (un seul endroit). Format tunisien lisible, sinon format international simple.
  const TEL = '+' + (/^216\d{8}$/.test(NUM) ? '216 ' + NUM.slice(3, 5) + ' ' + NUM.slice(5, 8) + ' ' + NUM.slice(8) : NUM), WAURL = 'https://wa.me/' + NUM;
  // Date de dernière mise à jour : fixe (MAJ dans build.js), pas la date du jour à chaque build
  const today = new Date(MAJ + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const SOC = (C.reseaux || []).filter((r) => r && String(r.label || '').trim() && /^https:\/\//i.test(r.url || '')).map((r) => '<a href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(r.label + ' de Siminkotech') + '">' + esc(r.label) + '</a>').join('');
  const mailLink = MAIL ? '<a href="mailto:' + esc(MAIL) + '">' + esc(MAIL) + '</a>' : '';
  const shell = (file, title, desc, inner, opt = {}) => `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | Siminkotech</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#0B1220">
<link rel="canonical" href="${U(file)}">
<link rel="icon" href="favicon.ico" sizes="48x48"><link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png"><link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta property="og:type" content="${opt.type || 'website'}"><meta property="og:site_name" content="Siminkotech"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="${esc(title)} | Siminkotech"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${U(file)}"><meta property="og:image" content="${BASE}og-image-v2.jpg">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)} | Siminkotech"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${BASE}og-image-v2.jpg">
${opt.ld ? '<script type="application/ld+json">' + opt.ld + '</script>\n' : ''}<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
</head>
<body>
<header><div class="wrap"><a class="brand" href="./"><img src="logo-header.png" alt="Siminkotech" width="520" height="268"></a><a class="btn btn-cyan" href="${esc(wa(opt.wa || 'Bonjour, je voudrais des informations sur vos services.'))}" target="_blank" rel="noopener noreferrer">Écrire sur WhatsApp</a></div></header>
<nav class="sub" aria-label="Navigation"><a href="./">Accueil</a><a href="./#guinee"${opt.act === 'guinee' ? ' aria-current="page"' : ''}>Guinée</a><a href="./#services">Services</a><a href="./#tarifs">Tarifs</a><a href="./#realisations">Réalisations</a><a href="./#equipe">Équipe</a><a href="./#temoignages">Témoignages</a><a href="./#blog">Blog</a><a href="./#methode">À propos</a><a href="./#contact">Contact</a></nav>
${/class="back"/.test(inner) || file === '404.html' ? '' : '<div class="backbar' + (opt.raw ? '' : ' narrow') + '"><a class="back" href="./" aria-label="Retour à l’accueil"><span aria-hidden="true">←</span> Retour à l’accueil</a></div>\n'}<main>${opt.raw ? inner : '<article class="art">\n' + inner + '\n</article>'}</main>
<footer><div class="wrap"><div class="fpage"><a href="guinee">Création de site web en Guinée</a><a href="temoignages">Témoignages</a><a href="mentions-legales">Mentions légales</a><a href="confidentialite">Confidentialité</a><a href="cookies">Cookies</a><a href="${WAURL}" target="_blank" rel="noopener noreferrer">WhatsApp (${TEL})</a>${MAIL ? '<a href="mailto:' + esc(MAIL) + '">' + esc(MAIL) + '</a>' : ''}${SOC}</div>${footAddr}<small>© ${new Date().getFullYear()} Siminkotech. Présents en Tunisie et en Guinée. Tous droits réservés.</small></div></footer>
<a class="fab" href="${esc(wa(opt.fab || ('Bonjour, je vous écris depuis la page « ' + title + ' » de votre site.')))}" target="_blank" rel="noopener noreferrer" aria-label="Écrire sur WhatsApp">WhatsApp</a>
${opt.prix ? '<script src="prix-config.js"></script>\n<script src="prix.js"></script>\n' : ''}</body>
</html>
`;
  const pages = {};
  pages['mentions-legales.html'] = shell('mentions-legales.html', 'Mentions légales', 'Mentions légales du site Siminkotech : éditeur, hébergeur, propriété intellectuelle et responsabilité.', `<h1>Mentions légales</h1><small>Dernière mise à jour : ${today}</small>
<h2>Éditeur du site</h2>
<p>Siminkotech est un projet porté par l’équipe siminkotech_Group, basée à Tunis, Tunisie, et présente en Guinée. Ce n’est pas une société enregistrée : il n’existe pas de numéro d’immatriculation.</p>
<p>Activité : services numériques<br>Adresse en Guinée : ${esc(ADRESSE)}<br>Appels directs : ${esc(TELAPPEL)} (${callLink()})<br>WhatsApp : ${TEL}${MAIL ? '<br>Email : ' + mailLink : ''}</p>
<p>Directeur de la publication : Amadou Sadjo Diallo</p>
<h2>Hébergement</h2>
<p>${HOST === 'cloudflare' ? 'Le site est hébergé par Cloudflare, Inc. (Cloudflare Workers), 101 Townsend Street, San Francisco, CA 94107, États-Unis.' : 'Le site est hébergé par GitHub, Inc. (GitHub Pages), 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis. Si le site est protégé ou servi par Cloudflare, Cloudflare, Inc. intervient comme prestataire technique (réseau de diffusion et sécurité).'}</p>
<h2>Propriété intellectuelle</h2>
<p>Les textes, logos, images et le code de ce site appartiennent à Siminkotech ou à leurs auteurs respectifs. Toute reproduction sans autorisation écrite est interdite. Les noms et logos des clients présentés dans nos réalisations appartiennent à leurs propriétaires.</p>
<h2>Responsabilité</h2>
<p>Siminkotech s’efforce de fournir des informations exactes et à jour, sans garantie d’absence d’erreur. Les prix sont indiqués en francs guinéens (GNF) par défaut, et le visiteur peut les afficher en francs CFA (FCFA) ou en dollars US (USD). Ce sont des prix de départ indicatifs ; le prix final est confirmé au devis, avec le client, avant le début du travail. Siminkotech n’est pas responsable du contenu des sites externes vers lesquels pointent des liens.</p>
<h2>Données personnelles</h2><p>Voir la <a href="confidentialite">politique de confidentialité</a> et la <a href="cookies">politique des cookies</a>.</p>
<h2>Paiement</h2><p>Le mode de paiement est convenu avec chaque client sur WhatsApp, avant le début du travail, selon les possibilités du client. Aucun paiement n’est demandé sur ce site.</p>
<h2>Litiges</h2><p>En cas de désaccord, nous cherchons d’abord une solution à l’amiable par WhatsApp. Le droit applicable à chaque prestation est précisé dans le devis ou l’accord écrit convenu avec le client.</p>`);
  pages['confidentialite.html'] = shell('confidentialite.html', 'Politique de confidentialité', 'Comment Siminkotech utilise les informations envoyées via le formulaire de contact et WhatsApp, et comment exercer vos droits.', `<h1>Politique de confidentialité</h1><small>Dernière mise à jour : ${today}</small>
<h2>Qui est responsable de vos données ?</h2><p>Le responsable du traitement est siminkotech_Group (projet Siminkotech), une équipe basée à Tunis, Tunisie, et présente en Guinée, qui n’est pas une société enregistrée. Contact : WhatsApp au <a href="${WAURL}">${TEL}</a>, appels au ${esc(TELAPPEL)}${MAIL ? ' ou email à ' + mailLink : ''}.</p>
<h2>Quelles données collectons-nous ?</h2>
<p>Uniquement ce que vous saisissez dans le formulaire de contact ou le calculateur de devis : nom, téléphone (obligatoire, pour pouvoir vous répondre), entreprise, ville, secteur d’activité, service souhaité, budget (facultatif) et message ou description du projet. Nous ne vous demandons aucune donnée de paiement sur ce site.</p>
<h2>Pourquoi et comment ?</h2>
<p>Finalité du traitement : répondre à votre demande et établir un devis. Ces informations ne servent à aucun autre usage. Par défaut, le formulaire ouvre WhatsApp avec votre message déjà rédigé : c’est vous qui l’envoyez, depuis votre propre compte, et il est alors traité par WhatsApp (Meta) selon ses conditions. Si un envoi direct du formulaire est activé, votre message nous parvient par email et une vérification anti-robot de Cloudflare (Turnstile) peut s’afficher.</p>
<h2>Combien de temps ?</h2><p>Nous conservons votre demande le temps nécessaire à son traitement, puis jusqu’à 3 ans après le dernier contact, sauf si vous nous demandez de les supprimer plus tôt.</p>
<h2>Avec qui sont-elles partagées ?</h2><p>Nous ne vendons pas vos données. Elles ne sont partagées qu’avec les services techniques nécessaires : WhatsApp (Meta), l’hébergeur du site, Cloudflare et le service d’envoi d’email si l’envoi direct est activé. Les polices de caractères sont chargées depuis Google Fonts, ce qui transmet votre adresse IP à Google.</p>
<h2>Transferts hors de l’Union européenne</h2><p>Notre équipe est présente en Tunisie et en Guinée et les services que nous utilisons (WhatsApp/Meta, Cloudflare, Google Fonts) sont fournis notamment depuis les États-Unis. Vos données peuvent donc être traitées ou transférées en Tunisie, en Guinée et aux États-Unis, c’est-à-dire hors de l’Union européenne. Pour toute question sur ces transferts, écrivez-nous.</p>
<h2>Vos droits</h2><p>Vous pouvez demander l’accès à vos données, leur rectification ou leur suppression, et vous opposer à leur utilisation, en nous écrivant sur WhatsApp au <a href="${WAURL}">${TEL}</a>${MAIL ? ' ou par email à ' + mailLink : ''}. Si vous vous trouvez dans l’Union européenne, le RGPD vous permet aussi d’introduire une réclamation auprès de l’autorité de protection des données de votre pays.</p>
<h2>Mineurs</h2><p>Ce site s’adresse aux professionnels et n’est pas destiné aux mineurs.</p>
<h2>Modifications</h2><p>Cette politique peut évoluer ; la date de mise à jour figure en haut de page.</p>`);
  pages['cookies.html'] = shell('cookies.html', 'Politique des cookies', 'Siminkotech ne dépose aucun cookie de suivi ni de publicité sur ce site. Détails sur le stockage technique et les services tiers.', `<h1>Politique des cookies</h1><small>Dernière mise à jour : ${today}</small>
<h2>En bref</h2><p>Ce site ne dépose <b>aucun cookie de suivi, de mesure d’audience ni de publicité</b>.</p>
<h2>Stockage technique</h2><p>Pour limiter le spam, le formulaire de contact mémorise temporairement, dans votre navigateur (stockage de session), l’heure du dernier envoi. Cette information reste sur votre appareil et disparaît à la fermeture de l’onglet.</p>
<h2>Services tiers</h2>
<ul><li><b>Google Fonts</b> : les polices sont chargées depuis les serveurs de Google, qui reçoivent votre adresse IP.</li><li><b>Cloudflare</b> : si le site est protégé par Cloudflare, des cookies techniques de sécurité peuvent être déposés pour distinguer les visiteurs réels des robots. Ils ne servent pas à vous suivre.</li><li><b>WhatsApp, Facebook, Instagram, TikTok, LinkedIn</b> : si vous cliquez sur un lien vers ces services, leurs propres règles s’appliquent.</li></ul>
<h2>Si nous ajoutons une mesure d’audience</h2><p>Nous mettrons cette page à jour et, si cela est nécessaire, nous demanderons votre accord avant tout dépôt de cookie.</p>
<p>Voir aussi la <a href="confidentialite">politique de confidentialité</a>.</p>`);
  // Page 404 (Cloudflare Workers la sert pour toute adresse inconnue ; sans elle, il renverrait l'accueil avec un code 200)
  pages['404.html'] = shell('404.html', 'Page introuvable', 'Cette page n’existe pas ou a été déplacée. Retournez à l’accueil Siminkotech.', `<h1>Page introuvable</h1><p>Cette adresse n’existe pas ou a été déplacée.</p><p><a class="btn btn-wa" href="${BASE}">Retour à l’accueil</a></p>`)
    .replace('content="index, follow, max-image-preview:large"', 'content="noindex, follow"').replace('<link rel="canonical" href="' + U('404.html') + '">', '').replace('<head>', '<head>\n<base href="' + BASE + '">');
  // Page Témoignages : n'affiche que les vrais avis de content.js > temoignages
  const avis = (C.temoignages || []).filter((t) => t && String(t.nom || '').trim() && String(t.texte || '').trim());
  const liste = avis.length ? '<div class="tms">' + avis.map((t) => '<figure class="tm"><blockquote>“' + esc(t.texte) + '”</blockquote><figcaption><b>' + esc(t.nom) + '</b>' + (t.entreprise || t.role ? '<span>' + esc(t.entreprise || t.role) + '</span>' : '') + '</figcaption></figure>').join('') + '</div><p class="tmnote">Les clients du programme de lancement ont bénéficié d’une remise de 20 % en échange de leur avis.</p>'
    : '<p>Aucun témoignage publié pour le moment : Siminkotech est nouveau. Le vôtre peut être le premier.</p>';
  pages['temoignages.html'] = shell('temoignages.html', 'Témoignages clients', 'Siminkotech est nouveau : les 4 premiers clients bénéficient de 20 % de remise en acceptant de témoigner après leur projet.', `<h1>Témoignages clients</h1>
<div class="offer"><p class="pct">−20 %</p><div><h2>Pour nos 4 premiers clients</h2><p>Siminkotech est nouveau. Les 4 premiers clients bénéficient d’une remise de 20 % en acceptant de témoigner.</p></div></div>
<h2>Comment ça marche ?</h2>
<ol><li>Vous demandez un devis en précisant que vous acceptez de témoigner.</li><li>La remise de 20 % est appliquée à votre devis.</li><li>Une fois le projet livré, vous donnez votre avis, en toute sincérité.</li><li>Nous le publions sur cette page avec votre accord.</li></ol>
<p><a class="btn btn-wa" href="${esc(wa('Bonjour, je souhaite profiter de la remise de 20 % et j’accepte de témoigner après mon projet.'))}" target="_blank" rel="noopener noreferrer">Demander la remise sur WhatsApp</a></p>
<h2>Ce que disent nos clients</h2>
${liste}`);
  return { pages, shell, TEL };
};
