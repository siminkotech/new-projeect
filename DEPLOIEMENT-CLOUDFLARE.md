# Déploiement sans domaine : GitHub Pages / Cloudflare Pages + Worker (workers.dev)

## 1. Où régler quoi (aucun changement de code, jamais)
| Où | Variable | Valeur maintenant | Avec un domaine plus tard |
|---|---|---|---|
| Pages > Settings > Variables | `SITE_URL` | `https://siminkotech.pages.dev` | `https://votre-domaine` |
| Pages > Settings > Variables | `NODE_VERSION` | `20` | idem |
| Pages > Settings > Variables (facultatif) | `FORM_ENDPOINT` | (vide : `content.js` fait foi) | URL du Worker si elle change |
| Pages > Settings > Variables (facultatif) | `TURNSTILE_SITE_KEY` | (vide : `content.js` fait foi) | idem |
| Worker > Settings > Variables | `ALLOWED_ORIGIN` | `https://siminkotech.pages.dev,https://siminkotech.github.io` | ajouter `https://votre-domaine` |
| Worker > Settings > Variables | `MAIL_TO` | l'email de votre compte Resend | n'importe quelle adresse |
| Worker > Settings > Variables | `MAIL_FROM` | (vide : `onboarding@resend.dev`) | `Siminkotech <contact@votre-domaine>` (domaine validé dans Resend) |
| Worker > Settings > Secrets | `TURNSTILE_SECRET` | secret du widget Turnstile | idem |
| Worker > Settings > Secrets | `RESEND_API_KEY` | clé API Resend | idem |
| Turnstile > widget > Hostnames | | `siminkotech.pages.dev`, `siminkotech.github.io` | ajouter votre domaine |

Si le nom de votre projet Pages n'est pas `siminkotech`, remplacez-le partout (SITE_URL, ALLOWED_ORIGIN, Turnstile).

## 2. Cloudflare Pages
Create > Pages > Connect to Git > dépôt `siminkotech/new-projeect`, branche `main`.
Framework preset `None` · Build command `node build.js` · Build output directory `dist` · Root directory vide.
`SITE_URL` est obligatoire sur Cloudflare (le build s'arrête sans elle).

## 3. GitHub Pages (continue de fonctionner tel quel)
Sans `SITE_URL`, `node build.js` génère pour `https://siminkotech.github.io/new-projeect/`. Publiez le contenu du dossier (ou `dist/`) sur GitHub Pages ; le formulaire, le Worker et Turnstile fonctionnent depuis les deux adresses.

## 4. Worker (workers.dev)
1. Workers & Pages > `new-projeect` > Edit code : collez `worker/contact-worker.js`, Deploy (ou `cd worker && npx wrangler deploy`).
2. Ajoutez les variables et secrets du tableau ci-dessus.
3. Contrôle : ouvrez l'adresse du Worker dans le navigateur : « API Siminkotech opérationnelle ». `/health` indique en JSON si les clés Turnstile et Resend sont présentes (sans les montrer).
4. Sans domaine, Resend envoie uniquement vers l'adresse email de **votre compte Resend** (expéditeur de test `onboarding@resend.dev`) : mettez cette adresse dans `MAIL_TO`.
5. Tant qu'une clé manque, le Worker répond 503 « Service non configuré » et le site ouvre WhatsApp à la place : rien ne se casse. Ajoutez la clé, c'est actif immédiatement.

## 5. Tests
`node worker/test.mjs` (31 contrôles), `node verifier.js` (liens, ancres, images, sitemap).

## 6. Fichiers à supprimer à la racine du dépôt GitHub
`admin.html`, les articles de blog placés à la racine (`apparaitre-sur-google*.html`, `application-de-gestion-commerce.html`, `photos-de-vos-produits.html`, `prix-site-web*.html`, `site-vitrine-ou-boutique-en-ligne.html`, `vendre-sur-whatsapp.html`), `contact-worker.js`, `test.mjs`, `wrangler.toml` (ils sont maintenant dans `blog/` et `worker/`), `hero.webp`, `equipe.png`. Un `wrangler.toml` à la racine perturbe Cloudflare Pages.

## 7. Domaine personnalisé (plus tard)
Pages > Custom domains > ajoutez le domaine, puis changez uniquement : `SITE_URL`, `ALLOWED_ORIGIN`, les hôtes Turnstile et, pour l'email, `MAIL_FROM` + domaine validé dans Resend. Search Console : envoyez `/sitemap.xml`.
