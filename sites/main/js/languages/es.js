// What the guide says in Spanish. See en.js.

const JOINT = {
  knee: { the: "la rodilla", of: "de rodilla", same: "la misma rodilla" },
  hip: { the: "la cadera", of: "de cadera", same: "la misma cadera" },
};

const COULD = {
  kneel: () => "podían arrodillarse y volver a levantarse",
  pain: ({ the }) => `no tenían dolor en ${the}, o solo muy leve`,
  sudden: ({ the }) => `tenían dolores bruscos y fuertes en ${the} como mucho uno o dos días en cuatro semanas`,
  night: ({ the }) => `tenían dolor en ${the} en la cama como mucho una o dos noches en cuatro semanas`,
  wash: ({ the }) => `podían lavarse y secarse con poca o ninguna molestia en ${the}`,
  transport: ({ the }) => `podían subir y bajar de un coche o usar el transporte público con poca o ninguna molestia en ${the}`,
  walk: () => "podían caminar más de un cuarto de hora antes de que el dolor fuera fuerte",
  stand: ({ the }) => `podían levantarse de la silla después de comer con poco o ningún dolor en ${the}`,
  limp: ({ the }) => `no cojeaban por ${the}, o solo a veces o al principio`,
  work: () => "podían hacer su trabajo de siempre y las tareas de casa con poco o ningún dolor que estorbara",
  giveway: () => "nunca, o solo de vez en cuando, sentían que la rodilla les podía fallar",
  socks: () => "podían ponerse los calcetines, las medias o los pantis sin ayuda",
  shop: () => "podían hacer la compra de la casa sin ayuda",
  stairs: ({ the }) => `podían ${the === JOINT.knee.the ? "bajar" : "subir"} un tramo de escaleras`,
  better: ({ of }) => `dijeron que sus problemas ${of} estaban mucho mejor que antes`,
  result: () => "dijeron que el resultado era bueno, muy bueno o excelente",
  again: ({ same }) => `habían tenido otra operación en ${same}`,
  readmitted: () => "habían vuelto a estar en el hospital después de la operación",
  wound: () => "dijeron haber tenido problemas con la herida",
  urine: () => "dijeron haber tenido problemas urinarios",
  bleeding: () => "dijeron haber tenido hemorragias",
  allergy: () => "dijeron haber tenido alergia o reacción a un medicamento",
};

export default {
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ kind, joint }) => `${kind === "worry" ? "según contaron " : ""}unos seis meses después de recibir una prótesis ${JOINT[joint].of}`,

  likeYou: (n, could, when) => `${n} de cada 100 personas que empezaron como usted ${could}, ${when}.`,
  everyone: (n, could, when) => `${n} de cada 100 personas ${could}, ${when}.`,
  there: (n, place, could, when) => `${n} de cada 100 personas operadas en ${place} ${could}, ${when}.`,
  england: (n) => `En toda Inglaterra fueron ${n} de cada 100.`,
  inEngland: (n, could) => `En toda Inglaterra, ${n} de cada 100 personas ${could}.`,
  compared: (n, could, all) => `${n} de cada 100 personas que empezaron como usted ${could}. Entre todas las personas fueron ${all} de cada 100.`,

  notAForecast: "Eso es lo que les pasó a otras personas, no lo que le pasará a usted.",
  tooFew: "Muy pocas personas empezaron como usted para decir algo fiable, así que esta cifra es la de todas las personas.",
  tooFewThere: (place) => `Muy pocas personas operadas en ${place} respondieron a esto para decir algo fiable.`,
  notUsed: (place) => `Las respuestas de las personas operadas en ${place} no se usan para esto, porque algo falló al registrarlas.`,
  unreadable: "Ahora mismo no se pueden leer las cifras de ese hospital. Inténtelo de nuevo dentro de un momento.",
  noneReadable: "Ahora mismo no se puede leer ninguna cifra. Inténtelo de nuevo dentro de un momento.",

  helpNow: "Si alguien está en peligro ahora mismo, llame al 999 (fuera del Reino Unido, a su número de emergencias), o al 111 si no está seguro. Si necesita hablar con alguien, llame a Samaritans, 116 123, gratis, de día y de noche.",
  whatThisIs: "Esta página muestra cómo les fue a personas de Inglaterra que recibieron una cadera o una rodilla nueva. Dígame qué quiere volver a poder hacer y vea cuántas de 100 personas como usted podían hacerlo.",
  whereFrom: "El NHS de Inglaterra hizo las mismas preguntas antes de la primera prótesis de cadera o de rodilla y unos seis meses después. NHS England publica las respuestas sin nombres, y esta página las cuenta: operaciones de abril de 2022 a marzo de 2024.",
  whoseIsIt: "Esta es una página independiente: no la gestiona el NHS, y ningún hospital la ha revisado. Cuenta las respuestas que los pacientes dieron al NHS.",
  whoAmI: "Soy una IA, no una persona ni un médico. Puedo mostrarle cómo les fue a otras personas y ayudarle a escribir las preguntas para su cirujano.",
  whoSees: "Lo que usted toca se queda en esta página. Lo que escribe va a la IA que le responde, y le pregunto antes de enviar algo a otro sitio web.",
  nobodyCounted: "Nadie contó eso aquí. Su cirujano puede decirle cuál es el riesgo para alguien con su salud.",
  notOurs: "Eso lo deciden usted y su cirujano. Esta página solo muestra cómo les fue a otras personas.",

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
  tapFirst: "Responda primero a las preguntas sobre usted en la página, tocando las respuestas. Yo nunca veo lo que toca.",
  sheetReady: "Su hoja está en la página. Léala, cambie lo que quiera e imprímala.",

  askGoal: "¿Qué podría hacer que esto sea más o menos probable en mi caso?",
  askHospital: "¿Cómo les fue en esto a las personas como yo que operaron aquí?",
  askNever: (quote) => `Dije: ${quote}. ¿Es realista para mí, y cuándo?`,
};
