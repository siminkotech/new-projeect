'use strict';
// Blocs de l'accueil générés par build.js : section Guinée, témoignages et formulaire de devis par secteur.
const SECTEURS = require('./secteurs');
const fs = require('fs');

module.exports = function ({ C, esc, wa, APPEL, imgTag }) {
  const msg = (t) => esc(wa('Bonjour, je suis en Guinée et je voudrais un devis. Secteur : ' + t + '.'));
  const cartes = SECTEURS.map((x) => {
    const v2 = 'photo-secteur-' + x.id + '-v2.webp', img = fs.existsSync(v2) ? v2 : 'photo-secteur-' + x.id + '.webp';
    return '<article class="sec" id="secteur-' + x.id + '">' + (fs.existsSync(img) ? '<figure class="sec-img">' + imgTag(img, x.alt) + (x.photo ? '' : '<figcaption>Illustration</figcaption>') + '</figure>' : '')
      + '<div class="sec-txt"><h3>' + esc(x.t) + '</h3><p>' + esc(x.b) + '</p><p class="sec-k">Ce que nous pouvons apporter</p><ul>' + x.s.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>'
      + '<a class="btn btn-line" data-secteur="' + x.id + '" href="' + msg(x.t) + '" target="_blank" rel="noopener noreferrer">Demander un devis<span class="sr"> : ' + esc(x.t) + '</span></a></div></article>';
  }).join('');

  const guinee = '<section class="gn" id="guinee" aria-labelledby="gn-titre">'
    + '<div class="gn-top dark"><div class="wrap"><div class="gn-intro"><span class="tag">Siminkotech en Guinée · Conakry</span><h2 id="gn-titre">Votre partenaire numérique en Guinée</h2>'
    + '<p>Entreprises, commerçants, entrepreneurs et professionnels guinéens : nous vous aidons à être trouvés, contactés et mieux organisés. Un seul interlocuteur, joignable par téléphone et sur WhatsApp.</p>'
    + '<div class="cta"><a class="btn btn-cyan" href="#secteurs">Trouver mon secteur <span class="ar" aria-hidden="true">↓</span></a><a class="btn btn-white" href="tel:+' + APPEL + '">Appeler</a></div></div>'
    + '<ul class="gn-offres"><li><b>Être visible</b><span>Site vitrine, référencement local, réseaux sociaux</span></li><li><b>Vendre</b><span>Boutique en ligne et commandes sur WhatsApp</span></li><li><b>Communiquer</b><span>Publicité, logo, affiches et flyers</span></li><li><b>S’organiser</b><span>Application de gestion sur mesure, maintenance</span></li></ul></div></div>'
    + '<div class="gn-body" id="secteurs"><div class="wrap"><div class="head"><h2>Une réponse pour chaque secteur</h2><p>Choisissez votre activité : le formulaire de devis s’ouvre déjà rempli avec votre secteur.</p></div><div class="secs">' + cartes + '</div>'
    + '<p class="gn-plus"><a href="guinee.html">Voir les services et les prix de départ pour la Guinée</a></p></div></div></section>';

  // Témoignages : uniquement les avis réels de content.js > temoignages
  const avis = (C.temoignages || []).filter((t) => t && String(t.nom || '').trim() && String(t.texte || '').trim());
  const cartesAvis = avis.map((t) => '<figure class="tm"><blockquote>« ' + esc(t.texte) + ' »</blockquote><figcaption><span class="tm-av" aria-hidden="true">' + esc(String(t.nom).trim()[0].toUpperCase()) + '</span><span><b>' + esc(t.nom) + '</b>' + (t.entreprise || t.role ? '<span>' + esc(t.entreprise || t.role) + '</span>' : '') + '</span></figcaption></figure>').join('');
  const temoignages = '<section class="tem" id="temoignages" aria-labelledby="tem-titre"><div class="wrap"><div class="head"><h2 id="tem-titre">' + (avis.length ? 'Ce que disent nos clients' : 'Votre avis comptera') + '</h2><p>'
    + (avis.length ? 'Des retours publiés avec l’accord de leurs auteurs.' : 'Aucun témoignage n’est publié pour le moment : Siminkotech est nouveau. Nous préférons attendre de vrais retours plutôt que d’en inventer.') + '</p></div>'
    + (avis.length ? '<div class="tms">' + cartesAvis + '</div><p class="tmnote">Les clients du programme de lancement ont bénéficié d’une remise de 20 % en échange de leur avis.</p>' : '')
    + '<div class="lance"><div class="lance-txt"><p class="pct">−20 %</p><h3>Programme de lancement</h3><p>Nos 4 premiers clients bénéficient de 20 % de remise en acceptant de témoigner.</p><a class="btn btn-wa" href="' + esc(wa('Bonjour, je souhaite profiter de la remise de 20 % et j’accepte de témoigner après mon projet.')) + '" target="_blank" rel="noopener noreferrer">Demander la remise</a></div>'
    + '<ol><li>Vous demandez un devis en précisant que vous acceptez de témoigner.</li><li>La remise de 20 % est appliquée à votre devis.</li><li>Une fois le projet livré, vous donnez votre avis, en toute sincérité.</li><li>Nous le publions avec votre accord.</li></ol></div>'
    + '<p class="gn-plus"><a href="temoignages.html">Voir la page témoignages</a></p></div></section>';

  // Formulaire unique, prérempli par site.js selon le secteur
  const champ = (id, lib, attrs) => '<div><label for="' + id + '">' + lib + '</label><input id="' + id + '" ' + attrs + '></div>';
  const formulaire = '<dialog class="dq" id="dq" aria-labelledby="dq-titre"><div class="dq-box"><button type="button" class="dq-x" aria-label="Fermer le formulaire">×</button><h2 id="dq-titre">Demander un devis</h2><p class="dq-sous">Les champs marqués * sont obligatoires.</p>'
    + '<form id="dq-form" novalidate><div class="two">' + champ('dq-nom', 'Nom et prénom *', 'autocomplete="name" required maxlength="80"') + champ('dq-ent', 'Nom de l’entreprise *', 'autocomplete="organization" required maxlength="100"') + '</div>'
    + '<div class="two">' + champ('dq-tel', 'Numéro de téléphone *', 'type="tel" inputmode="tel" autocomplete="tel" required maxlength="30" placeholder="+224 …"') + champ('dq-ville', 'Ville en Guinée *', 'autocomplete="address-level2" required maxlength="60" list="dq-villes"') + '</div>'
    + '<datalist id="dq-villes">' + ['Conakry', 'Kindia', 'Boké', 'Kamsar', 'Labé', 'Mamou', 'Faranah', 'Kankan', 'Siguiri', 'Kissidougou', 'Guéckédou', 'N’Zérékoré'].map((v) => '<option value="' + v + '">').join('') + '</datalist>'
    + '<div class="two"><div><label for="dq-sec">Secteur d’activité *</label><select id="dq-sec">' + SECTEURS.map((x) => '<option data-id="' + x.id + '" data-court="' + esc(x.court) + '" data-svc="' + esc(x.svc) + '">' + esc(x.t) + '</option>').join('') + '</select></div>'
    + '<div><label for="dq-svc">Service recherché *</label><select id="dq-svc">' + SECTEURS.SERVICES.map((s) => '<option>' + esc(s) + '</option>').join('') + '</select></div></div>'
    + '<div><label for="dq-msg">Description du projet *</label><textarea id="dq-msg" required maxlength="1700"></textarea></div>'
    + champ('dq-bud', 'Budget approximatif (facultatif)', 'maxlength="40" placeholder="Montant en GNF, FCFA ou USD"')
    + '<div class="hp" aria-hidden="true"><label for="dq-site">Ne pas remplir ce champ</label><input id="dq-site" tabindex="-1" autocomplete="off"></div><div id="dq-ts"></div>'
    + '<div class="err" id="dq-etat" role="status" aria-live="polite"></div><button class="btn btn-wa" id="dq-envoi" type="submit">Envoyer sur WhatsApp</button>'
    + '<p class="dq-conf">Vos informations servent uniquement à répondre à votre demande (<a href="confidentialite">confidentialité</a>).</p></form></div></dialog>';

  return { guinee, temoignages, formulaire };
};
