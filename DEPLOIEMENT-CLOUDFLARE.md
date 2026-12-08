# Déploiement Cloudflare : pas à pas

## A. Turnstile (anti-robot)
1. Cloudflare > Turnstile > Add widget. Nom : Siminkotech. Domaine : celui du site. Mode : Managed.
2. Copiez la **clé de site** (publique) et la **clé secrète** (à ne jamais mettre dans le dépôt).

## B. Worker de contact
1. Compte Resend : validez votre domaine d'envoi, créez une clé API.
2. Dans `worker/wrangler.toml` : réglez `ALLOWED_ORIGIN` (adresse exacte du site), `MAIL_FROM`.
3. Terminal : `cd worker`, `npx wrangler login`, `npx wrangler secret put TURNSTILE_SECRET`, `npx wrangler secret put RESEND_API_KEY`, puis `npx wrangler deploy`.
4. Notez l'adresse du Worker (https://siminkotech-contact.VOTRE-COMPTE.workers.dev).
5. Test local sans services réels : `node worker/test.mjs` (doit afficher « 11 contrôles OK »).

## C. Brancher le site
1. `content.js` : `"formEndpoint": "<adresse du Worker>"` et `"turnstileSiteKey": "<clé de site>"`.
2. Si le Worker n'est pas sur `workers.dev`, ajoutez son domaine à `connect-src` dans la balise CSP de `index.html`.
3. `node build.js` puis `node verifier.js`.

## D. Pages (hébergement)
1. Cloudflare > Workers & Pages > Create > Pages > connecter le dépôt GitHub. Commande de build : aucune (ou `node build.js`). Dossier de sortie : racine du dossier du site.
2. Le fichier `_headers` est alors appliqué. Activez HSTS seulement quand le HTTPS fonctionne sur le domaine.
3. Domaine personnalisé, SSL « Full (strict) », « Always Use HTTPS ».
4. Remplacez `BASE` dans `build.js` et l'adresse dans `index.html` (canonical, og:url, JSON-LD) par le domaine, puis `node build.js`.
5. **Mentions légales** : l'hébergeur indiqué est GitHub Pages. Si le site passe sur Cloudflare Pages, la page doit nommer Cloudflare, Inc. comme hébergeur (modifier `pages.js`).

## E. Après publication
Liste de contrôle dans `CHECKLIST-PUBLICATION.md`.

## Votre situation : GitHub Pages maintenant, Cloudflare plus tard
**Aujourd'hui (GitHub Pages)** : rien à changer. `ALLOWED_ORIGIN` = `https://siminkotech.github.io`, les mentions légales citent GitHub. Le Worker et Turnstile peuvent déjà être mis en place (sections A à C), car ils fonctionnent depuis GitHub Pages.
**Le jour où vous achetez le domaine** :
1. Ajoutez le domaine à Cloudflare et changez les serveurs de noms chez le registrar.
2. Section D (Pages) ou gardez GitHub Pages derrière Cloudflare.
3. Mettez le nouveau domaine dans `ALLOWED_ORIGIN` (`wrangler.toml`, puis `npx wrangler deploy`), dans `BASE` de `build.js` et dans `index.html` (canonical, og:url, JSON-LD) ; relancez `node build.js`.
4. Mettez à jour l'hébergeur dans `pages.js` (mentions légales) si vous quittez GitHub, puis `node build.js`.
5. Dans Turnstile, ajoutez le domaine à la liste des domaines autorisés du widget.
