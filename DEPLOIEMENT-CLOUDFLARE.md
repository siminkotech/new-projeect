# Déploiement : Cloudflare Workers (site) + Worker de contact séparé

Le dépôt est configuré pour **un Worker « new-projeect » qui sert le dossier `dist/`** (voir `wrangler.jsonc`).
Adresse actuelle : `https://new-projeect.santeviatunis216.workers.dev/`.

## 1. Le site (Worker « new-projeect »)
- **`dist/` est versionné dans le dépôt** : Wrangler exige que ce dossier existe avant tout build (erreur « assets.directory … dist does not exist » sinon). Après chaque modification : `node build.js`, puis commit/push du dossier `dist/` avec le reste.
- Facultatif : Settings > Build > **Build command** `node build.js` (Deploy command `npx wrangler deploy`) pour régénérer `dist/` à chaque déploiement.
- Variable facultative `SITE_URL` (ex. `https://votre-domaine.com`). Sans elle, `build.js` utilise l'adresse workers.dev ci-dessus.
- En local : `npm run build` puis `npm run verify` (doit afficher « Aucun lien cassé »).
- `_headers` (sécurité, cache) est copié dans `dist/` et appliqué par Cloudflare.
- Les fichiers du dépôt doivent rester en fins de ligne LF (`_headers` en CRLF peut produire des en-têtes invalides).

## 2. Le Worker de contact (SÉPARÉ du site)
**Ne jamais coller `contact-worker.js` dans le Worker `new-projeect` : cela remplacerait le site.**
1. `npx wrangler deploy -c contact-worker.wrangler.toml` : crée le Worker `siminkotech-contact`.
2. Ajoutez les secrets : `npx wrangler secret put TURNSTILE_SECRET -c contact-worker.wrangler.toml` et `RESEND_API_KEY`.
3. Copiez son adresse (`https://siminkotech-contact.<compte>.workers.dev/`) dans `content.js > formEndpoint` (ou variable `FORM_ENDPOINT` au build).
4. Variables du Worker : `ALLOWED_ORIGIN` = adresse du site (sans slash final), `MAIL_TO`, `MAIL_FROM`.
5. Contrôle : ouvrir l'adresse du Worker (« API Siminkotech opérationnelle »), `/health` indique si les clés sont présentes.
6. Tant que `formEndpoint` est vide, le formulaire ouvre WhatsApp : rien ne se casse.
7. Sans domaine validé dans Resend, l'email n'est envoyé qu'à l'adresse du compte Resend (`MAIL_TO`).

## 3. Tests
`npm test` (31 contrôles du Worker) · `npm run verify` (liens, ancres, images, sitemap).

## 4. Domaine personnalisé (recommandé pour le référencement)
Workers & Pages > `new-projeect` > Settings > Domains & Routes > ajoutez le domaine, puis changez uniquement : `SITE_URL`, `ALLOWED_ORIGIN` du Worker de contact, les hôtes Turnstile, `MAIL_FROM` (+ domaine validé dans Resend). Relancez le build, puis envoyez `/sitemap.xml` dans Search Console.
