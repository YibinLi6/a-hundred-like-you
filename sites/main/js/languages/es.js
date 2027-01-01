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
  wash: ({ the }) => `podían lavarse y secarse con poca o ninguna dificultad a causa de ${the}`,
  transport: ({ the }) => `podían subir y bajar de un coche o usar el transporte público con poca o ninguna dificultad a causa de ${the}`,
  walk: () => "podían caminar más de un cuarto de hora sin un dolor fuerte",
  stand: ({ the }) => `podían levantarse de la silla después de comer con poco o ningún dolor en ${the}`,
  limp: ({ the }) => `no cojeaban por ${the}, o solo de vez en cuando`,
  work: () => "podían hacer su trabajo de siempre y las tareas de casa con poca o ninguna dificultad por el dolor",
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
  bleeding: () => "dijeron haber tenido sangrado",
  allergy: () => "dijeron haber tenido una alergia o una reacción a un medicamento",
};

// What became of the others: first those who came close. After a worry it is everybody else.
const HARDER = ["otras {n} podían con más dificultad", "{n} no podían"];
const NOT_SO = ["las otras {n} no"];
const OTHERS = {
  kneel: HARDER, shop: HARDER, socks: HARDER, stairs: HARDER, wash: HARDER, transport: HARDER,
  pain: ["otras {n} tenían un dolor leve", "{n} tenían un dolor moderado o fuerte"],
  night: ["{n} lo tenían algunas noches", "{n} lo tenían la mayoría de las noches o todas"],
  sudden: ["{n} los tenían algunos días", "{n} los tenían la mayoría de los días o todos"],
  walk: ["otras {n} podían caminar de 5 a 15 minutos", "{n} solo podían caminar por casa, o nada"],
  stand: ["otras {n} podían, pero con un dolor moderado", "{n} tenían mucho dolor"],
  limp: ["{n} cojeaban a menudo", "{n} cojeaban la mayor parte del tiempo o siempre"],
  work: ["a {n} el dolor se lo dificultaba moderadamente", "a {n} se lo dificultaba mucho o se lo impedía del todo"],
  giveway: ["{n} lo sentían a menudo", "{n} lo sentían la mayor parte del tiempo o siempre"],
  better: ["otras {n} dijeron que estaban un poco mejor", "{n} dijeron que igual o peor"],
  result: ["{n} dijeron que era regular", "{n} dijeron que era malo"],
};

// How the age mattered, where it did.
const BY_AGE = { young: ", y entre los menores de 60 años esta cifra era un poco más baja", old: ", y a partir de los 80 años esta cifra era un poco más baja", each: ", y esta página puede contar la cifra para cada edad", none: "" };

export default {
  label: { knee: "Prótesis de rodilla", hip: "Prótesis de cadera" },
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ kind, joint }) => `${kind === "worry" ? "según contaron " : ""}unos seis meses después de recibir una prótesis ${JOINT[joint].of}`,
  others: ({ id, joint }) => OTHERS[id.slice(joint.length + 1)] ?? NOT_SO,

  likeYou: (n, could, when) => `${n} de cada 100 personas que estaban como usted antes de la operación ${could}, ${when}.`, // not read yet
  everyone: (n, could, when) => `${n} de cada 100 personas ${could}, ${when}.`,
  there: (n, place, could, when) => `${n} de cada 100 personas operadas en ${place} ${could}, ${when}.`,
  inEngland: (n, could) => `En toda Inglaterra, ${n} de cada 100 personas ${could}.`,
  compared: (n, could, all) => `${n} de cada 100 personas que estaban como usted antes de la operación ${could}. Entre todas las personas, la cifra fue ${all} de cada 100.`, // not read yet

  between: [", ", ", y ", "."],
  thanBefore: ["para {n} de cada 100 fue mejor que antes de la operación", "para {n} fue igual", "para {n} fue peor", "para {n} de cada 100 fue igual que antes de la operación", "para nadie fue peor"],
  worseFirst: (joint) => [`dijeron que sus problemas ${JOINT[joint].of} estaban igual que antes o peor`, "{n} dijeron que estaban mucho mejor"],

  within: (usual, low, high) => `Una cifra así puede deberse solo al azar: ${usual}, y solo por azar la mayoría de los hospitales con este número de respuestas quedan entre ${low} y ${high}.`,
  outside: (usual, low, high) => `El azar no suele llegar tan lejos: ${usual}, y solo por azar la mayoría de los hospitales con este número de respuestas quedan entre ${low} y ${high}, aunque no todos.`,
  far: (usual, low, high) => `El azar por sí solo casi no explica la diferencia: ${usual}, y por azar la mayoría de los hospitales con este número de respuestas quedan entre ${low} y ${high}.`,
  usual: (n, alike) => `${alike ? "lo habitual entre personas que estaban en una situación parecida antes de la operación sería" : "lo habitual en toda Inglaterra es"} ${n} de cada 100`, // not read yet
  form: (usual) => `${usual}, pero la diferencia puede venir del formulario: muchos de este hospital parecen haberse recogido de otra manera.`,
  noUsual: "Esta página no puede decir qué sería lo habitual allí, así que la cifra sola dice poco.",
  everybodyThere: "Esa cifra es de todas las personas que respondieron allí. La página de un hospital nunca la da solo para una parte de ellas, porque así se podría reconocer a alguien.",

  topics: { now: "cómo era antes de la operación", disability: "tener o no una discapacidad", conditions: "otras enfermedades", sex: "ser mujer u hombre", long: "desde cuándo tenían el problema", anxious: "sentir ansiedad o desánimo" },
  sameAnswers: (n, topics) => `Son ${n} personas que respondieron lo mismo que usted sobre esto: ${topics}.`,
  everybody: (n, joint) => `Son todas las personas con una prótesis ${JOINT[joint].of} que respondieron a esta pregunta: ${n}.`,
  ages: ({ joint, byAge }) => `La mayoría de quienes recibieron una prótesis ${JOINT[joint].of} tenían entre 60 y 79 años${BY_AGE[byAge]}.`,

  wentWrong: ({ when, joint, wound, urine, allergy, bleeding, readmitted, again }) =>
    `${when}, ${wound} de cada 100 personas dijeron haber tenido problemas con la herida, ${urine} problemas para orinar, ${allergy} una reacción a un medicamento y ${bleeding} sangrado; ${readmitted} habían vuelto al hospital y ${again} habían tenido otra operación en ${JOINT[joint].same}.`,
  withHips: (figures) => `Con una prótesis de cadera, las cifras fueron ${figures}, y aquí nadie contó cuántas personas murieron.`, // not read yet
  notCounted: "Aquí nadie contó cuántas murieron ni cómo les fue a quienes no respondieron.",

  notAForecast: "Eso es lo que les pasó a otras personas, no lo que le pasará a usted.",
  tooFew: "Son muy pocas las personas que antes de la operación estaban como usted para poder decir algo fiable, así que esta cifra es la de todas las personas.", // not read yet
  tooFewThere: (place) => `Son muy pocas las personas operadas en ${place} que respondieron a esto para poder decir algo fiable.`,
  notUsed: (place) => `Las respuestas de las personas operadas en ${place} no se usan para esto, porque algo falló al registrarlas.`,
  unreadable: "Ahora mismo no se pueden leer las cifras de ese hospital. Inténtelo de nuevo dentro de un momento.",
  noneReadable: "Ahora mismo no se puede leer ninguna cifra. Inténtelo de nuevo dentro de un momento.",
  missing: (regions) => `Esto es sin contar ${regions}: ahora mismo no se pueden usar las cifras de allí.`,
  notSent: (site) => `No se ha enviado nada, así que no sé qué respondería. Puede volver a preguntármelo o abrir la página por su cuenta: ${site}.`,
  noAnswer: (site) => `No ha llegado ninguna respuesta, así que no sé qué diría. Vuelva a intentarlo dentro de un momento o abra la página por su cuenta: ${site}.`,
  tooMuch: (site) => `Esa página pedía demasiado a la IA para una sola pregunta, así que la he parado. Puede abrirla por su cuenta: ${site}.`,
  noHospital: "No ha elegido ningún hospital, así que no se ha preguntado a nadie. Vuelva a preguntármelo cuando quiera elegir uno.",
  takeToo: "Entonces llévese también esta ficha.",
  notNeeded: "Entonces no necesita esa ficha.",

  desks: { evidence: "Nuestra página sobre la investigación médica", recovery: "Nuestra página sobre la recuperación", hospital: (place) => `Nuestra página sobre ${place}` },
  says: (site) => `${site} dice:`,
  othersSay: (site) => `${site}, una página web que no es nuestra, dice:`,
  nothingThere: (site) => `${site} no tiene nada sobre esto.`,
  mayKnow: "Quizá lo sepa su cirujano o su fisioterapeuta.", // not read yet

  whenIsIt: "¿En qué mes es la operación?",
  whichMonth: "¿A qué mes se refiere?",
  byThen: (planned, then) => `Después de una operación en ${planned}, se puede probar a arrodillarse en ${then} como muy pronto.`,
  askSowClock: "Sow Clock, la página web de otro equipo, tiene una lista de lo que se puede sembrar en cada momento, y allí solo se envía la petición de esa lista. ¿Le pregunto?",
  isAskingSowClock: "Estoy preguntando a Sow Clock.",
  sown: (month, isBefore, plants) => `Para ${month}, ${isBefore ? "antes" : "después"} de la última helada, la lista de Sow Clock tiene esto, con los días hasta la primera cosecha: ${plants.join(", ")}.`,
  plant: (name, from, to) => `${name} (de ${from} a ${to})`,
  plants: { "bush-bean": "judías", sunflower: "girasoles", basil: "albahaca", zucchini: "calabacines", cucumber: "pepinos", pumpkin: "calabazas", "sweet-corn": "maíz dulce", pea: "guisantes", carrot: "zanahorias", lettuce: "lechugas", radish: "rábanos", spinach: "espinacas", kale: "col rizada" },

  whomToCall: "Dolor en el pecho, falta de aire o una mala caída: llame al 999. Cualquier otra cosa que no pueda esperar: llame al 111.", // written by an AI, checked by another one, no person has read it
  whatThisIs: "Esta página muestra cómo les fue a personas de Inglaterra que recibieron una prótesis de cadera o de rodilla. Dígame qué quiere volver a poder hacer y vea cuántas de cada 100 personas que estaban como usted antes de la operación podían hacerlo después.", // not read yet
  whereFrom: "El NHS de Inglaterra hizo las mismas preguntas antes de la primera prótesis de cadera o de rodilla y unos seis meses después. NHS England publica las respuestas sin nombres, y esta página las cuenta: operaciones de abril de 2022 a marzo de 2025.",
  whoseIsIt: "Esto no es el NHS: es una página independiente, y ningún hospital la gestiona ni la ha revisado. Cuenta las respuestas que los pacientes dieron al NHS y no vende nada.",
  whoAmI: "Soy un programa de ordenador, una IA, no una persona ni un médico. Puedo mostrarle cómo les fue a otras personas y ayudarle a escribir las preguntas para su cirujano.",
  whoSees: "Cuando la IA está activada, lee lo que usted escribe y los objetivos de su lista. Sus respuestas sobre usted nunca salen de esta página, y le pregunto antes de enviar algo a otra página web.",
  aboutDesks: "Para cada hospital hay una pequeña página nuestra que habla por las personas operadas allí. Cuando usted mira un objetivo, todas cuentan juntas.",
  whoRuns: (all) => `Ningún hospital gestiona todavía la suya. Las hemos hecho nosotros${all ? `, las ${all},` : " todas"} a partir de una lista pública, así que sabemos lo que hay en cada tabla. Cuando los hospitales gestionen las suyas, nadie podrá leer ni una sola de esas tablas, y nosotros tampoco.`,
  neverCounts: "Una IA puede inventarse cosas, por eso aquí pone las palabras y nunca cuenta: es la propia página la que cuenta las respuestas que dio la gente.", // not read yet
  crossesOut: "La página busca las cifras que una IA se inventa y las tacha.", // not read yet
  withoutAi: "Puede desactivar la IA y seguir tocando los botones: la página cuenta igual.", // not read yet
  hidesTables: "La página web de cada hospital esconde su tabla bajo números al azar, y solo se puede leer la suma de toda una región.", // not read yet
  whatAgentsAre: "Un agente es una IA con una sola tarea: el buscador de objetivos busca lo que usted quiere volver a hacer, otro está atento a las urgencias, el redactor de la hoja escribe preguntas para su cirujano, y yo, la guía, pregunto a los agentes de otras páginas web.", // not read yet
  othersCanAsk: "El agente de otra página web también puede preguntarnos: dele nuestra dirección y nuestro agente responderá allí, en el navegador de quien la visite. En nuestra primera página, \"Cómo preguntarnos\" explica cómo.", // not read yet
  codeIsOpen: "Todo esto es abierto: \"Código fuente\", al pie de nuestra primera página, lleva hasta el código, y cualquiera puede usarlo con la licencia Apache.", // not read yet
  assistants: "Un asistente de IA que sepa usar servidores MCP también puede preguntarnos, y nuestro código fuente explica cómo. Funcionó con dos IA, pero nadie lo ha probado todavía con ChatGPT ni con Claude.", // not read yet
  whoToTalkTo: "Para eso están su médico de cabecera y su hospital: pregunte en el hospital a quién llamar si algo le preocupa. Si no sabe si puede esperar, llame al 111.", // not read yet
  howToJoin: "Un hospital cuenta las respuestas de sus pacientes con nuestro kit y publica una pequeña página propia. En nuestra primera página, \"Lleve su propia página\" enseña cómo.", // not read yet
  areReal: "Los hospitales son reales, y las cifras salen de lo que los pacientes dijeron al NHS. Las pequeñas páginas de los hospitales las hicimos nosotros, y ningún hospital lleva todavía la suya.", // not read yet
  checkIt: "Puede comprobarlo por su cuenta: en \"Compruebe nuestro trabajo\", en nuestra primera página, vuelva a contar una cifra o haga mentir a un hospital.", // not read yet
  falseTable: "Cuando un hospital entrega una tabla falsa, la página deja fuera su región si esta no encaja con las demás. Una mentira más pequeña todavía pasa.", // not read yet
  sheetToSend: "Su hoja está en la página. Léala, cambie lo que quiera y después copie o comparta el texto.", // not read yet
  changeAnswers: "Junto a la cifra, toque las palabras que no sean correctas y la página volverá a contar. Para volver un paso atrás, use el botón de retroceso de su navegador.", // not read yet
  howToStartAgain: "Toque \"A Hundred Like You\" arriba y después \"Empezar de nuevo\". Eso borra todo lo que ha dicho y tocado.", // not read yet
  howToListen: "Toque \"Leer en voz alta\" debajo de la cifra. Si no aparece, su navegador no tiene voz para este idioma.", // not read yet
  howToEnlarge: "En el teléfono, separe dos dedos sobre la página; en el ordenador, mantenga pulsada la tecla Ctrl o Cmd y pulse la tecla más.", // not read yet
  anyLanguage: "Escriba en su idioma y le respondo en él. En español y en chino cambia también la página entera, y en otros, como el polaco, las frases más importantes aparecen debajo del inglés.", // not read yet
  oneMoreGoal: "Dígame qué más quiere volver a hacer y lo añado a su lista.", // not read yet
  thePicture: "El dibujo muestra cien personas, y las que están a todo color son las que cuenta la cifra. Las que podían hacerlo con más dificultad aparecen en un tono más pálido, y las demás, en la sombra.", // not read yet
  howAgentsTalk: "Pregúnteme qué ayuda después de la operación y mire: escribo al agente de otro sitio web que sabe más, y usted ve cada palabra antes de que salga. Su respuesta vuelve con su fuente.", // not read yet
  whyAHundred: "Cien personas son más fáciles de imaginar que un porcentaje; por eso la página muestra cuántas de ellas podían.", // not read yet
  leaveOneOut: "Vuelva atrás con el botón de retroceso de su navegador hasta ver su lista y toque \"Esto no\" junto al objetivo.", // not read yet
  anyDevice: "Esta página funciona en el navegador del teléfono, la tableta o el ordenador, y no hay nada que instalar.", // not read yet
  otherSites: (all) => `Hay una pequeña página web para cada ${all ? `uno de los ${all} hospitales` : "hospital"}, una sobre la investigación médica y otra sobre la recuperación, todas hechas por nosotros. Si usted dice que sí, también puedo preguntar en tres páginas web de otros equipos: CiteGuard sobre estudios, Endpoint Primer sobre las palabras de la investigación y Sow Clock sobre siembra.`, // not read yet
  noCookies: "Aquí no hay cuentas ni cookies, y no registramos su visita.", // not read yet
  slow: "Me he guiado por palabras clave, porque la IA va lenta en este momento.",
  noAi: "Sin IA, he buscado palabras que conozco.",
  needsAi: "Sin una IA no puedo responder a eso.",
  askLater: "Vuelva a preguntármelo más tarde, por favor.",
  setOneUp: "Puede configurar una o seguir tocando los botones.",
  inEnglish: "Esto está en inglés. Sin una IA no puedo traducirlo.",
  byWords: "He buscado palabras clave en lo que ha escrito.",
  check: "Compruébelo.",
  leaveOut: "Quite lo que no sea correcto y siga adelante.",
  nothingNew: "He buscado palabras clave en lo que ha escrito y no he encontrado nada nuevo.",
  noGoal: "No he encontrado ningún objetivo en eso. Toque lo que le importa o dígalo con otras palabras.",
  otherFigure: "Desde aquí nadie puede decir cómo se calculó la otra cifra.",
  onlyThen: "Tras la operación solo se preguntó una vez, a los seis meses más o menos, así que esta página no puede decir cómo es más pronto o más tarde.",
  whateverHealth: "Estas cifras no dicen cómo va con una enfermedad u otra. Su cirujano puede decirle más sobre alguien con su salud.",
  ownWords: "Son las respuestas de las propias personas, no lo que vio un médico, y a nadie se le preguntó por qué.",
  abroad: "Aquí solo se cuentan operaciones que pagó el NHS de Inglaterra, así que esta página no puede decir cómo es en otro país.",
  partial: "Los registros no dicen qué prótesis de rodilla eran parciales, así que aquí nadie puede contarlo. Su cirujano sabe de cuál se trata.",
  both: "Esta página cuenta operaciones, así que alguien con dos prótesis puede aparecer dos veces. Los registros no dicen quién es.",
  otherJoint: "A nadie se le preguntó si también le duele otra articulación. Las cifras son de la articulación operada.",
  redone: "Aquí solo se cuentan las primeras operaciones, así que esta página no puede decir cómo va cuando una prótesis se cambia otra vez.",
  paid: "Aquí solo se cuentan operaciones que pagó el NHS, se hicieran donde se hicieran.",
  waiting: "Aquí todas las personas se operaron, así que esta página no puede decir qué pasaría si se espera.",
  whoAnswered: "Cerca de una de cada cuatro personas contó al NHS cómo le fue; aquí solo se cuenta a esas personas, y nadie sabe cómo les fue a las demás.", // not read yet
  ifTheyDidWorse: (worse, everyone) => `Si les hubiera ido peor en la misma medida que a quienes necesitaron ayuda con el formulario, serían ${worse} de cada 100 entre todas las personas, y no ${everyone}.`,
  howSure: "El apartado \"¿Es fiable esta cifra?\" de esta página explica más.",
  itsRange: "El intervalo de esta cifra, y cómo lo calculamos, está en el apartado \"¿Es fiable esta cifra?\" de esta página.", // not read yet
  nobodyCounted: "Nadie contó eso aquí. Su cirujano puede decirle cuál es el riesgo para alguien con su salud.",
  sorry: "Lo siento mucho.",
  lasts: "A nadie se le preguntó cuánto dura una prótesis. Su cirujano puede decirle lo que se sabe.",
  notOurs: "Eso lo deciden usted y su cirujano. Esta página solo muestra cómo les fue a otras personas.",
  noRanking: "Esta página no sabe nada de cirujanos concretos y no clasifica hospitales. Dígame cuál es su hospital y puedo preguntar cómo les fue a las personas operadas allí.",
  noCoward: "Pensarse bien una operación no es de cobardes. No puedo decir quién tiene razón, pero puedo mostrarle cómo les fue a otras personas o ayudarle a anotar qué preguntar a su cirujano.",
  afraid: "No hay que avergonzarse de tener miedo a una operación. Puedo mostrarle cómo les fue a otras personas o ayudarle a anotar qué preguntar a su cirujano.",

  onTheCards: "En cada ficha se dice a cuántas personas se estudió y qué hay que tener en cuenta.",
  askCiteGuard: "CiteGuard, la página web de otro equipo, puede consultar si un estudio ha sido retirado, y allí solo se envían los números de los estudios. ¿Le pregunto?",
  isLooking: "CiteGuard lo está consultando.",
  notWithdrawn: (n, name) => (n === 1 ? `Este estudio no ha sido retirado: ${name}.` : `Ninguno de estos ${n} estudios ha sido retirado.`),
  withdrawn: (name) => `Este estudio ha sido retirado: ${name}. No se fíe de él.`,
  lookedOn: (day) => `CiteGuard, la página web de otro equipo, lo consultó el ${day}.`,
  citesWithdrawn: (name) => `${name}, cita un trabajo que ha sido retirado, pero eso por sí solo no significa que un estudio esté mal.`,
  halfLooked: "No siempre pudo consultar los dos registros de investigación.",
  noWordOn: (n) => (n === 1 ? "Sobre otro no respondió, y eso no dice nada sobre él." : `Sobre otros ${n} no respondió, y eso no dice nada sobre ellos.`),
  noCiteGuard: "Ahora mismo no se puede conectar con CiteGuard, y eso no dice nada sobre los estudios.",

  and: "y",
  or: "o",
  heard: (words) => `He entendido ${words}.`,
  heardBut: (words, others) => `He entendido ${words}, pero a nadie se le preguntó por ${others}.`,
  nobodyAsked: (others) => `A nadie se le preguntó por ${others}.`,
  notAsked: "A nadie se le preguntó por eso.",
  onlyThere: { kneel: "si podían arrodillarse", giveway: "si sentían que la rodilla les podía fallar", sudden: "si tenían dolores bruscos y fuertes", socks: "si podían ponerse solas los calcetines, las medias o los pantis" },
  notWith: (joint, topics) => `A las personas con una prótesis ${JOINT[joint].of} no se les preguntó ${topics}.`,
  whatElse: "¿Qué más le importa?",
  closest: (question, could) => `La pregunta más cercana: ¿cuántas personas ${could}?`,
  whichJoint: "¿Se trata de la rodilla o de la cadera?",
  choice: "Si debe operarse o no lo deciden usted y su cirujano.",
  ifRight: "Si es así, siga adelante.",
  onePerson: "Solo puedo ocuparme de una persona a la vez.", // not read yet
  forAnother: "Para otra persona, empiece de nuevo y escriba solo sobre ella.", // not read yet
  nothingHeard: "No he encontrado ningún objetivo en eso, así que dígame: ¿qué quiere volver a poder hacer?",
  ifHelpIsNeeded: "Si alguien necesita ayuda ahora mismo, llame al 999. Cualquier otra cosa que no pueda esperar: llame al 111.", // not read yet
  thereAlready: "Eso ya está en la página.",
  ofEveryone: "Eso vale para todas las personas.",
  thenLikeYou: "Para ver cómo les fue a personas que estaban como usted antes de la operación, responda a las preguntas sobre usted en la página, tocando las respuestas.", // not read yet
  tapFirst: "Responda primero a las preguntas sobre usted en la página, tocando las respuestas. Esas respuestas nunca salen de esta página.",
  sheetReady: "Su hoja está en la página. Léala, cambie lo que quiera e imprímala.",
  whatAgain: "¿Qué quiere volver a poder hacer?",
  whatNext: "Puede mirar otro objetivo, preguntarme qué ayuda o cómo fue en su hospital, o pedir una hoja para su cita.",

  askGoal: "¿Qué podría hacer que esto sea más o menos probable en mi caso?",
  askHospital: "¿Cómo les fue en esto a las personas como yo que se operaron aquí?",
  askNever: (quote) => `Dije: ${quote}. ¿Es realista para mí, y cuándo?`,
};
