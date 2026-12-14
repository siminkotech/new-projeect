# Déploiement : Cloudflare Workers (site) + Worker de contact séparé

Le dépôt est configuré pour **un Worker « new-projeect » qui sert le dossier `dist/`** (voir `wrangler.jsonc`).
Adresse actuelle : `https://siminkotech.com/` (l’ancienne adresse `https://new-projeect.santeviatunis216.workers.dev/` fonctionne toujours).

## 1. Le site (Worker « new-projeect »)
- **`dist/` est versionné dans le dépôt** : Wrangler exige que ce dossier existe avant tout build (erreur « assets.directory … dist does not exist » sinon). Après chaque modification : `node build.js`, puis commit/push du dossier `dist/` avec le reste.
- Facultatif : Settings > Build > **Build command** `node build.js` (Deploy command `npx wrangler deploy`) pour régénérer `dist/` à chaque déploiement.
- Variable facultative `SITE_URL` (ex. `https://votre-domaine.com`). Sans elle, `build.js` utilise `https://siminkotech.com/`.
- En local : `npm run build` puis `npm run verify` (doit afficher « Aucun lien cassé »).
- `_headers` (sécurité, cache) est copié dans `dist/` et appliqué par Cloudflare.
- Les fichiers du dépôt doivent rester en fins de ligne LF (`_headers` en CRLF peut produire des en-têtes invalides).

## 2. Recevoir les demandes du formulaire par e-mail (Worker de contact SÉPARÉ du site)
**Ne jamais coller `contact-worker.js` dans le Worker `new-projeect` : cela remplacerait le site.** Aucun nom de domaine n'est nécessaire.

**A. Compte Resend (envoi des e-mails)**
1. Créez un compte gratuit sur resend.com avec l'adresse e-mail où vous voulez recevoir les demandes.
2. Menu « API Keys » > « Create API Key » (permission « Sending access ») : copiez la clé `re_…` (elle ne s'affiche qu'une fois).
3. Sans domaine validé, Resend n'envoie qu'à l'adresse de CE compte : c'est elle qui sera `MAIL_TO`. L'expéditeur de test est `onboarding@resend.dev` (déjà réglé dans `MAIL_FROM`).

**B. Compte Turnstile (anti-robot, gratuit)**
1. Tableau de bord Cloudflare > « Turnstile » > « Add widget ».
2. Nom : Siminkotech. Hostnames : `new-projeect.santeviatunis216.workers.dev` (et plus tard votre domaine). Mode : « Managed ».
3. Copiez la « Site key » (publique : elle va dans `content.js > turnstileSiteKey`) et la « Secret key » (privée : jamais dans le dépôt).

**C. Déployer le Worker**
1. Dans `contact-worker.wrangler.toml`, vérifiez `ALLOWED_ORIGIN` (adresse EXACTE du site, sans slash final, jamais `*`) et mettez dans `MAIL_TO` l'adresse de votre compte Resend.
2. `npx wrangler login` puis `npx wrangler deploy -c contact-worker.wrangler.toml` : crée le Worker `siminkotech-contact` et affiche son adresse `https://siminkotech-contact.<compte>.workers.dev`.
3. Secrets : `npx wrangler secret put RESEND_API_KEY -c contact-worker.wrangler.toml` (collez la clé Resend), puis `npx wrangler secret put TURNSTILE_SECRET -c contact-worker.wrangler.toml` (collez la Secret key).
4. Contrôle : ouvrez `https://siminkotech-contact.<compte>.workers.dev/health` : vous devez lire `"turnstile":true` et `"email":true`.

**D. Brancher le site**
1. Dans `content.js`, renseignez `"formEndpoint": "https://siminkotech-contact.<compte>.workers.dev"` (sans slash final) et `"turnstileSiteKey"` (la Site key).
2. `node build.js` : la règle de sécurité `connect-src` de `dist/` n'autorise alors QUE le site et cette adresse exacte.
3. Publiez, puis testez avec une vraie demande : le bouton passe à « Envoi en cours… », puis « Merci, votre message est envoyé », et l'e-mail arrive (vérifiez aussi les indésirables).
4. Plan de secours intégré : si le Worker est en panne ou injoignable, un bouton « Ouvrir WhatsApp avec mon message » apparaît : le client ne perd jamais sa demande.
5. Tant que `formEndpoint` est vide, le formulaire ouvre directement WhatsApp : rien ne se casse.

## 3. Tests
`npm test` (38 contrôles du Worker : origine refusée, anti-robot refusé, champs invalides, panne d'envoi, échappement HTML, limite de fréquence) · `npm run verify` (liens, ancres, images, sitemap).

## 4. Domaine personnalisé (recommandé pour le référencement)
Workers & Pages > `new-projeect` > Settings > Domains & Routes > ajoutez le domaine, puis changez uniquement : `SITE_URL`, `ALLOWED_ORIGIN` du Worker de contact, les hôtes Turnstile, `MAIL_FROM` (+ domaine validé dans Resend). Relancez le build, puis envoyez `/sitemap.xml` dans Search Console.
