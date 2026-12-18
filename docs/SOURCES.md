# SIMINKOTECH LAB — Journal des sources (état au 18/12/2026)

Règle : une source est notée « confirmée » seulement si elle a été lue pendant la session de travail. Tout le reste est marqué **NON VÉRIFIÉ** et n'est pas publié.

## Sources lues

| Source | Adresse | Date de lecture | Ce qui a été lu | Usage dans le Lab |
|---|---|---|---|---|
| Amadeus Self-Service (arrêt) | https://www.phocuswire.com/amadeus-shut-down-self-service-apis-portal-developers ; https://travel-code.com/news/amadeus-self-service-api-alternatives | 18/12/2026 | Portail Self-Service arrêté le 17/07/2026. Page officielle non ouverte (outil limité). | Aucun : vols simulés en interne. |
| Duffel — mode test | https://duffel.com/docs/api/overview/test-mode | 18/12/2026 | Bac à sable sans horaires ni prix réalistes. | Aucun. |
| Hotelbeds — documentation | https://developer.hotelbeds.com/documentation | 18/12/2026 | Évaluation limitée à 50 requêtes/jour ; accord commercial pour l'accès réel (page Activities). | Aucun : catalogue hôtelier interne. |
| Gibbon | https://github.com/GibbonEdu/core | 18/12/2026 | GPL-3.0, PHP. | Référence d'étude uniquement, aucun code copié. |
| RosarioSIS | https://github.com/francoisjacquet/rosariosis ; https://rosariosis.org | 18/12/2026 | GPL v2 ; modules Premium payants. | Idem. |
| OpenEduCat | https://openeducat.org ; https://github.com/openeducat/openeducat_erp | 18/12/2026 | Community LGPL v3 ; fonctions Enterprise payantes. | Idem. |
| OurAirports | https://ourairports.com/data | 18/12/2026 | Domaine public, sans garantie d'exactitude. | **Palier 4** (aéroports). Champ de service commercial à vérifier sur le vrai fichier. |
| jsPDF (écartée) | https://github.com/parallax/jsPDF/releases | 18/12/2026 | MIT ; version 4.2.1 corrige deux failles d'injection ; polices standard limitées à l'ASCII. | Écartée au palier 2 : elle n'était pas disponible hors ligne ici, et pdf-lib suffit (voir ci-dessous). |
| ISO 3166-1 | https://www.iso.org/iso-3166-country-codes.html | 18/12/2026 | 249 codes officiels ; utilisation gratuite des codes autorisée. | Liste des pays. |
| Unicode CLDR | https://unicode.org/license.html | 18/12/2026 | Unicode License v3 : l'avis de copyright et de permission doit accompagner les copies des données ou la documentation. | Noms de pays et devises (FR/EN). Avis dans `lab/THIRD-PARTY-NOTICES.md` et page `/lab/credits/`. |

## Bibliothèque embarquée (palier 2)

| Bibliothèque | Version | Licence | Poids | Empreinte SHA-256 | Usage |
|---|---|---|---|---|---|
| pdf-lib (`lab/vendor/pdf-lib.min.js`) | 1.17.1 | MIT, © 2019 Andrew Dillon (fichier `lab/vendor/pdf-lib.LICENSE.md`, lu) | 525 099 octets (206 939 gzip) | `0f9a5cad07941f0826586c94e089d89b918c46e5c17cf2d5a3c6f666e3bc694f` | Bulletins et autres PDF de démonstration, chargée **uniquement au premier export**. |

Points d'attention, à lire :
- **Provenance non vérifiée** : le fichier vient d'une installation locale de l'environnement de travail, sans accès au registre npm. Avant publication, comparer l'empreinte avec celle du paquet `pdf-lib@1.17.1` officiel (`npm pack pdf-lib@1.17.1`, puis `sha256sum` de `dist/pdf-lib.min.js`).
- **Pas de nouvelle version depuis 2021 à ma connaissance** : la bibliothèque n'est vraisemblablement plus maintenue (**NON VÉRIFIÉ**, je n'ai pas pu consulter son dépôt). Le prompt demande « la dernière version stable officielle » : 1.17.1 est la dernière que je connais, à confirmer.
- Aucun `eval`, aucun `new Function` dans le fichier (vérifié par recherche) ; le chargement réel sous la politique de sécurité du site est testé (aucune violation).
- Polices : seules les polices standard du PDF (Helvetica) sont utilisées, sans police intégrée ni licence à vérifier. Elles ne couvrent que le jeu de caractères WinAnsi (français, anglais) : les autres caractères sont remplacés par « ? » ou une forme ASCII. **Le PDF en arabe reste exclu.**

## Données générées (palier 1)

Générées par `lab/tools/gen-data.mjs` le 18/12/2026, versionnées dans `lab/data/` (le build ne dépend pas de la machine qui l'exécute).

| Jeu de données | Origine | Version / licence | Contrôle |
|---|---|---|---|
| `countries.json` (249 pays) | Codes : tzdata `iso3166.tab` ; recoupés avec `iso-codes` `iso_3166-1.json` | tzdata 2026f (domaine public) ; iso-codes 4.16.0 (LGPL-2.1+) | Le script s'arrête si les deux listes diffèrent ou ne comptent pas 249 entrées. |
| Noms FR/EN des pays | Unicode CLDR 48.0 via ICU 78.3 de Node 22 | Unicode License v3 | Le script s'arrête si un nom manque. |
| Fuseaux horaires par pays | tzdata `zone.tab` | domaine public | Présents dans les données ; pas encore affichés. |
| `currencies.json` (8 devises) | Codes numériques : iso-codes `iso_4217.json` ; noms et décimales : CLDR | idem | GNF, XOF, XAF : 0 décimale ; NGN, GHS, MAD, USD, EUR : 2. XOF et XAF distincts. |
| `config/fx-demo.json` | **Taux fictifs de démonstration**, configurables | Aucune | Mention « fictifs » affichée à côté de toute équivalence. |
| Élèves fictifs (palier 2) | Prénoms et noms courants combinés au hasard par un générateur reproductible (`lab/src/core/demo.js`) | Aucune donnée réelle ; ressemblance fortuite possible | Un test vérifie la reproductibilité et l'unicité des noms et matricules (préfixe `DEMO-`). |
| Barème scolaire (palier 2) | Barème sur 20, seuils 16/14/12/10, moyenne de passage 10 : **valeurs d'exemple**, modifiables dans la démonstration | Marquées « EXEMPLE, À VALIDER PAR UN PROFESSIONNEL LOCAL » à l'écran et sur le PDF | — |
| Noms d'usage (recherche) | Liste courte dans `countries.js` (ex. « Ivory Coast », « RDC ») | — | Sert uniquement à retrouver un pays ; un test vérifie que chaque alias pointe vers un code existant. |

## NON VÉRIFIÉ (rien n'est publié)

- Indicatifs téléphoniques par pays (aucun jeu de données lu). Le champ téléphone du formulaire est libre.
- Drapeaux (le Lab affiche les codes pays, pas de drapeaux).
- Noms d'hôtels réels : le Lab démarre avec des établissements clairement fictifs ; un nom réel n'est ajouté qu'après vérification publique, avec source et date, **un par un**.
- Toute compagnie aérienne, tout aéroport (palier 4).
