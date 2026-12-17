'use strict';
// Secteurs d'activité en Guinée : source unique pour l'accueil (#guinee), la page guinee.html et le formulaire de devis.
// Après modification : node build.js
// Image d'un secteur : secteur-<id>.webp à la racine (800 × 500). Pour mettre une vraie photo, remplacez le fichier en gardant son nom,
// puis passez « photo » à true pour retirer la mention « Illustration » (et adaptez « alt »).
module.exports = [
  { id: 'commerce', t: 'Commerce et artisanat', court: 'Commerce', svc: 'Boutique en ligne', alt: 'Illustration d’une boutique en ligne avec des fiches produits',
    b: 'Montrer vos produits et recevoir des commandes sans que les demandes se perdent dans les messages.', s: ['Boutique en ligne avec photos et prix', 'Commandes reçues sur WhatsApp', 'Visuels et affiches pour vos promotions'] },
  { id: 'restauration', t: 'Restauration, hôtellerie et tourisme', court: 'Restauration et tourisme', svc: 'Site vitrine', alt: 'Illustration d’un site de restaurant avec carte et réservation',
    b: 'Faire connaître votre carte, vos chambres ou vos offres, et être contacté pour réserver.', s: ['Site avec carte, chambres ou offres en photos', 'Horaires, adresse et demande de réservation', 'Publications régulières sur les réseaux sociaux'] },
  { id: 'sante', t: 'Santé et cliniques', court: 'Santé', svc: 'Site vitrine', alt: 'Illustration d’un site de clinique avec horaires et prise de contact',
    b: 'Faire connaître votre cabinet, votre clinique ou votre pharmacie, ses spécialités et ses horaires.', s: ['Présentation claire des spécialités', 'Horaires et accès en un coup d’œil', 'Appel ou message WhatsApp direct'] },
  { id: 'formation', t: 'Enseignement et formation', court: 'Formation', svc: 'Site vitrine', alt: 'Illustration d’un site d’établissement présentant ses formations',
    b: 'Présenter vos filières, vos programmes et vos tarifs, et recevoir les demandes d’inscription.', s: ['Pages par filière ou formation', 'Demandes d’inscription par formulaire ou WhatsApp', 'Campagnes avant la rentrée'] },
  { id: 'btp', t: 'BTP et immobilier', court: 'BTP et immobilier', svc: 'Site vitrine', alt: 'Illustration d’un site présentant des chantiers et des biens immobiliers',
    b: 'Montrer vos chantiers ou vos biens, inspirer confiance et recevoir des demandes de devis.', s: ['Galerie de réalisations ou de biens', 'Demande de devis ou de visite', 'Identité visuelle : logo, cartes, bâches'] },
  { id: 'transport', t: 'Transport et logistique', court: 'Transport', svc: 'Application de gestion sur mesure', alt: 'Illustration d’un tableau de suivi de livraisons avec une carte',
    b: 'Présenter vos services et vos zones desservies, et suivre vos opérations au quotidien.', s: ['Site présentant trajets et zones desservies', 'Application de gestion sur mesure', 'Tableaux de bord et suivi du personnel'] },
  { id: 'agriculture', t: 'Agriculture', court: 'Agriculture', svc: 'Boutique en ligne', alt: 'Illustration d’un catalogue en ligne de produits agricoles',
    b: 'Faire connaître vos produits aux acheteurs et recevoir des commandes.', s: ['Catalogue en ligne de vos produits', 'Commandes et demandes sur WhatsApp', 'Réseaux sociaux alimentés avec vos photos'] },
  { id: 'services', t: 'Services professionnels, beauté et événementiel', court: 'Services, beauté, événementiel', svc: 'Site vitrine', alt: 'Illustration d’un site de services avec un agenda de rendez-vous',
    b: 'Montrer votre travail, annoncer vos tarifs et recevoir des demandes de rendez-vous.', s: ['Vitrine de vos réalisations et tarifs', 'Demandes de rendez-vous ou de réservation', 'Affiches, flyers et cartes de visite'] },
  { id: 'ong', t: 'ONG et associations', court: 'ONG et associations', svc: 'Site vitrine', alt: 'Illustration d’un site d’association présentant ses actions',
    b: 'Présenter vos actions, gagner la confiance du public et des partenaires, être contacté facilement.', s: ['Site : missions, actions et contacts', 'Visuels pour vos campagnes', 'Présence régulière sur les réseaux sociaux'] },
  { id: 'autre', t: 'Autres activités', court: 'Autre activité', svc: 'Je ne sais pas encore', alt: 'Illustration d’une page web en cours de composition',
    b: 'Votre métier n’est pas dans la liste ? Chaque activité a besoin d’être trouvée et contactée.', s: ['Un échange pour comprendre votre besoin', 'La combinaison de services adaptée', 'Un devis gratuit'] }
];
// Choix proposés dans « Service recherché »
module.exports.SERVICES = ['Site vitrine', 'Boutique en ligne', 'Gestion des réseaux sociaux', 'Publicité Facebook et Instagram', 'Création graphique', 'Application de gestion sur mesure', 'Maintenance', 'Je ne sais pas encore'];
