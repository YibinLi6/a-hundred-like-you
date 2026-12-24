// What the guide says in Spanish. See en.js.

const JOINT = {
  knee: { the: "la rodilla", of: "de rodilla", same: "la misma rodilla" },
  hip: { the: "la cadera", of: "de cadera", same: "la misma cadera" },
};

const COULD = {
  kneel: () => "podían arrodillarse y volver a levantarse con poca o ninguna dificultad",
  pain: ({ the }) => `no tenían dolor en ${the}, o solo muy leve`,
  sudden: ({ the }) => `no tenían dolores bruscos y fuertes en ${the}, o solo uno o dos días en cuatro semanas`,
  night: ({ the }) => `no tenían dolor en ${the} por la noche en la cama, o solo una o dos noches en cuatro semanas`,
  wash: ({ the }) => `podían lavarse y secarse con poca o ninguna molestia en ${the}`,
  transport: ({ the }) => `podían subir y bajar de un coche o usar el transporte público con poca o ninguna molestia en ${the}`,
  walk: () => "podían caminar más de un cuarto de hora sin un dolor fuerte",
  stand: ({ the }) => `podían levantarse de la silla después de comer con poco o ningún dolor en ${the}`,
  limp: ({ the }) => `no cojeaban por ${the}, o solo de vez en cuando`,
  work: () => "podían hacer su trabajo de siempre y las tareas de casa con poco o ningún dolor que estorbara",
  giveway: () => "no sentían que la rodilla les pudiera fallar, o solo de vez en cuando",
  socks: () => "podían ponerse solas los calcetines, las medias o los pantis con poca o ninguna dificultad",
  shop: () => "podían hacer solas la compra de la casa con poca o ninguna dificultad",
  stairs: ({ the }) => `podían ${the === JOINT.knee.the ? "bajar" : "subir"} un tramo de escaleras con poca o ninguna dificultad`,
  better: ({ of }) => `dijeron que sus problemas ${of} estaban mucho mejor que antes`,
  result: () => "dijeron que el resultado era bueno, muy bueno o excelente",
  again: ({ same }) => `habían tenido otra operación en ${same}`,
  readmitted: () => "habían vuelto a estar en el hospital después de la operación",
  wound: () => "dijeron haber tenido problemas con la herida",
  urine: () => "dijeron haber tenido problemas urinarios",
  bleeding: () => "dijeron haber tenido hemorragias",
  allergy: () => "dijeron haber tenido alergia o reacción a un medicamento",
};

// What became of the others: first those who came close. After a worry it is everybody else.
const HARDER = ["otras {n} podían, pero con más dificultad", "{n} no podían"];
const NOT_SO = ["a {n} no les pasó"];
const OTHERS = {
  kneel: HARDER, shop: HARDER, socks: HARDER, stairs: HARDER, wash: HARDER, transport: HARDER,
  pain: ["otras {n} tenían un dolor leve", "{n} tenían un dolor moderado o fuerte"],
  night: ["{n} lo tenían algunas noches", "{n} lo tenían casi todas las noches o todas"],
  sudden: ["{n} los tenían algunos días", "{n} los tenían casi todos los días o todos"],
  walk: ["otras {n} podían caminar de 5 a 15 minutos", "{n} solo podían caminar por casa, o nada"],
  stand: ["otras {n} podían, pero con un dolor moderado", "{n} tenían mucho dolor"],
  limp: ["{n} cojeaban a menudo", "{n} cojeaban casi siempre o siempre"],
  work: ["a {n} el dolor les estorbaba bastante", "a {n} les estorbaba mucho o del todo"],
  giveway: ["{n} lo sentían a menudo", "{n} lo sentían casi siempre o siempre"],
  better: ["otras {n} dijeron que estaban un poco mejor", "{n} dijeron que igual o peor"],
  result: ["{n} dijeron que era regular", "{n} dijeron que era malo"],
};

// How the age mattered, where it did.
const FEWER = { young: "entre los menores de 60 años esta cifra era un poco más baja", old: "a partir de los 80 años esta cifra era un poco más baja" };

export default {
  label: { knee: "Prótesis de rodilla", hip: "Prótesis de cadera" },
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ kind, joint }) => `${kind === "worry" ? "según contaron " : ""}unos seis meses después de recibir una prótesis ${JOINT[joint].of}`,
  others: ({ id, joint }) => OTHERS[id.slice(joint.length + 1)] ?? NOT_SO,

  likeYou: (n, could, when) => `${n} de cada 100 personas que empezaron como usted ${could}, ${when}.`,
  everyone: (n, could, when) => `${n} de cada 100 personas ${could}, ${when}.`,
  there: (n, place, could, when) => `${n} de cada 100 personas operadas en ${place} ${could}, ${when}.`,
  inEngland: (n, could) => `En toda Inglaterra, ${n} de cada 100 personas ${could}.`,
  compared: (n, could, all) => `${n} de cada 100 personas que empezaron como usted ${could}. Entre todas las personas fueron ${all} de cada 100.`,

  between: [", ", ", y ", "."],
  thanBefore: ["para {n} de cada 100 fue mejor que antes de la operación", "para {n} fue igual", "para {n} fue peor", "para {n} de cada 100 fue igual que antes de la operación", "para nadie fue peor"],

  within: (usual, low, high) => `Eso entra en lo que hace el azar: ${usual}, y solo por azar un hospital con tantas respuestas queda entre ${low} y ${high}.`,
  outside: (usual, low, high) => `Eso queda un poco fuera de lo que suele hacer el azar: ${usual}, y solo por azar la mayoría de los hospitales con tantas respuestas quedan entre ${low} y ${high}, aunque no todos.`,
  far: (usual, low, high) => `El azar solo apenas explica la diferencia: ${usual}, y por azar la mayoría de los hospitales con tantas respuestas quedan entre ${low} y ${high}.`,
  usual: (n, alike) => `lo habitual ${alike ? "entre quienes empezaron igual" : "en toda Inglaterra"} es ${n} de cada 100`,
  form: (usual) => `${usual}, pero la diferencia puede venir del formulario: muchos de este hospital parecen haberse recogido de otra manera.`,
  noUsual: "Esta página no puede decir qué sería lo habitual allí, así que la cifra sola dice poco.",

  topics: { now: "cómo era antes de la operación", disability: "tener o no una discapacidad", conditions: "otras enfermedades", sex: "ser mujer u hombre", long: "desde cuándo tenían el problema", anxious: "sentirse con ansiedad o decaimiento" },
  sameAnswers: (n, topics) => `Son ${n} personas que respondieron lo mismo que usted sobre esto: ${topics}.`,
  everybody: (n, joint) => `Son todas las personas con una ${{ knee: "rodilla", hip: "cadera" }[joint]} nueva que respondieron a esta pregunta: ${n}.`,
  ages: ({ joint, fewer }) => `La mayoría de quienes recibieron una ${{ knee: "rodilla", hip: "cadera" }[joint]} nueva tenían entre 60 y 79 años, y ${FEWER[fewer] ?? "la edad cambiaba poco esta cifra"}.`,

  wentWrong: ({ when, joint, wound, urine, allergy, bleeding, readmitted, again }) =>
    `${when}, ${wound} de cada 100 personas dijeron haber tenido problemas con la herida, ${urine} problemas para orinar, ${allergy} una reacción a un medicamento y ${bleeding} hemorragias; ${readmitted} habían vuelto al hospital y ${again} habían tenido otra operación en ${JOINT[joint].same}.`,
  withHips: (figures) => `Con una cadera nueva fueron ${figures}, y aquí nadie contó cuántas murieron.`,
  notCounted: "Aquí nadie contó cuántas murieron ni cómo les fue a quienes no respondieron.",

  notAForecast: "Eso es lo que les pasó a otras personas, no lo que le pasará a usted.",
  tooFew: "Muy pocas personas empezaron como usted para decir algo fiable, así que esta cifra es la de todas las personas.",
  tooFewThere: (place) => `Muy pocas personas operadas en ${place} respondieron a esto para decir algo fiable.`,
  notUsed: (place) => `Las respuestas de las personas operadas en ${place} no se usan para esto, porque algo falló al registrarlas.`,
  unreadable: "Ahora mismo no se pueden leer las cifras de ese hospital. Inténtelo de nuevo dentro de un momento.",
  noneReadable: "Ahora mismo no se puede leer ninguna cifra. Inténtelo de nuevo dentro de un momento.",
  notSent: (site) => `No se ha enviado nada, así que no sé qué diría ese sitio. Puede volver a preguntármelo o abrir usted mismo su página: ${site}.`,
  noAnswer: (site) => `Ese sitio no ha respondido, así que no sé qué diría. Inténtelo de nuevo dentro de un momento o abra usted mismo su página: ${site}.`,
  noHospital: "No ha elegido ningún hospital, así que no se ha preguntado a nadie. Vuelva a preguntármelo cuando quiera elegir uno.",

  desks: { evidence: "El mostrador de estudios", recovery: "El mostrador de recuperación", hospital: (place) => `El mostrador de ${place}` },
  says: (site) => `${site} dice:`,
  othersSay: (site) => `${site}, una página que no es nuestra, dice:`,
  nothingThere: (site) => `${site} no tiene nada sobre esto.`,
  noCard: (site, card) => `${site} no tiene ninguna ficha sobre esto. La más cercana es ${card}.`,

  whenIsIt: "¿En qué mes es la operación?",
  whichMonth: "¿A qué mes se refiere?",
  byThen: (planned, then) => `Después de una operación en ${planned}, se puede probar a arrodillarse en ${then} como muy pronto.`,
  askAgain: { knee: "¿Cuándo se puede probar a arrodillarse con una rodilla nueva?", hip: "¿Cuándo se puede volver a trabajar en el jardín con una cadera nueva?" },

  helpNow: "Si alguien está en peligro ahora mismo, llame al 999 (fuera del Reino Unido, a su número de emergencias), o al 111 si no está seguro. Si necesita hablar con alguien, llame a Samaritans, 116 123, gratis, de día y de noche.",
  whatThisIs: "Esta página muestra cómo les fue a personas de Inglaterra que recibieron una cadera o una rodilla nueva. Dígame qué quiere volver a poder hacer y vea cuántas de 100 personas como usted podían hacerlo.",
  whereFrom: "El NHS de Inglaterra hizo las mismas preguntas antes de la primera prótesis de cadera o de rodilla y unos seis meses después. NHS England publica las respuestas sin nombres, y esta página las cuenta: operaciones de abril de 2022 a marzo de 2025.",
  whoseIsIt: "Esto no es el NHS: es una página independiente, y ningún hospital la gestiona ni la ha revisado. Cuenta las respuestas que los pacientes dieron al NHS y no vende nada.",
  whoAmI: "Soy un programa de ordenador, una IA, no una persona ni un médico. Puedo mostrarle cómo les fue a otras personas y ayudarle a escribir las preguntas para su cirujano.",
  whoSees: "La IA lee lo que usted escribe y los objetivos de su lista. Sus respuestas sobre usted nunca salen de esta página, y le pregunto antes de enviar algo a otro sitio web.",
  aboutDesks: "Cada mostrador es una pequeña página nuestra que habla por las personas operadas en un hospital. Cuando usted mira un objetivo, todos cuentan juntos.",
  slow: "La IA va lenta en este momento, así que me he guiado por las palabras que conozco.",
  noAi: "No hay ninguna IA configurada, así que he comparado sus palabras una a una. Puede que se me haya escapado algo.",
  needsAi: "Sin una IA no puedo responder a eso.",
  askLater: "Vuelva a preguntármelo más tarde, por favor.",
  setOneUp: "Puede configurar una o seguir tocando los botones.",
  inEnglish: "Esto está en inglés. Sin una IA no puedo traducirlo.",
  byWords: "He buscado palabras clave en lo que ha escrito.",
  keepRest: "Quédese con lo que sea correcto y quite lo demás.",
  nothingNew: "He buscado palabras clave en lo que ha escrito y no he encontrado nada nuevo.",
  noGoal: "No he encontrado ningún objetivo en eso. Toque lo que le importa o dígalo con otras palabras.",
  nobodyCounted: "Nadie contó eso aquí. Su cirujano puede decirle cuál es el riesgo para alguien con su salud.",
  notOurs: "Eso lo deciden usted y su cirujano. Esta página solo muestra cómo les fue a otras personas.",
  noRanking: "Esta página no sabe nada de cirujanos concretos y no clasifica hospitales. Dígame cuál es su hospital y puedo preguntar cómo les fue a las personas operadas allí.",
  noCoward: "Pensarse bien una operación no es de cobardes. No puedo decir quién tiene razón, pero puedo mostrarle cómo les fue a otras personas o ayudarle a anotar qué preguntar a su cirujano.",
  afraid: "No hay que avergonzarse de tener miedo a una operación. Puedo mostrarle cómo les fue a otras personas o ayudarle a anotar qué preguntar a su cirujano.",

  and: "y",
  or: "o",
  heard: (words) => `He oído ${words}.`,
  heardBut: (words, others) => `He oído ${words}, pero a nadie se le preguntó por ${others}.`,
  nobodyAsked: (others) => `A nadie se le preguntó por ${others}.`,
  notAsked: "A nadie se le preguntó por eso.",
  closest: (question, could) => `La pregunta más cercana: ¿cuántas personas ${could}?`,
  whichJoint: "¿Se trata de la rodilla o de la cadera?",
  choice: "Si operarse o no lo deciden usted y su cirujano.",
  keep: () => 'Toque "Keep" en lo que sea correcto.',
  nothingHeard: "No he encontrado en eso nada que contar, ¿qué quiere volver a poder hacer? Si alguien necesita ayuda ahora mismo, llame al 999, o al 111 si no está seguro.",
  thereAlready: "Eso ya está en la página.",
  tapFirst: "Responda primero a las preguntas sobre usted en la página, tocando las respuestas. Esas respuestas nunca salen de esta página.",
  sheetReady: "Su hoja está en la página. Léala, cambie lo que quiera e imprímala.",
  whatAgain: "¿Qué quiere volver a poder hacer?",
  whatNext: "Puede mirar otro objetivo, preguntarme qué ayuda o cómo fue en su hospital, o pedir una hoja para su cita.",

  askGoal: "¿Qué podría hacer que esto sea más o menos probable en mi caso?",
  askHospital: "¿Cómo les fue en esto a las personas como yo que operaron aquí?",
  askNever: (quote) => `Dije: ${quote}. ¿Es realista para mí, y cuándo?`,
};
