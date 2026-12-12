# Siminkotech : rapport V9 (police Plus Jakarta Sans + corrections du prompt)

Date : 12 décembre 2026 · Base : `new-projeect-main.zip` + `siminkotech-police-jakarta.zip`

## 1. Ce qui est corrigé
- **Police Plus Jakarta Sans** sur toutes les pages (accueil, 6 articles, 3 pages légales, 404), y compris dans les modèles `build.js` et `pages.js`. Graisses 400 / 500 / 700 / 800, plus aucune graisse 600. Champs de formulaire et boutons en `font-family:inherit`. Police de secours : Arial.
- **Formulaire** : l'envoi par e-mail s'active tout seul dès que `formEndpoint` est renseigné (plus de `if(false)` / `if(true)`). « Envoi en cours… » puis « Merci, votre message est envoyé », bouton désactivé pendant l'envoi. Si l'envoi échoue : bouton « Ouvrir WhatsApp avec mon message » + ouverture de WhatsApp.
- **Worker** : limite de fréquence ajoutée (5 demandes / 10 min / IP). 38 contrôles automatiques (origine refusée, anti-robot refusé, champs invalides, panne d'envoi, échappement HTML, limite de fréquence).
- **WhatsApp flottant** sur TOUTES les pages (articles, pages légales, 404) avec un message adapté à la page, zone tactile ≥ 48 px, `aria-label`, `rel="noopener noreferrer"`. Le numéro vient uniquement de `content.js` (plus de numéro écrit en dur dans `pages.js`). Marge en bas de page et des sections Contact et Devis pour ne jamais masquer « Envoyer ».
- **Mentions légales** : la ligne « Email : » ne montrait qu'un lien WhatsApp ; elle disparaît tant qu'aucun e-mail n'est renseigné dans `content.js`.
- **Confidentialité** : phrase en double corrigée ; le téléphone est dit « obligatoire », comme dans le formulaire.
- **Articles de blog** : même en-tête, même navigation, même pied de page (liens légaux) que les autres pages, via le modèle commun.
- **Bouton « Envoyer ce devis »** : sans case cochée, plus de `href` ni de `target` ; `aria-disabled` géré correctement.
- **Libellé** « Maintenance de Gestion » remplacé par « Maintenance & Support ».
- **Code inutile supprimé** : `<dialog id="dlg">`, huit clés de `content.js` jamais lues, 11 fichiers inutilisés (2 vidéos, `app-visuel`, `hero`, `hero-visuel`, `hero-equipe-*`, `marketing-digital`, `photo-produit`, `real-pc`, `real-santevia`), après vérification qu'aucune page ne les utilise.
- **Sécurité** : CSP sans `https://*.workers.dev` ; au build, `connect-src` contient uniquement le site et l'adresse exacte du Worker. `Cache-Control` ajouté pour les pages HTML (avec et sans `.html`). Formulaire : `name`, `required`, `autocomplete`, `aria-invalid`, message d'erreur relié aux champs. Assistant : focus à l'ouverture et à la fermeture, Échap ferme.
- **Référencement** : H1 avec le mot-clé « Création de site web et boutique en ligne » ; JSON-LD valide (propriété invalide `availableLanguage` déplacée dans `contactPoint`, e-mail ajouté seulement s'il existe, aucune adresse inventée) ; `sitemap.xml` et pages légales avec dates fixes (`MAJ` dans `build.js`).

## 2. Fichiers modifiés
`index.html`, `site.js`, `style.css`, `content.js`, `build.js`, `pages.js`, `contact-worker.js`, `test.mjs`, `_headers`, `admin.html` (graisses), `DEPLOIEMENT-CLOUDFLARE.md`, `RAPPORT-V9.md`, ainsi que les pages générées (`404`, `cookies`, `confidentialite`, `mentions-legales` et les 6 articles), `sitemap.xml` et `dist/`.

## 3. Tests exécutés
- `node build.js` : OK · `node verifier.js` : 11 pages, 276 liens, aucun lien cassé ni image sans alt.
- `node test.mjs` : 38 contrôles du Worker OK.
- Test du comportement de `site.js` (simulation de navigateur) : 12 contrôles OK (bouton devis, validation et `aria-invalid`, envoi réussi, panne réseau avec plan de secours WhatsApp, assistant et Échap).
- JSON-LD de toutes les pages : valides.

**Non testé** : aucun vrai navigateur n'était disponible ici. Les contrôles visuels à 360, 768 et 1366 px (débordements, images floues, boutons < 44 px, erreurs de console) restent à faire sur votre téléphone et votre ordinateur. L'envoi réel d'un e-mail ne peut pas être testé sans vos comptes Resend et Turnstile.

## 4. Ce que vous devez faire
1. Créer les comptes Resend et Turnstile, déployer le Worker, ajouter les secrets, puis renseigner `formEndpoint` et `turnstileSiteKey` : procédure pas à pas dans `DEPLOIEMENT-CLOUDFLARE.md`, section 2.
2. Dire quelle adresse e-mail afficher (mentions légales, confidentialité, données structurées).
3. Compléter les informations légales marquées « À COMPLÉTER » dans `pages.js` si vous en ajoutez.
4. Fournir une image du hero d'au moins 1200 px de large : `hero-visuel-v2.webp` ne fait que 639 px.
5. Valider les textes d'articles (400 à 600 mots) : ils ne sont pas encore écrits, je ne les publie pas sans votre accord.

## 5. Reste à améliorer (par priorité)
1. Mot-clé + ville dans le H1 : je n'ai pas inventé de ville. Dites-moi laquelle (Tunis ? autre ?) ou si vous visez la région « Afrique de l'Ouest ».
2. Articles trop courts pour le référencement (environ 60 mots chacun).
3. Héberger la police Plus Jakarta Sans vous-même : non fait, Google Fonts reste utilisé avec `preconnect` (il faudrait télécharger les fichiers de police, ce qui n'était pas possible ici).
4. Nom de domaine propre (meilleur gain de référencement).
