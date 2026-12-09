# Siminkotech : ce qu'il reste à faire de votre côté

## 1. Avant de publier (légal)
- Ouvrez `pages.js` et remplacez chaque `À COMPLÉTER` (statut, adresse, directeur de publication, durée de conservation). `node build.js` rappelle combien il en reste.
- Faites relire les trois pages légales par un juriste de votre pays : ce sont des modèles.

## 1 bis. Équipe et photos (V5)
- Placez les portraits dans `img/` : `equipe-1.webp`, `equipe-2.webp`, `equipe-3.webp` (format vertical 4:5, par ex. 800 x 1000 px) et la photo collective `equipe-groupe.webp` (16:9, par ex. 1600 x 900 px). Compressez en WebP (squoosh.app), visez moins de 150 Ko chacune.
- Dans `content.js` > `equipe`, renseignez pour chaque personne `nom`, `role`, `bio` (facultatif) et laissez ou changez le chemin `photo`. Une personne sans nom n'est pas affichée. Si la photo est absente, ses initiales s'affichent à la place.
- Lancez `node build.js` : il signale toute photo introuvable.
- Utilisez uniquement de vraies informations : ne publiez pas de nom, de fonction ou de qualification que la personne n'a pas validés.

## 2. Mise en ligne
1. `node build.js` puis `node verifier.js` (doit afficher « Aucun lien cassé »). Le message « Images attendues » liste les fichiers qui doivent exister dans votre dépôt (logo, og-image).
2. Déposez tout le dossier à la racine du dépôt GitHub (gardez vos images : logo-header.png, logo.png, hero.webp, og-image.jpg).

## 3. Domaine et Cloudflare (quand vous aurez un domaine)
1. Achetez le domaine, ajoutez-le dans Cloudflare (offre gratuite) et changez les serveurs de noms chez le registrar.
2. SSL/TLS : mode « Full (strict) », « Always Use HTTPS » activé. Ensuite seulement, activez HSTS.
3. Sécurité : « Bot Fight Mode » activé, règles WAF gérées si votre offre les inclut, DDoS actif par défaut.
4. Remplacez `https://siminkotech.github.io/new-projeect/` par votre domaine dans `build.js` (BASE), `index.html` (canonical, og:url, JSON-LD) puis relancez `node build.js`.
5. En-têtes : le fichier `_headers` s'applique sur Cloudflare Pages ; sur GitHub Pages + Cloudflare, ajoutez les mêmes en-têtes avec « Rules > Transform Rules > Modify Response Header ».

## 4. Formulaire protégé (facultatif, l'envoi par WhatsApp marche déjà)
1. Cloudflare > Turnstile : créez un widget pour votre domaine (clé de site + clé secrète).
2. Cloudflare > Workers : créez un Worker avec `worker/contact-worker.js`. Variables : `ALLOWED_ORIGIN` (ex. https://votre-domaine.com), `TURNSTILE_SECRET`, `RESEND_API_KEY`, `MAIL_FROM`, `MAIL_TO` (les deux clés en « secret »).
3. Dans `content.js` : `"formEndpoint": "https://votre-worker.workers.dev/"` et `"turnstileSiteKey": "clé de site"`. Si le Worker a un autre domaine que `workers.dev`, ajoutez-le dans la balise CSP de `index.html` (`connect-src`).
4. Testez : `node worker/test.mjs` (11 contrôles, services simulés).

## 5. Google
- Search Console : ajoutez votre site (méthode « Domaine » avec Cloudflare), envoyez `sitemap.xml`.
- Google Business Profile : créez la fiche de votre activité à Tunis.
- Images : compressez vos images avec squoosh.app avant de les déposer (visez moins de 150 Ko chacune).
