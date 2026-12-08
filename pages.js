'use strict';
// Pages supplémentaires générées par build.js : À propos, Portfolio, Mentions légales, Confidentialité, Cookies.
// Les champs [À COMPLÉTER : …] sont des informations légales que seul le propriétaire connaît : build.js les signale.
module.exports = function (X) {
  const { C, esc, wa, BASE } = X, TEL = '+216 51 555 603', MAIL = C.email, ph = (t) => '<mark>[À COMPLÉTER : ' + t + ']</mark>', today = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const shell = (file, title, desc, inner) => `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | Siminkotech</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#0A2E73">
<link rel="canonical" href="${BASE}${file}">
<link rel="icon" href="logo-header.png"><link rel="apple-touch-icon" href="logo-header.png">
<meta property="og:type" content="website"><meta property="og:site_name" content="Siminkotech"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="${esc(title)} | Siminkotech"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${BASE}${file}"><meta property="og:image" content="${BASE}og-image.jpg">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)} | Siminkotech"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${BASE}og-image.jpg">
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
</head>
<body>
<header><div class="wrap"><a class="brand" href="./"><img src="logo-header.png" alt="Siminkotech" width="520" height="268"></a><a class="btn btn-wa" href="${esc(wa('Bonjour, je voudrais des informations sur vos services.'))}" target="_blank" rel="noopener noreferrer">Commander sur WhatsApp</a></div></header>
<nav class="sub" aria-label="Navigation"><a href="./">Accueil</a><a href="./#services">Services</a><a href="./#application">Application</a><a href="./#tarifs">Tarifs</a><a href="realisations.html">Portfolio</a><a href="a-propos.html">À propos</a><a href="./#contact">Contact</a></nav>
<main><article class="art">
${inner}
</article></main>
<footer><div class="wrap"><div><a href="mentions-legales.html">Mentions légales</a><a href="confidentialite.html">Confidentialité</a><a href="cookies.html">Cookies</a><a href="mailto:${esc(MAIL)}">Email</a></div><small>© ${new Date().getFullYear()} Siminkotech. Tous droits réservés.</small></div></footer>
</body>
</html>
`;
  const cta = (txt, why) => `<div class="cta"><a class="btn btn-wa" href="${esc(wa(txt))}" target="_blank" rel="noopener noreferrer">${why || 'Demander un devis'}</a><a class="btn btn-line" href="./#contact">Nous contacter</a></div>`;
  const pages = {};
  pages['a-propos.html'] = shell('a-propos.html', 'À propos de Siminkotech', 'Siminkotech est un studio digital en Tunisie : sites web, boutiques en ligne, applications de gestion et réseaux sociaux pour les commerces et entreprises.', `<h1>À propos de Siminkotech</h1>
<p>Siminkotech est un studio digital basé en Tunisie. Nous aidons les commerçants, les artisans, les médecins et les entreprises à se faire connaître et à vendre en ligne, avec des outils simples à utiliser sur téléphone comme sur ordinateur.</p>
<h2>Ce que nous faisons</h2>
<ul><li>Sites vitrines et boutiques en ligne avec commande sur WhatsApp</li><li>Applications web de gestion sur mesure : stock, ventes, achats, suivi du personnel</li><li>Gestion des réseaux sociaux et publicité Facebook et Instagram</li><li>Création graphique : logos, affiches, flyers, cartes de visite</li><li>Maintenance, mises à jour et assistance</li></ul>
<h2>Notre façon de travailler</h2>
<ul><li><b>Vous nous contactez</b> sur WhatsApp ou par le formulaire.</li><li><b>Nous discutons</b> de votre projet et de vos besoins.</li><li><b>Nous réalisons</b> votre site à vos couleurs.</li><li><b>Livraison</b> en ligne en 5 jours maximum après validation du projet.</li><li><b>Suivi</b> : mises à jour et assistance après la mise en ligne.</li></ul>
<h2>Ce que vous pouvez attendre de nous</h2>
<ul><li>Des prix de départ annoncés ; le prix final est confirmé avec vous avant le début du travail.</li><li>L’hébergement gratuit pendant 1 an.</li><li>Des sites adaptés au mobile, pensés pour être trouvés sur Google.</li><li>Une assistance directe sur WhatsApp.</li></ul>
<h2>Siminko-Tech, notre application de gestion</h2>
<p>Nous préparons Siminko-Tech, une application pour gérer son commerce : clients, produits, stock, commandes, factures et paiements. <a href="./#application">Découvrir l’application</a>.</p>
<h2>Quelques réalisations</h2>
<p>PC Confiance, Alika – Maison de thé, Santévia Tunis : <a href="realisations.html">voir le portfolio</a>.</p>
${cta('Bonjour, j’ai lu votre page À propos et je voudrais discuter de mon projet.')}`);
  pages['realisations.html'] = shell('realisations.html', 'Portfolio : nos réalisations', 'Boutiques en ligne et sites réalisés par Siminkotech en Tunisie : PC Confiance, Alika – Maison de thé, Santévia Tunis.', `<h1>Portfolio : nos réalisations</h1>
<p>Des projets réels, en ligne aujourd’hui. Chaque site est adapté à l’activité, aux couleurs et aux produits du client.</p>
${C.galerie.map((g) => `<h2>${esc(g.emoji || '')} ${esc(g.titre)}</h2><p>${esc(g.texte)}</p><p><b>Type de projet :</b> ${esc(g.cat === 'Boutiques' ? 'Boutique en ligne' : g.cat === 'Sites' ? 'Site vitrine' : g.cat)}.${/^https?:\/\//.test(g.lien || '') ? ` <a href="${esc(g.lien)}" target="_blank" rel="noopener noreferrer">Voir le site</a>` : ''}</p>`).join('\n')}
<h2>Votre projet</h2><p>Vous avez une activité à présenter ou des produits à vendre ? Parlons-en : le devis est gratuit et confirmé avant le début du travail.</p>
${cta('Bonjour, j’ai vu votre portfolio et je voudrais un devis.')}`);
  pages['mentions-legales.html'] = shell('mentions-legales.html', 'Mentions légales', 'Mentions légales du site Siminkotech : éditeur, hébergeur, propriété intellectuelle et responsabilité.', `<h1>Mentions légales</h1><small>Dernière mise à jour : ${today}</small>
<h2>Éditeur du site</h2>
<p>Siminkotech<br>Statut juridique : ${ph('entreprise individuelle, société… selon votre statut')}<br>Adresse : ${ph('adresse professionnelle')}<br>Identifiant fiscal / registre : ${ph('numéro, si vous en avez un')}<br>Téléphone / WhatsApp : ${TEL}<br>Email : <a href="mailto:${esc(MAIL)}">${esc(MAIL)}</a></p>
<p>Directeur de la publication : ${ph('nom et prénom')}</p>
<h2>Hébergement</h2>
<p>Le site est hébergé par GitHub, Inc. (GitHub Pages), 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis. Si le site est protégé ou servi par Cloudflare, Cloudflare, Inc. intervient comme prestataire technique (réseau de diffusion et sécurité).</p>
<h2>Propriété intellectuelle</h2>
<p>Les textes, logos, images et le code de ce site appartiennent à Siminkotech ou à leurs auteurs respectifs. Toute reproduction sans autorisation écrite est interdite. Les noms et logos des clients présentés dans le portfolio appartiennent à leurs propriétaires.</p>
<h2>Responsabilité</h2>
<p>Siminkotech s’efforce de fournir des informations exactes et à jour, sans garantie d’absence d’erreur. Les prix indiqués sont des prix de départ ; le prix final est confirmé avec le client avant le début du travail. Siminkotech n’est pas responsable du contenu des sites externes vers lesquels pointent des liens.</p>
<h2>Données personnelles</h2><p>Voir la <a href="confidentialite.html">politique de confidentialité</a> et la <a href="cookies.html">politique des cookies</a>.</p>
<h2>Droit applicable</h2><p>Le présent site est soumis au droit tunisien. ${ph('à faire valider par un juriste, notamment si vous visez des clients hors de Tunisie')}</p>`);
  pages['confidentialite.html'] = shell('confidentialite.html', 'Politique de confidentialité', 'Comment Siminkotech utilise les informations envoyées via le formulaire de contact et WhatsApp, et comment exercer vos droits.', `<h1>Politique de confidentialité</h1><small>Dernière mise à jour : ${today}</small>
<h2>Qui est responsable de vos données ?</h2><p>Siminkotech, joignable à <a href="mailto:${esc(MAIL)}">${esc(MAIL)}</a> ou sur WhatsApp au ${TEL}.</p>
<h2>Quelles données collectons-nous ?</h2>
<p>Uniquement ce que vous saisissez dans le formulaire de contact ou le calculateur de devis : nom, téléphone, email (facultatif), entreprise (facultatif), service souhaité, budget (facultatif) et message. Nous ne vous demandons aucune donnée de paiement sur ce site.</p>
<h2>Pourquoi et comment ?</h2>
<p>Ces informations servent uniquement à répondre à votre demande et à établir un devis. Par défaut, le formulaire ouvre WhatsApp avec votre message déjà rédigé : c’est vous qui l’envoyez, depuis votre propre compte, et il est alors traité par WhatsApp (Meta) selon ses conditions. Si un envoi direct du formulaire est activé, votre message nous parvient par email et une vérification anti-robot de Cloudflare (Turnstile) peut s’afficher.</p>
<h2>Combien de temps ?</h2><p>Nous conservons votre demande le temps nécessaire à son traitement, puis ${ph('durée, par exemple 3 ans après le dernier contact')}.</p>
<h2>Avec qui sont-elles partagées ?</h2><p>Nous ne vendons pas vos données. Elles ne sont partagées qu’avec les services techniques nécessaires : WhatsApp (Meta), l’hébergeur du site, Cloudflare et le service d’envoi d’email si l’envoi direct est activé. Les polices de caractères sont chargées depuis Google Fonts, ce qui transmet votre adresse IP à Google.</p>
<h2>Vos droits</h2><p>Vous pouvez demander l’accès, la correction ou la suppression de vos données en nous écrivant à <a href="mailto:${esc(MAIL)}">${esc(MAIL)}</a>. En Tunisie, la protection des données personnelles est régie par la loi organique n° 2004-63 ; vous pouvez aussi saisir l’Instance nationale de protection des données personnelles (INPDP). Si vous résidez dans l’Union européenne, le RGPD vous donne des droits équivalents.</p>
<h2>Mineurs</h2><p>Ce site s’adresse aux professionnels et n’est pas destiné aux mineurs.</p>
<h2>Modifications</h2><p>Cette politique peut évoluer ; la date de mise à jour figure en haut de page.</p>`);
  pages['cookies.html'] = shell('cookies.html', 'Politique des cookies', 'Siminkotech ne dépose aucun cookie de suivi ni de publicité sur ce site. Détails sur le stockage technique et les services tiers.', `<h1>Politique des cookies</h1><small>Dernière mise à jour : ${today}</small>
<h2>En bref</h2><p>Ce site ne dépose <b>aucun cookie de suivi, de mesure d’audience ni de publicité</b>.</p>
<h2>Stockage technique</h2><p>Pour limiter le spam, le formulaire de contact mémorise temporairement, dans votre navigateur (stockage de session), l’heure du dernier envoi. Cette information reste sur votre appareil et disparaît à la fermeture de l’onglet.</p>
<h2>Services tiers</h2>
<ul><li><b>Google Fonts</b> : les polices sont chargées depuis les serveurs de Google, qui reçoivent votre adresse IP.</li><li><b>Cloudflare</b> : si le site est protégé par Cloudflare, des cookies techniques de sécurité peuvent être déposés pour distinguer les visiteurs réels des robots. Ils ne servent pas à vous suivre.</li><li><b>WhatsApp, Facebook, Instagram, TikTok</b> : si vous cliquez sur un lien vers ces services, leurs propres règles s’appliquent.</li></ul>
<h2>Si nous ajoutons une mesure d’audience</h2><p>Nous mettrons cette page à jour et, si cela est nécessaire, nous demanderons votre accord avant tout dépôt de cookie.</p>
<p>Voir aussi la <a href="confidentialite.html">politique de confidentialité</a>.</p>`);
  return pages;
};
