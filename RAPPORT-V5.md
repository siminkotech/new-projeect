# Siminkotech V5 : rapport de modifications

## Ce qui a été fait
**Images (7 fichiers WebP intégrés, dossier `img/`)**
- Hero : `hero-siminkotech.webp` (version 1200 px et version 640 px pour mobile, préchargée, `fetchpriority="high"`).
- Services : `site-web` (site vitrine), `boutique-en-ligne` (boutique), `marketing-digital` (réseaux sociaux et publicité, avec deux recadrages différents), `photo-produit` (création graphique), `accompagnement-client` (maintenance et section contact), `gestion-analytics` (application de gestion, carte large).
- Cadrage 4:3 uniforme (`object-fit`), `width`/`height` renseignés, chargement différé sous la ligne de flottaison, un texte ALT par image.
- Une mention en pied de page précise que ces photographies sont des illustrations générées par IA, et non des clients réels.

**Équipe (section prête, volontairement masquée)**
- Section, cartes portrait, photo collective, lien de menu « Équipe » : tout est prévu et testé, mais ne s'affiche que si `content.js > equipe` contient au moins un nom.
- Champs modifiables : `nom`, `role`, `bio`, `photo`, `alt`, et pour le groupe `photo`, `alt`, `legende`. Aucun nom, fonction ou qualification n'est inventé. Initiales si la photo manque.
- Les trois photos d'origine et l'image collective de référence n'ont PAS été reçues (seules les 7 images de services étaient dans le ZIP). Les portraits et la photo d'équipe n'ont donc pas été préparés.

**Design et animations**
- Palette #0A2E73, #2EA8FF, #FFFFFF, #F1F5FA.
- Hero : entrée en cascade, image qui apparaît en douceur, badges flottants, halo bleu animé.
- Apparitions au défilement avec décalage entre cartes ; survol des cartes (soulèvement) ; zoom léger des images ; boutons interactifs (soulèvement, flèche qui glisse, effet d'appui) ; navigation fluide, ombre d'en-tête au défilement.
- Menu mobile animé (burger qui devient une croix, panneau qui glisse, fermeture par clic, touche Échap ou clic extérieur) ; FAQ animée (ouverture et fermeture progressives).
- `prefers-reduced-motion` : toutes les animations sont coupées et le contenu est visible immédiatement. Sans JavaScript, le contenu reste entièrement visible.

**Expérience utilisateur**
- Accueil : puces de confiance (devis gratuit, 5 jours, WhatsApp), appels à l'action avec flèche.
- Services : cartes avec photo et bouton « Demander un devis » qui présélectionne le service dans le formulaire.
- Tarifs : bouton par ligne ; sur mobile le tableau devient des cartes lisibles. Les prix et textes commerciaux n'ont pas été touchés.
- Nouveau bandeau d'appel avant la FAQ ; contact avec photo et liste de réassurance (uniquement des promesses déjà présentes sur le site).
- Correction d'un défaut hérité de la V4 : les liens du pied de page élargissaient la page sur mobile.
- Lien d'évitement « Aller au contenu » (accessibilité).

**Favicon**
- Carré bleu marine avec un « S » blanc et un point bleu clair : `favicon.ico` (16/32/48), `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `site.webmanifest`. Déclaré sur l'accueil, les articles et les pages légales. Le logo d'origine n'étant pas dans le dossier, ce favicon est une création à partir de la palette : vous pouvez fournir une version tirée de votre logo.

## Préservé à l'identique (vérifié par comparaison V4 / V5)
Tarifs, options, textes, blog, réalisations, application, numéro WhatsApp, e-mail, formulaire, calculateur, assistant, Worker Cloudflare (`worker/`), Turnstile, sitemap, robots.txt, `_headers`, données structurées, balises SEO. Seule clé ajoutée à `content.js` : `equipe`.

## Tests réellement exécutés (Chromium automatisé, ordinateur 1280 px et mobile 390 px)
- 42 contrôles réussis : aucune erreur JavaScript, aucune ressource locale manquante, aucun débordement horizontal, toutes les images chargées avec ALT, 7 liens WhatsApp valides, calculateur (total en USD et bouton WhatsApp), formulaire (refus nom vide, refus téléphone trop court, ouverture WhatsApp avec le message), présélection du service depuis les tarifs, FAQ, menu mobile (ouverture, fermeture, navigation), animations réduites, affichage sans JavaScript.
- Envoi direct du formulaire testé avec Turnstile et Worker simulés : données et jeton bien reçus, message de confirmation affiché.
- Articles de blog, mentions légales, confidentialité, cookies : favicon présent, aucune erreur, aucun débordement mobile.
- `node worker/test.mjs` : 11 contrôles réussis. `node verifier.js` : aucun lien cassé, aucune ancre manquante.
- Section équipe testée avec des données factices (jamais incluses dans cette livraison) : cartes, initiales de repli, photo collective, lien de menu, mobile.

## Limites de ces tests (à faire de votre côté)
- Pas de test sur un vrai téléphone, ni sous Safari ou Firefox.
- Google Fonts, le vrai widget Turnstile, le vrai Worker et l'envoi d'e-mail (Resend) n'ont pas pu être joints depuis l'environnement de test.
- Le logo (`logo-header.png`, `logo.png`), `og-image.jpg` n'étaient pas dans le dossier : l'affichage réel du logo en en-tête et en pied de page n'a pas été vérifié.

## À faire avant la publication
1. Envoyer les 3 photos originales (et la photo collective de référence) si vous voulez que je prépare les portraits ; renseigner `content.js > equipe` avec de vraies informations validées par chaque personne.
2. Vérifier le site sur un vrai téléphone (Android et iPhone) et sur l'ordinateur après la mise en ligne de test.
3. Remplacer `BASE` par votre domaine quand vous l'aurez (voir GUIDE-LANCEMENT.md), puis Search Console.
4. Adresse : les mentions légales indiquent « communiquée sur demande par email » ; mettez l'adresse réelle quand elle est connue.
5. Facultatif : Turnstile et Worker (guide, section 4), favicon dérivé du logo, image `og-image.jpg` mise à jour avec le nouveau visuel.


## V6 : favicon
Favicon refait à partir de l'emblème du vrai logo (favicon.ico, favicon.svg, favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png). Le « S » générique de la V5 est remplacé.
