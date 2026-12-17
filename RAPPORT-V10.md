# Siminkotech : rapport V10 (17 décembre 2026)

## À lire avant de publier
1. **Les formulaires n'envoient pas encore d'e-mail.** `formEndpoint` est vide dans `content.js` (c'était déjà le cas). Les demandes s'ouvrent dans WhatsApp, et le visiteur doit appuyer sur « Envoyer ». Le site n'affiche « envoyé » que lorsque le Worker le confirme.
2. **Aucune transmission réelle n'a été vérifiée** (ni e-mail, ni WhatsApp). Faites un essai après publication.
3. **Aucune nouvelle photo n'a été ajoutée.** Les illustrations des 10 secteurs et de la création graphique ont été dessinées pour le site. Elles ne sont pas des photos réalistes.
4. **Dossiers :** tous les fichiers sont au même niveau. Seul `dist/` est un sous-dossier, car le build et Cloudflare (`wrangler.jsonc`) en ont besoin. Le ZIP `siminkotech-site-en-ligne.zip` contient uniquement le site publié, sans sous-dossier.

## Améliorations
- **Menu** : les 10 rubriques pointent vers l'accueil, avec rubrique active, compensation du menu fixe et menu mobile jusqu'à 1180 px.
- **Guinée** : présentation commerciale et 10 secteurs (image, besoin, solutions, bouton « Demander un devis »).
- **Devis par secteur** : un seul formulaire réutilisé, secteur prérempli, validation champ par champ. Il passe par le même Worker, le même anti-spam et Turnstile. Le Worker n'a pas changé : secteur et ville sont placés dans le message, il n'y a donc rien à redéployer côté Worker.
- **Envoi** : un succès exige désormais la réponse `ok: true` du Worker (avant, une réponse 200 quelconque suffisait).
- **Savoir-faire** : nouvelle section avec vos images, signalées comme images d'illustration.
- **Réalisations** : grandes fiches et 5 filtres. Siminko-Tech est ajoutée dans « Applications », marquée « En construction ».
- **Témoignages** : section honnête et programme de lancement. Les vrais avis de `content.js` s'affichent automatiquement.
- **Blog** : 6 articles avec image, catégorie, date et résumé ; image reprise en tête de chaque article.
- **SEO** : ancres sur l'accueil ; `guinee.html` raccourcie pour limiter les doublons et reliée aux formulaires. URL canoniques, sitemap et redirections conservés.
- **Divers** : `admin.html` gère les témoignages et les nouveaux champs ; la page de confidentialité mentionne la ville et le secteur ; `verifier.js` accepte les liens avec `?secteur=`.

Numéros, adresse, e-mail et prix : inchangés.

## Tests réussis
- `npm test` : 38 contrôles du Worker.
- `npm run build` puis `npm run verify` : 13 pages, aucun lien cassé, aucune ancre manquante, aucune image sans texte alternatif.
- Test dans le navigateur Chromium, 337 contrôles : les 10 formulaires, validation, panne d'envoi, mode WhatsApp, ancres et menu à 320, 390, 768, 1024, 1280, 1366 et 1920 px, chargement des images, filtres, pages générées, aucune erreur de console. Turnstile et l'envoi d'e-mail (Resend) étaient **simulés**.

## Ce qui reste
- Non testé sur un vrai iPhone, un vrai Android, Safari ou Firefox. La police Google ne se chargeait pas pendant les tests : vérifiez la mise en page en ligne.
- Images demandées mais absentes : graphiste à l'écran, vidéaste en tournage (la vidéo ne figure pas dans vos services). Pour remplacer une illustration : écrasez `secteur-<nom>.webp` (800 × 500), mettez `photo: true` dans `secteurs.js`, adaptez `alt`, puis relancez le build. Vérifiez vos droits sur chaque photo.
- Filtres « Design graphique » et « Communication digitale » : vides, faute de projet fourni.
- Aucun lien vers les projets : aucune adresse n'est renseignée. Ajoutez `"lien"` dans `content.js > galerie`.
- Les textes « Besoin / Solution » et les solutions par secteur sont à relire.
- `prix-config.js` signale que les prix des options en GNF et FCFA sont à valider (remarque déjà présente).
- Après une modification de `content.js`, relancez `node build.js` (Cloudflare le fait au déploiement via `wrangler.jsonc`).

## Variables Cloudflare (pour recevoir les demandes par e-mail)
Procédure complète : `DEPLOIEMENT-CLOUDFLARE.md`, section 2.

| Où | Nom | Valeur |
|---|---|---|
| Worker `siminkotech-contact`, secret | `RESEND_API_KEY` | clé Resend |
| Worker `siminkotech-contact`, secret | `TURNSTILE_SECRET` | clé secrète Turnstile |
| `contact-worker.wrangler.toml` | `ALLOWED_ORIGIN` | adresses du site (déjà renseigné) |
| `contact-worker.wrangler.toml` | `MAIL_TO`, `MAIL_FROM` | destinataire et expéditeur (déjà renseignés, à vérifier) |
| Build du site | `FORM_ENDPOINT` | adresse `https://…workers.dev` du Worker |
| Build du site (facultatif) | `TURNSTILE_SITE_KEY` | déjà présente dans `content.js` |
| Build du site (obligatoire sur Cloudflare Pages) | `SITE_URL` | `https://siminkotech.com` |

Avec `FORM_ENDPOINT`, seul `dist/` reçoit l'adresse. Si vous publiez le `dist/` livré sans relancer le build, renseignez `formEndpoint` dans `content.js` puis lancez `node build.js`.
