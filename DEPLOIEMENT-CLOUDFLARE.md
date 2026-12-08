# Déploiement sur Cloudflare Pages (avec le Worker de contact)

## 1. Réglages Cloudflare Pages
Workers & Pages > Create > Pages > Connect to Git > dépôt `siminkotech/new-projeect`, branche `main`.

| Réglage | Valeur |
|---|---|
| Project name | `siminkotech` (l'adresse sera `https://siminkotech.pages.dev` ; si le nom est pris, choisissez-en un autre et utilisez-le partout ci-dessous) |
| Production branch | `main` |
| Framework preset | `None` |
| Build command | `node build.js` |
| Build output directory | `dist` |
| Root directory (advanced) | vide (racine du dépôt) |
| Variable `SITE_URL` | `https://siminkotech.pages.dev` (adresse exacte, sans chemin) |
| Variable `NODE_VERSION` | `20` (déjà indiqué par `.node-version`) |

`SITE_URL` est obligatoire : sans elle le build s'arrête (canonical, Open Graph, sitemap et robots.txt en dépendent).

## 2. Worker de contact
1. Mettre à jour le code du Worker `new-projeect` : coller `worker/contact-worker.js` (Workers & Pages > new-projeect > Edit code > Deploy), ou `cd worker && npx wrangler deploy`.
2. Variable `ALLOWED_ORIGIN` du Worker : `https://siminkotech.pages.dev,https://siminkotech.github.io` (adresses séparées par des virgules, sans slash final). Ajoutez votre domaine personnalisé plus tard.
3. Secrets du Worker (ne jamais les mettre dans le dépôt) : `TURNSTILE_SECRET`, `RESEND_API_KEY`. Variables : `MAIL_FROM` (domaine validé dans Resend), `MAIL_TO`.
4. Turnstile : dans le widget, ajouter `siminkotech.pages.dev` (et plus tard le domaine) aux domaines autorisés.
5. `content.js` : `formEndpoint` est déjà réglé sur le Worker. Renseignez `turnstileSiteKey` (clé de site, publique). Tant qu'elle est vide, le formulaire ouvre WhatsApp au lieu d'appeler le Worker.
6. `node build.js` puis `node verifier.js`, puis commit.

Test du Worker depuis un terminal :
```
curl -i -X OPTIONS https://new-projeect.santeviatunis216.workers.dev -H "Origin: https://siminkotech.pages.dev" -H "Access-Control-Request-Method: POST"
```
Attendu : `204` et `Access-Control-Allow-Origin: https://siminkotech.pages.dev`.

## 3. Fichiers à supprimer à la racine du dépôt GitHub
Ils sont remplacés par `blog/` et `worker/` ou ne servent plus : `admin.html`, `apparaitre-sur-google.html`, `apparaitre-sur-google-tunis.html`, `application-de-gestion-commerce.html`, `photos-de-vos-produits.html`, `prix-site-web.html`, `prix-site-web-tunisie.html`, `site-vitrine-ou-boutique-en-ligne.html`, `vendre-sur-whatsapp.html` (les articles sont maintenant dans `blog/`), `contact-worker.js`, `test.mjs` et `wrangler.toml` (maintenant dans `worker/`), `hero.webp`, `equipe.png`.
**Important** : un `wrangler.toml` à la racine perturbe Cloudflare Pages ; il doit rester uniquement dans `worker/`.

## 4. Domaine personnalisé
1. Pages > Custom domains > Set up a domain.
2. Changez `SITE_URL` pour `https://votre-domaine`, ajoutez-le à `ALLOWED_ORIGIN` (Worker) et à Turnstile, puis relancez un déploiement.
3. Search Console : ajoutez la propriété, envoyez `https://votre-domaine/sitemap.xml`.
