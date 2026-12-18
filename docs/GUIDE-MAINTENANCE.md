# SIMINKOTECH LAB — Guide de maintenance (palier 2 en cours)

## Commandes
| Commande | Effet |
|---|---|
| `node build.js` | Construit le site et `dist/lab/` (pages, scripts à empreinte, données, en-têtes de cache, sitemap). |
| `node verifier.js` | Vérifie les liens du site **et** du Lab (liens, ancres, titres, descriptions, clés de traduction, absence de code en ligne). |
| `npm run test:lab` | 31 tests unitaires (messages WhatsApp, Luhn, traductions, pays, devises, stockage, build, moyennes et classements, CSV, PDF). Le test du contenu PDF nécessite `pdftotext` (ignoré s'il est absent). |
| `npm run test:e2e` | 180 contrôles dans Chromium (ordinateur, mobile, stockage bloqué, réseau lent, sans JavaScript, accessibilité). Nécessite Playwright et Chromium ; variables `PW_NODE_MODULES` et `CHROME_PATH`. |
| `npm run lab:data` | Régénère `lab/data/*.json` (machine Linux avec tzdata et iso-codes). À faire rarement. |

## Ajouter ou modifier une démonstration
Une démonstration = un dossier `lab/src/modules/<id>/` (`logic.js` : calculs sans DOM, testables ; `index.js` : interface, qui exporte `mount(racine, contexte)`) + des textes `lab/i18n/modules/<id>.fr.json` et `.en.json` (clés préfixées, jamais en conflit avec le dictionnaire commun). Passer `demoAvailable` à `true` dans `lab/config/modules.json` : la fiche charge alors la démonstration, la carte affiche « Essayer » et le message WhatsApp devient « j'ai essayé la version d'essai ».

## Où modifier quoi
- **Textes** : `lab/i18n/fr.json` et `en.json` (mêmes clés dans les deux ; le vérificateur et les tests l'exigent).
- **Numéros WhatsApp et appel** : `content.js` (`numero`, `appel`) — jamais dans le code du Lab.
- **Liste des logiciels, activation d'une démonstration** : `lab/config/modules.json` (`demoAvailable: true` active le bouton « Essayer » et le message « j'ai essayé la version d'essai »).
- **Taux de change fictifs** : `lab/config/fx-demo.json`.
- **Apparence** : `lab/src/lab.css` (jetons repris de `style.css`).

## Publication
Le build Cloudflare exécute `node build.js` (voir `wrangler.jsonc`). Les fichiers du Lab portent une empreinte dans leur nom : ils sont mis en cache un an et ne peuvent pas devenir périmés. Aucun lien vers le Lab n'existe dans les pages actuelles du site : le Lab est accessible à `/lab/` mais non annoncé tant que le lien de menu n'est pas ajouté (décision à prendre après validation).

## Ne pas toucher
`"name": "new-projeect"` dans `wrangler.jsonc` : renommer un Worker en crée un nouveau et casse le lien avec le domaine.
