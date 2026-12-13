/* La boîte à IA : profils, noms des pièces, sous-titres, personnages.
   Source des textes : PROJETS/JEU_LA_BOITE_A_IA/2026-12-08_textes-du-jeu.md (sections 0, 2, 3, 4)
   et plan du jeu (section 4). Pour corriger un nom ou un sous-titre, c'est ici, rien à toucher ailleurs. */
'use strict';

/* Ordre des pièces : celui des textes du jeu. */
window.ORDRE_PIECES = ['accueil', 'communication', 'direction', 'rh', 'compta', 'commercial', 'terrain', 'labo', 'coffre'];

window.PROFILS = {
  artisan: {
    carte: 'Artisan du bâtiment',
    resume: 'Devis, chantiers, fourgon et paperasse du soir.',
    decor: 'artisan',
    pieces: {
      accueil:       { nom: "Le bureau d'accueil",        sousTitre: "IA du monde au bureau d'accueil",        perso: 'Mattéo, l\'assistant administratif' },
      communication: { nom: "Le coin com'",               sousTitre: "IA du nouveau au coin com'",             perso: "Marwa, l'apprentie" },
      direction:     { nom: 'Le bureau du patron',        sousTitre: 'IA anguille sous roche chez le patron',  perso: 'Vincent, le patron' },
      rh:            { nom: 'Le bureau du personnel',     sousTitre: 'IA erreur sur la personne',              perso: 'Servane, la cogérante' },
      compta:        { nom: 'La compta',                  sousTitre: 'IA un problème à la compta',             perso: 'Mélanie, qui tient la compta' },
      commercial:    { nom: 'Rendez-vous chez le client', sousTitre: 'IA de quoi faire chez le client',        perso: 'Lucas, qui fait les devis' },
      terrain:       { nom: 'Le chantier',                sousTitre: 'IA pas photo sur le chantier',           perso: 'Jérémy, le maçon' },
      labo:          { nom: 'Le fourgon',                 sousTitre: 'IA pas de magie dans le fourgon',        perso: 'Jean-Clément, le plombier' }
    },
    /* Points de la vue d'ensemble, en % de l'image (à ajuster si un point tombe mal) */
    vue: {
      coffre: [24, 40], compta: [42, 36], rh: [68, 36],
      direction: [22, 58], communication: [45, 58], commercial: [66, 56], terrain: [90, 53],
      accueil: [40, 79], labo: [80, 86]
    }
  },
  restaurant: {
    carte: 'Restaurant',
    resume: "Le service, la cuisine, les fournisseurs et l'ardoise du jour.",
    decor: 'restaurant',
    pieces: {
      accueil:       { nom: "L'entrée de la salle",      sousTitre: "IA du monde à l'entrée",                  perso: 'Ana, la responsable de salle' },
      communication: { nom: "Le coin com'",              sousTitre: "IA du nouveau au coin com'",              perso: 'Iago, serveur et photographe à ses heures' },
      direction:     { nom: 'Le bureau de la gérante',      sousTitre: 'IA anguille sous roche chez la gérante',  perso: 'Cécile, la gérante' },
      rh:            { nom: 'Le vestiaire du personnel', sousTitre: 'IA erreur sur la personne',               perso: 'Cécile, la gérante' },
      compta:        { nom: 'Le cabinet comptable',      sousTitre: 'IA un problème chez le comptable',        perso: "Patrick, l'expert-comptable" },
      commercial:    { nom: 'Le comptoir du bar',        sousTitre: 'IA de quoi faire au bar',                 perso: 'Sarah, au bar' },
      terrain:       { nom: 'La salle de restaurant',    sousTitre: 'IA pas photo en salle',                   perso: 'Izia, la serveuse' },
      labo:          { nom: 'La cuisine',                sousTitre: 'IA pas de magie en cuisine',              perso: 'John, le chef' }
    },
    vue: {
      coffre: [15, 36], direction: [68, 34],
      labo: [11, 57], communication: [50, 56], rh: [70, 53],
      accueil: [17, 84], terrain: [44, 86], commercial: [60, 75], compta: [88, 78]
    }
  },
  commerce: {
    carte: 'Commerce',
    resume: 'La boutique, la caisse, la réserve et la vitrine à refaire.',
    decor: 'commerce',
    pieces: {
      accueil:       { nom: 'La vitrine',              sousTitre: 'IA du monde en vitrine',                  perso: 'Julie-Anne, la gérante' },
      communication: { nom: "Le coin com'",            sousTitre: "IA du nouveau au coin com'",              perso: 'Alex, le vendeur' },
      direction:     { nom: 'Le bureau de la gérante', sousTitre: 'IA anguille sous roche chez la gérante',  perso: 'Julie-Anne, la gérante' },
      rh:            { nom: 'La salle de pause',       sousTitre: 'IA erreur sur la personne',               perso: 'Julie-Anne, la gérante' },
      compta:        { nom: 'Derrière la caisse',      sousTitre: 'IA un problème à la caisse',              perso: 'Filipe, le gérant adjoint qui tient la caisse' },
      commercial:    { nom: 'Le comptoir',             sousTitre: 'IA de quoi faire au comptoir',            perso: 'Olivia, la vendeuse' },
      terrain:       { nom: 'La boutique',             sousTitre: 'IA pas photo en boutique',                perso: 'Leandro, le vendeur' },
      labo:          { nom: 'La réserve',              sousTitre: 'IA pas de magie dans la réserve',         perso: 'Adam, le magasinier' }
    },
    vue: {
      coffre: [15, 38], communication: [40, 40], direction: [64, 40], rh: [83, 40],
      accueil: [8, 78], terrain: [42, 80], commercial: [55, 78], compta: [63, 69], labo: [83, 70]
    }
  },
  bureau: {
    carte: 'Bureau',
    resume: 'Agence, cabinet, PME de services : des écrans, des réunions et des mails.',
    decor: 'bureau',
    pieces: {
      accueil:       { nom: "L'accueil",               sousTitre: "IA du monde à l'accueil",                perso: "Alice, à l'accueil" },
      communication: { nom: 'Le service communication', sousTitre: "IA du nouveau à la com'",               perso: 'Léa, la chargée de communication' },
      direction:     { nom: 'La direction',            sousTitre: 'IA anguille sous roche à la direction',  perso: 'Michèle, la directrice' },
      rh:            { nom: 'Les ressources humaines', sousTitre: 'IA erreur sur la personne',              perso: 'Simon, le responsable RH' },
      compta:        { nom: 'La comptabilité',         sousTitre: 'IA un problème à la compta',             perso: 'Rachelle, la comptable' },
      commercial:    { nom: 'Le service commercial',   sousTitre: 'IA de quoi faire au commercial',         perso: 'François, le commercial' },
      terrain:       { nom: 'La salle de réunion',     sousTitre: 'IA pas photo en réunion',                perso: 'Badr, le chef de projet' },
      labo:          { nom: 'Le labo',                 sousTitre: 'IA pas de magie au labo',                perso: 'Lia elle-même' }
    },
    vue: {
      coffre: [16, 26], labo: [46, 27], terrain: [78, 27],
      direction: [20, 52], rh: [40, 52], compta: [62, 52], commercial: [86, 52],
      accueil: [38, 80], communication: [60, 80]
    }
  }
};

/* Salarié·e : mêmes décors et mêmes textes que Bureau (note des textes, section 2). */
window.PROFILS.salarie = Object.assign({}, window.PROFILS.bureau, {
  carte: 'Salarié·e',
  resume: "Vous n'êtes pas aux commandes, mais l'IA est déjà sur votre poste."
});

/* Le coffre-fort est commun à tous les profils. */
window.COFFRE = { nom: 'Le coffre-fort', sousTitre: 'IA des limites', perso: "Marcel, l'archiviste" };

/* Niveaux de fin, selon les étoiles sur 27 (textes, section 14). */
window.NIVEAUX = [
  { max: 9,  titre: 'IA du boulot !',        texte: "L'IA et vous, c'est encore une relation à distance." },
  { max: 15, titre: "IA de l'espoir !",      texte: 'Quelques déclics, quelques ratés, mais vous êtes sur la bonne voie.' },
  { max: 20, titre: 'IA du potentiel !',     texte: "Vous commencez à faire travailler l'IA pour vous, et pas l'inverse." },
  { max: 24, titre: 'IA du génie !',         texte: 'Vos collègues vont bientôt vous demander de régler leur ChatGPT.' },
  { max: 27, titre: 'IA plus de limites !',  texte: 'Même l\'IA se demande comment vous faites.' }
];

/* Parcours du mode formation (textes, section 15). */
window.PARCOURS = {
  libre:   { nom: 'Libre (toutes les pièces, dans l\'ordre choisi)', pieces: null },
  p30:     { nom: '30 minutes (Accueil, Labo, Coffre-fort)', pieces: ['accueil', 'labo', 'coffre'] },
  p60:     { nom: '1 heure (+ 3 pièces au choix)', pieces: ['accueil', 'labo', 'coffre'], plus: 3 },
  demi:    { nom: 'Demi-journée (toutes les pièces, puis essais sur les vrais outils)', pieces: null }
};
