// What the guide says in Spanish when it has counted a figure again for other people. See en.js.

import { groupOf } from "../../../count/groups.js";
import { Sentence } from "../../../ui/translate.js";
import page from "../../page/languages/es.js";

const AFTERWARDS = {
  pain: "no tenían dolor después, o solo muy leve",
  night: "no lo tenían después, o solo una o dos noches en cuatro semanas",
  sudden: "no los tenían después, o solo uno o dos días en cuatro semanas",
  walk: "podían caminar después más de un cuarto de hora sin un dolor fuerte",
  stand: "tenían después poco dolor o ninguno",
  limp: "no cojeaban después, o solo de vez en cuando",
  work: "podían hacerlo después con poca o ninguna dificultad por el dolor",
  giveway: "no lo sentían después, o solo de vez en cuando",
};
const EASILY = "podían hacerlo después, con poca o ninguna dificultad";
const aged = (people) => ({ "under 60": `${people} menores de 60 años`, "60 to 69": `${people} de 60 a 69 años`, "70 to 79": `${people} de 70 a 79 años`, "80 or over": `${people} de 80 años o más` });
const AGED = aged("personas"), AGED_LIKE_YOU = aged("personas como usted");
/** A group as the page calls it: "personas que antes de la operación no podían arrodillarse". */
const named = (question, match) => String(new Sentence(() => groupOf(question, { match }).say(page)));

// not read yet
export default {
  who: (question, fact, value) => AGED[value] ?? named(question, { [fact]: value }),
  whoAll: (question, { age, ...match }) => (age ? named(question, match).replace(/^\S+/, (people) => aged(people)[age]) : named(question, match)),
  afterwards: ({ id, joint }) => AFTERWARDS[id.slice(joint.length + 1)] ?? EASILY,
  // "podían hacer solas la compra"
  bySex: (could, sex) => (sex === "man" ? could.replace("solas", "solos") : could),

  of: (who, n, could) => `De cada 100 ${who}, ${n} ${could}.`,
  was: (who, n) => `De cada 100 ${who}, fueron ${n}.`,
  both: (who, n, could, others, m) => `De cada 100 ${who}, ${n} ${could}, y de cada 100 ${others}, ${m}.`,
  everyone: (all) => `Entre todas las personas fueron ${all} de cada 100.`,
  ages: (could, a, b, c, d) => `De cada 100 personas menores de 60 años, ${a} ${could}. Entre los 60 y los 69 años fueron ${b}, entre los 70 y los 79, ${c}, y a partir de los 80, ${d}.`,
  hardly: "Apenas hay diferencia.",
  chance: "Esa diferencia podría deberse solo al azar.",

  bothLikeYou: (who, n, could, others, m) => `Entre las personas como usted en todo lo demás, de cada 100 ${who}, ${n} ${could}, y de cada 100 ${others}, ${m}.`,
  ofEveryone: (n, m) => `Entre todas las personas fueron ${n} y ${m}.`,
  whoLikeYou: (age) => AGED_LIKE_YOU[age],
  everyoneLikeYou: (all) => `Entre todas las personas como usted fueron ${all} de cada 100.`,
  agesLikeYou: (could, a, b, c, d) => `De cada 100 personas como usted menores de 60 años, ${a} ${could}. Entre los 60 y los 69 años fueron ${b}, entre los 70 y los 79, ${c}, y a partir de los 80, ${d}.`,

  tooFew: (who) => `Aquí se cuentan menos de 100 ${who}, y con tan poca gente la cifra no sería fiable.`,
  noAges: "Ahora mismo no puedo comparar edades. A la cifra de la página le falta una región, y las cifras por edad solo existen para todas las regiones juntas.",

  counted: (all) => `Lo he contado otra vez para quienes tienen una sola cosa en común con usted, y la página muestra qué es lo que más se aparta de las ${all} de cada 100 entre todas las personas. Nadie puede decir a qué se debe.`,
  largest: "Es la mayor diferencia que hay aquí, y nadie puede decir a qué se debe.",
  equal: "Ninguna otra diferencia es mayor aquí, y nadie puede decir a qué se deben.",
  alone: "Nadie puede decir a qué se debe.",
  butOf: (who, n) => `Pero de cada 100 ${who}, fueron ${n}.`,
  butOfBoth: (who, n, others, m) => `Pero de cada 100 ${who}, fueron ${n}, y de cada 100 ${others}, ${m}.`,
  asEveryone: "Para las personas como usted fue casi igual que para todas.",
  littleDifference: "Contando por una sola cosa cada vez, también fue casi igual.",
  untold: "No ha dicho nada sobre usted para esto, así que la cifra de la página es la de todas las personas.",
  oneForAll: (all) => `En esta pregunta no se distingue a las personas por nada de lo que dijeron, así que hay una sola cifra para todas: ${all} de cada 100.`,

  notBy: (topic, topics) => `No puedo comparar esto por ${topic}, solo por esto: ${topics}.`,
  age: "la edad",
  notAsked: (what, topics) => (topics ? `Aquí a nadie se le preguntó ${what}, solo esto: ${topics}.` : `Aquí a nadie se le preguntó ${what}.`),
  askThem: "Pregúnteselo a su cirujano o a su médico de cabecera.",
  unasked: { weight: "cuánto pesaba", smoking: "si fumaba", drinking: "si bebía alcohol", onTheirOwn: "si vivía con alguien", job: "en qué trabajaba ni cuánto ganaba", skin: "por el color de su piel ni por su fe" },

  noCause: "Nadie puede decir a qué se debe la diferencia.",
  noPromise: "Así les fue a personas distintas; no es lo que cambiaría para usted.",
  noStick: "Aquí a nadie se le preguntó si usaba bastón, solo si tenía una discapacidad.",
  howManyIllnesses: "Esta página solo sabe cuántas enfermedades tenían, no cuáles.",
};
