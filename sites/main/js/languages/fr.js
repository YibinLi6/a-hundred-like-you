// What the guide says in French. See en.js.

const JOINT = {
  knee: { the: "le genou", at: "au genou", because: "du genou", of: "de genou", same: "du même genou" },
  hip: { the: "la hanche", at: "à la hanche", because: "de la hanche", of: "de hanche", same: "de la même hanche" },
};

const COULD = {
  kneel: () => "pouvaient s'agenouiller et se relever",
  pain: ({ at }) => `n'avaient pas de douleur ${at}, ou seulement très légère`,
  sudden: ({ at }) => `avaient des douleurs vives et soudaines ${at} au plus un ou deux jours en quatre semaines`,
  night: ({ at }) => `avaient mal ${at} au lit au plus une ou deux nuits en quatre semaines`,
  wash: ({ at }) => `pouvaient se laver et se sécher avec peu ou pas de gêne ${at}`,
  transport: ({ at }) => `pouvaient monter en voiture et en descendre, ou prendre les transports en commun, avec peu ou pas de gêne ${at}`,
  walk: () => "pouvaient marcher plus d'un quart d'heure avant que la douleur ne devienne forte",
  stand: ({ at }) => `pouvaient se lever de leur chaise après un repas avec peu ou pas de douleur ${at}`,
  limp: ({ because }) => `ne boitaient pas à cause ${because}, ou seulement parfois ou au début`,
  work: () => "pouvaient faire leur travail habituel et le ménage avec peu ou pas de douleur",
  giveway: () => "n'avaient jamais, ou seulement de temps en temps, l'impression que le genou allait lâcher",
  socks: () => "pouvaient mettre leurs chaussettes, leurs bas ou leurs collants sans aide",
  shop: () => "pouvaient faire les courses de la maison sans aide",
  stairs: ({ the }) => `pouvaient ${the === JOINT.knee.the ? "descendre" : "monter"} un étage à pied`,
  better: ({ of }) => `ont dit que leurs problèmes ${of} allaient beaucoup mieux qu'avant`,
  result: () => "ont trouvé le résultat bon, très bon ou excellent",
  again: ({ same }) => `avaient été opérées une nouvelle fois ${same}`,
  readmitted: () => "étaient retournées à l'hôpital depuis l'opération",
  wound: () => "ont signalé des problèmes de cicatrice ou de plaie",
  urine: () => "ont signalé des problèmes urinaires",
  bleeding: () => "ont signalé des saignements",
  allergy: () => "ont signalé une allergie ou une réaction à un médicament",
};

export default {
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ kind, joint }) => `${kind === "worry" ? "interrogées " : ""}environ six mois après la pose d'une prothèse ${JOINT[joint].of}`,

  likeYou: (n, could, when) => `Sur 100 personnes qui ont commencé comme vous, ${n} ${could}, ${when}.`,
  everyone: (n, could, when) => `Sur 100 personnes, ${n} ${could}, ${when}.`,
  there: (n, place, could, when) => `Sur 100 personnes opérées à ${place}, ${n} ${could}, ${when}.`,
  england: (n) => `Dans toute l'Angleterre, c'était ${n} sur 100.`,
  inEngland: (n, could) => `Dans toute l'Angleterre, sur 100 personnes, ${n} ${could}.`,
  compared: (n, could, all) => `Sur 100 personnes qui ont commencé comme vous, ${n} ${could}. Sur l'ensemble des personnes, c'était ${all} sur 100.`,

  notAForecast: "C'est ce qui s'est passé pour d'autres, pas ce qui vous arrivera.",
  tooFew: "Trop peu de personnes ont commencé comme vous pour dire quelque chose de fiable, ce chiffre est donc celui de tout le monde.",
  tooFewThere: (place) => `Trop peu de personnes opérées à ${place} ont répondu à cela pour dire quelque chose de fiable.`,
  notUsed: (place) => `Les réponses des personnes opérées à ${place} ne sont pas utilisées ici, car il y a eu une erreur quand elles ont été enregistrées.`,
  unreadable: "Les chiffres de cet hôpital ne peuvent pas être lus pour l'instant. Réessayez dans un moment.",
  noneReadable: "Aucun chiffre ne peut être lu pour l'instant. Réessayez dans un moment.",

  helpNow: "Si quelqu'un est en danger en ce moment, appelez le 999 (hors du Royaume-Uni, votre numéro d'urgence), ou le 111 si vous n'êtes pas sûr. Si vous avez besoin de parler à quelqu'un, appelez les Samaritans au 116 123, gratuitement, jour et nuit.",
  whatThisIs: "Cette page montre comment cela s'est passé pour des personnes en Angleterre qui ont reçu une nouvelle hanche ou un nouveau genou. Dites-moi ce que vous voulez pouvoir refaire, et voyez combien de personnes sur 100 comme vous y arrivaient.",
  whereFrom: "En Angleterre, le NHS a posé les mêmes questions avant une première prothèse de hanche ou de genou et environ six mois après. NHS England publie les réponses sans les noms, et cette page les compte : opérations d'avril 2022 à mars 2024.",
  whoseIsIt: "C'est une page indépendante : le NHS ne la gère pas, et aucun hôpital ne l'a vérifiée. Elle compte les réponses que des patients ont données au NHS.",
  whoAmI: "Je suis une IA, pas une personne ni un médecin. Je peux vous montrer comment cela s'est passé pour d'autres et vous aider à écrire les questions pour votre chirurgien.",
  whoSees: "Ce que vous touchez reste sur cette page. Ce que vous écrivez va à l'IA qui vous répond, et je vous demande avant d'envoyer quoi que ce soit à un autre site.",
  nobodyCounted: "Personne n'a compté cela ici. Votre chirurgien peut vous dire quel est le risque pour quelqu'un dans votre état de santé.",
  notOurs: "C'est à vous et à votre chirurgien d'en décider. Cette page montre seulement comment cela s'est passé pour d'autres.",

  and: "et",
  or: "ou",
  heard: (words) => `J'ai entendu ${words}.`,
  heardBut: (words, others) => `J'ai entendu ${words}, mais personne n'a été interrogé sur ${others}.`,
  nobodyAsked: (others) => `Personne n'a été interrogé sur ${others}.`,
  notAsked: "Personne n'a été interrogé là-dessus.",
  closest: (question, could) => `La question la plus proche : combien de personnes ${could} ?`,
  whichJoint: "S'agit-il du genou ou de la hanche ?",
  choice: "Se faire opérer ou non, c'est à vous et à votre chirurgien d'en décider.",
  keep: () => 'Touchez "Keep" pour garder ce qui est juste.',
  nothingHeard: "Je n'y ai rien trouvé à compter : qu'aimeriez-vous pouvoir refaire ? Si quelqu'un a besoin d'aide tout de suite, appelez le 999, ou le 111 si vous n'êtes pas sûr.",
  thereAlready: "C'est déjà sur la page.",
  tapFirst: "Répondez d'abord aux questions sur vous sur la page, en touchant les réponses. Je ne vois jamais ce que vous touchez.",
  sheetReady: "Votre feuille est sur la page. Relisez-la, changez ce que vous voulez et imprimez-la.",

  askGoal: "Qu'est-ce qui pourrait rendre cela plus ou moins probable pour moi ?",
  askHospital: "Comment cela s'est-il passé pour les personnes comme moi que vous avez opérées ici ?",
  askNever: (quote) => `J'ai dit : ${quote}. Est-ce réaliste pour moi, et quand ?`,
};
