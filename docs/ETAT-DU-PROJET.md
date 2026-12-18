# SIMINKOTECH LAB — État du projet au 18/12/2026

## Fait (branche `lab-essai`)
- **Palier 1** : socle, accueil `/lab/`, 6 fiches, page crédits, FR/EN, 249 pays, 8 devises (taux fictifs), formulaire WhatsApp, mention d'essai partout.
- **Palier 2, partie 1** : **gestion scolaire** complète en démonstration (3 classes fictives, notes modifiables, moyennes pondérées, classement, mentions, absences, paramètres d'exemple, bulletin PDF, export CSV, sauvegarde locale), socle PDF (pdf-lib 1.17.1) et CSV.
- **Tests** : 31 unitaires (`npm run test:lab`), 180 contrôles navigateur (`npm run test:e2e`), vérificateur de liens étendu. Site existant inchangé (seuls `_headers` et `sitemap.xml` reçoivent des ajouts).

## Mise à jour (zip « site complet »)
- Bouton d'en-tête « Demander un devis » remplacé par **SIMINKO LAB** (lien /lab/) dans `index.html` uniquement ; les autres boutons WhatsApp du site sont inchangés.
- **Finance scolaire** terminée et testée : 43 tests unitaires, 180 contrôles navigateur sur le Lab + 54 sur la finance (paiement, reçu PDF, facture PDF, impayés, remises/bourses, dépenses, rapports, CSV, profils comptable/direction/parent, FR/EN, mobile, stockage bloqué).
- `lab/tools/build-standalone.js` : construit seulement le Lab (utile pour les tests).
- Prochain : examens et concours.

## À faire, dans l'ordre
1. **Palier 2, suite** : finance scolaire (factures, échéanciers, paiements fictifs, impayés, reçus PDF) et examens/concours (inscriptions, convocations PDF, notes, classement). Réutiliser `lab/src/core/{pdf,files,demo}.js` et le modèle de `lab/src/modules/scolaire/`.
2. **Palier 3** : gestion universitaire.
3. **Palier 4** : réservation aérienne et hôtelière (aéroports OurAirports à filtrer, hôtels fictifs d'abord ; aucun nom réel sans source datée).
4. **Palier 5** : pages légales (confidentialité, cookies, mentions) à mettre à jour puis à faire relire, tests finaux, lien « Lab » dans le menu, décision `noindex` ou non.

## Avant toute mise en ligne
- Comparer l'empreinte de `lab/vendor/pdf-lib.min.js` avec le paquet officiel (voir `docs/SOURCES.md`).
- Coller le texte intégral de l'Unicode License v3 dans `lab/THIRD-PARTY-NOTICES.md`.
- Ne pas renommer le Worker (`new-projeect` dans `wrangler.jsonc`).
- Tester sur de vrais téléphones (Android, iPhone) et sur Safari et Firefox : seuls Chromium et un mobile émulé ont été testés.

## Choix par défaut à confirmer
CSV seul (pas d'Excel natif) ; devise par défaut GNF ; message WhatsApp « j'ai consulté la présentation » tant qu'une démonstration n'existe pas ; PDF en français et anglais seulement ; taux de change fictifs choisis par moi.

## Reprendre le travail
`git apply lab-palier2a.patch` dans ton dépôt (sur une branche), puis `node build.js`, `node verifier.js`, `npm run test:lab`. Prévisualiser : `npx wrangler dev` (non testé par moi).
