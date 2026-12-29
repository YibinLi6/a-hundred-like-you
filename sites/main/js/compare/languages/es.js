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

export default {
  who: (question, fact, value) => AGED[value] ?? named(question, { [fact]: value }),
  whoAll: (question, { age, ...match }) => (age ? named(question, match).replace(/^\S+/, (people) => aged(people)[age]) : named(question, match)),
  afterwards: ({ id, joint }) => AFTERWARDS[id.slice(joint.length + 1)] ?? EASILY,
  // "podían hacer solas la compra"
  bySex: (could, sex) => (sex === "man" ? could.replace("solas", "solos") : could),

  of: (who, n, could) => `De cada 100 ${who}, ${n} ${could}.`,
  was: (who, n) => `De cada 100 ${who}, la cifra fue ${n}.`,
  both: (who, n, could, others, m) => `De cada 100 ${who}, ${n} ${could}, y de cada 100 ${others}, ${m}.`,
  everyone: (all) => `Entre todas las personas, la cifra fue ${all} de cada 100.`,
  ages: (could, a, b, c, d) => `De cada 100 personas menores de 60 años, ${a} ${could}. Entre los 60 y los 69 años, ${b}; entre los 70 y los 79, ${c}, y a partir de los 80, ${d}.`,
  hardly: "Apenas hay diferencia.",
  chance: "Esa diferencia podría deberse solo al azar.",

  bothLikeYou: (who, n, could, others, m) => `Entre quienes son como usted en todo lo demás, de cada 100 ${who}, ${n} ${could}, y de cada 100 ${others}, ${m}.`,
  ofEveryone: (n, m) => `Entre todas las personas, las cifras fueron ${n} y ${m}.`,
  whoLikeYou: (age) => AGED_LIKE_YOU[age],
  everyoneLikeYou: (all) => `Entre todas las personas como usted, la cifra fue ${all} de cada 100.`,
  agesLikeYou: (could, a, b, c, d) => `De cada 100 personas como usted menores de 60 años, ${a} ${could}. Entre los 60 y los 69 años, ${b}; entre los 70 y los 79, ${c}, y a partir de los 80, ${d}.`,

  tooFew: (who) => `Aquí se cuentan menos de 100 ${who}, y con tan poca gente la cifra no sería fiable.`,
  noAges: "Ahora mismo no puedo comparar edades. A la cifra de la página le falta una región, y las cifras por edad solo existen para todas las regiones juntas.",

  counted: (all) => `Lo he contado otra vez para quienes tienen una sola cosa en común con usted, y la página muestra qué es lo que más se aparta de la cifra de todas las personas: ${all} de cada 100. Nadie puede decir a qué se debe.`,
  largest: "Es la mayor diferencia que hay aquí, y nadie puede decir a qué se debe.",
  equal: "Aquí no hay ninguna otra diferencia mayor, y nadie puede decir a qué se deben las diferencias.",
  alone: "Nadie puede decir a qué se debe.",
  butOf: (who, n) => `Pero de cada 100 ${who}, la cifra fue ${n}.`,
  butOfBoth: (who, n, others, m) => `Pero de cada 100 ${who}, la cifra fue ${n}, y de cada 100 ${others}, ${m}.`,
  asEveryone: "Para las personas como usted fue casi igual que para todo el mundo.",
  littleDifference: "Al contar cada cosa por separado, también fue casi igual.",
  untold: "Para esta pregunta no ha dicho nada sobre usted, así que la cifra de la página es la de todas las personas.",
  onlyAges: (all) => `En esta pregunta, la página solo separa las cifras por edad. Entre todas las personas, la cifra fue ${all} de cada 100.`,
  oneForAll: (all) => `En esta pregunta hay una sola cifra, la de todas las personas: ${all} de cada 100.`,

  notBy: (topic, topics) => `No puedo comparar esto según ${topic}, solo según ${topics}.`,
  age: "la edad",
  countsBy: (topics) => `En esta pregunta, la página separa las cifras según ${topics}.`,
  notTold: (what) => `Los registros en los que se basan estas cifras no dicen nada sobre ${what}.`,
  untoldOf: { weight: "el peso de las personas", smoking: "el tabaco", drinking: "el alcohol", job: "el trabajo de las personas ni sobre el dinero que tienen", skin: "el color de piel de las personas ni sobre su fe" },
  askThem: "Pregúnteselo a su cirujano o a su médico de cabecera.",
  onTheirOwn: "A las personas se les preguntó si vivían solas, pero esta página no separa las cifras según eso.",

  noCause: "Nadie puede decir a qué se debe la diferencia.",
  noPromise: "Eso muestra cómo les fue a unas personas y a otras, no lo que cambiaría para usted.",
  noStick: "Aquí a nadie se le preguntó si usaba bastón, pero a las personas sí se les preguntó si tenían una discapacidad.",
  howManyIllnesses: "Esta página solo sabe cuántas enfermedades tenían las personas, no cuáles.",
};
