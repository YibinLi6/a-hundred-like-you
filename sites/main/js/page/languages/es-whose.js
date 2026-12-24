// Whose hip or knee it is, when somebody writes in Spanish: "Mi madre ya no puede ponerse los calcetines".
// The same as ../../openly/whose.js does for English, with fewer rules. No AI is asked, and in doubt it is the visitor.

/** Whom people ask for, and the English word that the page keeps for them. Accents are gone by then. */
const PEOPLE = {
  mama: "mum", mami: "mum", madre: "mother", papa: "dad", papi: "dad", padre: "father", marido: "husband", esposo: "husband", mujer: "wife", esposa: "wife", pareja: "partner",
  abuela: "grandmother", abuelita: "grandmother", abuelo: "grandfather", abuelito: "grandfather", hermana: "sister", hermano: "brother", tia: "aunt", tio: "uncle",
  suegra: "mother-in-law", suegro: "father-in-law", cunada: "sister-in-law", cunado: "brother-in-law",
};
const MY = "(?:mi|nuestr[ao]) (?:querid[ao] |pobre |ancian[ao] )?";
const THEM = `${MY}(${Object.keys(PEOPLE).join("|")})\\b`;
/** What is said about somebody whose joint it is. It says "she", so it can't be about whoever writes. */
const NEEDS = `(?:(?:ya|aun|todavia|tambien|solo|apenas|casi|siempre|nunca|tanto|a menudo|a veces|por la noche|ahora|no|se|le|lo|la|los|las) )*(?:${[
  "puede|podra|podria|pueda|quiere|querria|quisiera|necesita|necesitara|necesitaria|tiene|tendra|tenga|sufre|padece|cojea|camina|anda|duerme|sube|baja|se levanta|se agacha|logra|consigue",
  "duelen?|molesta|cuesta|gustaria|encantaria|falla|desea|suena con|espera (?:poder|volver|una|la)|vive sol[ao]|esta (?:mal|peor|esperando|pensando|en lista|coja|cojo|con)|van? a (?:operar(?:se)?|ser operad[ao]|tener|necesitar|recibir|poner)|opera(?:ra)?|entra en quirofano",
].join("|")})\\b`;

/** An operation that is still to come. One that is over may be told by somebody whose turn it is now. */
const OPERATE = "(?:operan|operaran|operen|operar)\\b";

/** What tells of somebody else. Each has the person in its first group. */
const ABOUT_THEM = [
  `(?<!\\b(?:con|a|de|para|por|que|y) )${THEM}(?:, [^,.;!?]*,| \\([^)]*\\)| de \\d+(?: anos)?| que)? ${NEEDS}`, // "Mi madre, de 82 años, no puede ..."
  `\\b(?:que|si|cuando|como|y) ${THEM} ${NEEDS}`, // "Quiero que mi madre pueda ..."
  `\\ba ${THEM}(?: [a-z]+){0,2}? les?\\b`, // "A mi madre le duele ..."
  `\\ba ${THEM}(?: [a-z]+){0,2}? l[ao] (?:[a-z]+ ){0,3}?${OPERATE}`, // "A mi madre la operan en marzo"
  `\\b${OPERATE} a ${THEM}`, // "Van a operar a mi madre"
  `\\b(?:puede|podra|podria|volvera a \\w+|deberia|tendra|necesita|necesitara) ${THEM}`, // "¿Podrá mi madre ...?"
  `\\ble (?:ayudar[aei]a?|ayuda|servir[ai]a?|sirve|conviene|convendr[ai]a?)\\b[^.;!?]* a ${THEM}`, // "¿Le ayudará a mi madre ...?"
  `(?:^|[.,;:!?] ?|\\b(?:es|seria|pregunto|pregunta|escribo|consulta|cita|hoja|informacion) )(?:para|por|sobre|de parte de) ${THEM}`, // "Es para mi madre."
  `\\b(?:rodillas?|caderas?|piernas?|articulacion|operacion|protesis|dolor|dolores|cojera|cita)(?: [a-z]+){0,2} de ${THEM}`, // "la rodilla de mi padre"
  `\\b(?:cuido (?:a|de)|me preocupa|preocupad[ao] por|vivo con|acompano a) ${THEM}.*?(?:[.,;]| y| porque| que)(?: ella| el)? ${NEEDS}`, // "Cuido a mi madre, ya no puede ..."
  `${THEM} vive [^.;!?]*? y ${NEEDS}`, // "Mi madre vive conmigo y no puede ..."
].map((pattern) => new RegExp(pattern, "g"));

/** What people say of themselves while they ask for somebody else. */
const NEUTRAL = [
  "\\b(?:me|nos) (?:preocupa|gustaria (?:que|saber|preguntar|entender|ayudar))\\b|\\bestoy (?:muy |un poco )?preocupad[ao]\\b|\\bno (?:se|sabemos) (?:si|como|que|cuando)\\b|\\b(?:creo|pienso|espero|esperamos|deseo) que\\b",
  "\\b(?:quiero|queremos|necesito|necesitamos) (?:que|saber|preguntar|entender|informarme|informacion|ayudarl[ae]|preparar)\\b|\\b(?:puedo|podemos) (?:ayudarl[ae]|hacer (?:por|para))\\b",
  "\\b(?:pregunto|escribo|cuido|acompano)\\b|\\bvivo con\\b|\\bvive con(?:migo| nosotr[ao]s)\\b|\\bsoy (?:su|la|el) (?:hij[ao]|niet[ao]|nuera|yerno|cuidadora?)\\b",
  "\\b(?:me|nos) (?:dice|dicen|cuenta|pide|pregunta|llama|ha dicho|ha pedido)\\b|\\b(?:mi|nuestra) (?:casa|pregunta|familia)\\b",
  "\\b(?:duerme|firme)\\b", // they end like "ponerme"
  `\\b${MY}(?=(?:${Object.keys(PEOPLE).join("|")})\\b)`,
].map((pattern) => new RegExp(pattern, "g"));
/** Whoever says one of these speaks of themselves. Many verbs do it without a word for "I": "Quiero", "arrodillarme". */
const THEMSELVES = /\b(?:yo|me|mi|mis|mi[ao]s?|conmigo|nos|nosotr[ao]s|nuestr[ao]s?|quiero|puedo|podre|tengo|necesito|debo|vivo|voy|vuelvo|estoy|soy|hago|camino|ando|duermo|cojeo|subo|siento|sufro|llevo|echo|espero|deseo|queremos|podemos|tenemos|necesitamos|vamos|estamos|somos)\b|\w[aei]r(?:me|nos)(?:l[aeo]s?)?\b|\w(?:ando|endo)(?:me|nos)\b/;

/** Whom a text asks for: "mother", or null when it is about whoever wrote it, or can be. */
export function asked(text) {
  const plain = text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/\s*\n\s*/g, ". ").replace(/[¿¡"“”«»]/g, "").replace(/\s+/g, " ").trim();
  const people = new Set(ABOUT_THEM.flatMap((pattern) => [...plain.matchAll(pattern)].map(([, person]) => PEOPLE[person])));
  if (people.size !== 1 || THEMSELVES.test(NEUTRAL.reduce((left, pattern) => left.replace(pattern, " "), plain))) return null;
  const all = new Set([...plain.matchAll(new RegExp(THEM, "g"))].map(([, person]) => PEOPLE[person]));
  return all.size === 1 ? [...people][0] : null;
}
