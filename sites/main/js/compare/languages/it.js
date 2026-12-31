// What the guide says in Italian when it has counted a figure again for other people. See en.js.

const aged = (people) => ({ "under 60": `${people} sotto i 60 anni`, "60 to 69": `${people} fra i 60 e i 69 anni`, "70 to 79": `${people} fra i 70 e i 79 anni`, "80 or over": `${people} dagli 80 anni in su` });
const WHO = {
  disability: { yes: "persone con una disabilità", no: "persone senza disabilità" },
  conditions: { 0: "persone senza altre malattie", 1: "persone con un'altra malattia", "2+": "persone con due o più altre malattie" },
  sex: { woman: "donne", man: "uomini" },
  long: { no: "persone che prima dell'operazione avevano il problema da non più di cinque anni", yes: "persone che prima dell'operazione avevano il problema da sei anni o più" },
  anxious: { no: "persone che prima dell'operazione non si sentivano né in ansia né giù", yes: "persone che prima dell'operazione si sentivano in ansia o giù" },
  age: aged("persone"),
};
// From the worst of the five answers to the best. Each question has words of its own for them.
const BEFORE = ["andava nel modo peggiore", "andava male", "andava così così", "andava abbastanza bene", "andava bene"];

const ALIKE = "che prima dell'operazione erano in una situazione simile alla sua"; // not read yet

export default {
  who: (question, fact, value, { isTheirs = false } = {}) => (fact === "now" ? `persone per cui prima dell'operazione ${isTheirs ? "era come per lei" : BEFORE[value]}` : WHO[fact][value]),
  bySex: (could, sex) => (sex === "man" ? could.replace("da sole", "da soli") : could),

  of: (who, n, could) => (who.includes(ALIKE) ? `${n} su 100 ${who}, ${could}.` : `Su 100 ${who}, ${n} ${could}.`), // not read yet
  was: (who, n) => `Su 100 ${who}, la cifra era ${n}.`,
  both: (who, n, could, others, m) => `Su 100 ${who}, ${n} ${could}, e su 100 ${others}, ${m}.`,
  bothOfAll: (who, n, could, others, m) => `Fra tutte le persone, su 100 ${who}, ${n} ${could}, e su 100 ${others}, ${m}.`, // not read yet
  everyone: (all) => `Fra tutte le persone, la cifra era ${all} su 100.`,
  ages: (could, a, b, c, d) => `Ecco tutte e quattro le fasce d'età, fra tutte le persone: su 100 persone sotto i 60 anni, ${a} ${could}. Fra i 60 e i 69 anni la cifra era ${b}, fra i 70 e i 79 era ${c}, e dagli 80 in su ${d}.`, // not read yet
  hardly: "Non c'è quasi differenza.",
  chance: "Questa differenza potrebbe essere dovuta solo al caso.",

  bothLikeYou: (who, n, could, others, m) => `Fra le persone che prima dell'operazione erano in una situazione per il resto simile alla sua, su 100 ${who}, ${n} ${could}, e su 100 ${others}, ${m}.`, // not read yet
  ofEveryone: (n, m) => `Fra tutte le persone, le cifre erano ${n} e ${m}.`,
  whoLikeYou: (age) => `${WHO.age[age]} ${ALIKE}`, // not read yet
  everyoneLikeYou: (all) => `La cifra era ${all} su 100 fra tutte le persone ${ALIKE}.`, // not read yet
  agesLikeYou: (could, a, b, c, d) => `Ecco tutte e quattro le fasce d'età: su 100 persone sotto i 60 anni ${ALIKE}, ${a} ${could}. Fra i 60 e i 69 anni la cifra era ${b}, fra i 70 e i 79 era ${c}, e dagli 80 in su ${d}.`, // not read yet

  noAges: "Adesso non posso confrontare le età. Alla cifra sulla pagina manca una regione, e le cifre per età esistono solo per tutte le regioni insieme.",

  counted: (all) => `Ho contato di nuovo per chi ha una sola cosa in comune con lei, e la pagina mostra che cosa si allontana di più dalla cifra di tutte le persone, ${all} su 100. Nessuno può dire da che cosa dipenda.`,
  largest: "È la differenza più grande qui, e nessuno può dire da che cosa dipenda.",
  equal: "Nessun'altra differenza qui è più grande, e nessuno può dire da che cosa dipendano queste differenze.",
  alone: "Nessuno può dire da che cosa dipenda.",
  butOf: (who, n) => `Ma su 100 ${who}, la cifra era ${n}.`,
  butOfBoth: (who, n, others, m) => `Ma su 100 ${who}, la cifra era ${n}, e su 100 ${others}, ${m}.`,
  asEveryone: "Per le persone che prima dell'operazione erano in una situazione simile alla sua è andata quasi come per tutti.", // not read yet
  littleDifference: "Anche contando per una sola cosa alla volta è andata quasi allo stesso modo.",
  untold: "Su questo non ha detto nulla di sé, quindi la cifra sulla pagina riguarda tutti.",
  onlyAges: (all) => `Per questa domanda la pagina conta solo in base all'età. Fra tutte le persone, la cifra era ${all} su 100.`, // not read yet
  oneForAll: (all) => `Per questa domanda c'è una sola cifra, quella di tutte le persone: ${all} su 100.`, // not read yet

  notBy: (topic, topics) => `Non posso fare il confronto in base a questo: ${topic}. Posso farlo solo in base a quanto segue: ${topics}.`,
  age: "l'età",
};
