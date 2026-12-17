/* =====================================================================
   Siminkotech : TOUS les prix du site, dans ce seul fichier.
   Pour changer un tarif : modifiez le nombre ci-dessous, puis lancez « node build.js ».
   Chaque montant est saisi dans les 3 devises (GNF, FCFA, USD) : aucun taux de change
   n'est appliqué par le site, il affiche exactement ce qui est écrit ici.
   "mensuel": true  => le prix est affiché « / mois ».
   Les clés (vitrine, boutique…) sont reliées aux services de content.js > tarifs > "cle".
   ===================================================================== */
window.PRIX = {
  "defaut": "GNF",
  "devises": ["GNF", "FCFA", "USD"],
  "note": "Prix de départ indicatifs, confirmés au devis.",
  "services": {
    "vitrine":     { "GNF": 890000,  "FCFA": 61000,  "USD": 100 },
    "boutique":    { "GNF": 1780000, "FCFA": 122000, "USD": 200 },
    "reseaux":     { "GNF": 712000,  "FCFA": 49000,  "USD": 80,  "mensuel": true },
    "publicite":   { "GNF": 445000,  "FCFA": 31000,  "USD": 50,  "mensuel": true },
    "graphique":   { "GNF": 223000,  "FCFA": 15000,  "USD": 25 },
    "maintenance": { "GNF": 134000,  "FCFA": 9000,   "USD": 15,  "mensuel": true }
  },
  /* Options du calculateur de devis. Les montants en USD sont ceux qui étaient déjà sur le site ;
     les montants GNF et FCFA ont été calculés avec les mêmes équivalences que vos tarifs
     (1 USD = 8 900 GNF = 610 FCFA, arrondi au millier). À VALIDER OU CORRIGER par vos soins. */
  "options": {
    "domaine":  { "GNF": 178000, "FCFA": 12000, "USD": 20 },
    "page":     { "GNF": 107000, "FCFA": 7000,  "USD": 12 },
    "produits": { "GNF": 134000, "FCFA": 9000,  "USD": 15 }
  }
};
