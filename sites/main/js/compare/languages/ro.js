// What the guide says in Romanian when it has counted a figure again for other people. See en.js.

const aged = (people) => ({ "under 60": `${people} sub 60 de ani`, "60 to 69": `${people} între 60 și 69 de ani`, "70 to 79": `${people} între 70 și 79 de ani`, "80 or over": `${people} de 80 de ani sau mai mult` });
// They all stand behind "din 100 de".
const WHO = {
  disability: { yes: "oameni cu un handicap", no: "oameni fără handicap" },
  conditions: { 0: "oameni fără alte boli", 1: "oameni cu încă o boală", "2+": "oameni cu încă două boli sau mai multe" },
  sex: { woman: "femei", man: "bărbați" },
  long: { no: "oameni care înainte de operație aveau problema de cel mult cinci ani", yes: "oameni care înainte de operație aveau problema de șase ani sau mai mult" },
  anxious: { no: "oameni care înainte de operație nu erau nici neliniștiți, nici abătuți", yes: "oameni care înainte de operație erau neliniștiți sau abătuți" },
  age: aged("oameni"),
};
// From the worst of the five answers to the best. Each question has words of its own for them.
const BEFORE = ["era cel mai rău", "era rău", "nu era nici bine, nici rău", "era destul de bine", "era bine"];

const ALIKE = "care înainte de operație erau într-o situație asemănătoare cu a dumneavoastră"; // not read yet

export default {
  who: (question, fact, value, { isTheirs = false } = {}) => (fact === "now" ? `oameni ${isTheirs ? "care din acest punct de vedere erau înainte de operație într-o situație asemănătoare cu a dumneavoastră" : `la care înainte de operație ${BEFORE[value]}`}` : WHO[fact][value]), // not read yet
  // "singuri" is said of men, and of people of both kinds.
  bySex: (could, sex) => (sex === "woman" ? could.replace("singuri", "singure").replace("îi încurca", "le încurca") : could),

  of: (who, n, could) => (who.includes(ALIKE) ? `${n} din 100 de ${who} ${could}.` : `Din 100 de ${who}, ${n} ${could}.`), // not read yet
  was: (who, n) => `Din 100 de ${who}, au fost ${n}.`, // not read yet
  both: (who, n, could, others, m) => `Din 100 de ${who}, ${n} ${could}, iar din 100 de ${others}, ${m}.`,
  bothOfAll: (who, n, could, others, m) => `La toți oamenii la un loc, din 100 de ${who}, ${n} ${could}, iar din 100 de ${others}, ${m}.`, // not read yet
  everyone: (all) => `La toți oamenii la un loc, cifra a fost ${all} din 100.`,
  ages: (could, a, b, c, d) => `Iată cele patru grupe de vârstă, la toți oamenii la un loc: din 100 de oameni sub 60 de ani, ${a} ${could}. Între 60 și 69 de ani cifra a fost ${b}, între 70 și 79 de ani a fost ${c}, iar de la 80 de ani în sus a fost ${d}.`, // not read yet
  hardly: "Aproape că nu este nicio diferență.",
  chance: "Diferența aceasta poate veni și numai din întâmplare.",

  bothLikeYou: (who, n, could, others, m) => `Printre oamenii care înainte de operație erau în rest într-o situație asemănătoare cu a dumneavoastră, din 100 de ${who}, ${n} ${could}, iar din 100 de ${others}, ${m}.`, // not read yet
  ofEveryone: (n, m) => `La toți oamenii la un loc, cifrele au fost ${n} și ${m}.`,
  whoLikeYou: (age) => `${WHO.age[age]} ${ALIKE}`, // not read yet
  everyoneLikeYou: (all) => `Cifra a fost ${all} din 100 la toți oamenii ${ALIKE}.`, // not read yet
  agesLikeYou: (could, a, b, c, d) => `Iată toate cele patru grupe de vârstă: ${a} din 100 de oameni sub 60 de ani ${ALIKE} ${could}. Între 60 și 69 de ani cifra a fost ${b}, între 70 și 79 de ani a fost ${c}, iar de la 80 de ani în sus a fost ${d}.`, // not read yet

  noAges: "Acum nu pot compara vârstele. Din cifra de pe pagină lipsește o regiune, iar cifrele pe vârste există numai pentru toate regiunile împreună.",

  counted: (all) => `Am numărat din nou, pe rând, după câte un lucru în comun cu dumneavoastră, iar pagina arată ce se îndepărtează cel mai mult de cifra pentru toți, ${all} din 100. Nimeni nu poate spune de unde vine asta.`, // not read yet
  largest: "Este cea mai mare diferență de aici și nimeni nu poate spune de unde vine.",
  equal: "Nicio altă diferență de aici nu este mai mare și nimeni nu poate spune de unde vin aceste diferențe.",
  alone: "Nimeni nu poate spune de unde vine asta.",
  butOf: (who, n) => `Dar din 100 de ${who}, au fost ${n}.`, // not read yet
  butOfBoth: (who, n, others, m) => `Dar din 100 de ${who}, au fost ${n}, iar din 100 de ${others}, ${m}.`, // not read yet
  asEveryone: "La oamenii care înainte de operație erau într-o situație asemănătoare cu a dumneavoastră a fost aproape la fel ca la toți.", // not read yet
  littleDifference: "Numărând după câte un lucru pe rând, a fost tot aproape la fel.",
  untold: "Nu ați spus nimic despre dumneavoastră aici, de aceea cifra de pe pagină este pentru toți.",
  onlyAges: (all) => `La această întrebare, pagina numără doar după vârstă. La toți oamenii la un loc, cifra a fost ${all} din 100.`,
  oneForAll: (all) => `La această întrebare există o singură cifră, cea pentru toți: ${all} din 100.`,

  notBy: (topic, topics) => `La această comparație nu pot lua în calcul ${topic}, ci doar ${topics}.`,
  age: "vârsta",
};
