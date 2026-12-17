'use strict';
// Page « Guinée » (guinee.html), générée par build.js. Les prix viennent de prix-config.js, les contacts de content.js.
// Les textes des secteurs ci-dessous sont modifiables ici (un besoin + une solution par secteur) ; relancez ensuite : node build.js
const SECTEURS = [
  { t: 'Commerce et artisanat', b: 'Montrer vos produits et recevoir des commandes sans que les demandes se perdent dans les messages.', s: 'Une boutique en ligne avec catalogue, photos et prix, où chaque commande arrive sur WhatsApp.' },
  { t: 'Restauration, hôtellerie et tourisme', b: 'Faire connaître votre carte, vos chambres ou vos offres, et être contacté pour réserver.', s: 'Un site vitrine avec photos, horaires, adresse et boutons pour appeler ou écrire sur WhatsApp.' },
  { t: 'Santé', b: 'Faire connaître votre cabinet, votre clinique ou votre pharmacie, ses spécialités et ses horaires.', s: 'Un site vitrine clair (services, horaires, contacts) avec un accès direct à l’appel et à WhatsApp.' },
  { t: 'Enseignement et formation', b: 'Présenter vos filières, vos programmes et vos tarifs, et recevoir les demandes d’inscription.', s: 'Un site vitrine avec vos formations, et un formulaire de contact qui s’ouvre sur WhatsApp.' },
  { t: 'BTP et immobilier', b: 'Montrer vos chantiers ou vos biens, inspirer confiance et recevoir des demandes de devis.', s: 'Un site vitrine avec galerie de réalisations ou de biens, et un contact direct par appel ou WhatsApp.' },
  { t: 'Transport et logistique', b: 'Présenter vos services et vos zones desservies, et suivre vos opérations au quotidien.', s: 'Un site vitrine pour être trouvé, et une application de gestion sur mesure (stock, suivi du personnel, tableaux de bord).' },
  { t: 'Agriculture', b: 'Faire connaître vos produits aux acheteurs et recevoir des commandes.', s: 'Un catalogue en ligne (boutique ou site vitrine) et des réseaux sociaux alimentés avec vos photos.' },
  { t: 'Services professionnels, beauté et événementiel', b: 'Montrer votre travail, annoncer vos tarifs et recevoir des demandes de rendez-vous ou de réservation.', s: 'Un site vitrine qui présente vos réalisations, des réseaux sociaux actifs et des visuels (affiches, flyers, cartes de visite).' },
  { t: 'ONG et associations', b: 'Présenter vos actions, gagner la confiance du public et des partenaires, et être contacté facilement.', s: 'Un site vitrine (missions, actions, contacts), avec des visuels et une présence régulière sur les réseaux sociaux.' },
  { t: 'Autre activité', b: 'Votre métier n’est pas dans la liste ? Chaque activité a besoin d’être trouvée et contactée.', s: 'Décrivez-nous votre activité : nous choisissons avec vous la bonne combinaison de services.', autre: true }
];
// Services mis en avant sur la page (clé de prix -> texte court) ; la description « inclus » vient de content.js > tarifs
const SERVICES = [['vitrine', 'Site vitrine'], ['boutique', 'Boutique en ligne'], ['reseaux', 'Réseaux sociaux'], ['publicite', 'Publicité'], ['graphique', 'Création graphique'], ['application', 'Application de gestion sur mesure']];

module.exports = function (G) {
  const { C, esc, wa, BASE, U, X, pxN, pxUnit, pxSpan, pxRefresh, orgFields, ADRESSE, TELAPPEL, TELWA, APPEL, callLink } = G;
  const url = U('guinee.html');
  const T = (cle) => C.tarifs.find((t) => t.cle === cle) || {};
  const titre = 'Création site web en Guinée et à Conakry';
  const desc = 'Création site web Guinée : site web entreprise à Conakry, boutique en ligne, réseaux sociaux, publicité et application de gestion. Dès ' + pxN('vitrine').replace(/\u00A0/g, ' ') + ' GNF. Devis gratuit.';
  const msgWa = (t) => wa('Bonjour, je suis en Guinée. ' + t);

  const cartes = SECTEURS.map((x, i) => '<article class="scard' + (x.autre ? ' autre' : '') + '"><span class="sn" aria-hidden="true">' + String(i + 1).padStart(2, '0') + '</span><h3>' + esc(x.t) + '</h3><p><b>Besoin :</b> ' + esc(x.b) + '</p><p><b>Solution :</b> ' + esc(x.s) + '</p>'
    + (x.autre ? '<a class="btn btn-wa" href="' + esc(msgWa('Mon activité n’est pas dans votre liste : je voudrais vous la présenter.')) + '" target="_blank" rel="noopener noreferrer">Parlez-nous de votre activité</a>' : '') + '</article>').join('');

  const services = SERVICES.map(([cle, nom]) => { const t = T(cle), prix = t.surDevis ? '<p class="gp"><b>Sur devis</b></p>' : '<p class="gp"><small>À partir de</small><b data-px-n="' + cle + '">' + pxN(cle) + '</b> <span data-px-u="' + cle + '">' + pxUnit(cle) + '</span></p>';
    return '<article class="gsvc"><h3>' + esc(nom) + '</h3><p class="gi">' + esc(t.inclus || '') + '</p>' + prix + '<a class="btn btn-line" href="' + esc(msgWa('Je voudrais un devis pour : ' + nom + '.')) + '" target="_blank" rel="noopener noreferrer">Demander un devis</a></article>'; }).join('');
  const maint = T('maintenance');

  const ld = [
    Object.assign({ '@context': 'https://schema.org', '@type': 'ProfessionalService', '@id': BASE + '#entreprise', name: 'Siminkotech', url: BASE, logo: BASE + 'logo.png', image: BASE + 'og-image.jpg', email: C.email }, orgFields()),
    { '@context': 'https://schema.org', '@type': 'WebPage', '@id': url + '#page', url, name: titre + ' | Siminkotech', description: desc, inLanguage: 'fr', about: { '@id': BASE + '#entreprise' }, isPartOf: { '@type': 'WebSite', name: 'Siminkotech', url: BASE }, areaServed: { '@type': 'Country', name: 'Guinée' } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Accueil', item: BASE }, { '@type': 'ListItem', position: 2, name: 'Guinée', item: url }] }
  ].map((o) => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>').join('\n');

  const inner = `
<section class="gn-hero dark" id="accueil-guinee"><div class="wrap">
  <span class="tag">Guinée · Conakry</span>
  <h1>Rendez votre activité visible en Guinée</h1>
  <p class="gn-lead">Quel que soit votre métier, faites-vous trouver et contacter.</p>
  <p>Site web, boutique en ligne, réseaux sociaux, publicité, création graphique ou application de gestion : un seul interlocuteur, joignable par téléphone et sur WhatsApp. Nous accompagnons aussi les entreprises d’Afrique et d’Europe.</p>
  <div class="cta">${callLink('btn btn-cyan')}<a class="btn btn-wa" href="${esc(msgWa('Je voudrais rendre mon activité visible en ligne.'))}" target="_blank" rel="noopener noreferrer">Écrire sur WhatsApp</a></div>
  <ul class="gn-pts"><li>Devis gratuit</li><li>Prix en GNF, FCFA ou USD</li><li>Hébergement offert 1 an</li></ul>
</div></section>

<section class="gn-sec soft" id="secteurs"><div class="wrap">
  <div class="head"><h2>Pour quels secteurs ?</h2><p>Chaque activité a son besoin. Voici ce que nous proposons, secteur par secteur.</p></div>
  <div class="sgrid">${cartes}</div>
</div></section>

<section class="gn-sec tint" id="services-prix"><div class="wrap">
  <div class="head"><h2>Nos services et leurs prix de départ</h2><p>Choisissez la devise : tous les prix de la page changent aussitôt, sans recharger.</p></div>
  <div class="devise" data-devise></div>
  <p class="pnote">${esc(PXNOTE(G))}</p>
  <div class="gsg">${services}</div>
  <p class="gm"><b>${esc(maint.nom || 'Maintenance et support')}</b> : ${esc(maint.inclus || '')}. À partir de ${pxSpan('maintenance')}.</p>
  <p class="gmore"><a class="btn btn-line" href="./#devis">Calculer mon devis</a></p>
</div></section>

<section class="gn-offre soft"><div class="wrap"><div class="offer"><p class="pct">−20 %</p><div><h2>Pour nos 4 premiers clients</h2><p>Siminkotech est nouveau : les 4 premiers clients bénéficient de 20 % de remise en acceptant de témoigner après leur projet. <a href="temoignages">Voir comment ça marche</a>.</p></div></div></div></section>

<section class="dark gn-contact" id="contact"><div class="wrap">
  <div class="head"><h2>Présents en Tunisie et en Guinée</h2><p>Parlez-nous de votre activité : nous vous répondons par téléphone ou sur WhatsApp.</p></div>
  <div class="gn-coord">
    <div><h3>Adresse</h3><address>${esc(ADRESSE)}</address></div>
    <div><h3>Appels directs</h3><p>${esc(TELAPPEL)}</p>${callLink('btn btn-cyan')}</div>
    <div><h3>WhatsApp</h3><p>${esc(TELWA)}</p><a class="btn btn-wa" href="${esc(msgWa('Je voudrais des informations sur vos services.'))}" target="_blank" rel="noopener noreferrer">Écrire sur WhatsApp</a></div>
  </div>
</div></section>`;
  const html = X.shell('guinee.html', titre, desc, inner, { raw: true, prix: true, act: 'guinee', ld: '', wa: 'Bonjour, je suis en Guinée et je voudrais des informations sur vos services.', fab: 'Bonjour, je suis en Guinée et je voudrais des informations sur vos services.' })
    .replace('<link rel="stylesheet" href="style.css">', () => '<link rel="stylesheet" href="style.css">\n' + ld);
  return { 'guinee.html': pxRefresh(html) };
};
function PXNOTE(G) { return G.PX.note; }
