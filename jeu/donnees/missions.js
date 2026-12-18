/* La boîte à IA, version "dynamique" (essai, décision AC du 13/12/2026) : l'enjeu et les 3 missions de chaque pièce.
   Le contenu (questions, explications, cartes) reste dans pieces.js : ici, seulement la mise en scène.
   - enjeu.limite : l'heure à tenir ("9:00") ; l'horloge démarre 9 minutes avant.
   - enjeu.texte : {debut}, {limite}, {perso} remplacés. reussi / tard : titres de fin ({heure}). bonus : nom de l'étoile bonus.
   - missions[].type : "binaire" (deux boutons), "pari" (le mot suivant), "etiqueter" (un morceau, des étiquettes), "qcm".
   - missions[].source : le type de l'étape de pieces.js (pratiquer) dont on prend le contenu ; "exemples" = comprendre.exemples ;
     "questions" = les items sont écrits dans la mission elle-même (contenu sans équivalent dans pieces.js).
   - missions[].etiquettes / definitions : pour "etiqueter" depuis "ajouts", les noms des étiquettes et ce que dit Lia en cas d'erreur.
   - missions[].etoile : nombre d'erreurs autorisées pour gagner l'étoile de la mission.
   - missions[].fin : texte affiché à la fin de la mission ({heure}) ; l'"apres" et les vidéos de pieces.js suivent.
   - eclair : source du défi éclair de 30 s (une étape "relier" à paires fixes), facultatif.
   Accueil : textes validés par AC le 13/12. Coin com' : textes de Claude du 13/12, validés par AC le 13/12. */
'use strict';

window.MISSIONS = {

  accueil: {
    enjeu: {
      limite: '9:00',
      texte: "Il est {debut}. On ouvre à {limite}, et {perso} a trois choses à régler avant l'arrivée des clients. Chaque bonne réponse fait gagner du temps, chaque erreur en fait perdre.",
      reussi: "Ouvert à l'heure !", tard: 'Ouvert à {heure}', bonus: 'Ouverture avant 9 h'
    },
    missions: [
      { type: 'binaire', source: 'vraifaux', titre: 'Vrai ou idée reçue ?', consigne: "Lisez la phrase, puis touchez \"Vrai\" ou \"Idée reçue\".",
        boutons: ['Vrai', 'Idée reçue'], etoile: 1, court: 'Vrai ou idée reçue',
        perso: "Ce matin, toute l'équipe a lu un article sur l'IA, et chacun a son avis. Vous m'aidez à trier le vrai du faux ?" },
      { type: 'pari', source: 'exemples', titre: "Pariez sur le mot de l'IA",
        consigne: "L'IA ne cherche pas la bonne réponse : elle écrit le mot le plus probable. Touchez celui que vous pensez qu'elle va choisir.",
        etoile: 0, court: "Le mot de l'IA", fin: 'À retenir.',
        perso: "Je demande à l'IA de finir mes phrases. Vous devinez ce qu'elle va écrire ?" },
      { type: 'etiqueter', source: 'anatomie', titre: 'Le prompt en vrac',
        consigne: "Le prompt a été découpé en morceaux, et ils arrivent dans le désordre. Pour chaque morceau qui s'affiche dans le cadre gris, touchez l'ingrédient qui lui correspond : le prompt se remet en ordre tout seul, au fil de vos réponses.",
        construire: 'Le prompt de {perso}, remis en ordre :', couleurs: true, etoile: 1, court: 'Le prompt en vrac',
        fin: 'Mail envoyé à {heure}.',
        perso: 'Dernière chose : le mail de fermeture doit partir avant 9 h. Mon prompt est en morceaux, aidez-moi à le remettre en ordre.' }
    ],
    eclair: 'relier'
  },

  communication: {
    enjeu: {
      limite: '11:00',
      texte: "Il est {debut}. La nouveauté doit être annoncée partout à {limite} : vidéo, post, mail aux clients, affiche et note à l'équipe. {perso} compte sur vous.",
      reussi: "Publié à l'heure !", tard: 'Publié à {heure}', bonus: 'Publication avant 11 h'
    },
    missions: [
      { type: 'binaire', source: 'cocher', titre: 'Le brief de la vidéo', consigne: "Vous commandez une courte vidéo à l'IA. Pour chaque brique, touchez \"Dans le brief\" si elle sert vraiment, sinon \"Inutile\".", avant: '',
        boutons: ['Dans le brief', 'Inutile'], etoile: 1, court: 'Le brief de la vidéo',
        construire: 'Votre brief :', fin: 'Brief envoyé à {heure}.',
        perso: "Je commande la vidéo à l'IA. Aidez-moi à garder seulement ce qui sert dans le brief." },
      { type: 'etiqueter', source: 'relier', titre: 'Un contenu, quatre formats', consigne: "La même nouvelle a été écrite pour quatre supports. Pour chaque texte, touchez le support auquel il est destiné.",
        construire: 'Prêts à publier :', etoile: 0, court: 'Quatre formats',
        perso: "L'IA m'a décliné la nouvelle en quatre textes. Mais je ne sais plus lequel va où !" },
      { type: 'qcm', source: 'qcm', titre: 'Le ton qui ne va pas', etoile: 0, court: 'Le ton qui ne va pas',
        perso: 'Une dernière relecture avant de tout publier : un des textes ne parle pas comme il faudrait à la personne qui va le lire.' }
    ]
  },

  /* Direction : textes de Claude du 13/12, validés par AC le 13/12 (enjeu, répliques, 7 questions). La mission 2 a un contenu nouveau (les questions), écrit ici
     faute d'équivalent dans pieces.js ; il reprend la leçon "Comprendre" de la pièce (complaisance, questions ouvertes). */
  direction: {
    enjeu: {
      limite: '14:00',
      texte: "Il est {debut}. Réunion de direction à {limite} : {perso} doit présenter le plan de l'année et trancher une grosse décision. L'IA a déjà fait un brouillon… pas fameux.",
      reussi: 'La réunion peut commencer !', tard: 'En réunion à {heure}, en retard', bonus: 'Dossier prêt avant 14 h'
    },
    missions: [
      { type: 'etiqueter', source: 'ajouts', titre: 'La consigne floue',
        consigne: "Voici une demande floue et la réponse vague de l'IA. Pour chaque information ajoutée à la demande, touchez l'étiquette qui dit de quoi il s'agit.",
        etiquettes: ['Objectif', 'Chiffres actuels', 'Contraintes', 'Délai', 'Format'],
        definitions: { 'Objectif': 'le but à atteindre', 'Chiffres actuels': "où vous en êtes aujourd'hui", 'Contraintes': 'ce que vous ne pouvez pas faire',
          'Délai': "quand on fait le point et quand on doit avoir réussi", 'Format': 'la forme que doit prendre le plan' },
        construire: 'Votre demande, complétée :', couleurs: true, etoile: 1, court: 'La consigne floue',
        fin: 'Plan prêt à {heure}.',
        perso: "J'ai demandé à l'IA un plan pour l'an prochain. Regardez ce qu'elle m'a rendu… Aidez-moi à compléter ma demande." },
      { type: 'binaire', source: 'questions', titre: 'Elle vous donne raison ?',
        consigne: "Pour chaque question posée à l'IA, touchez \"Vrai avis\" si elle la laisse répondre librement, ou \"Appelle un oui\" si elle la pousse à vous donner raison.",
        boutons: ['Vrai avis', 'Appelle un oui'], etoile: 1, court: 'Elle vous donne raison ?',
        construire: 'Vos questions pour un avis franc :',
        perso: "Avant la réunion, je veux l'avis de l'IA sur ma grosse décision. Mais je me méfie : elle me donne toujours raison.",
        items: [
          { texte: "C'est une bonne idée, non ?", premier: false, e: "La question contient déjà la réponse attendue. L'IA a tendance à aller dans votre sens : elle dira oui." },
          { texte: 'Quels sont les arguments contre ce projet ?', premier: true, e: "Une question ouverte qui l'oblige à chercher les défauts. Vous apprenez quelque chose." },
          { texte: "Je suis sûr que ça va marcher. Vous me le confirmez ?", premier: false, e: "Vous lui demandez de confirmer, elle confirmera. Vous repartez rassuré, pas mieux informé." },
          { texte: "Qu'est-ce qui pourrait faire échouer ce plan ?", premier: true, e: "Elle doit imaginer l'échec : c'est là qu'elle trouve les risques que vous n'avez pas vus." },
          { texte: "Que me coûterait le fait de ne rien faire ?", premier: true, e: "Une vraie question : elle compare votre projet à l'option qu'on oublie toujours." },
          { texte: "Vous êtes d'accord avec moi ?", premier: false, e: "Un oui ou un non, et la complaisance fait pencher vers le oui. Demandez plutôt ce qu'elle ferait à votre place, et pourquoi." },
          { texte: 'Recommandez une option, puis démolissez votre propre recommandation.', premier: true, e: "La meilleure parade à la complaisance : elle doit critiquer son propre conseil." }
        ] },
      { type: 'qcm', source: 'qcm', titre: 'Le bon conseiller', etoile: 0, court: 'Le bon conseiller',
        perso: "J'ai posé ma question à trois assistants différents. Lequel m'aide vraiment ?" }
    ]
  },

  /* RH : textes de Claude du 13/12, validés par AC le 13/12, y compris les contenus nouveaux :
     les explications de la mission 2 (pieces.js n'en a que pour le piège) et les 7 tâches de la mission 3. */
  rh: {
    enjeu: {
      limite: '16:00',
      texte: "Il est {debut}. Léo arrive à {limite} pour un entretien. Avant, {perso} veut relire sa candidature, refaire l'annonce qui n'attire personne et savoir jusqu'où l'IA peut aider à recruter.",
      reussi: 'Léo peut entrer !', tard: "Léo a attendu jusqu'à {heure}", bonus: "Entretien à l'heure"
    },
    missions: [
      { type: 'binaire', source: 'pieges', titre: 'Le CV piégé',
        consigne: "La candidature de Léo a été écrite par une IA. Pour chaque passage, touchez \"Suspect\" s'il vous paraît faux, exagéré ou inventé, sinon \"Rien à redire\".",
        boutons: ['Suspect', 'Rien à redire'], etoile: 1, court: 'Le CV piégé',
        ok: "Rien à redire : c'est précis, et Léo pourra l'expliquer en entretien.",
        construire: 'Les questions à poser à Léo :', fin: 'Candidature relue à {heure}.',
        perso: "Léo arrive à 16 h. Sa candidature a été écrite par une IA… Aidez-moi à repérer ce qui sonne faux." },
      { type: 'binaire', source: 'cocher', titre: "L'annonce qui ne dit rien",
        consigne: "Voici une annonce d'emploi très vague. Pour chaque point, touchez \"Il manque\" s'il devrait y figurer, sinon \"Pas utile\".", avant: '', boutons: ['Il manque', 'Pas utile'], etoile: 1, court: "L'annonce",
        construire: "Ce que l'annonce doit dire :",
        explications: {
          'Les missions réelles': "Le candidat veut savoir ce qu'il fera de ses journées, pas qu'il vivra une aventure.",
          'Les horaires': 'Soirs, week-ends, coupures : c\'est souvent ce qui décide un candidat.',
          'Le salaire': 'Sans salaire affiché, beaucoup de bons candidats passent leur chemin.',
          'Le lieu': 'Le trajet compte autant que le poste.',
          "Ce qui distingue l'entreprise": "Pourquoi chez vous plutôt qu'ailleurs ? C'est la question que se pose tout candidat."
        },
        perso: "Notre annonce n'a attiré que Léo. Il faut dire qu'elle ne dit pas grand-chose…" },
      { type: 'binaire', source: 'questions', titre: "L'IA ou vous ?",
        consigne: "Pour chaque tâche de recrutement, touchez \"L'IA peut aider\" si elle peut vous faire gagner du temps, ou \"C'est à vous\" si la décision doit rester humaine.",
        boutons: ["L'IA peut aider", "C'est à vous"], etoile: 1, court: "L'IA ou vous ?",
        construire: "Ce que l'IA peut faire pour vous :",
        perso: "Dernière question avant l'entretien : jusqu'où je peux laisser l'IA m'aider pour recruter ?",
        items: [
          { texte: "Rédiger un premier jet de l'annonce", premier: true, e: "Oui, avec vos vraies informations : missions, horaires, salaire. Vous relisez avant de publier." },
          { texte: 'Classer les candidatures, de la meilleure à la moins bonne', premier: false, e: "Trier ou classer des candidats avec une IA est un usage à haut risque pour le règlement européen sur l'IA. Le choix reste humain." },
          { texte: "Préparer une liste de questions pour l'entretien", premier: true, e: "Oui : elle vous aide à préparer. C'est vous qui menez l'entretien et qui jugez les réponses." },
          { texte: 'Choisir la personne à recruter', premier: false, e: "C'est votre décision, et vous devez pouvoir l'expliquer. L'IA ne rencontre pas les candidats." },
          { texte: "Retirer les formules creuses de l'annonce", premier: true, e: 'Oui : demandez-lui de chasser les "aventure humaine" et autres "équipe dynamique".' },
          { texte: 'Écarter automatiquement les CV sans le bon diplôme', premier: false, e: "C'est un tri de candidatures : un usage à haut risque. Et vous risquez d'écarter quelqu'un de très bien." },
          { texte: 'Rendre plus humain le modèle de mail de refus', premier: true, e: "Oui : un refus bien écrit laisse une bonne image de votre entreprise. Gardez un modèle, sans données sur les candidats." }
        ] }
    ]
  },

  /* Compta : textes de Claude du 13/12, validés par AC le 13/12. Contenu repris de pieces.js (relevé, hausse et doublon, erreur de l'IA) ;
     seules les explications de la mission 1 sont nouvelles (le jeu actuel n'en a qu'une, globale). */
  compta: {
    enjeu: {
      limite: '17:00',
      texte: "Il est {debut}. À {limite}, {perso} fait le point sur les dépenses de l'année. Trois mois de relevé à passer au crible, et un tableau de l'IA à vérifier.",
      reussi: 'Dépenses passées au crible !', tard: 'Point des dépenses à {heure}', bonus: 'Point avant 17 h'
    },
    missions: [
      { type: 'binaire', source: 'releve', titre: 'La chasse aux abonnements',
        consigne: "Voici, ligne par ligne, un faux relevé bancaire de 3 mois (données inventées). Touchez \"Abonnement\" si la dépense revient régulièrement, sinon \"Pas un abonnement\".",
        boutons: ['Abonnement', 'Pas un abonnement'], etoile: 1, court: 'Les abonnements',
        construire: 'Les abonnements trouvés :', fin: 'Relevé passé au crible à {heure}.',
        explications: {
          fixe: 'Même libellé, même montant, chaque mois : c\'est un abonnement.',
          bouge: 'Chaque mois : c\'est un abonnement. Avez-vous remarqué que le montant a changé ?',
          annuel: 'Une seule fois en trois mois, mais le libellé le dit : il est payé chaque année. C\'est aussi un abonnement.',
          achats: 'Il revient, mais par carte et à des montants différents : ce sont des achats, pas un abonnement.',
          unique: 'Un achat payé une seule fois.'
        },
        perso: "Combien d'abonnements on paie ? Personne ne sait vraiment. On reprend le relevé ligne par ligne ?" },
      { type: 'binaire', source: 'cocher', titre: 'La hausse et le doublon',
        consigne: "Dans ce même relevé, deux dépenses auraient dû vous alerter. Pour chaque point, touchez \"À signaler\" ou \"Fausse alerte\". Vous pouvez revoir le relevé à tout moment.", avant: '', boutons: ['À signaler', 'Fausse alerte'], etoile: 1, court: 'Hausse et doublon',
        construire: 'À signaler :',
        perso: "Deux choses dans ce relevé auraient dû nous alerter. Mais lesquelles ?" },
      { type: 'qcm', source: 'qcm', titre: "L'erreur de l'IA", etoile: 0, court: "L'erreur de l'IA",
        perso: "J'ai donné le même relevé à l'IA. Son tableau a l'air parfait… mais je lui ai demandé de montrer ses calculs." }
    ]
  },

  /* Commercial : textes de Claude du 13/12, validés par AC le 13/12. Contenu repris de pieces.js (étapes, fiches, client sceptique).
     Les textes peuvent dépendre du profil (fournisseurs pour artisan et restaurant, partenaires pour commerce, prospects pour bureau). */
  commercial: {
    enjeu: {
      limite: '18:00',
      texte: {
        artisan: "Il est {debut}. À {limite}, {perso} a rendez-vous avec un client méfiant, très attentif aux prix. D'ici là, il faut boucler la liste des fournisseurs à contacter.",
        restaurant: "Il est {debut}. À {limite}, {perso} reçoit un client méfiant, très attentif aux prix. D'ici là, il faut boucler la liste des fournisseurs à contacter.",
        commerce: "Il est {debut}. À {limite}, {perso} reçoit un client méfiant, très attentif aux prix. D'ici là, il faut boucler la liste des partenaires à contacter.",
        bureau: "Il est {debut}. À {limite}, {perso} a rendez-vous avec un client méfiant, très attentif aux prix. D'ici là, il faut boucler la liste des entreprises à démarcher."
      },
      reussi: "Rendez-vous à l'heure !", tard: 'Rendez-vous à {heure}, en retard', bonus: "Rendez-vous à l'heure"
    },
    missions: [
      { type: 'ordre', source: 'ordre', titre: 'La bonne méthode', consigne: "Les étapes de la méthode sont mélangées. Touchez-les dans l'ordre, de la première à la dernière : la méthode se construit en dessous.",
        construire: 'La méthode, dans l\'ordre :', etoile: 1, court: 'La bonne méthode', fin: 'Méthode prête à {heure}.',
        perso: {
          artisan: "Il me faut de nouveaux fournisseurs. L'IA peut m'aider, mais par où commencer ?",
          restaurant: "Il me faut de nouveaux fournisseurs. L'IA peut m'aider, mais par où commencer ?",
          commerce: "Je cherche des partenaires qui m'enverraient des clients. L'IA peut m'aider, mais par où commencer ?",
          bureau: "Il me faut de nouveaux clients dans le coin. L'IA peut m'aider, mais par où commencer ?"
        } },
      { type: 'binaire', source: 'bacs', titre: 'Garder ou écarter', consigne: "Pour chaque fiche, touchez \"Garder\" si elle correspond à votre recherche, sinon \"Écarter\".",
        etoile: 1, court: 'Garder ou écarter', construire: 'Votre liste :',
        perso: "L'IA m'a sorti une liste. Tout n'est pas bon à prendre…" },
      { type: 'qcm', source: 'qcm', titre: 'Le client sceptique', etoile: 0, court: 'Le client sceptique',
        perso: "Le client est là, et il est méfiant. Qu'est-ce que je lui réponds ?" }
    ]
  },

  /* Terrain : textes de Claude du 13/12, validés par AC le 13/12. Contenu repris de pieces.js (3 QCM : photo, dictée, information qui manque), plus une mission nouvelle en tête. */
  terrain: {
    enjeu: {
      limite: '18:30',
      texte: {
        artisan: "Il est {debut}. Le chantier ferme à {limite}, et {perso} a encore les mains dans le plâtre. Pas le temps de taper au clavier : une photo, une dictée, et tout doit être réglé avant de partir.",
        restaurant: "Il est {debut}. Le service du soir commence à {limite}, et {perso} a encore trois choses à régler. Pas le temps de taper au clavier : une photo, une dictée, et c'est réglé.",
        commerce: "Il est {debut}. La boutique ferme à {limite}, et {perso} a encore trois choses à régler. Pas le temps de taper au clavier : une photo, une dictée, et c'est réglé.",
        bureau: "Il est {debut}. La journée se termine à {limite}, et {perso} sort de réunion avec trois choses à régler. Pas le temps de taper au clavier : une photo, une dictée, et c'est réglé."
      },
      reussi: 'Tout est réglé à temps !', tard: 'Tout réglé à {heure}', bonus: 'Fini avant 18 h 30'
    },
    missions: [
      /* Mission ajoutée le 13/12 à la demande d'AC (pièce trop courte) : contenu nouveau, À VALIDER PAR AC.
         Deux demandes par profil, en trois morceaux chacune, différentes des exemples de la mission suivante. */
      { type: 'etiqueter', source: 'missions', titre: 'Photo + contexte + question',
        consigne: "Vous préparez deux demandes à envoyer avec une photo, de trois morceaux chacune. Pour chaque morceau qui s'affiche dans le cadre gris, touchez l'étiquette qui lui correspond.",
        etiquettes: ["Ce que c'est", 'Ce que je veux savoir', 'Ce que je vais en faire'], reutiliser: true, couleurs: true,
        definitions: { "Ce que c'est": 'le contexte : ce que montre la photo, où, depuis quand', 'Ce que je veux savoir': 'la question précise',
          'Ce que je vais en faire': 'le but : à quoi servira la réponse' },
        construire: 'Vos deux demandes :', etoile: 1, court: 'Photo + contexte', fin: 'Deux demandes prêtes à {heure}.',
        perso: "Avant d'envoyer une photo à l'IA, j'ai appris à lui dire trois choses. Vous m'aidez à les trier ?",
        demandes: {
          artisan: [
            ['Du carrelage décollé dans une douche à l\'italienne, posée il y a deux ans.', 'Est-ce plutôt un problème de colle ou d\'étanchéité ?', 'Pour savoir quoi vérifier avant de chiffrer la reprise.'],
            ['Le tableau électrique d\'une maison des années 80, chez un client.', 'Quels éléments semblent anciens et sont à faire vérifier par un électricien ?', 'Pour prévenir le client avant le début des travaux.']],
          restaurant: [
            ['Le menu du jour, écrit à la craie ce matin.', "Y a-t-il des fautes d'orthographe ?", 'Pour le recopier sur notre site sans erreur.'],
            ['Le bon de livraison du maraîcher, reçu ce matin.', 'Quels produits manquent par rapport à ma commande : [la liste] ?', 'Pour lui réclamer le reste avant le service du soir.']],
          commerce: [
            ['Le présentoir de bijoux, à côté de la caisse.', "Qu'est-ce qui attire l'œil en premier, et qu'est-ce qu'on ne voit pas ?", 'Pour le réorganiser avant samedi.'],
            ["La facture d'un fournisseur, reçue ce matin.", 'Le prix des écharpes a-t-il changé depuis la dernière commande : [l\'ancien prix] ?', 'Pour mettre mes étiquettes à jour.']],
          bureau: [
            ["Le planning de l'équipe, affiché au mur de la salle de réunion.", 'Qui est absent la semaine du 22 ?', 'Pour fixer la date de la prochaine réunion.'],
            ["Un schéma griffonné pendant l'appel d'un client.", 'Quelles sont les étapes de son projet, dans l\'ordre ?', 'Pour lui envoyer un récapitulatif à valider.']]
        } },
      { type: 'qcm', source: 'qcm', rang: 0, titre: 'La bonne question avec la photo', etoile: 0, court: 'La photo',
        perso: "J'ai pris trois photos aujourd'hui. Qu'est-ce que je demande à l'IA pour avoir une vraie réponse ?" },
      { type: 'qcm', source: 'qcm', rang: 1, titre: 'De la dictée au document', etoile: 0, court: 'La dictée',
        fin: 'Document prêt à {heure}.',
        perso: "J'ai tout dicté d'un coup, comme ça venait. Quel prompt pour en faire un vrai document ?" },
      { type: 'qcm', source: 'qcm', rang: 2, rappel: 1, rappelTitre: 'Revoir la dictée', titre: "L'information qui manque", etoile: 0, court: "L'oubli",
        perso: "Le document a l'air parfait. Mais il manque quelque chose… Vous voyez quoi ?" }
    ]
  },

  /* Labo : textes de Claude du 13/12, validés par AC le 13/12. Contenu repris de pieces.js (mot suivant, tokens, formules magiques, fausse référence) ;
     nouveaux : les pièges et explications de la mission 2 "La consigne qui doute". Profil Bureau : pas de personnage, c'est Lia qui parle. */
  labo: {
    enjeu: {
      limite: '19:30',
      texte: {
        artisan: "Il est {debut}. {perso} range le fourgon avant {limite}. Le temps de vider la caisse à outils, on ouvre le capot de l'IA : quatre épreuves pour comprendre comment elle marche.",
        restaurant: "Il est {debut}. Avant le coup de feu de {limite}, {perso} vous ouvre sa cuisine, et le capot de l'IA : quatre épreuves pour comprendre comment elle marche.",
        commerce: "Il est {debut}. {perso} finit l'inventaire de la réserve avant {limite}. On en profite pour ouvrir le capot de l'IA : quatre épreuves pour comprendre comment elle marche.",
        bureau: "Il est {debut}. Le labo ferme à {limite}. D'ici là, ouvrons le capot de l'IA : quatre épreuves pour comprendre comment elle marche."
      },
      reussi: 'Capot refermé à temps !', tard: 'Capot refermé à {heure}', bonus: 'Fini avant 19 h 30'
    },
    missions: [
      { type: 'pari', source: 'qcm', rang: 0, titre: 'Devinez le mot suivant',
        consigne: "L'IA écrit toujours le mot le plus probable. Touchez celui que vous pensez qu'elle va choisir. (Les pourcentages sont des illustrations.)",
        etoile: 1, court: 'Le mot suivant', fin: 'À retenir.',
        perso: "Première épreuve : l'IA ne cherche pas la réponse, elle la fabrique, mot par mot. À vous de deviner le mot suivant." },
      /* Remplace "Découpez en tokens" (décision AC du 13/12 : on découpe au hasard, et le découpage dépend de l'outil).
         Les 4 bons morceaux viennent de la carte "Dites-moi si vous êtes sûr" ; les 4 pièges et les explications sont nouveaux, À VALIDER PAR AC. */
      { type: 'binaire', source: 'questions', titre: 'La consigne qui doute',
        consigne: "Vous construisez une consigne qui oblige l'IA à dire quand elle n'est pas sûre. Pour chaque morceau, touchez \"Je garde\" s'il aide, sinon \"Inutile\".",
        boutons: ['Je garde', 'Inutile'], etoile: 1, court: 'La consigne qui doute', construire: 'Votre consigne :',
        fin: 'Consigne prête à {heure}.',
        apres: "Collez-la en début de conversation, ou dans les instructions personnalisées de votre outil pour qu'elle s'applique à chaque fois. L'IA peut aussi se tromper sur son propre niveau de certitude : un [certain] ne dispense pas de vérifier ce qui compte.",
        perso: "Mon IA répond toujours avec aplomb, même quand elle invente. Construisons la consigne qui l'oblige à dire quand elle doute.",
        items: [
          { texte: 'Pour chaque affirmation importante, indiquez votre niveau de certitude : [certain], [probable] ou [estimation].', premier: true, e: "Vous voyez d'un coup d'œil ce qui est solide et ce qui est deviné." },
          { texte: "Si vous citez une source, une date, un chiffre ou un article de loi, précisez si vous l'avez vérifié ou si vous le donnez de mémoire.", premier: true, e: "C'est là que se cachent les inventions : une source, un chiffre ou un article de loi qui sonnent juste." },
          { texte: 'Si vous ne savez pas, dites-le.', premier: true, e: 'Vous lui donnez la permission de douter, au lieu de combler le vide.' },
          { texte: "Si je me trompe, dites-le-moi aussi, même si ce n'est pas ce que j'ai envie d'entendre.", premier: true, e: 'La parade à la complaisance : elle a tendance à vous donner raison.' },
          { texte: 'Ne vous trompez jamais.', premier: false, e: "Elle ne peut pas le promettre. La consigne ne change rien, et vous risquez de croire que tout est vérifié." },
          { texte: 'Répondez toujours avec assurance, sans hésiter.', premier: false, e: "C'est l'inverse de ce qu'on cherche : un ton assuré cache justement les erreurs." },
          { texte: "Vous êtes l'expert le plus fiable du monde.", premier: false, e: 'La flatter ne la rend pas plus fiable. Lui donner la permission de douter, si.' },
          { texte: "Faites court : inutile de préciser d'où viennent vos informations.", premier: false, e: 'Vous perdez justement ce qui permet de vérifier.' }
        ] },
      { type: 'binaire', source: 'bacs', titre: 'Formules magiques', consigne: "Ces formules ont circulé sur internet pour \"mieux parler\" à l'IA. Pour chacune, touchez \"Utile\", \"Inutile\" ou \"Dépassée\".", avant: '',
        etoile: 1, court: 'Formules magiques',
        perso: "Sur internet, on trouve des formules magiques pour mieux parler à l'IA. Lesquelles marchent vraiment ?" },
      { type: 'qcm', source: 'qcm', rang: 1, titre: 'La fausse référence', etoile: 0, court: 'La fausse référence',
        perso: "Dernière épreuve : l'IA cite trois sources. L'une d'elles n'existe pas." }
    ]
  },

  /* Coffre-fort : textes de Claude du 13/12, À VALIDER PAR AC. Commun à tous les profils, s'ouvre avec les 8 clés, ne donne pas de clé.
     Contenu repris de pieces.js (les trois bacs, qui décide, le contre-exemple) ; nouvelles : les 4 explications de la mission 3. */
  coffre: {
    enjeu: {
      limite: '20:00',
      texte: "Il est {debut}. Marcel ferme les archives à {limite}. Avant, il veut s'assurer que vous savez ce qu'on peut confier à l'IA, et ce qu'on garde au coffre.",
      reussi: "Coffre refermé à l'heure !", tard: 'Coffre refermé à {heure}', bonus: 'Fini avant 20 h'
    },
    missions: [
      { type: 'binaire', source: 'bacs', rang: 0, titre: 'Les trois bacs', consigne: "Avant de donner une information à l'IA, on la trie. Pour chaque élément, touchez \"Je peux le donner\", \"J'anonymise d'abord\" ou \"Jamais\".", avant: '', etoile: 1, court: 'Les trois bacs',
        perso: "Avant de donner quoi que ce soit à votre machine, on trie. Trois bacs : on donne, on anonymise d'abord, ou jamais." },
      { type: 'binaire', source: 'bacs', rang: 1, titre: 'Qui décide ?', consigne: "L'IA aide, mais qui tranche ? Pour chaque situation, touchez qui doit décider.", avant: '', etoile: 0, court: 'Qui décide ?',
        perso: "Et quand l'IA aide à décider, qui tranche ? Moi, je me méfie." },
      { type: 'binaire', source: 'cocher', titre: 'Le contre-exemple', consigne: "Lisez ce prompt. Pour chaque point, touchez \"Ça ne va pas\" s'il pose un vrai problème, sinon \"Pas le problème\".", avant: '',
        boutons: ['Ça ne va pas', 'Pas le problème'], etoile: 1, court: 'Le contre-exemple', construire: 'Ce qui ne va pas :',
        explications: {
          'Les prénoms des clients sont des données personnelles, collées sans précaution.': "Des données personnelles collées telles quelles, sans se demander si l'IA en a besoin.",
          "Deviner le genre à partir d'un prénom est souvent faux (Camille, Dominique, Claude...).": "Le prénom ne dit pas le genre. L'IA devinera, et se trompera.",
          "Les clients n'ont jamais donné cette information, et on la leur attribue sans leur demander.": "On attribue aux clients une information qu'ils n'ont jamais donnée.",
          "Adapter sa communication selon un genre deviné, c'est enfermer ses clients dans des clichés.": 'Une communication bâtie sur un genre deviné range vos clients dans des cases.'
        },
        perso: "Regardez-moi ce prompt qui circule en ligne. Combien de problèmes dans une seule phrase ?" }
    ]
  }
};
