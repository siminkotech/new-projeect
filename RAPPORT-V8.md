# Siminkotech : rapport d'analyse et de corrections (V8)

Date : 10 décembre 2026 · Base : `siminkotech-refonte.zip` (49 fichiers)

## 1. Résumé
Le site est fonctionnel (aucun lien cassé, scripts valides, 31 tests du Worker OK) mais présentait : une navbar au contraste cassé, une image absente créant un grand vide, des images sources très petites, des données structurées invalides, des fins de ligne Windows dans des fichiers de configuration, et des incohérences d'hébergement entre la configuration et les guides.
Tout ce qui pouvait être corrigé dans le code l'a été. Les points qui dépendent de vous (domaine, nouvelles images, Worker de contact) sont listés en section 6.

## 2. Fichiers JSON
| Fichier | Constat | Correction |
|---|---|---|
| `site.webmanifest` | Syntaxe valide, mais `theme_color` ancien (#0A2E73) et description « en Tunisie » contredisant le site (« Afrique de l'Ouest et international ») ; fins de ligne CRLF | Couleurs #0B1220, description alignée, `purpose` des icônes, LF |
| JSON-LD `ProfessionalService` (index) | Propriété `availableLanguage` invalide sur ce type | Déplacée dans un `contactPoint` ; ajout de `priceRange` |
| JSON-LD `FAQPage` | « Quels sont les prix ? » ne donnait aucun prix alors que le site en affiche ; « Commander sur WhatsApp » n'existe pas comme bouton | Réponses alignées (100 USD / 200 USD, boutons réels), FAQ visible et JSON-LD synchronisés |
| `package.json` | Sans nom ni scripts utiles | `name`, `verify`, `test`, `engines` (aucun `"type":"module"` : il casserait `build.js`) |
| `wrangler.jsonc` | Valide. Le nom `new-projeect` (faute) est celui du Worker déjà en ligne | Laissé tel quel volontairement : le renommer change l'adresse du site |
| `content.js` | Syntaxe valide ; la section « À propos » lisait la clé `services.sous` (clé mal nommée) | Clé `apropos.texte` créée |
| Tous les JSON-LD (index, 6 articles, pages légales) | Valides après correction | Contrôlés par parsing |

## 3. Navbar
- Au défilement, seule une ombre changeait ; la couleur ne changeait pas.
- Bug de contraste : au survol, le fond devenait presque blanc avec du texte blanc ; le lien actif avait du texte blanc sur fond cyan (≈ 2:1).
- Menu mobile et ancres : la barre sticky masquait les titres de section.
→ La barre est translucide en haut, devient **pleine (#0B1220) avec filet cyan et ombre** au défilement, et se compacte (72 → 62 px). Liens lisibles (survol discret, actif souligné en cyan). Menu mobile accroché sous la barre (`top:100%`). `scroll-padding-top` ajouté.

## 4. Images et espaces vides
- **`accompagnement-client.webp` est référencée mais n'a jamais été fournie** : bloc vide de 4:3 avec texte alternatif visible dans « Contact ». Bloc supprimé ; la colonne d'infos reste fixe pendant le défilement du formulaire.
- Réalisations : cartes passées en pleine largeur, images en 16:9 (hauteur 130 → ≈ 200 px), bandeau d'appel agrandi.
- Hero : colonne image plus large (≈ 620 px, taille native du fichier), padding du bas réduit (110 → 84 px).
- Espacements : sections 72 → 56 px, titres 40 → 28 px, « À propos » 44 px, conteneur 1120 → 1200 px.
- Visuels des réalisations, photo de contact et visuel de l'application : agrandis ×2 (rééchantillonnage Lanczos + netteté).
- **Limite honnête** : les sources font ≈ 227×107 px. L'agrandissement est plus propre qu'avant mais n'ajoute pas de détail. Pour un rendu vraiment net, fournissez des captures de 900 px de large minimum.
- Poids : `logo-header.png` 118 → 27 Ko, `logo.png` 216 → 55 Ko, `icon-512.png` 118 → 61 Ko (≈ −300 Ko sur l'accueil). Logo du pied de page 120 → 84 px de haut.
- CSS : 3 couches empilées (V5, V7 « photo d'équipe », « Refonte ») se contredisaient. Le bloc hero V7, mort, a été supprimé ; un bloc final V8 fait foi.

## 5. Référencement (SEO)
Corrigé :
- Titre 69 → 53 caractères ; description 190 → 157 (plus de coupure dans Google) ; og/twitter synchronisés.
- Accroche du hero enrichie en mots-clés (site web, boutique en ligne, application de gestion).
- Articles : `twitter:title/description/image` ajoutés ; pied de page avec liens légaux.
- `sitemap.xml` : `lastmod` = dernière date d'article (avant : « aujourd'hui » à chaque build, signal peu fiable).
- Libellés trompeurs : « Voir tous les tarifs » (menait au calculateur) → « Calculer mon devis » ; « Voir plus de projets » (menait au contact) → « Discuter de votre projet » ; « Maintenance de Gestion » → « Maintenance & Support ».
Reste à faire :
- Le site est sur `*.workers.dev` : ce sous-domaine est indexable mais faible pour la notoriété de marque. Un nom de domaine propre est le meilleur gain SEO.
- Le H1 est le slogan (« Votre vision. Notre technologie. ») sans mot-clé ; le mot-clé est dans le paragraphe juste dessous. À valider avec vous.
- Fiche Google Business Profile et adresse (absentes du JSON-LD) à créer une fois votre adresse décidée.
- Un seul article par thème ; viser 1 article/mois avec des requêtes locales.

## 6. Hébergement : incohérences corrigées et décisions à prendre
Corrigé :
- **`_headers` en CRLF** : chaque en-tête de sécurité pouvait se terminer par un `\r` (valeur invalide). Tous les fichiers sont passés en LF (`.node-version` et `.gitignore` aussi).
- **Risque d'écrasement du site** : la doc demandait de coller le Worker de contact dans « new-projeect », qui est le Worker du site. Le Worker de contact est désormais séparé (`siminkotech-contact`) avec commande de déploiement et guide réécrits.
- Les guides parlaient de Pages, GitHub Pages et d'un dossier `worker/` inexistant : `DEPLOIEMENT-CLOUDFLARE.md` décrit maintenant la configuration réelle (Workers + `dist/`).
- `build.js` : liste d'exclusion obsolète nettoyée ; en-têtes : `Cache-Control` des pages HTML ajouté.
- `verifier.js` comprend les adresses sans `.html` (20 faux positifs) et ignore `admin.html`.
À décider :
- Adresse unique : tout pointe vers `new-projeect.santeviatunis216.workers.dev`. Changer pour un domaine = variable `SITE_URL` + 3 réglages (guide).
- **Formulaire** : `formEndpoint` est vide (la clé Turnstile est renseignée mais inutilisée) : l'envoi passe par WhatsApp. Pour l'email, déployer le Worker de contact ; sans domaine validé, Resend n'écrit qu'à l'adresse de votre compte Resend.
- `admin.html` n'est pas publié (volontaire) : il sert en local à produire `content.js`.

## 7. Incohérences de contenu à arbitrer (non modifiées)
- Positionnement : téléphone +216 et JSON-LD « Worldwide » vs texte « Afrique de l'Ouest ».
- « Support 24/7 » (hero) vs « Réponse sur WhatsApp » ailleurs : promesse à confirmer.
- Clés de `content.js` sans effet sur le site (`services.titre`, `realisations.*`, `tarifs.*`, `application.*`) : les modifier dans `admin.html` ne change rien. À supprimer ou à brancher.
- Pages légales : modèles à faire relire par un juriste (adresse, statut, durée de conservation).

## 8. Vérifications réalisées
`node build.js` OK · `node verifier.js` : 11 pages, 232 liens, aucun problème · `node test.mjs` : 31 contrôles OK · JSON, JSON-LD et scripts inline analysés sans erreur · accolades CSS équilibrées (525/525) · plus aucun CRLF.
**Non testé** : le rendu visuel (aucun navigateur disponible ici). Contrôlez après publication : navbar au défilement (ordinateur et mobile), cartes de réalisations, hero, pied de page, puis securityheaders.com et le test d'aperçu WhatsApp/Facebook.
