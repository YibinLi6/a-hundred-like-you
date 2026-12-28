// What the guide says in French. See en.js.

const JOINT = {
  knee: { the: "le genou", at: "au genou", because: "du genou", of: "de genou", same: "du même genou" },
  hip: { the: "la hanche", at: "à la hanche", because: "de la hanche", of: "de hanche", same: "de la même hanche" },
};

const COULD = {
  kneel: () => "pouvaient s'agenouiller et se relever avec peu ou pas de difficulté",
  pain: ({ at }) => `n'avaient pas de douleur ${at}, ou seulement très légère`,
  sudden: ({ at }) => `n'avaient pas de douleur vive et soudaine ${at}, ou seulement un ou deux jours en quatre semaines`,
  night: ({ at }) => `n'avaient pas mal ${at} la nuit au lit, ou seulement une ou deux nuits en quatre semaines`,
  wash: ({ at }) => `pouvaient se laver et se sécher avec peu ou pas de gêne ${at}`,
  transport: ({ at }) => `pouvaient monter en voiture et en descendre, ou prendre les transports en commun, avec peu ou pas de gêne ${at}`,
  walk: () => "pouvaient marcher plus d'un quart d'heure sans forte douleur",
  stand: ({ at }) => `pouvaient se lever de leur chaise après un repas avec peu ou pas de douleur ${at}`,
  limp: ({ because }) => `ne boitaient pas à cause ${because}, ou seulement de temps en temps`,
  work: () => "pouvaient faire leur travail habituel et le ménage avec peu ou pas de douleur",
  giveway: () => "n'avaient pas l'impression que le genou allait lâcher, ou seulement de temps en temps",
  socks: () => "pouvaient mettre seules leurs chaussettes, leurs bas ou leurs collants avec peu ou pas de difficulté",
  shop: () => "pouvaient faire seules les courses de la maison avec peu ou pas de difficulté",
  stairs: ({ the }) => `pouvaient ${the === JOINT.knee.the ? "descendre" : "monter"} un étage à pied avec peu ou pas de difficulté`,
  better: ({ of }) => `ont dit que leurs problèmes ${of} allaient beaucoup mieux qu'avant`,
  result: () => "ont trouvé le résultat bon, très bon ou excellent",
  again: ({ same }) => `avaient été opérées une nouvelle fois ${same}`,
  readmitted: () => "étaient retournées à l'hôpital depuis l'opération",
  wound: () => "ont signalé des problèmes de cicatrice ou de plaie",
  urine: () => "ont signalé des problèmes urinaires",
  bleeding: () => "ont signalé des saignements",
  allergy: () => "ont signalé une allergie ou une réaction à un médicament",
};

// What became of the others: first those who came close. After a worry it is everybody else.
const HARDER = ["{n} autres y arrivaient, mais plus difficilement", "{n} n'y arrivaient pas"];
const NOT_SO = ["ce n'était pas le cas pour {n}"];
const OTHERS = {
  kneel: HARDER, shop: HARDER, socks: HARDER, stairs: HARDER, wash: HARDER, transport: HARDER,
  pain: ["{n} autres avaient une douleur légère", "{n} avaient une douleur moyenne ou forte"],
  night: ["{n} avaient mal certaines nuits", "{n} avaient mal presque toutes les nuits ou toutes les nuits"],
  sudden: ["{n} en avaient certains jours", "{n} en avaient presque tous les jours ou tous les jours"],
  walk: ["{n} autres pouvaient marcher de 5 à 15 minutes", "{n} ne pouvaient marcher que chez elles, ou pas du tout"],
  stand: ["{n} autres y arrivaient, mais avec une douleur moyenne", "{n} avaient très mal"],
  limp: ["{n} boitaient souvent", "{n} boitaient presque tout le temps ou tout le temps"],
  work: ["pour {n}, la douleur gênait modérément", "pour {n}, elle gênait beaucoup ou complètement"],
  giveway: ["{n} l'avaient souvent", "{n} l'avaient presque tout le temps ou tout le temps"],
  better: ["{n} autres ont dit que cela allait un peu mieux", "{n} ont dit que c'était pareil ou pire"],
  result: ["{n} l'ont trouvé moyen", "{n} l'ont trouvé mauvais"],
};

// How the age mattered, where it did.
const BY_AGE = { young: ", et chez les moins de 60 ans ce chiffre était un peu plus bas", old: ", et à partir de 80 ans ce chiffre était un peu plus bas", each: ", et cette page peut compter ce chiffre pour chaque âge", none: "" };

export default {
  label: { knee: "Prothèse du genou", hip: "Prothèse de hanche" },
  labelled: (about, text) => `${about.join(", ")} : ${text}`,
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ kind, joint }) => `${kind === "worry" ? "interrogées " : ""}environ six mois après la pose d'une prothèse ${JOINT[joint].of}`,
  others: ({ id, joint }) => OTHERS[id.slice(joint.length + 1)] ?? NOT_SO,

  likeYou: (n, could, when) => `Sur 100 personnes qui ont commencé comme vous, ${n} ${could}, ${when}.`,
  everyone: (n, could, when) => `Sur 100 personnes, ${n} ${could}, ${when}.`,
  there: (n, place, could, when) => `Sur 100 personnes opérées à ${place}, ${n} ${could}, ${when}.`,
  inEngland: (n, could) => `Dans toute l'Angleterre, sur 100 personnes, ${n} ${could}.`,
  compared: (n, could, all) => `Sur 100 personnes qui ont commencé comme vous, ${n} ${could}. Sur l'ensemble des personnes, c'était ${all} sur 100.`,

  between: [", ", ", et ", "."],
  thanBefore: ["pour {n} sur 100, c'était mieux qu'avant l'opération", "pour {n} c'était pareil", "pour {n} c'était moins bien", "pour {n} sur 100, c'était comme avant l'opération", "pour personne ce n'était moins bien"],
  worseFirst: (joint) => [`ont dit que leurs problèmes ${JOINT[joint].of} étaient les mêmes qu'avant ou pires`, "{n} ont dit que cela allait beaucoup mieux"],

  within: (usual, low, high) => `Un chiffre comme celui-là peut être dû au seul hasard : ${usual}, et par le seul effet du hasard la plupart des hôpitaux avec autant de réponses se situent entre ${low} et ${high}.`, // not read yet
  outside: (usual, low, high) => `Le hasard seul va rarement aussi loin : ${usual}, et par le seul effet du hasard la plupart des hôpitaux avec autant de réponses se situent entre ${low} et ${high}, mais pas tous.`, // not read yet
  far: (usual, low, high) => `Le hasard seul n'explique guère la différence : ${usual}, et par hasard la plupart des hôpitaux avec autant de réponses se situent entre ${low} et ${high}.`,
  usual: (n, alike) => `${alike ? "chez des personnes parties du même point" : "dans toute l'Angleterre"}, l'habituel est ${n} sur 100`,
  form: (usual) => `${usual}, mais la différence peut venir du formulaire : beaucoup de ceux de cet hôpital semblent avoir été recueillis autrement.`,
  noUsual: "Cette page ne peut pas dire ce qui serait habituel là-bas, donc ce chiffre seul dit peu.",

  topics: { now: "comment c'était avant l'opération", disability: "un handicap ou non", conditions: "d'autres maladies", sex: "être une femme ou un homme", long: "depuis quand durait le problème", anxious: "se sentir anxieux ou abattu" },
  sameAnswers: (n, topics) => `Ce sont ${n} personnes qui ont répondu comme vous sur ces points : ${topics}.`,
  everybody: (n, joint) => `Ce sont toutes les personnes avec ${{ knee: "un nouveau genou", hip: "une nouvelle hanche" }[joint]} qui ont répondu à cette question : ${n}.`,
  ages: ({ joint, byAge }) => `La plupart des personnes ayant reçu ${{ knee: "un nouveau genou", hip: "une nouvelle hanche" }[joint]} avaient entre 60 et 79 ans${BY_AGE[byAge]}.`,

  wentWrong: ({ when, joint, wound, urine, allergy, bleeding, readmitted, again }) =>
    `${when}, ${wound} personnes sur 100 ont signalé des problèmes de plaie, ${urine} des problèmes urinaires, ${allergy} une réaction à un médicament et ${bleeding} des saignements ; ${readmitted} étaient retournées à l'hôpital et ${again} avaient été opérées une nouvelle fois ${JOINT[joint].same}.`,
  withHips: (figures) => `Avec une nouvelle hanche, c'était ${figures}, et personne n'a compté ici combien sont mortes.`,
  notCounted: "Personne n'a compté ici combien sont mortes, ni comment cela s'est passé pour celles qui n'ont pas répondu.",

  notAForecast: "C'est ce qui s'est passé pour d'autres, pas ce qui vous arrivera.",
  tooFew: "Trop peu de personnes ont commencé comme vous pour dire quelque chose de fiable, ce chiffre est donc celui de tout le monde.",
  tooFewThere: (place) => `Trop peu de personnes opérées à ${place} ont répondu à cela pour dire quelque chose de fiable.`,
  notUsed: (place) => `Les réponses des personnes opérées à ${place} ne sont pas utilisées ici, car il y a eu une erreur quand elles ont été enregistrées.`,
  unreadable: "Les chiffres de cet hôpital ne peuvent pas être lus pour l'instant. Réessayez dans un moment.",
  noneReadable: "Aucun chiffre ne peut être lu pour l'instant. Réessayez dans un moment.",
  missing: (regions) => `C'est sans compter ${regions} : les chiffres de là-bas ne peuvent pas être utilisés pour l'instant.`,
  notSent: (site) => `Rien n'a été envoyé, je ne sais donc pas ce que ce site dirait. Vous pouvez me le redemander ou ouvrir vous-même sa page : ${site}.`,
  noAnswer: (site) => `Ce site n'a pas répondu, je ne sais donc pas ce qu'il dirait. Réessayez dans un moment ou ouvrez vous-même sa page : ${site}.`,
  tooMuch: (site) => `Cet autre site demandait trop à l'IA pour une seule question, j'ai donc arrêté. Vous pouvez ouvrir sa page vous-même : ${site}.`, // not read yet
  noHospital: "Vous n'avez choisi aucun hôpital, personne n'a donc été interrogé. Redemandez-moi si vous souhaitez en choisir un.",
  takeToo: "Alors prenez aussi cette fiche.",
  notNeeded: "Alors vous n'avez pas besoin de cette fiche.",

  desks: { evidence: "Le guichet des études", recovery: "Le guichet de la convalescence", hospital: (place) => `Le guichet pour ${place}` },
  says: (site) => `${site} dit :`,
  othersSay: (site) => `${site}, un site qui n'est pas le nôtre, dit :`,
  nothingThere: (site) => `${site} n'a rien à ce sujet.`,

  whenIsIt: "En quel mois a lieu l'opération ?",
  whichMonth: "De quel mois s'agit-il ?",
  byThen: (planned, then) => `Après une opération en ${planned}, on peut essayer de s'agenouiller en ${then} au plus tôt.`,
  askAgain: { knee: "Quand peut-on essayer de s'agenouiller avec un nouveau genou ?", hip: "Quand peut-on jardiner à nouveau avec une nouvelle hanche ?" },
  askSowClock: "Sow Clock, le site d'une autre équipe, a une liste de ce qu'on peut semer selon le moment, et seule la demande de cette liste y est envoyée. Voulez-vous que je pose la question ?", // not read yet
  isAskingSowClock: "Je demande la liste à Sow Clock.", // not read yet
  sown: (month, isBefore, plants) => `Pour ${month}, ${isBefore ? "avant" : "après"} la dernière gelée, la liste de Sow Clock contient ceci, avec le nombre de jours jusqu'à la première récolte : ${plants.join(", ")}.`, // not read yet
  plant: (name, from, to) => `${name} (${from} à ${to})`, // not read yet
  plants: { "bush-bean": "haricots", sunflower: "tournesols", basil: "basilic", zucchini: "courgettes", cucumber: "concombres", pumpkin: "potirons", "sweet-corn": "maïs doux", pea: "petits pois", carrot: "carottes", lettuce: "laitues", radish: "radis", spinach: "épinards", kale: "chou kale" }, // not read yet

  helpNow: "Si quelqu'un est en danger en ce moment, appelez le 999 (hors du Royaume-Uni, votre numéro d'urgence), ou le 111 si vous n'êtes pas sûr. Si vous avez besoin de parler à quelqu'un, appelez les Samaritans au 116 123, gratuitement, jour et nuit.",
  whomToCall: "Douleur dans la poitrine, mal à respirer ou mauvaise chute : appelez le 999. Autre chose qui ne peut pas attendre : appelez le 111.", // not read yet
  whatThisIs: "Cette page montre comment cela s'est passé pour des personnes en Angleterre qui ont reçu une nouvelle hanche ou un nouveau genou. Dites-moi ce que vous voulez pouvoir refaire, et voyez combien de personnes sur 100 comme vous y arrivaient.",
  whereFrom: "En Angleterre, le NHS a posé les mêmes questions avant une première prothèse de hanche ou de genou et environ six mois après. NHS England publie les réponses sans les noms, et cette page les compte : opérations d'avril 2022 à mars 2025.",
  whoseIsIt: "Ce n'est pas le NHS : c'est une page indépendante, et aucun hôpital ne la gère ni ne l'a vérifiée. Elle compte les réponses que des patients ont données au NHS et ne vend rien.",
  whoAmI: "Je suis un programme informatique, une IA, pas une personne ni un médecin. Je peux vous montrer comment cela s'est passé pour d'autres et vous aider à écrire les questions pour votre chirurgien.",
  whoSees: "Quand l'IA est activée, elle lit ce que vous écrivez et les objectifs de votre liste. Vos réponses sur vous-même ne quittent jamais cette page, et je vous demande avant d'envoyer quoi que ce soit à un autre site.",
  aboutDesks: "Chaque guichet est un petit site à nous qui parle pour les personnes opérées dans un hôpital. Quand vous regardez un objectif, ils comptent tous ensemble.",
  whoRuns: (all) => `Aucun hôpital ne tient encore le sien. Nous avons fait ${all ? `les ${all} guichets` : "tous ces guichets"} à partir d'une liste publique, donc nous savons ce que contient chaque tableau. Quand les hôpitaux tiendront le leur, personne ne pourra lire un seul de ces tableaux, et nous non plus.`,
  slow: "L'IA est lente en ce moment, alors j'ai cherché les mots que je connais.",
  noAi: "Sans IA, j'ai cherché les mots que je connais.",
  needsAi: "Sans IA, je ne peux pas répondre à cela.",
  askLater: "Reposez-moi la question plus tard, s'il vous plaît.",
  setOneUp: "Vous pouvez en configurer une ou continuer en touchant les boutons.",
  inEnglish: "C'est en anglais. Sans IA, je ne peux pas le traduire.",
  byWords: "J'ai cherché des mots clés dans ce que vous avez écrit.",
  check: "Veuillez vérifier.",
  leaveOut: "Retirez ce qui ne convient pas, puis continuez.",
  nothingNew: "J'ai cherché des mots clés dans ce que vous avez écrit et n'ai rien trouvé de nouveau.",
  noGoal: "Je n'y ai trouvé aucun objectif. Touchez ce qui compte pour vous, ou dites-le autrement.",
  otherFigure: "D'ici, personne ne peut dire comment l'autre chiffre a été calculé.",
  onlyThen: "Après l'opération, la question n'a été posée qu'une fois, au bout d'environ six mois, donc cette page ne peut pas dire ce qu'il en est plus tôt ou plus tard.",
  whateverHealth: "Ces chiffres ne disent pas ce qu'il en est avec telle ou telle maladie. Votre chirurgien peut vous en dire plus pour quelqu'un dans votre état de santé.",
  ownWords: "Ce sont les réponses des personnes elles-mêmes, pas ce qu'un médecin a constaté, et on n'a demandé à personne pourquoi.",
  abroad: "Seules les opérations payées par le NHS en Angleterre sont comptées ici, donc cette page ne peut pas dire ce qu'il en est dans un autre pays.",
  partial: "Les dossiers ne disent pas quelles prothèses de genou étaient partielles, donc cette page ne peut pas les compter. Votre chirurgien sait de laquelle il s'agit.",
  both: "Cette page compte des opérations, donc une personne qui en a eu deux peut y figurer deux fois. Les dossiers ne disent pas de qui il s'agit.",
  otherJoint: "On n'a demandé à personne si une autre articulation fait mal aussi. Les chiffres portent sur l'articulation opérée.",
  redone: "Seules les premières opérations sont comptées ici, donc cette page ne peut pas dire ce qu'il en est quand une prothèse est changée à nouveau.",
  paid: "Seules les opérations payées par le NHS sont comptées ici, où qu'elles aient été faites.",
  waiting: "Toutes les personnes comptées ici ont été opérées, donc cette page ne peut pas dire ce que donnerait l'attente.",
  whoAnswered: "Seules les personnes qui ont répondu les deux fois sont comptées ici, et on ignore comment vont les autres.",
  ifTheyDidWorse: (worse, everyone) => `Si cela s'était moins bien passé pour elles dans la même mesure que pour les personnes aidées avec le formulaire, ce serait ${worse} sur 100 pour l'ensemble, et non ${everyone}.`,
  howSure: "La partie \"How sure is this?\" de la page en dit plus.",
  nobodyCounted: "Personne n'a compté cela ici. Votre chirurgien peut vous dire quel est le risque pour quelqu'un dans votre état de santé.",
  sorry: "Toutes mes condoléances.",
  lasts: "Personne n'a été interrogé sur la durée de vie d'une prothèse. Votre chirurgien peut vous dire ce que l'on en sait.",
  notOurs: "C'est à vous et à votre chirurgien d'en décider. Cette page montre seulement comment cela s'est passé pour d'autres.",
  noRanking: "Cette page ne sait rien sur tel ou tel chirurgien et ne classe pas les hôpitaux. Dites-moi quel est votre hôpital, et je peux demander comment cela s'est passé pour les personnes qui y ont été opérées.",
  noCoward: "Bien réfléchir avant une opération n'a rien de lâche. Je ne peux pas dire qui a raison, mais je peux vous montrer comment cela s'est passé pour d'autres ou vous aider à noter quoi demander à votre chirurgien.",
  afraid: "Il n'y a aucune honte à avoir peur d'une opération. Je peux vous montrer comment cela s'est passé pour d'autres ou vous aider à noter quoi demander à votre chirurgien.",

  onTheCards: "Chaque fiche dit combien de personnes ont été étudiées et ce qu'il faut garder à l'esprit.", // not read yet
  askCiteGuard: "CiteGuard, le site d'une autre équipe, peut vérifier si une étude a été retirée, et seuls les numéros des études y sont envoyés. Voulez-vous que je pose la question ?", // not read yet
  isLooking: "CiteGuard est en train de vérifier.", // not read yet
  notWithdrawn: (n, name) => (n === 1 ? `Cette étude n'a pas été retirée : ${name}.` : `Aucune de ces ${n} études n'a été retirée.`), // not read yet
  withdrawn: (name) => `Cette étude a été retirée : ${name}. Ne vous y fiez pas.`, // not read yet
  lookedOn: (day) => `CiteGuard, le site d'une autre équipe, a vérifié le ${day}.`, // not read yet
  citesWithdrawn: (name) => `Une étude cite une publication qui a été retirée, mais cela ne suffit pas à la rendre fausse : ${name}.`, // not read yet
  halfLooked: "Il n'a pas toujours pu consulter les deux registres de la recherche.", // not read yet
  noWordOn: (n) => (n === 1 ? "Il n'a pas répondu pour une autre étude, et cela ne dit rien à son sujet." : `Il n'a pas répondu pour ${n} autres études, et cela ne dit rien à leur sujet.`), // not read yet
  noCiteGuard: "CiteGuard n'est pas joignable pour le moment, et cela ne dit rien sur les études.", // not read yet

  and: "et",
  or: "ou",
  heard: (words) => `J'ai entendu ${words}.`,
  heardBut: (words, others) => `J'ai entendu ${words}, mais personne n'a été interrogé sur ${others}.`,
  nobodyAsked: (others) => `Personne n'a été interrogé sur ${others}.`,
  notAsked: "Personne n'a été interrogé là-dessus.",
  onlyThere: { kneel: "si elles pouvaient s'agenouiller", giveway: "si elles avaient l'impression que le genou allait lâcher", sudden: "si elles avaient des douleurs vives et soudaines", socks: "si elles pouvaient mettre seules leurs chaussettes, leurs bas ou leurs collants" },
  notWith: (joint, topics) => `On n'a pas demandé aux personnes avec ${{ knee: "un nouveau genou", hip: "une nouvelle hanche" }[joint]} ${topics}.`,
  whatElse: "Qu'est-ce qui compte encore pour vous ?",
  closest: (question, could) => `La question la plus proche : combien de personnes ${could} ?`,
  whichJoint: "S'agit-il du genou ou de la hanche ?",
  choice: "Se faire opérer ou non, c'est à vous et à votre chirurgien d'en décider.",
  ifRight: "Si c'est bien cela, continuez.",
  nothingHeard: "Je n'y ai rien trouvé à compter : qu'aimeriez-vous pouvoir refaire ? Si quelqu'un a besoin d'aide tout de suite, appelez le 999, ou le 111 si vous n'êtes pas sûr.",
  thereAlready: "C'est déjà sur la page.",
  ofEveryone: "C'est pour tout le monde.",
  thenLikeYou: "Pour des personnes comme vous, répondez aux questions sur vous sur la page, en touchant les réponses.",
  tapFirst: "Répondez d'abord aux questions sur vous sur la page, en touchant les réponses. Ces réponses ne quittent jamais cette page.",
  sheetReady: "Votre feuille est sur la page. Relisez-la, changez ce que vous voulez et imprimez-la.",
  whatAgain: "Que voulez-vous pouvoir refaire ?",
  whatNext: "Vous pouvez regarder un autre objectif, me demander ce qui aide ou comment cela s'est passé dans votre hôpital, ou demander une feuille pour votre rendez-vous.",

  askGoal: "Qu'est-ce qui pourrait rendre cela plus ou moins probable pour moi ?",
  askHospital: "Comment cela s'est-il passé pour les personnes comme moi que vous avez opérées ici ?",
  askNever: (quote) => `J'ai dit : ${quote}. Est-ce réaliste pour moi, et quand ?`,
};
