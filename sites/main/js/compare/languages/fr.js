// What the guide says in French when it has counted a figure again for other people. See en.js.

const aged = (people) => ({ "under 60": `${people} de moins de 60 ans`, "60 to 69": `${people} de 60 à 69 ans`, "70 to 79": `${people} de 70 à 79 ans`, "80 or over": `${people} de 80 ans ou plus` });
const WHO = {
  disability: { yes: "personnes ayant un handicap", no: "personnes sans handicap" },
  conditions: { 0: "personnes sans autre maladie", 1: "personnes ayant une autre maladie", "2+": "personnes ayant au moins deux autres maladies" },
  sex: { woman: "femmes", man: "hommes" },
  long: { no: "personnes qui avaient ce problème depuis cinq ans ou moins avant l'opération", yes: "personnes qui avaient ce problème depuis six ans ou plus avant l'opération" },
  anxious: { no: "personnes qui ne se sentaient ni anxieuses ni abattues avant l'opération", yes: "personnes qui se sentaient anxieuses ou abattues avant l'opération" },
  age: aged("personnes"),
};
// From the worst of the five answers to the best. Each question has words of its own for them.
const BEFORE = ["allait très mal", "allait mal", "allait plus ou moins bien", "allait assez bien", "allait bien"];

const ALIKE = "qui étaient dans la même situation que vous avant l'opération"; // not read yet

export default {
  who: (question, fact, value, { isTheirs = false } = {}) => (fact === "now" ? `personnes ${isTheirs ? "dans la même situation que vous" : `pour qui cela ${BEFORE[value]}`} avant l'opération` : WHO[fact][value]),
  bySex: (could, sex) => (sex === "man" ? could.replace("seules", "seuls") : could),

  of: (who, n, could) => (who.includes(ALIKE) ? `${n} personnes sur 100, parmi les ${who}, ${could}.` : `Sur 100 ${who}, ${n} ${could}.`), // not read yet
  was: (who, n) => `Sur 100 ${who}, c'était ${n}.`,
  both: (who, n, could, others, m) => `Sur 100 ${who}, ${n} ${could}, et sur 100 ${others}, ${m}.`,
  bothOfAll: (who, n, could, others, m) => `Pour l'ensemble des personnes, sur 100 ${who}, ${n} ${could}, et sur 100 ${others}, ${m}.`, // not read yet
  everyone: (all) => `Pour l'ensemble des personnes, c'était ${all} sur 100.`,
  ages: (could, a, b, c, d) => `Voici les quatre tranches d'âge pour l'ensemble des personnes : sur 100 personnes de moins de 60 ans, ${a} ${could}. Entre 60 et 69 ans, c'était ${b}, entre 70 et 79 ans, ${c}, et à partir de 80 ans, ${d}.`, // not read yet
  hardly: "Il n'y a presque pas de différence.",
  chance: "Le hasard seul pourrait expliquer cette différence.",

  bothLikeYou: (who, n, could, others, m) => `Parmi les personnes qui étaient dans la même situation que vous avant l'opération sur tous les autres points, sur 100 ${who}, ${n} ${could}, et sur 100 ${others}, ${m}.`, // not read yet
  ofEveryone: (n, m) => `Pour l'ensemble des personnes, c'était ${n} et ${m}.`,
  whoLikeYou: (age) => `${WHO.age[age]} ${ALIKE}`, // not read yet
  everyoneLikeYou: (all) => `C'était ${all} sur 100 pour l'ensemble des personnes ${ALIKE}.`, // not read yet
  agesLikeYou: (could, a, b, c, d) => `Voici les quatre tranches d'âge : sur 100 personnes de moins de 60 ans ${ALIKE}, ${a} ${could}. Entre 60 et 69 ans, c'était ${b}, entre 70 et 79 ans, ${c}, et à partir de 80 ans, ${d}.`, // not read yet

  noAges: "Je ne peux pas comparer les âges pour l'instant. Il manque une région dans le chiffre de la page, et les chiffres par âge ne sont disponibles que pour toutes les régions réunies.",

  counted: (all) => `J'ai recompté pour toutes les personnes qui ont un seul point en commun avec vous, et la page montre ce qui s'écarte le plus du chiffre de l'ensemble des personnes, ${all} sur 100. Personne ne peut dire à quoi cela tient.`,
  largest: "C'est la plus grande différence ici, et personne ne peut dire à quoi elle tient.",
  equal: "Aucune autre différence n'est plus grande ici, et personne ne peut dire à quoi cela tient.",
  alone: "Personne ne peut dire à quoi cela tient.",
  butOf: (who, n) => `Mais sur 100 ${who}, c'était ${n}.`,
  butOfBoth: (who, n, others, m) => `Mais sur 100 ${who}, c'était ${n}, et sur 100 ${others}, ${m}.`,
  asEveryone: "Pour les personnes qui étaient dans la même situation que vous avant l'opération, c'était à peu près comme pour tout le monde.", // not read yet
  littleDifference: "En ne prenant qu'un seul critère à la fois, c'était aussi à peu près pareil.",
  untold: "Vous n'avez rien indiqué à votre sujet pour cette question : le chiffre de la page est donc celui de tout le monde.",
  onlyAges: (all) => `Pour cette question, cette page ne tient compte que de l'âge. Pour l'ensemble des personnes, c'était ${all} sur 100.`,
  oneForAll: (all) => `Pour cette question, il n'y a qu'un seul chiffre, celui de l'ensemble des personnes : ${all} sur 100.`,

  notBy: (topic, topics) => `Je ne peux pas faire cette comparaison selon ce point : ${topic}. Je peux seulement la faire selon ceci : ${topics}.`,
  age: "l'âge",
};
