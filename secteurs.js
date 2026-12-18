'use strict';
// Secteurs d'activité en Guinée : source unique pour l'accueil (#guinee), la page guinee.html et le formulaire de devis.
// Après modification : node build.js
// Image d'un secteur : secteur-<id>.webp à la racine (800 × 500). Pour mettre une vraie photo, remplacez le fichier en gardant son nom,
// puis passez « photo » à true pour retirer la mention « Illustration » (et adaptez « alt »).
module.exports = [
  { id: 'commerce', t: 'Commerce et artisanat', court: 'Commerce', photo: true, svc: 'Boutique en ligne', alt: 'Boutique en ligne consultée sur un téléphone',
    b: 'Montrer vos produits et recevoir des commandes sans que les demandes se perdent dans les messages.', s: ['Boutique en ligne avec photos et prix', 'Commandes reçues sur WhatsApp', 'Visuels et affiches pour vos promotions'] },
  { id: 'restauration', t: 'Restauration, hôtellerie et tourisme', court: 'Restauration et tourisme', photo: true, svc: 'Site vitrine', alt: 'Ordinateur portable ouvert sur un bureau clair',
    b: 'Faire connaître votre carte, vos chambres ou vos offres, et être contacté pour réserver.', s: ['Site avec carte, chambres ou offres en photos', 'Horaires, adresse et demande de réservation', 'Publications régulières sur les réseaux sociaux'] },
  { id: 'sante', t: 'Santé et cliniques', court: 'Santé', photo: true, svc: 'Site vitrine', alt: 'Dentiste préparant ses instruments au cabinet',
    b: 'Faire connaître votre cabinet, votre clinique ou votre pharmacie, ses spécialités et ses horaires.', s: ['Présentation claire des spécialités', 'Horaires et accès en un coup d’œil', 'Appel ou message WhatsApp direct'] },
  { id: 'formation', t: 'Enseignement et formation', court: 'Formation', photo: true, svc: 'Site vitrine', alt: 'Bulles de texte « Formation diplômante »',
    b: 'Présenter vos filières, vos programmes et vos tarifs, et recevoir les demandes d’inscription.', s: ['Pages par filière ou formation', 'Demandes d’inscription par formulaire ou WhatsApp', 'Campagnes avant la rentrée'] },
  { id: 'btp', t: 'BTP et immobilier', court: 'BTP et immobilier', photo: true, svc: 'Site vitrine', alt: 'Maquette de maison, pièces et graphiques sur un bureau',
    b: 'Montrer vos chantiers ou vos biens, inspirer confiance et recevoir des demandes de devis.', s: ['Galerie de réalisations ou de biens', 'Demande de devis ou de visite', 'Identité visuelle : logo, cartes, bâches'] },
  { id: 'transport', t: 'Transport et logistique', court: 'Transport', photo: true, svc: 'Application de gestion sur mesure', alt: 'Cubes en bois représentant les moyens de transport',
    b: 'Présenter vos services et vos zones desservies, et suivre vos opérations au quotidien.', s: ['Site présentant trajets et zones desservies', 'Application de gestion sur mesure', 'Tableaux de bord et suivi du personnel'] },
  { id: 'agriculture', t: 'Agriculture', court: 'Agriculture', photo: true, svc: 'Boutique en ligne', alt: 'Main arrosant une jeune plante',
    b: 'Faire connaître vos produits aux acheteurs et recevoir des commandes.', s: ['Catalogue en ligne de vos produits', 'Commandes et demandes sur WhatsApp', 'Réseaux sociaux alimentés avec vos photos'] },
  { id: 'services', t: 'Services professionnels, beauté et événementiel', court: 'Services, beauté, événementiel', photo: true, svc: 'Site vitrine', alt: 'Code d’un site sur un ordinateur portable',
    b: 'Montrer votre travail, annoncer vos tarifs et recevoir des demandes de rendez-vous.', s: ['Vitrine de vos réalisations et tarifs', 'Demandes de rendez-vous ou de réservation', 'Affiches, flyers et cartes de visite'] },
  { id: 'ong', t: 'ONG et associations', court: 'ONG et associations', photo: true, svc: 'Site vitrine', alt: 'Écran et lampe de bureau',
    b: 'Présenter vos actions, gagner la confiance du public et des partenaires, être contacté facilement.', s: ['Site : missions, actions et contacts', 'Visuels pour vos campagnes', 'Présence régulière sur les réseaux sociaux'] },
  { id: 'autre', t: 'Autres activités', court: 'Autre activité', photo: true, svc: 'Je ne sais pas encore', alt: 'Pouce levé à côté du mot Startup',
    b: 'Votre métier n’est pas dans la liste ? Chaque activité a besoin d’être trouvée et contactée.', s: ['Un échange pour comprendre votre besoin', 'La combinaison de services adaptée', 'Un devis gratuit'] }
];
// Choix proposés dans « Service recherché »
module.exports.SERVICES = ['Site vitrine', 'Boutique en ligne', 'Gestion des réseaux sociaux', 'Publicité Facebook et Instagram', 'Création graphique', 'Application de gestion sur mesure', 'Maintenance', 'Je ne sais pas encore'];
