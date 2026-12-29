// This page in Spanish.
//
// Every line has a sentence of the page in English, a colon, and the same in Spanish. To correct one,
// change what stands behind the colon.
//
//   {1}, {2}       a number, a name or another sentence of this list goes there. They count in the order
//                  of the English sentence, and may stand in another order in the Spanish one.
//   one, other     some sentences change with the number in them. "one" is for 1, "other" for all others.
//                  A few have words of their own for "fewer than 1" or for 100, too.
//
// Three things are not here, because the guide says them as well: what people could do, what became of
// the others, and what our other websites are called. They stand in ../../languages/es.js. When a sentence
// has no line here, the page shows it in English. `npm test` names every sentence that is missing, and
// every line that the page no longer needs.

import { asked } from "./es-whose.js";

/** Who made this translation, and who has read it. It stands at the top of the page, so it has to stay true. */
const madeBy = "Traducción de una IA. Ninguna persona la ha revisado.";

const sentences = {
  // --- The first screen ---------------------------------------------------------------------------

  "Skip to the text": "Ir al texto",
  "Skip to the guide": "Ir a la guía",
  "Chest pain, trouble breathing or a bad fall: call {1}. Anything else that can't wait: call {2}.": "Dolor en el pecho, falta de aire o una mala caída: llame al {1}. Otra cosa que no pueda esperar: llame al {2}.",
  "How it works": "Cómo funciona",
  "Set up the AI guide": "Configurar la IA",
  "AI guide: on": "IA activada",
  "AI guide: off": "IA apagada", // not read yet
  "Load it again": "Volver a cargarla",
  "If this page looks bare, some of its parts did not come. {1}": "Si esta página se ve incompleta, es que no han llegado todas sus partes. {1}", // not read yet
  "Thinking about a new hip or knee?": "¿Está pensando en una prótesis de cadera o de rodilla?",
  "{1} you say yes,{2} meet{3} a hundred{4} people like you.": "{1} de decir que sí,{2} conozca{3} a cien{4} personas como usted.",
  "Before": "Antes",
  "After {1} hip and knee operations in England, people told the NHS what they could do again.": "Después de {1} operaciones de cadera y rodilla en Inglaterra, la gente contó al NHS qué podía volver a hacer.",
  "An example: she can't kneel now": "Ejemplo: ella ahora no puede arrodillarse", // not read yet
  "{1} women like her, with a disability, could kneel again with little or no difficulty.": "{1} mujeres como ella, con discapacidad, pudieron volver a arrodillarse con poca o ninguna dificultad.", // not read yet
  "Everyone with a new knee: {1}.": "En total, con rodilla nueva: {1}.", // not read yet
  "Added up from {1} websites.": "Suma de los datos de {1} páginas web.", // not read yet
  "See her answer": "Ver la respuesta para ella", // not read yet
  "This isn't the NHS. {1}": "No somos el NHS. {1}",
  "Who made it?": "¿Quiénes somos?",
  "In an emergency, call 999.": "En una emergencia, llame al 999.", // not read yet
  "What do you want to do again?": "¿Qué quiere volver a hacer?",
  "For example: kneel in my garden": "Ejemplo: arrodillarme en mi jardín", // not read yet
  "Write in any language. An AI reads what you type.": "En cualquier idioma. Una IA lo lee.",
  "No AI here: the page goes by words it knows. What you type stays here.": "Sin IA, la página busca palabras que conoce. Lo que usted escribe se queda aquí.", // not read yet
  "Write it here, or tap My knee or My hip.": "Escríbalo aquí, o toque Mi rodilla o Mi cadera.", // not read yet
  "Your text is too long for this box, so its end is missing. Please begin with what you want to do again.": "Su texto es demasiado largo y le falta el final. Empiece, por favor, por lo que quiere volver a hacer.", // not read yet
  "Find people like me": "Buscar personas como yo",
  "Or tap": "O toque",
  "My knee": "Mi rodilla",
  "My hip": "Mi cadera",
  "You could say:": "Por ejemplo:",
  "I live alone. I want to kneel in my garden again and sleep through the night. Is a new knee right for me?": "Vivo sola. Quiero volver a arrodillarme en mi jardín y dormir toda la noche. ¿Me conviene una prótesis de rodilla?",
  "My mum can't get her socks on any more. Will a new hip help?": "Mi madre ya no puede ponerse los calcetines. ¿Le ayudará una prótesis de cadera?",
  "You were here before, in this tab.": "Ya estuvo aquí antes, en esta pestaña.",
  "Go on where you were": "Seguir donde estaba",
  "Start again": "Empezar de nuevo",
  "This clears everything you said and tapped, and your sheet.": "Esto borra todo lo que ha dicho y tocado, y también su hoja.",
  "Clear it": "Borrar todo",
  "Keep it": "Conservarlo",

  // --- How it works, below the first screen -------------------------------------------------------

  "Where the numbers come from": "De dónde salen los números",
  "Before a new hip or knee, the NHS asks: does pain bother you in bed at night? And for a knee: can you kneel? About six months later it asks again.": "Antes de una prótesis de cadera o de rodilla, el NHS pregunta: ¿le molesta el dolor por la noche en la cama? Y si es de rodilla: ¿puede arrodillarse? Unos seis meses después vuelve a preguntar.", // not read yet
  "NHS England publishes the answers without names. We count them: {1} operations from {2} to {3}. Of all who had the operation, {4} answered both times and are counted here.": "NHS England publica las respuestas sin nombres. Nosotros las contamos: {1} operaciones, de {2} a {3}. De todas las personas operadas, {4} respondieron las dos veces y se cuentan aquí.",
  "About six months later": "Unos seis meses después",
  "Most hospitals know too few people like you": "La mayoría de los hospitales tienen datos de muy pocas personas como usted", // not read yet
  "A typical patient finds {1} people like them at their own hospital. In all of England there are {2}.": "Lo típico es encontrar a {1} personas parecidas en el propio hospital. En toda Inglaterra hay {2}.",
  "about {1}": "unas {1}",
  "So we made {1} small websites, one for each hospital. When you ask, your browser adds up the answers from all of them.": "Por eso hicimos {1} pequeñas páginas web, una por cada hospital. Cuando usted pregunta, su navegador suma las respuestas de todas.", // not read yet
  "A few people wait at one desk. Behind them a crowd stands as far as the horizon.": "Unas pocas personas esperan ante un mostrador. Detrás de ellas hay una multitud que llega hasta el horizonte.",
  "Why not one public list?": "¿Por qué no una sola lista pública?",
  "There is one. But where somebody could be recognised, NHS England has to blank out their age and sex. That is {1} of {2} people.": "Ya existe una. Pero cuando se podría reconocer a alguien, NHS England tiene que dejar en blanco su edad y su sexo. Eso pasa con {1} de {2} personas.",
  "{1} blank": "{1} en blanco",
  "{1} Hospitals with fewer than 30 people": "{1} Hospitales con menos de 30 personas",
  "{1} 100 to 299 people": "{1} De 100 a 299 personas",
  "{1} 1,000 people or more": "{1} 1000 personas o más",
  "A hidden table needs no blanks": "Una tabla oculta no necesita huecos en blanco", // not read yet
  "Each website hides its table under random numbers, and only the sum of a whole region can be read. Real hospitals would also blur that sum a little. Then nobody has to be left out.": "Cada página web esconde su tabla bajo números al azar, y solo se puede leer la suma de toda una región. Los hospitales de verdad, además, darían esa suma un poco menos exacta. Así no hay que dejar fuera a nadie.",
  "Check our work": "Compruebe nuestro trabajo (en inglés)",
  "This is a rehearsal": "Esto es un ensayo",
  "We made all {1} websites ourselves, from the public list, blanks and all. So anyone can check the sums. No hospital runs one yet. Any hospital can try it.": "Las {1} páginas las hicimos nosotros a partir de la lista pública, con sus huecos en blanco. Así cualquiera puede comprobar las sumas. Ningún hospital gestiona todavía la suya. Cualquier hospital puede probarlo.", // not read yet
  "Run a desk of your own": "Lleve su propia página (en inglés)",
  "An AI finds the words.": "Una IA busca las palabras.",
  "It never counts.": "Los números no los pone ella.",
  "It reads what you type and finds the questions that people were asked. It asks other websites only if you say yes, and you read every word before it goes there.": "Lee lo que usted escribe y busca las preguntas que se hicieron a la gente. Solo pregunta a otras páginas web si usted dice que sí, y usted lee cada palabra antes de que se envíe.", // not read yet
  "We asked six open AI models for figures like these. On average they were off by {1} to {2} people in 100, and this page by {3}. So here the page does the counting. It also looks for figures that the AI makes up, and crosses them out.": "Pedimos cifras como estas a seis modelos de IA abiertos. De media tuvieron un error de entre {1} y {2} personas de cada 100, y esta página, de {3}. Por eso aquí las cuentas las hace la página. Además, busca las cifras que la IA se inventa y las tacha.", // not read yet
  "Play the AI and try to make it lie": "Haga usted de IA e intente que mienta (en inglés)",
  "Your website can ask, too.": "Su página web también puede preguntar.",
  "How to ask us": "Cómo preguntarnos (en inglés)",
  "See a made-up garden club do it": "Así lo hace un club de jardinería inventado (en inglés)", // not read yet
  "Another website": "Otra página web",
  "How many people can kneel after a new knee?": "¿Cuántas personas pueden arrodillarse con una prótesis de rodilla?",
  "{1} on this page": "{1} en esta página",
  "About six months after a new knee, {1} people could kneel down and get up again with little or no difficulty. 41 more could, but with more difficulty. 29 could not.": "Unos seis meses después de recibir una prótesis de rodilla, {1} personas podían arrodillarse y volver a levantarse con poca o ninguna dificultad. Otras 41 podían con más dificultad. 29 no podían.",
  "Your answers stay here": "Sus respuestas se quedan aquí",
  "You can turn the AI off. There are no accounts and no cookies, and we don't count your visit.": "Puede desactivar la IA. No hay cuentas ni cookies, y no registramos su visita.", // not read yet
  "A woman at home in her armchair, with the newspaper and a cup of tea.": "Una mujer en casa, en su sillón, con el periódico y una taza de té.",
  "We had good teachers.": "Tuvimos buenos maestros.",
  "Two websites showed us how to learn from the patients before you: {1}, by the University of York, and the {2}, by the Universities of Sheffield and Bristol.": "Dos páginas web nos enseñaron a aprender de los pacientes que pasaron por esto antes que usted: {1}, de la Universidad de York, y {2}, de las universidades de Sheffield y Bristol.",
  "We add three things. You say in your own words what you want to do again, and the answer is about that one thing. All the hospitals are added up, and nobody's record is shown. And other websites can ask, too.": "Nosotros añadimos tres cosas. Usted dice con sus palabras qué quiere volver a hacer, y la respuesta habla justo de eso. Se suman todos los hospitales, sin mostrar los datos de nadie. Y otras páginas web también pueden preguntar.", // not read yet
  "A class of grown-ups puts its hands up. Two teachers stand in front.": "Una clase de personas adultas levanta la mano. Delante hay dos maestros.",
  "This is not the NHS.": "Esto no es el NHS.",
  "It is an independent project for the Open Agentic Web Challenge, and not part of any hospital or company.": "Es un proyecto independiente para el concurso Open Agentic Web Challenge. No forma parte de ningún hospital ni de ninguna empresa.",
  "Nobody here can tell you whether to have the operation. That's for you and your surgeon.": "Aquí nadie puede decirle si debe operarse. Eso lo deciden usted y su cirujano.",
  "Meet your hundred": "Conozca a sus cien personas",
  "Source code": "Código fuente",
  "Licences and sources": "Licencias y fuentes",
  "The answers: {1}, final data for operations from {2} to {3}, published by NHS England under the {4}.": "Las respuestas: {1}, datos definitivos de operaciones de {2} a {3}, publicados por NHS England con la licencia {4}.",
  "The questions: the NHS asks about hips and knees with the Oxford Hip Score and the Oxford Knee Score, and about health with the EQ-5D. The scores belong to Oxford University Innovation, the EQ-5D to EuroQol. This page asks in its own words. Some are close to the original ones, but this is not the official questionnaire.": "Las preguntas: el NHS pregunta por la cadera y la rodilla con el Oxford Hip Score y el Oxford Knee Score, y por la salud con el EQ-5D. Los dos primeros pertenecen a Oxford University Innovation, y el EQ-5D a EuroQol. Esta página pregunta con sus propias palabras. Algunas se parecen a las originales, pero este no es el cuestionario oficial.", // not read yet
  "The cards: every card of the evidence desk and the recovery desk names its own sources.": "Las fichas: cada ficha de nuestra página sobre la investigación médica y de nuestra página sobre la recuperación nombra sus propias fuentes.",
  "The agents run on the software of the {1} by Cognizant AI Labs, unchanged, under the Apache License 2.0.": "Los agentes funcionan con el software de {1}, de Cognizant AI Labs, sin cambios, con la licencia Apache License 2.0.",
  "The typefaces are Jost and Atkinson Hyperlegible, under the SIL Open Font License 1.1.": "Los tipos de letra son Jost y Atkinson Hyperlegible, con la licencia SIL Open Font License 1.1.",
  "Everything else, the drawn people included, is ours. It is free under the Apache License 2.0. The people show nobody in particular.": "Todo lo demás, también las personas dibujadas, es nuestro. Es libre, con la licencia Apache License 2.0. Las personas dibujadas no representan a nadie en particular.",
  "Contains information from NHS England, licensed under the current version of the Open Government Licence.": "Contiene información de NHS England, con licencia según la versión vigente de la Open Government Licence.",
  "People walk on, one with a stick, some with a dog.": "La gente sigue su camino, una persona con bastón y algunas con perro.",
  "knows the research": "conoce los estudios",
  "What helps with kneeling after a new knee?": "¿Qué ayuda a arrodillarse con una prótesis de rodilla?",
  "knows the first weeks at home": "conoce las primeras semanas en casa",
  "When can someone drive again after a new knee?": "¿Cuándo se puede volver a conducir con una prótesis de rodilla?",
  "A hospital's desk": "Nuestra página sobre un hospital",
  "speaks for one hospital": "habla de un solo hospital",
  "How did it go for people operated on at Epsom?": "¿Cómo les fue a las personas operadas en Epsom?",
  "Someone sits up in bed, awake.": "Alguien está sentado en la cama, sin poder dormir.",
  "The same person is asleep.": "La misma persona duerme.",

  // --- Choosing pictures --------------------------------------------------------------------------

  "Which joint?": "¿Qué articulación?",
  "Tap what you want to do again": "Toque lo que quiere volver a hacer",
  "Tap what your {1} wants to do again": "Toque lo que su {1} quiere volver a hacer",
  "Choose up to {1}.": "Elija hasta {1}.",
  "{1} chosen, up to {2}.": { one: "{1} elegido, hasta {2}.", other: "{1} elegidos, hasta {2}." },
  "Tap at least one picture first.": "Toque primero al menos un dibujo.",
  "That makes {1}, which is enough for one visit. Tap one of them again to take it out.": "Con esto son {1}, suficiente para una visita. Para quitar uno, tóquelo otra vez.",
  "Go on": "Seguir",

  // --- What the page understood -------------------------------------------------------------------

  "Listening": "Escuchando",
  "Here is what I heard": "Esto es lo que he entendido",
  "Here is what you chose": "Esto es lo que ha elegido",
  "I heard {1} things": "He entendido {1} cosas",
  "You chose {1} things": "Ha elegido {1} cosas",
  "Below it is what others were asked.": "Debajo está lo que se preguntó a otras personas.", // not read yet
  "Below each is what others were asked.": "Debajo de cada una está lo que se preguntó a otras personas.", // not read yet
  "Is that right?": "¿Es así?", // not read yet
  "Not this": "Esto no",
  "Left out: {1}": "Quitado: {1}",
  "Put it back": "Volver a ponerlo",
  "{1} more below": "Hay {1} más abajo",
  "Nobody was asked about this, so there is no number for it.": "A nadie se le preguntó por esto, así que no hay ninguna cifra.",
  "It goes on the page for the appointment, as a question for the surgeon.": "Irá en la hoja para la cita, como pregunta para el cirujano.",
  "People were asked about going down, not up.": "A la gente se le preguntó por bajar, no por subir.", // not read yet
  "People were asked about going up, not down.": "A la gente se le preguntó por subir, no por bajar.", // not read yet
  "Nobody was asked about this.": "A nadie se le preguntó por esto.", // not read yet
  "Nobody was asked about these.": "A nadie se le preguntó por nada de esto.", // not read yet
  "{1} more things you said": "{1} cosas más que dijo", // not read yet
  "Closest question to {1} and {2} more": "Pregunta más parecida a {1} y {2} más", // not read yet
  "The closest question:": "La pregunta más parecida:", // not read yet
  "The closest question was asked only afterwards:": "La pregunta más parecida se hizo solo después:", // not read yet
  "Or is this closer?": "¿O se parece más esto?", // not read yet
  "Nobody was asked about {1}. This is the closest question.": "A nadie se le preguntó por {1}. Esta es la pregunta más parecida.", // not read yet
  "Closest question to {1}": "Pregunta más parecida a {1}", // not read yet
  "The closest question to {1}, which nobody was asked about.": "Es la pregunta más parecida a {1}, algo por lo que no se preguntó a nadie.", // not read yet
  "The closest question is": "La pregunta más parecida es",
  "The closest questions are": "Las preguntas más parecidas son",
  "Is it a knee or a hip?": "¿Es la rodilla o la cadera?",
  "People were asked different things about each.": "Sobre cada una se hicieron preguntas distintas.",
  "No questions this time. Whatever people said before the operation, these numbers were much the same.": "Esta vez no hay preguntas. Dijera lo que dijera la gente antes de la operación, estas cifras eran casi iguales.",
  "No questions this time. Whatever people said before the operation, this number was much the same.": "Esta vez no hay preguntas. Dijera lo que dijera la gente antes de la operación, esta cifra era casi igual.",
  "Yes, go on: 1 short question": "Sí, seguir: 1 pregunta corta", // not read yet
  "Yes, go on: {1} short questions": "Sí, seguir: {1} preguntas cortas", // not read yet
  "Yes, show me how it went": "Sí, quiero ver cómo les fue", // not read yet
  "Something else": "Otra cosa",
  "Make a page for my appointment": "Hacer una hoja para mi cita",
  "Next: {1}": "Siguiente: {1}",

  // --- A few questions about the visitor ----------------------------------------------------------

  "About you": "Sobre usted",
  "{1} of {2}": { 100: "{1} de cada {2}", other: "{1} de {2}" }, // "question 1 of 4", and "fewer than 1 of 100"
  "Question {1} of {2}.": "Pregunta {1} de {2}.",
  "Answer for your {1}.": "Responda por su {1}.",
  "It's for me": "Es para mí",
  "Is this about you, or somebody else?": "¿Se trata de usted o de otra persona?", // not read yet
  "It's for somebody else": "Es para otra persona", // not read yet
  "It's for my {1}": "Es para mi {1}", // not read yet
  "Skip this one": "Saltar esta pregunta",
  "Back": "Atrás",
  "We ask only what changes the number most.": "Solo preguntamos lo que más cambia la cifra.",
  "Why these?": "¿Por qué estas?",
  "We tried several things people tell the NHS before the operation, and kept what changed the number most: three for each goal at most. Age is not one of them. Below each answer you see what it was at four ages.": "Probamos varias cosas que la gente cuenta al NHS antes de la operación y nos quedamos con las que más cambiaban la cifra: tres por objetivo como mucho. La edad no es una de ellas. Debajo de cada respuesta puede ver cómo fue en cuatro grupos de edad.", // not read yet
  "Your answer stays on this page.": "Su respuesta se queda en esta página.",
  "The AI reads what you type and the goals on your list. Your answers about yourself never leave this page.": "La IA lee lo que usted escribe y los objetivos de su lista. Sus respuestas sobre usted nunca salen de esta página.",
  "Here are a hundred people who had {1}. Tap an answer, and those who gave it step forward.": "Aquí hay cien personas a las que les pusieron {1}. Toque una respuesta y quienes la dieron darán un paso al frente.", // not read yet
  "“{1}.”": "«{1}».",
  "Of 100 people who had {1}, {2} said the same before the operation.": {
    one: "De cada 100 personas que recibieron {1}, {2} dijo lo mismo antes de la operación.",
    "fewer than 1": "De cada 100 personas que recibieron {1}, {2} dijo lo mismo antes de la operación.",
    other: "De cada 100 personas que recibieron {1}, {2} dijeron lo mismo antes de la operación.",
  },
  "Of 100 people who had {1}, {2} were women.": "De cada 100 personas que recibieron {1}, {2} eran mujeres.",
  "Of 100 people who had {1}, {2} were men.": "De cada 100 personas que recibieron {1}, {2} eran hombres.",
  "Of 100 people who had {1}, {2} had none of these either.": "De cada 100 personas que recibieron {1}, {2} tampoco tenían ninguna de estas enfermedades.",
  "Of 100 people who had {1}, {2} had one of these too.": "De cada 100 personas que recibieron {1}, {2} también tenían una de estas enfermedades.",
  "Of 100 people who had {1}, {2} had two or more of these too.": "De cada 100 personas que recibieron {1}, {2} también tenían dos o más de estas enfermedades.",

  "Do you consider yourself to have a disability?": "¿Considera que tiene una discapacidad?",
  "Yes": "Sí",
  "No": "No",
  "Do you feel anxious or low today?": "¿Siente hoy ansiedad o desánimo?",
  "Yes, moderately or a lot": "Sí, moderadamente o mucho",
  "Has a doctor told you that you have any of these?": "¿Le ha dicho un médico que tiene alguna de estas enfermedades?",
  "Heart disease": "Enfermedad del corazón",
  "High blood pressure": "Tensión alta",
  "Effects of a stroke": "Secuelas de un ictus (derrame cerebral)",
  "Leg pain on walking from poor circulation": "Dolor en las piernas al caminar por mala circulación",
  "Lung disease, such as asthma or COPD": "Enfermedad de los pulmones, como asma o EPOC",
  "Diabetes": "Diabetes",
  "Kidney disease": "Enfermedad de los riñones",
  "A disease of the nervous system, such as Parkinson's": "Enfermedad del sistema nervioso, como el párkinson",
  "Liver disease": "Enfermedad del hígado",
  "Cancer in the last five years": "Cáncer en los últimos cinco años",
  "Depression": "Depresión",
  "None of them": "Ninguna",
  "One of them": "Una",
  "Two or more": "Dos o más",
  "Are you a woman or a man?": "¿Es usted mujer u hombre?",
  "The records hold only these two.": "Los registros solo recogen estas dos opciones.",
  "A woman": "Mujer",
  "A man": "Hombre",
  "How long has this joint been a problem?": "¿Desde cuándo le da problemas esta articulación?",
  "Up to five years": "Desde hace cinco años o menos",
  "Six years or more": "Desde hace seis años o más",

  // --- What people were asked: the goals, the questions and the answers ----------------------------

  "Kneel down and get up again": "Arrodillarme y volver a levantarme",
  "Can you kneel down and get up again now?": "¿Puede arrodillarse y volver a levantarse ahora?",
  "Can you kneel down and get up again?": "¿Puede arrodillarse y volver a levantarse?",
  "Do my own shopping": "Hacer la compra sin ayuda",
  "Can you do the household shopping on your own now?": "¿Puede hacer ahora la compra de la casa sin ayuda?",
  "Can you do the household shopping on your own?": "¿Puede hacer la compra de la casa sin ayuda?",
  "Walk down a flight of stairs": "Bajar un tramo de escaleras",
  "Can you walk down a flight of stairs now?": "¿Puede bajar ahora un tramo de escaleras?",
  "Can you walk down a flight of stairs?": "¿Puede bajar un tramo de escaleras?",
  "Climb a flight of stairs": "Subir un tramo de escaleras",
  "Can you climb a flight of stairs now?": "¿Puede subir ahora un tramo de escaleras?",
  "Can you climb a flight of stairs?": "¿Puede subir un tramo de escaleras?",
  "Put on my own socks or tights": "Ponerme sin ayuda los calcetines o las medias",
  "Can you put on your own socks, stockings or tights now?": "¿Puede ponerse ahora sin ayuda los calcetines, las medias o los pantis?",
  "Can you put on your own socks, stockings or tights?": "¿Puede ponerse sin ayuda los calcetines, las medias o los pantis?",
  "No, not at all": "No, no puedo",
  "Only with great difficulty": "Solo con mucha dificultad",
  "With some difficulty": "Con cierta dificultad",
  "With a little difficulty": "Con un poco de dificultad",
  "Yes, easily": "Sí, con facilidad",

  "Wash and dry myself": "Lavarme y secarme",
  "Can you wash and dry yourself all over now?": "¿Puede lavarse y secarse ahora todo el cuerpo?",
  "Can you wash and dry yourself all over?": "¿Puede lavarse y secarse todo el cuerpo?",
  "Get in and out of a car, or take the bus": "Subir y bajar de un coche, o ir en autobús",
  "Can you get in and out of a car, or use a bus or train, now?": "¿Puede ahora subir y bajar de un coche, o usar el autobús o el tren?",
  "Can you get in and out of a car, or use a bus or train?": "¿Puede subir y bajar de un coche, o usar el autobús o el tren?",
  "Count only trouble because of your knee.": "Cuente solo las dificultades por la rodilla.",
  "Count only trouble because of your hip.": "Cuente solo las dificultades por la cadera.",
  "No, I can't": "No, no puedo",
  "With some trouble": "Con alguna dificultad",
  "With very little trouble": "Con muy poca dificultad",
  "Yes, no trouble at all": "Sí, sin ninguna dificultad",

  "Have little or no pain in the knee": "Tener poco o ningún dolor en la rodilla",
  "How bad is the pain you usually have in your knee?": "¿Cómo es el dolor que suele tener en la rodilla?",
  "Have little or no pain in the hip": "Tener poco o ningún dolor en la cadera",
  "How bad is the pain you usually have in your hip?": "¿Cómo es el dolor que suele tener en la cadera?",
  "Severe": "Fuerte",
  "Moderate": "Moderado",
  "Mild": "Leve",
  "Very mild": "Muy leve",
  "No pain": "Sin dolor",

  "Sleep without pain": "Dormir sin dolor",
  "In the last four weeks, how often did knee pain bother you in bed at night?": "En las últimas cuatro semanas, ¿cuántas noches le ha molestado en la cama el dolor de rodilla?",
  "In the last four weeks, how often did hip pain bother you in bed at night?": "En las últimas cuatro semanas, ¿cuántas noches le ha molestado en la cama el dolor de cadera?",
  "Every night": "Todas las noches",
  "Most nights": "La mayoría de las noches",
  "Some nights": "Algunas noches",
  "One or two nights": "Una o dos noches",
  "No nights": "Ninguna noche",

  "Be free of sudden sharp pains": "No tener dolores bruscos y fuertes",
  "In the last four weeks, how often did you get a sudden, sharp pain in the hip?": "En las últimas cuatro semanas, ¿cuántos días ha tenido un dolor brusco y fuerte en la cadera?",
  "Every day": "Todos los días",
  "Most days": "La mayoría de los días",
  "Some days": "Algunos días",
  "One or two days": "Uno o dos días",
  "No days": "Ningún día",

  "Walk for more than a quarter of an hour": "Caminar más de un cuarto de hora",
  "How long can you walk now, with a stick if you use one, before the pain gets severe?": "¿Cuánto tiempo puede caminar ahora, con bastón si lo usa, antes de que el dolor sea fuerte?",
  "How long can you walk, with a stick if you use one, before the pain gets severe?": "¿Cuánto tiempo puede caminar, con bastón si lo usa, antes de que el dolor sea fuerte?",
  "I can't, the pain is severe at once": "No puedo, el dolor es fuerte enseguida",
  "Only around the house": "Solo por casa",
  "5 to 15 minutes": "De 5 a 15 minutos",
  "16 to 30 minutes": "De 16 a 30 minutos",
  "More than 30 minutes, or no pain": "Más de 30 minutos, o sin dolor",

  "Stand up from a chair without it hurting": "Levantarme de una silla sin que me duela",
  "How much does your knee hurt now when you stand up from a chair after a meal?": "¿Cuánto le duele ahora la rodilla al levantarse de la silla después de comer?",
  "How much does your knee hurt when you stand up from a chair after a meal?": "¿Cuánto le duele la rodilla al levantarse de la silla después de comer?",
  "How much does your hip hurt now when you stand up from a chair after a meal?": "¿Cuánto le duele ahora la cadera al levantarse de la silla después de comer?",
  "How much does your hip hurt when you stand up from a chair after a meal?": "¿Cuánto le duele la cadera al levantarse de la silla después de comer?",
  "It's unbearable": "Es insoportable",
  "Very much": "Mucho",
  "Moderately": "Moderadamente",
  "Slightly": "Un poco",
  "Not at all": "Nada",

  "Get on with my usual work, housework included": "Hacer mi trabajo de siempre, también el de casa",
  "How much does the pain get in the way of your usual work now, housework included?": "¿Cuánto le dificulta ahora el dolor su trabajo de siempre, también el de casa?",
  "How much does the pain get in the way of your usual work, housework included?": "¿Cuánto le dificulta el dolor su trabajo de siempre, también el de casa?",
  "Completely": "Del todo",
  "A great deal": "Mucho",
  "A little": "Un poco",

  "Walk without a limp": "Caminar sin cojear",
  "How often do you limp now because of your knee?": "¿Con qué frecuencia cojea ahora por la rodilla?",
  "How often do you limp because of your knee?": "¿Con qué frecuencia cojea por la rodilla?",
  "How often do you limp now because of your hip?": "¿Con qué frecuencia cojea ahora por la cadera?",
  "How often do you limp because of your hip?": "¿Con qué frecuencia cojea por la cadera?",
  "Trust my knee not to give way": "Confiar en que la rodilla no me falle",
  "How often does your knee feel as if it might give way now?": "¿Con qué frecuencia siente ahora que la rodilla le puede fallar?",
  "How often does your knee feel as if it might give way?": "¿Con qué frecuencia siente que la rodilla le puede fallar?",
  "All the time": "Todo el tiempo",
  "Most of the time": "La mayor parte del tiempo",
  "Often": "A menudo",
  "Sometimes, or just at first": "A veces, o solo al principio",
  "Rarely or never": "Rara vez o nunca",

  "Asked only afterwards:": "Se preguntó solo después:",
  "Feel much better overall": "Sentirme mucho mejor en general",
  "Much better": "Mucho mejor",
  "A little better": "Un poco mejor",
  "About the same": "Más o menos igual",
  "A little worse": "Un poco peor",
  "Much worse": "Mucho peor",
  "Be pleased with the result": "Quedar a gusto con el resultado",
  "Excellent": "Excelente",
  "Very good": "Muy bueno",
  "Good": "Bueno",
  "Fair": "Regular",
  "Poor": "Malo",
  "Needing another operation on the same knee": "Necesitar otra operación en la misma rodilla",
  "Needing another operation on the same hip": "Necesitar otra operación en la misma cadera",
  "Going back into hospital": "Volver a ingresar en el hospital",
  "Trouble with the wound": "Problemas con la herida",
  "Trouble passing water": "Problemas para orinar",
  "Bleeding": "Sangrado",
  "A reaction to a drug": "Una reacción a un medicamento",
  "Back in hospital": "De vuelta en el hospital",
  "Another operation on the same knee": "Otra operación en la misma rodilla",
  "Another operation on the same hip": "Otra operación en la misma cadera",

  // What the answer adds to a few of them.
  "Some never try it.": "Algunas personas nunca lo intentan.",
  "Some people never try. In a study of 122 people with a full or partial new knee, more than twice as many could kneel when they tried as thought they could.": "Algunas personas nunca lo intentan. En un estudio con 122 personas con una prótesis de rodilla total o parcial, las que pudieron arrodillarse al intentarlo fueron más del doble de las que creían que podían.",
  "People under 60 said this a little less often.": "Las personas de menos de 60 años lo dijeron con un poco menos de frecuencia.",
  "People under 60 managed this a little less often.": "Las personas de menos de 60 años lo conseguían con un poco menos de frecuencia.",
  "People aged 80 or over managed this a little less often.": "Las personas de 80 años o más lo conseguían con un poco menos de frecuencia.",
  "People aged 80 or over managed this less often.": "Las personas de 80 años o más lo conseguían con menos frecuencia.",
  "The true figure is probably about one point higher. Some people seem to have misread this question.": "La cifra real es probablemente más o menos un punto más alta. Parece que algunas personas entendieron mal esta pregunta.",
  "The true figure is probably a few points higher. Some people seem to have described the pain they had before the operation.": "La cifra real es probablemente unos puntos más alta. Parece que algunas personas describieron el dolor que tenían antes de la operación.",

  // The same for other people, and at four ages.
  "Why {1} and not {2}?": "¿Por qué {1} y no {2}?", // not read yet
  "Why {1} hospitals?": "¿Por qué {1} hospitales?", // not read yet
  "Most hospitals have too few people like you to tell. Added up, they are enough.": "En la mayoría de los hospitales hay muy pocas personas como usted para saberlo. Sumadas todas, son suficientes.", // not read yet
  "One hospital alone leaves more to chance than all of them together.": "Con un solo hospital, la cifra depende más del azar que con todos juntos.", // not read yet
  "At one hospital": "En un solo hospital", // not read yet
  "All {1} together": "Los {1} juntos", // not read yet
  "{1} people like you": "{1} personas como usted", // not read yet
  "about one person like you": "más o menos una persona como usted", // not read yet
  "about one person": "más o menos una persona", // not read yet
  "about {1} people like you": "unas {1} personas como usted", // not read yet
  "about {1} people": "unas {1} personas", // not read yet
  "mostly nobody like you": "lo normal es que no haya nadie como usted", // not read yet
  "mostly nobody like them": "lo normal es que no haya nadie así", // not read yet
  "Chance could make it {1} of 100, or {2}.": "Por azar podrían salir {1} de cada 100, o bien {2}.", // not read yet
  "Added up, it is {1} to {2} of 100.": "Sumando todos, salen de {1} a {2} de cada 100.", // not read yet
  "Each figure stands for {1} people.": "Cada figura representa a {1} personas.", // not read yet
  "Some lines in a hospital's own table have very few people, and somebody could be recognised. So our website for each hospital hides its table, and only the sum of a whole region can be read.": "En la tabla de un solo hospital hay filas con muy pocas personas, y se podría reconocer a alguien. Por eso nuestra página web para cada hospital oculta su tabla, y solo se puede leer la suma de toda una región.", // not read yet
  "Why {1} for you?": "¿Por qué {1} para usted?", // not read yet
  "How was it for others?": "¿Cómo les fue a otras personas?", // not read yet
  "See people who have one thing in common with you": "Vea a personas que tienen una cosa en común con usted", // not read yet
  "See it at four ages": "Vea cómo fue a cuatro edades", // not read yet
  "Back to people like you": "Volver a las personas como usted", // not read yet
  "everyone": "todas las personas", // not read yet
  "Back to everyone": "Volver a todas las personas", // not read yet
  "{1}, like you": "{1}, como usted", // not read yet
  "People like you otherwise": "Personas como usted en todo lo demás", // not read yet
  "Nobody can say what caused it.": "Nadie puede decir a qué se debe.", // not read yet
  "Compare each row with the first one.": "Compare cada fila con la primera.", // not read yet
  "Nobody can say what caused the difference.": "Nadie puede decir a qué se debe la diferencia.", // not read yet
  "That is hardly a difference.": "Apenas hay diferencia.", // not read yet
  "Chance alone could make that difference.": "Esa diferencia podría deberse solo al azar.", // not read yet
  "With few people, chance can change a number a lot.": "Con pocas personas, el azar puede cambiar mucho una cifra.", // not read yet
  "Count again by": "Contar otra vez por", // not read yet
  "How it was before the operation": "Cómo estaban antes de la operación", // not read yet
  "how it was before": "cómo estaban antes", // not read yet
  "With and without a disability": "Con y sin discapacidad", // not read yet
  "With and without other illnesses": "Con y sin otras enfermedades", // not read yet
  "disability": "discapacidad", // not read yet
  "other illnesses": "otras enfermedades", // not read yet
  "Women and men": "Mujeres y hombres", // not read yet
  "women and men": "mujeres y hombres", // not read yet
  "How long it had been a problem": "Desde cuándo tenían el problema", // not read yet
  "how long it had been a problem": "desde cuándo tenían el problema", // not read yet
  "Anxious or low before the operation": "Con ansiedad o desánimo antes de la operación", // not read yet
  "age": "edad", // not read yet
  "{1} of 100 {2}": "{1} de cada 100 {2}", // not read yet
  "could afterwards, with little or no difficulty": "podían hacerlo después, con poca o ninguna dificultad", // not read yet
  "had little or no trouble with it afterwards": "tenían después poca o ninguna dificultad con eso", // not read yet
  "had none or only very mild pain afterwards": "después no tenían dolor, o solo muy leve", // not read yet
  "had it on no more than one or two nights in four weeks afterwards": "después lo tenían como mucho una o dos noches en cuatro semanas", // not read yet
  "had it on no more than one or two days in four weeks afterwards": "después lo tenían como mucho uno o dos días en cuatro semanas", // not read yet
  "could walk for more than a quarter of an hour without severe pain afterwards": "podían caminar después más de un cuarto de hora sin un dolor fuerte", // not read yet
  "had little or none afterwards": "después tenían poco dolor o ninguno", // not read yet
  "limped only now and then afterwards, or not at all": "después solo cojeaban de vez en cuando, o nada", // not read yet
  "had little or no pain in the way afterwards": "tenían después poca o ninguna dificultad por el dolor", // not read yet
  "felt it only now and then afterwards, or not at all": "después solo lo sentían de vez en cuando, o nunca", // not read yet
  "What was it at my age?": "¿Cómo les fue a personas de mi edad?", // not read yet
  "Under 60": "Menos de 60", // not read yet
  "60 to 69": "De 60 a 69", // not read yet
  "70 to 79": "De 70 a 79", // not read yet
  "80 or over": "80 o más", // not read yet
  "Fewer than {1} people": "Menos de {1} personas", // not read yet
  "These four come straight from NHS England's files.": "Estas cuatro cifras salen directamente de los archivos de NHS England.", // not read yet
  "For {1} of 100 people with {2}, the files don't tell the age.": "De {1} de cada 100 personas con {2}, los archivos no dicen la edad.", // not read yet
  "These figures can't be loaded right now. Check your connection.": "Ahora mismo no se pueden cargar estas cifras. Compruebe su conexión.", // not read yet

  // The same goals in two or three words, for "Siguiente: dormir".
  "kneeling": "arrodillarse",
  "pain": "dolor",
  "sudden pain": "dolores bruscos",
  "sleep": "dormir",
  "washing": "lavarse",
  "getting about": "desplazarse",
  "walking": "caminar",
  "standing up": "levantarse",
  "limping": "cojera",
  "everyday work": "el trabajo de siempre",
  "a knee that gives way": "una rodilla que falla",
  "shopping": "la compra",
  "stairs": "escaleras",
  "socks": "calcetines",
  "was it better?": "¿fue mejor?",
  "were they pleased?": "¿quedaron a gusto?",
  "another operation": "otra operación",
  "back in hospital": "volver al hospital",
  "the wound": "la herida",
  "passing water": "orinar",
  "bleeding": "sangrado",
  "reactions to drugs": "reacciones a medicamentos",

  // --- The answer ---------------------------------------------------------------------------------

  "How it went": "Cómo les fue",
  "a new knee": "una prótesis de rodilla",
  "a new hip": "una prótesis de cadera",
  "from April 2022 to March 2025": "de abril de 2022 a marzo de 2025",
  "Fewer than": "Menos de",
  "More than": "Más de",
  "fewer than 1": "menos de 1",
  "more than 99": "más de 99",
  "{1} of 100": "{1} de cada 100",
  "{1} of 100 people like you": "{1} de cada 100 personas como usted",
  "{1} of 100 people": "{1} de cada 100 personas",
  "about six months after {1}": "unos seis meses después de recibir {1}",
  "asked about six months after {1}": "según contaron unos seis meses después de recibir {1}",
  "About six months after {1}, {2} of 100 people like you {3}.": "Unos seis meses después de recibir {1}, {2} de cada 100 personas como usted {3}.",
  "About six months after {1}, {2} of 100 people {3}.": "Unos seis meses después de recibir {1}, {2} de cada 100 personas {3}.",

  // What people could do, and what became of the others. The words for more than one person come from the
  // guide's file. These are for one: "1 de cada 100 personas dijo haber tenido una hemorragia."
  "had already had another operation on the same knee": { one: "había tenido otra operación en la misma rodilla" },
  "had already had another operation on the same hip": { one: "había tenido otra operación en la misma cadera" },
  "had been back in hospital since the operation": { one: "había vuelto a estar en el hospital después de la operación" },
  "reported problems with the wound": { one: "dijo haber tenido problemas con la herida" },
  "reported urinary problems": { one: "dijo haber tenido problemas urinarios" },
  "reported bleeding": { one: "dijo haber tenido sangrado" },
  "reported an allergy or reaction to a drug": { one: "dijo haber tenido una alergia o una reacción a un medicamento" },
  "{1} more could, but with more difficulty.": { one: "{1} más podía con más dificultad." },
  "{1} more could, but with more trouble.": { one: "{1} más podía con más dificultad." },
  "{1} could not.": { one: "{1} no podía.", "fewer than 1 of 100": "{1} no podía." },
  "{1} more had mild pain.": { one: "{1} más tenía un dolor leve." },
  "{1} had moderate or severe pain.": { one: "{1} tenía un dolor moderado o fuerte." },
  "{1} had it on some nights.": { one: "{1} lo tenía algunas noches." },
  "{1} had it on most nights or every night.": { one: "{1} lo tenía la mayoría de las noches o todas." },
  "{1} had it on some days.": { one: "{1} los tenía algunos días." },
  "{1} had it on most days or every day.": { one: "{1} los tenía la mayoría de los días o todos." },
  "{1} more could walk for 5 to 15 minutes.": { one: "{1} más podía caminar de 5 a 15 minutos." },
  "{1} could walk only around the house, or not at all.": { one: "{1} solo podía caminar por casa, o nada." },
  "{1} more could, but with moderate pain.": { one: "{1} más podía, pero con un dolor moderado." },
  "{1} had very bad pain.": { one: "{1} tenía mucho dolor.", "fewer than 1 of 100": "{1} tenía mucho dolor." },
  "{1} often limped.": { one: "{1} cojeaba a menudo." },
  "{1} limped most of the time or all the time.": { one: "{1} cojeaba la mayor parte del tiempo o siempre." },
  "{1} often felt it.": { one: "{1} lo sentía a menudo." },
  "{1} felt it most of the time or all the time.": { one: "{1} lo sentía la mayor parte del tiempo o siempre." },
  "{1} more said a little better.": { one: "{1} más dijo que estaba un poco mejor." },
  "{1} said the same or worse.": { one: "{1} dijo que igual o peor." },
  "{1} called it fair.": { one: "{1} dijo que era regular." },
  "{1} called it poor.": { one: "{1} dijo que era malo." },
  "{1} answered {2}.": { one: "{1} respondió {2}.", other: "{1} respondieron {2}." },
  '"{1}"': "«{1}»",

  "You can do this now.": "Usted puede hacer esto ahora.",
  "Afterwards, {1} of 100 people like you could not, or not that well.": "Después, {1} de cada 100 personas como usted no podían, o no tan bien.",
  "You have little or no trouble with this now.": "Usted tiene ahora poca o ninguna dificultad con esto.",
  "Afterwards, {1} of 100 people like you had more.": "Después, {1} de cada 100 personas como usted tenían más dificultad.",
  "Everyone: {1}.": "Todas las personas: {1}.",
  "Of everyone who had {1}, it was {2}.": "Entre todas las personas que recibieron {1}, fueron {2}.",
  "Much the same as for everyone: {1}.": "Casi igual que entre todas las personas: {1}.",

  "Whom to show": "A quién mostrar",
  "People like you": "Personas como usted",
  "{1}: {2}.": "{1}: {2}.", // not read yet
  "{1} who started out the same": "{1} que empezaron igual", // not read yet
  "{1}: {2} of 100": "{1}: {2} de cada 100", // not read yet
  "Like your {1}": "Como su {1}",
  "Everyone": "Todas",
  "What might help?": "¿Qué podría ayudar?",
  "1 card": "1 ficha",
  "{1} cards": "{1} fichas",
  "We know the result of one operation in four.": "Sabemos cómo salió una de cada cuatro operaciones.", // not read yet
  "How sure is this?": "¿Es fiable esta cifra?",
  "Check it yourself": "Compruébelo usted (en inglés)", // not read yet
  "Give or take a few: {1} to {2}.": "Más o menos: de {1} a {2}.",
  "Read this aloud": "Leer en voz alta",
  "Stop reading": "Dejar de leer",

  // While the hospitals' tables are added up, and when they can't be reached.
  "Adding up {1} hospitals": "Sumando los datos de {1} hospitales", // not read yet
  "Adding up {1} hospitals, region by region.": "Sumando los datos de {1} hospitales, región por región.", // not read yet
  "Adding up {1} hospitals, region by region: {2}, {3}.": "Sumando los datos de {1} hospitales, región por región: {2}, {3}.", // not read yet
  "{1} people like you so far": "{1} personas como usted hasta ahora",
  "{1} people so far": "{1} personas hasta ahora",
  "One hospital alone has about one person like you. Too few.": "Un solo hospital tiene más o menos a una persona como usted. Es muy poco.",
  "One hospital alone has about {1} people like you. Too few.": "Un solo hospital tiene a unas {1} personas como usted. Muy pocas.",
  "Most hospitals have nobody like you.": "La mayoría de los hospitales no tienen a nadie como usted.",
  "Together {1}.": "Todos juntos: {1}.",
  "hospitals can be counted": "hospitales pueden incluirse en el recuento", // not read yet
  "{1} hospitals can be counted.": "Se pueden incluir {1} hospitales en el recuento.", // not read yet
  "Ask them again": "Volver a preguntar",
  "{1} So there is nothing to count at the moment.": "{1} Así que por ahora no hay nada que contar.",
  "{1} has answered.": "{1} ha respondido.",
  "{1} is left out: it did not answer in time.": "{1} queda fuera: no respondió a tiempo.",
  "{1} is left out: it could not be reached.": "{1} queda fuera: no se pudo conectar.",
  "{1} is left out: the sum of its numbers makes no sense.": "{1} queda fuera: la suma de sus números no tiene sentido.",
  "{1} is left out, because its numbers don't fit those of all other regions.": "{1} queda fuera, porque sus números no encajan con los de todas las demás regiones.",
  "{1} is left out, because its figures don't fit: {2} there, {3} in all other regions together.": "{1} queda fuera, porque sus cifras no encajan: {2} allí, {3} en todas las demás regiones juntas.",
  "{1} is left out, because its figures for some people don't fit: {2} there, {3} in all other regions together.": "{1} queda fuera, porque sus cifras para algunas personas no encajan: {2} allí, {3} en todas las demás regiones juntas.",
  "{1} is left out: its numbers are not the ones it published.": "{1} queda fuera: sus números no son los que publicó.",
  "{1} is left out: the numbers of {2} are not the ones published there.": "{1} queda fuera: los números de {2} no son los publicados allí.",
  "All {1} regions answered.": "Las {1} regiones han respondido.",
  "One region answered.": "Una región ha respondido.",
  "The other {1} regions answered.": "Las otras {1} regiones han respondido.",
  "Only the other {1} regions are counted.": "Solo se cuentan las otras {1} regiones.",
  "With so few regions, nobody can see if one is wrong.": "Con tan pocas regiones, nadie puede ver si una está mal.",
  "Our numbers may be changing right now, so none of them is used. Ask again in a minute, or load the page again.": "Puede que nuestros números estén cambiando en este momento, así que no se usa ninguno. Vuelva a preguntar dentro de un minuto o cargue la página otra vez.",
  "None of the regions can be reached right now. Check your connection and try again.": "Ahora mismo no se puede conectar con ninguna región. Compruebe su conexión y vuelva a intentarlo.",
  "none": "ninguna",
  "one": "una",
  "two": "dos",
  "three": "tres",
  "four": "cuatro",
  "five": "cinco",
  "six": "seis",
  "seven": "siete",
  "eight": "ocho",
  "nine": "nueve",
  "North East": "Noreste",
  "the North East": "la región del Noreste",
  "North West": "Noroeste",
  "the North West": "la región del Noroeste",
  "Yorkshire and the Humber": "Yorkshire y Humber",
  "East Midlands": "Midlands del Este",
  "the East Midlands": "la región de las Midlands del Este",
  "West Midlands": "Midlands del Oeste",
  "the West Midlands": "la región de las Midlands del Oeste",
  "East of England": "Este de Inglaterra",
  "the East of England": "la región del Este de Inglaterra",
  "London": "Londres",
  "South East": "Sureste",
  "the South East": "la región del Sureste",
  "South West": "Suroeste",
  "the South West": "la región del Suroeste",

  // --- Who is counted -----------------------------------------------------------------------------

  "Counted from {1} {2}.": "La cifra sale de {1} {2}.",
  "Counted from {1} in England who had {2}.": "La cifra sale de {1} de Inglaterra que recibieron {2}.",
  "1 person": "1 persona",
  "{1} people": "{1} personas",
  "Not quite you? Tap to change it.": "¿No es exactamente usted? Toque para cambiarlo.", // not read yet
  "Not quite right? Tap to change it.": "¿No es del todo así? Toque para cambiarlo.", // not read yet
  "{1}, change this": "{1}, cambiar esto", // not read yet

  // These follow each other: "mujeres", "con una discapacidad", "que antes de la operación no podían ...".
  "people": "personas",
  "women": "mujeres",
  "men": "hombres",
  "{1} with {2}": "{1} {2}",
  "{1} {2}": "{1} {2}",
  "{1} with {2} but {3}": "{1} {2}, pero {3}",
  "{1} with {2} and {3}": "{1} {2} y {3}",
  "a disability": "con una discapacidad",
  "no disability": "sin discapacidad",
  "without a disability": "sin discapacidad",
  "no other health condition": "sin otras enfermedades",
  "one other health condition": "con otra enfermedad",
  "two or more other health conditions": "con otras dos enfermedades o más",
  "{1} who {2} before the operation": "{1} que antes de la operación {2}",
  "{1} and {2}": "{1}, y {2}",
  "felt anxious or low": "sentían ansiedad o desánimo",
  "did not feel anxious or low": "no sentían ansiedad ni desánimo",
  "had had the problem for six years or more": "tenían el problema desde hacía seis años o más",
  "had had the problem for up to five years": "tenían el problema desde hacía cinco años o menos",

  "could not kneel down and get up again": "no podían arrodillarse y volver a levantarse",
  "could kneel down and get up again only with great difficulty": "solo podían arrodillarse y volver a levantarse con mucha dificultad",
  "could kneel down and get up again with some difficulty": "podían arrodillarse y volver a levantarse con cierta dificultad",
  "could kneel down and get up again with a little difficulty": "podían arrodillarse y volver a levantarse con un poco de dificultad",
  "could easily kneel down and get up again": "podían arrodillarse y volver a levantarse con facilidad",
  "could not do the household shopping on their own": "no podían hacer sin ayuda la compra de la casa",
  "could do the household shopping on their own only with great difficulty": "solo podían hacer sin ayuda la compra de la casa con mucha dificultad",
  "could do the household shopping on their own with some difficulty": "podían hacer sin ayuda la compra de la casa con cierta dificultad",
  "could do the household shopping on their own with a little difficulty": "podían hacer sin ayuda la compra de la casa con un poco de dificultad",
  "could easily do the household shopping on their own": "podían hacer sin ayuda la compra de la casa con facilidad",
  "could not put on their own socks, stockings or tights": "no podían ponerse sin ayuda los calcetines, las medias o los pantis",
  "could put on their own socks, stockings or tights only with great difficulty": "solo podían ponerse sin ayuda los calcetines, las medias o los pantis con mucha dificultad",
  "could put on their own socks, stockings or tights with some difficulty": "podían ponerse sin ayuda los calcetines, las medias o los pantis con cierta dificultad",
  "could put on their own socks, stockings or tights with a little difficulty": "podían ponerse sin ayuda los calcetines, las medias o los pantis con un poco de dificultad",
  "could easily put on their own socks, stockings or tights": "podían ponerse sin ayuda los calcetines, las medias o los pantis con facilidad",
  "could not walk down a flight of stairs": "no podían bajar un tramo de escaleras",
  "could walk down a flight of stairs only with great difficulty": "solo podían bajar un tramo de escaleras con mucha dificultad",
  "could walk down a flight of stairs with some difficulty": "podían bajar un tramo de escaleras con cierta dificultad",
  "could walk down a flight of stairs with a little difficulty": "podían bajar un tramo de escaleras con un poco de dificultad",
  "could easily walk down a flight of stairs": "podían bajar un tramo de escaleras con facilidad",
  "could not climb a flight of stairs": "no podían subir un tramo de escaleras",
  "could climb a flight of stairs only with great difficulty": "solo podían subir un tramo de escaleras con mucha dificultad",
  "could climb a flight of stairs with some difficulty": "podían subir un tramo de escaleras con cierta dificultad",
  "could climb a flight of stairs with a little difficulty": "podían subir un tramo de escaleras con un poco de dificultad",
  "could easily climb a flight of stairs": "podían subir un tramo de escaleras con facilidad",
  "could not wash and dry themselves because of the knee": "no podían lavarse y secarse a causa de la rodilla",
  "could wash and dry themselves only with great difficulty because of the knee": "solo podían lavarse y secarse con mucha dificultad a causa de la rodilla",
  "had some trouble washing and drying themselves because of the knee": "tenían alguna dificultad para lavarse y secarse a causa de la rodilla",
  "had very little trouble from the knee when washing and drying themselves": "tenían muy poca dificultad para lavarse y secarse a causa de la rodilla",
  "had no trouble from the knee when washing and drying themselves": "no tenían ninguna dificultad para lavarse y secarse a causa de la rodilla",
  "could not wash and dry themselves because of the hip": "no podían lavarse y secarse a causa de la cadera",
  "could wash and dry themselves only with great difficulty because of the hip": "solo podían lavarse y secarse con mucha dificultad a causa de la cadera",
  "had some trouble washing and drying themselves because of the hip": "tenían alguna dificultad para lavarse y secarse a causa de la cadera",
  "had very little trouble from the hip when washing and drying themselves": "tenían muy poca dificultad para lavarse y secarse a causa de la cadera",
  "had no trouble from the hip when washing and drying themselves": "no tenían ninguna dificultad para lavarse y secarse a causa de la cadera",
  "could not get in and out of a car or use public transport because of the knee": "no podían subir y bajar de un coche ni usar el transporte público a causa de la rodilla",
  "could get in and out of a car or use public transport only with great difficulty because of the knee": "solo podían subir y bajar de un coche o usar el transporte público con mucha dificultad a causa de la rodilla",
  "had some trouble getting in and out of a car or using public transport because of the knee": "tenían alguna dificultad para subir y bajar de un coche o usar el transporte público a causa de la rodilla",
  "had very little trouble from the knee when getting in and out of a car or using public transport": "tenían muy poca dificultad para subir y bajar de un coche o usar el transporte público a causa de la rodilla",
  "had no trouble from the knee when getting in and out of a car or using public transport": "no tenían ninguna dificultad para subir y bajar de un coche o usar el transporte público a causa de la rodilla",
  "could not get in and out of a car or use public transport because of the hip": "no podían subir y bajar de un coche ni usar el transporte público a causa de la cadera",
  "could get in and out of a car or use public transport only with great difficulty because of the hip": "solo podían subir y bajar de un coche o usar el transporte público con mucha dificultad a causa de la cadera",
  "had some trouble getting in and out of a car or using public transport because of the hip": "tenían alguna dificultad para subir y bajar de un coche o usar el transporte público a causa de la cadera",
  "had very little trouble from the hip when getting in and out of a car or using public transport": "tenían muy poca dificultad para subir y bajar de un coche o usar el transporte público a causa de la cadera",
  "had no trouble from the hip when getting in and out of a car or using public transport": "no tenían ninguna dificultad para subir y bajar de un coche o usar el transporte público a causa de la cadera",
  "usually had severe pain in the knee": "solían tener un dolor fuerte en la rodilla",
  "usually had moderate pain in the knee": "solían tener un dolor moderado en la rodilla",
  "usually had mild pain in the knee": "solían tener un dolor leve en la rodilla",
  "usually had very mild pain in the knee": "solían tener un dolor muy leve en la rodilla",
  "usually had no pain in the knee": "no solían tener dolor en la rodilla",
  "usually had severe pain in the hip": "solían tener un dolor fuerte en la cadera",
  "usually had moderate pain in the hip": "solían tener un dolor moderado en la cadera",
  "usually had mild pain in the hip": "solían tener un dolor leve en la cadera",
  "usually had very mild pain in the hip": "solían tener un dolor muy leve en la cadera",
  "usually had no pain in the hip": "no solían tener dolor en la cadera",
  "had knee pain in bed every night": "tenían dolor de rodilla en la cama todas las noches",
  "had knee pain in bed most nights": "tenían dolor de rodilla en la cama la mayoría de las noches",
  "had knee pain in bed on some nights": "tenían dolor de rodilla en la cama algunas noches",
  "had knee pain in bed on one or two nights in four weeks": "tenían dolor de rodilla en la cama una o dos noches en cuatro semanas",
  "had no knee pain in bed": "no tenían dolor de rodilla en la cama",
  "had hip pain in bed every night": "tenían dolor de cadera en la cama todas las noches",
  "had hip pain in bed most nights": "tenían dolor de cadera en la cama la mayoría de las noches",
  "had hip pain in bed on some nights": "tenían dolor de cadera en la cama algunas noches",
  "had hip pain in bed on one or two nights in four weeks": "tenían dolor de cadera en la cama una o dos noches en cuatro semanas",
  "had no hip pain in bed": "no tenían dolor de cadera en la cama",
  "had sudden, sharp hip pain every day": "tenían dolores bruscos y fuertes en la cadera todos los días",
  "had sudden, sharp hip pain most days": "tenían dolores bruscos y fuertes en la cadera la mayoría de los días",
  "had sudden, sharp hip pain on some days": "tenían dolores bruscos y fuertes en la cadera algunos días",
  "had sudden, sharp hip pain on one or two days in four weeks": "tenían dolores bruscos y fuertes en la cadera uno o dos días en cuatro semanas",
  "had no sudden, sharp hip pain": "no tenían dolores bruscos y fuertes en la cadera",
  "could not walk without severe pain": "no podían caminar sin un dolor fuerte",
  "could walk only around the house": "solo podían caminar por casa",
  "could walk for 5 to 15 minutes": "podían caminar de 5 a 15 minutos",
  "could walk for 16 to 30 minutes": "podían caminar de 16 a 30 minutos",
  "could walk for more than 30 minutes": "podían caminar más de 30 minutos",
  "had unbearable pain in the knee when standing up from a chair": "tenían un dolor insoportable en la rodilla al levantarse de la silla",
  "had a lot of pain in the knee when standing up from a chair": "tenían mucho dolor en la rodilla al levantarse de la silla",
  "had moderate pain in the knee when standing up from a chair": "tenían un dolor moderado en la rodilla al levantarse de la silla",
  "had slight pain in the knee when standing up from a chair": "tenían un poco de dolor en la rodilla al levantarse de la silla",
  "had no pain in the knee when standing up from a chair": "no tenían dolor en la rodilla al levantarse de la silla",
  "had unbearable pain in the hip when standing up from a chair": "tenían un dolor insoportable en la cadera al levantarse de la silla",
  "had a lot of pain in the hip when standing up from a chair": "tenían mucho dolor en la cadera al levantarse de la silla",
  "had moderate pain in the hip when standing up from a chair": "tenían un dolor moderado en la cadera al levantarse de la silla",
  "had slight pain in the hip when standing up from a chair": "tenían un poco de dolor en la cadera al levantarse de la silla",
  "had no pain in the hip when standing up from a chair": "no tenían dolor en la cadera al levantarse de la silla",
  "limped all the time because of the knee": "cojeaban todo el tiempo por la rodilla",
  "limped most of the time because of the knee": "cojeaban la mayor parte del tiempo por la rodilla",
  "often limped because of the knee": "cojeaban a menudo por la rodilla",
  "limped only sometimes or just at first because of the knee": "cojeaban por la rodilla solo a veces, o solo al principio",
  "rarely or never limped because of the knee": "rara vez o nunca cojeaban por la rodilla",
  "could not do their usual work because of the pain": "no podían hacer su trabajo de siempre por el dolor",
  "were held back a great deal in their usual work by the pain": "tenían muy limitado su trabajo de siempre por el dolor",
  "were held back moderately in their usual work by the pain": "tenían moderadamente limitado su trabajo de siempre por el dolor",
  "were held back a little in their usual work by the pain": "tenían un poco limitado su trabajo de siempre por el dolor",
  "were not held back in their usual work by pain": "no tenían limitado su trabajo de siempre por el dolor",
  "felt all the time that the knee might give way": "sentían todo el tiempo que la rodilla les podía fallar",
  "felt most of the time that the knee might give way": "sentían la mayor parte del tiempo que la rodilla les podía fallar",
  "often felt that the knee might give way": "sentían a menudo que la rodilla les podía fallar",
  "felt sometimes or just at first that the knee might give way": "sentían a veces, o solo al principio, que la rodilla les podía fallar",
  "rarely or never felt that the knee might give way": "rara vez o nunca sentían que la rodilla les podía fallar",

  // Why somebody's own answers are not all in it.
  "Too few people started out like you to say something fair, so this is everyone. {1}": "Son muy pocas las personas que empezaron como usted para poder decir algo fiable, así que esta cifra es la de todas las personas. {1}",
  "Too few women said the same as you, so this figure counts women and men together.": "Muy pocas mujeres respondieron lo mismo que usted, así que esta cifra cuenta juntos a mujeres y hombres.",
  "Too few men said the same as you, so this figure counts women and men together.": "Muy pocos hombres respondieron lo mismo que usted, así que esta cifra cuenta juntos a mujeres y hombres.",
  "Too few people {1}, so we left that answer out.": "Muy pocas personas {1}, así que dejamos fuera esa respuesta.", // not read yet
  "Too few people {1}, so we left out that answer and what you said about {2}.": "Muy pocas personas {1}, así que dejamos fuera esa respuesta y lo que usted dijo sobre {2}.", // not read yet
  "The number is for women and men together.": "La cifra es de mujeres y hombres juntos.", // not read yet
  "said the same about today as you": "respondieron lo mismo que usted sobre la situación de hoy",
  "today": "la situación de hoy",
  "said the same about having a disability as you": "respondieron lo mismo que usted sobre tener una discapacidad",
  "having a disability": "tener una discapacidad",
  "said the same about feeling anxious or low as you": "respondieron lo mismo que usted sobre sentir ansiedad o desánimo",
  "feeling anxious or low": "sentir ansiedad o desánimo",
  "said the same about other health conditions as you": "respondieron lo mismo que usted sobre otras enfermedades",
  "other health conditions": "otras enfermedades",
  "said the same as you about how long it has been a problem": "respondieron lo mismo que usted sobre la duración del problema",
  "how long it has been a problem": "la duración del problema",

  // --- All the answers people gave, and how it was before the operation ----------------------------

  "How much pain?": "¿Cuánto dolor?",
  "How often?": "¿Con qué frecuencia?",
  "How long?": "¿Cuánto tiempo?",
  "How painful?": "¿Cuánto dolía?",
  "How much?": "¿Cuánto?",
  "How much better?": "¿Cuánto mejor?",
  "How good?": "¿Qué tal fue?",
  "How easily?": "¿Con qué facilidad?",
  "How many?": "¿Cuántas personas?",
  "Of 100 people": "De cada 100 personas",
  "That counts everyone who answered {1}.": "Se cuenta a todas las personas que respondieron {1}.",
  "For {1} of 100 it was the same as before the operation.": "Para {1} de cada 100 fue igual que antes de la operación.",
  "For {1} of 100 it was the same as before the operation, and {2}.": "Para {1} de cada 100 fue igual que antes de la operación, y {2}.",
  "For {1} it was the same.": "Para {1} fue igual.",
  "For {1} it was the same, and {2}.": "Para {1} fue igual, y {2}.",
  "{1} of 100 found it easier than before the operation.": "Para {1} de cada 100 era más fácil que antes de la operación.",
  "{1} found it harder": "para {1} era más difícil",
  "{1} of 100 had less pain than before the operation.": { one: "{1} de cada 100 tenía menos dolor que antes de la operación.", other: "{1} de cada 100 tenían menos dolor que antes de la operación." },
  "{1} had more pain": { one: "{1} tenía más dolor", other: "{1} tenían más dolor" },
  "{1} of 100 had pain in bed on fewer nights than before the operation.": {
    one: "{1} de cada 100 tenía dolor en la cama menos noches que antes de la operación.",
    other: "{1} de cada 100 tenían dolor en la cama menos noches que antes de la operación.",
  },
  "{1} had pain on more nights": { one: "{1} tenía dolor más noches", other: "{1} tenían dolor más noches" },
  "{1} of 100 had sudden pain on fewer days than before the operation.": {
    one: "{1} de cada 100 tenía dolores bruscos menos días que antes de la operación.",
    other: "{1} de cada 100 tenían dolores bruscos menos días que antes de la operación.",
  },
  "{1} had sudden pain on more days": { one: "{1} tenía dolores bruscos más días", other: "{1} tenían dolores bruscos más días" },
  "{1} of 100 could walk for longer than before the operation.": {
    one: "{1} de cada 100 podía caminar más tiempo que antes de la operación.",
    other: "{1} de cada 100 podían caminar más tiempo que antes de la operación.",
  },
  "{1} could not walk for as long": { one: "{1} no podía caminar tanto tiempo", other: "{1} no podían caminar tanto tiempo" },
  "{1} of 100 found it less painful than before the operation.": "Para {1} de cada 100 era menos doloroso que antes de la operación.",
  "{1} found it more painful": "para {1} era más doloroso",
  "{1} of 100 limped less often than before the operation.": {
    one: "{1} de cada 100 cojeaba menos a menudo que antes de la operación.",
    other: "{1} de cada 100 cojeaban menos a menudo que antes de la operación.",
  },
  "{1} limped more often": { one: "{1} cojeaba más a menudo", other: "{1} cojeaban más a menudo" },
  "{1} of 100 had less pain in the way than before the operation.": {
    one: "A {1} de cada 100 el dolor le dificultaba menos el trabajo que antes de la operación.",
    other: "A {1} de cada 100 el dolor les dificultaba menos el trabajo que antes de la operación.",
  },
  "{1} had more pain in the way": { one: "a {1} el dolor le dificultaba más el trabajo", other: "a {1} el dolor les dificultaba más el trabajo" },
  "{1} of 100 felt it less often than before the operation.": {
    one: "{1} de cada 100 lo sentía menos a menudo que antes de la operación.",
    other: "{1} de cada 100 lo sentían menos a menudo que antes de la operación.",
  },
  "{1} felt it more often": { one: "{1} lo sentía más a menudo", other: "{1} lo sentían más a menudo" },

  "And the pain?": "¿Y el dolor?",
  "Pain?": "¿Dolor?",
  "Of everyone, {1} had less than before.": "De todas las personas, {1} tenían menos que antes.", // not read yet
  "{1} people like you had less than before.": "{1} personas como usted tenían menos que antes.", // not read yet
  "had less pain than before the operation": "tenían menos dolor que antes de la operación",
  "Then these are people who started out like you.": "Entonces serán personas que empezaron como usted.",
  "Counted from {1} people who said before and after how bad the pain was.": "La cifra sale de {1} personas que dijeron antes y después cómo era el dolor.",
  "Everyone: {1}": "Todas las personas: {1}",
  "Back to {1}": "Atrás: {1}",

  // --- How sure the number is ---------------------------------------------------------------------

  "Counted in another year, the figure would most likely be between {1} and {2}.": "Si se contara en otro año, lo más probable es que la cifra quedara entre {1} y {2}.", // not read yet
  "We checked ranges like this against a later year, and they held for 96 of 100 people. They can't say anything about people who did not answer.": "Probamos márgenes así con un año posterior, y se cumplieron para 96 de cada 100 personas. No pueden decir nada sobre quienes no respondieron.", // not read yet
  "This has gone down a little each year. Of everyone it was {1} of 100, then {2}, then {3}. So here the range held for only {4} of 100 people.": "Esta cifra ha bajado un poco cada año. Entre todas las personas fueron {1} de cada 100, luego {2} y luego {3}. Por eso aquí el margen se cumplió solo para {4} de cada 100 personas.", // not read yet
  "In studies, a range like this is called a “confidence interval”.": "En los estudios, un margen así se llama «intervalo de confianza».", // not read yet
  "{1} explains words like that.": "{1} explica términos como ese.", // not read yet
  "What does “confidence interval” mean in medical research?": "¿Qué significa «intervalo de confianza» en la investigación médica?", // not read yet
  "Ask {1}": "Preguntar a {1}", // not read yet
  "It is what happened to other people, not a forecast for you.": "Es lo que les pasó a otras personas, no un pronóstico para usted.",
  "About one in four who had the operation are counted. The others did not answer both times, or could not be matched to their hospital record. Nobody knows how they did.": "Se cuenta más o menos a una de cada cuatro personas operadas. Las demás no respondieron las dos veces, o no se pudieron unir sus respuestas con su historial del hospital. Nadie sabe cómo les fue.", // not read yet
  "People who needed help with the form did worse than others who started out alike. If the missing people did worse by as much, the number for everyone would be {1} of 100, not {2}.": "A quienes necesitaron ayuda con el formulario les fue peor que a otras personas que partían de una situación parecida. Si a las personas que faltan les hubiera ido peor en la misma medida, la cifra de todos sería {1} de cada 100, y no {2}.", // not read yet
  "It is about six months after the operation. The records say nothing about later.": "Es el resultado unos seis meses después de la operación. Los registros no dicen nada de después.", // not read yet
  "More about the limits": "Más sobre los límites",
  "Many who reached one of your goals reached the others, too. These figures don't say how many.": "Muchas personas que alcanzaron uno de los objetivos de su lista alcanzaron también los demás. Estas cifras no dicen cuántas.", // not read yet
  "In a study of 2009/10, younger people, people from poorer areas and people who are not white answered less often.": "En un estudio de 2009/10, las personas más jóvenes, las de zonas más pobres y las que no son blancas respondieron con menos frecuencia.", // not read yet
  "Everybody here had the operation. So this can't say what happens if you wait.": "Aquí todo el mundo se operó. Así que esto no puede decir qué pasa si se espera.", // not read yet
  "We count operations, so someone with two new knees can be in here twice.": "Contamos operaciones, así que alguien con dos prótesis de rodilla puede aparecer dos veces.",
  "We count operations, so someone with two new hips can be in here twice.": "Contamos operaciones, así que alguien con dos prótesis de cadera puede aparecer dos veces.",
  "It was the first time that joint was replaced.": "Era la primera prótesis en esa articulación.",
  "The records don't say whether a knee was full or partial.": "Los registros no dicen si la prótesis de rodilla era total o parcial.",
  "They were asked about kneeling down and getting up again. Nobody asked on what ground or for how long, so it isn't a question about gardening.": "Se les preguntó si podían arrodillarse y volver a levantarse. Nadie preguntó en qué suelo ni cuánto tiempo, así que no es una pregunta sobre trabajar en el jardín.",
  "The same question for wider groups": "La misma pregunta para grupos más amplios",
  "{1}: everyone who answered": "{1}: todas las personas que respondieron",
  "Don't take our word for it. {1}.": "No hace falta que se fíe de nosotros. {1}.",

  // --- What went well, what went wrong ------------------------------------------------------------

  "What went well, what went wrong": "Qué salió bien, qué salió mal",
  "This is everyone who had {1}, not only people like you.": "Son todas las personas que recibieron {1}, no solo personas como usted.",
  "{1} of 100 said their knee was much better than before.": "{1} de cada 100 dijeron que su rodilla estaba mucho mejor que antes.",
  "{1} of 100 said their hip was much better than before.": "{1} de cada 100 dijeron que su cadera estaba mucho mejor que antes.",
  "{1} more said a little better. {2} said the same or worse.": "Otras {1} personas dijeron que un poco mejor. {2} dijeron que igual o peor.",
  "What went wrong for some": "Lo que les salió mal a algunas personas",
  "Of 100 people. One person can be in more than one line.": "De cada 100 personas. Una misma persona puede estar en más de una línea.",
  "People said this themselves, about six months after the operation. Those who died or did not answer are not in it.": "Lo contaron las propias personas, unos seis meses después de la operación. No incluye a quienes murieron o no respondieron.",
  "Ask your surgeon for your own risk.": "Pregunte a su cirujano cuál es su propio riesgo.",
  "Ask the surgeon for your {1}'s own risk.": "Pregunte al cirujano cuál es el riesgo de su {1}.",
  "Go back": "Volver",

  // --- The visitor's hospital ---------------------------------------------------------------------

  "Your hospital": "Su hospital",
  "See how it went at your hospital. Most have a page here.": "Vea cómo fue en su hospital. La mayoría tiene una página aquí.", // not read yet
  "Type its name or town": "Escriba el nombre del hospital o la ciudad",
  "Hospitals": "Hospitales",
  "Is it this one?": "¿Es este?",
  "Is it one of these?": "¿Es uno de estos?",
  "Did you mean one of these?": "¿Quería decir uno de estos?",
  "1 hospital fits.": "Hay 1 hospital que encaja.",
  "{1} hospitals fit.": "Hay {1} hospitales que encajan.",
  "{1} hospitals fit. Type a little more, or choose one of these.": "Hay {1} hospitales que encajan. Escriba un poco más o elija uno de estos.",
  "No hospital here has that name. Try the town, or part of the name.": "Aquí no hay ningún hospital con ese nombre. Pruebe con la ciudad o con parte del nombre.",
  "The list of hospitals can't be loaded right now. Check your connection and type again.": "Ahora mismo no se puede cargar la lista de hospitales. Compruebe su conexión y vuelva a escribir.",
  "You wrote {1}.": "Usted ha escrito {1}.",
  "She wrote {1}.": "Ella ha escrito {1}.", // not read yet
  "Not this one": "No es este",
  "Choose another hospital": "Elegir otro hospital",
  "Which hospital is yours?": "¿Cuál es su hospital?",
  "Never mind": "No importa",
  "Asking its desk.": "Preguntando a su página.",
  "Open this desk": "Abrir esta página (en inglés)",
  "the {1}": "{1}", // "the Royal Wolverhampton"
  "About six months after {1}, {2} of 100 people operated on at {3} {4}.": "Unos seis meses después de recibir {1}, {2} de cada 100 personas operadas en {3} {4}.",
  "{1} of 100 people operated on at {2}": "{1} de cada 100 personas operadas en {2}", // not read yet
  "Before the operation it was {1} of 100.": { one: "Antes de la operación era {1} de cada 100.", other: "Antes de la operación eran {1} de cada 100." },
  "About {1} people answered there.": "Allí respondieron unas {1} personas.",
  "Give or take {1}. This hospital blurs its figures a little, so that nobody can be picked out.": "Con un margen de {1} arriba o abajo. Este hospital difumina un poco sus cifras para que no se pueda reconocer a nadie.", // not read yet
  "About {1} people answered there, not only people like you.": "Allí respondieron unas {1} personas, no solo personas como usted.", // not read yet
  "of 100 there": "de cada 100 allí",
  "Under 1": "Menos de 1",
  "Over 99": "Más de 99",
  "under 1": "menos de 1",
  "over 99": "más de 99",
  "{1} to {2}": "de {1} a {2}",
  "would be usual for people who were much the same before the operation": "sería lo habitual entre personas que estaban más o menos igual antes de la operación", // not read yet
  "is usual across England": "es lo habitual en toda Inglaterra", // not read yet
  "{1} would be usual": "lo habitual sería {1}",
  "{1} is usual across England": "lo habitual en toda Inglaterra es {1}",
  "{1} is nothing unusual. Chance alone makes hospitals with this many answers differ by that much.": "{1} no tiene nada de raro. El azar por sí solo hace que los hospitales con este número de respuestas tengan diferencias así.", // not read yet
  "{1} is outside what chance usually does: {2}, and chance alone puts most hospitals with this many answers between {3} and {4}. More of the {5} hospitals lie outside than chance explains.": "{1} queda fuera de lo que suele hacer el azar: {2}, y solo por azar la mayoría de los hospitales con este número de respuestas quedan entre {3} y {4}. De los {5} hospitales, quedan fuera más de los que explica el azar.", // not read yet
  "These figures can't say why.": "Estas cifras no pueden decir por qué.", // not read yet
  "Chance alone hardly explains the difference: {1}, and chance puts most hospitals with this many answers between {2} and {3}.": "El azar por sí solo casi no explica la diferencia: {1}, y por azar la mayoría de los hospitales con este número de respuestas quedan entre {2} y {3}.",
  "These figures can't say what does.": "Estas cifras no pueden decir qué la explica.",
  "Many of this hospital's forms seem to have been collected in another way than at most hospitals. Where that is so, people report this less often. So the difference may come from the form.": "Muchos formularios de este hospital parecen haberse recogido de otra manera que en la mayoría de los hospitales. Donde eso ocurre, la gente declara esto con menos frecuencia. Así que la diferencia puede venir del formulario.",
  "We can't tell right now what would be usual there. Without that, this number says little.": "Ahora mismo no podemos decir qué sería lo habitual allí. Sin eso, esta cifra dice poco.",
  "For this hospital we can't say what would be usual. Many forms give the same answer to all twelve questions, and the same sets of answers come back again and again. We do not know why. This is about the records. It says nothing about care.": "De este hospital no podemos decir qué sería lo habitual. Muchos formularios dan la misma respuesta a las doce preguntas, y los mismos grupos de respuestas se repiten una y otra vez. No sabemos por qué. Esto se refiere a los datos. No dice nada sobre la atención.",
  "The hospital does not run this desk and has not checked it. It is built from records NHS England publishes.": "El hospital no gestiona esta página ni la ha revisado. Está hecha con datos que publica NHS England.",
  "The desk for {1} did not answer in time, so its figure is not shown.": "Nuestra página sobre {1} no respondió a tiempo, así que su cifra no se muestra.",
  "The desk for {1} could not be reached, so its figure is not shown.": "No se pudo conectar con nuestra página sobre {1}, así que su cifra no se muestra.",
  "The desk for {1} sent something else than it published, so its figure is not shown.": "Nuestra página sobre {1} envió algo distinto de lo que publicó, así que su cifra no se muestra.",
  "The answers to this question from {1} are not used, because something seems to have gone wrong when they were recorded.": "Las respuestas de {1} a esta pregunta no se usan, porque parece que algo falló al registrarlas.",
  "Fewer than {1} people operated on at {2} answered this. That is too few to say something fair. It is why we add up all the hospitals.": "Menos de {1} personas operadas en {2} respondieron a esto. Son muy pocas para decir algo fiable. Por eso sumamos todos los hospitales.", // not read yet

  // --- What the guide offers to ask our other websites ---------------------------------------------

  // Whoever reads this has to know exactly what goes out. {1} is "una prótesis de rodilla", for example.
  "It goes out in English:": "Se envía en inglés:",
  "a new hip or knee": "una prótesis de cadera o de rodilla",
  "new knee": "prótesis de rodilla",
  "new hip": "prótesis de cadera",
  "new hip or knee": "prótesis de cadera o de rodilla",
  "What should somebody who {1} and {2} know before {3}?": "¿Qué debe saber antes de {3} una persona que {1} y {2}?",
  "lives alone": "vive sola",
  "has stairs at home": "tiene escaleras en casa",
  "can't take some painkillers": "no puede tomar algunas medicinas para el dolor",
  "has a helper at home": "tiene quien le ayude en casa",
  "has to drive": "tiene que conducir",
  "has a job": "trabaja",
  "What should somebody who lives alone get ready before {1}?": "¿Qué debe tener preparado antes de {1} una persona que vive sola?",
  "What free help can a carer get before their own {1}?": "¿Qué ayuda gratuita puede recibir una persona que cuida a otra, antes de su propia {1}?",
  "How do people manage stairs in the first days after {1}?": "¿Cómo se las arregla la gente con las escaleras en los primeros días después de {1}?",
  "What should somebody who can't take some painkillers do before {1}?": "¿Qué debe hacer antes de {1} una persona que no puede tomar algunas medicinas para el dolor?",
  "What can a helper at home do after {1}?": "¿Qué puede hacer quien ayuda en casa después de {1}?",
  "When can people drive again after {1}?": "¿Cuándo se puede volver a conducir después de {1}?",
  "When can people go back to work after {1}?": "¿Cuándo se puede volver al trabajo después de {1}?",
  "Can people choose another hospital when the wait for {1} is long?": "¿Se puede elegir otro hospital cuando hay que esperar mucho para {1}?",
  "What should people get ready at home before {1}?": "¿Qué hay que tener preparado en casa antes de {1}?",
  "What helps people kneel after {1}?": "¿Qué ayuda a arrodillarse después de {1}?",
  "When can people try kneeling on {1}?": "¿Cuándo se puede probar a arrodillarse con {1}?",
  "What helps people with pain after {1}?": "¿Qué ayuda contra el dolor después de {1}?",
  "What should people know about pain relief after {1}?": "¿Qué hay que saber sobre cómo aliviar el dolor después de {1}?",
  "What helps people with sudden sharp pains after {1}?": "¿Qué ayuda contra los dolores bruscos y fuertes después de {1}?",
  "Which movements should people avoid after {1}?": "¿Qué movimientos hay que evitar después de {1}?", // not read yet
  "What helps people sleep at night after {1}?": "¿Qué ayuda a dormir por la noche después de {1}?",
  "How do people sleep best in the first weeks after {1}?": "¿Cómo se duerme mejor en las primeras semanas después de {1}?",
  "How do people wash and dress in the first weeks after {1}?": "¿Cómo se lava y se viste la gente en las primeras semanas después de {1}?",
  "What helps people wash and dress after {1}?": "¿Qué ayuda a lavarse y vestirse después de {1}?",
  "How do people get into a car after {1}?": "¿Cómo se sube a un coche después de {1}?",
  "What helps people get in and out of a car or onto a bus after {1}?": "¿Qué ayuda a subir y bajar de un coche, o a subir a un autobús, después de {1}?",
  "What helps people walk further after {1}?": "¿Qué ayuda a caminar más lejos después de {1}?",
  "How far should people walk in the first weeks after {1}?": "¿Cuánto hay que caminar en las primeras semanas después de {1}?",
  "What helps people stand up from a chair after {1}?": "¿Qué ayuda a levantarse de una silla después de {1}?",
  "How do people get up from a chair in the first weeks after {1}?": "¿Cómo se levanta la gente de una silla en las primeras semanas después de {1}?", // not read yet
  "What helps people walk without a limp after {1}?": "¿Qué ayuda a caminar sin cojear después de {1}?",
  "When can people walk without a stick after {1}?": "¿Cuándo se puede caminar sin bastón después de {1}?",
  "What helps people get back to their usual work after {1}?": "¿Qué ayuda a volver al trabajo de siempre después de {1}?",
  "When can people do housework again after {1}?": "¿Cuándo se pueden volver a hacer las tareas de casa después de {1}?",
  "What helps people keep their balance after {1}?": "¿Qué ayuda a mantener el equilibrio después de {1}?",
  "How do people walk safely in the first weeks after {1}?": "¿Cómo se camina con seguridad en las primeras semanas después de {1}?", // not read yet
  "When can people carry shopping again after {1}?": "¿Cuándo se puede volver a llevar la compra a casa después de {1}?",
  "What helps people do their own shopping after {1}?": "¿Qué ayuda a hacer la compra por cuenta propia después de {1}?",
  "What helps people with stairs after {1}?": "¿Qué ayuda con las escaleras después de {1}?",
  "How do people put on socks and shoes after {1}?": "¿Cómo se pone la gente los calcetines y los zapatos después de {1}?",
  "What helps people put on socks and tights after {1}?": "¿Qué ayuda a ponerse los calcetines o las medias después de {1}?",
  "How many years does {1} last?": "¿Cuántos años dura {1}?",
  "How long does it take to get over {1}?": "¿Cuánto se tarda en recuperarse de {1}?",
  "How do people get on without {1}?": "¿Cómo le va a la gente sin {1}?", // not read yet
  "What helps people be pleased with {1}?": "¿Qué ayuda a que la gente quede contenta con {1}?", // not read yet
  "What should people do when {1} is slow to get better?": "¿Qué hay que hacer cuando {1} tarda en mejorar?", // not read yet
  "What protects people from another operation on {1}?": "¿Qué ayuda a que no haya que volver a operar {1}?", // not read yet
  "What helps people stay out of hospital after {1}?": "¿Qué ayuda a no tener que volver al hospital después de {1}?", // not read yet
  "How do people look after the wound after {1}?": "¿Cómo se cuida la herida después de {1}?",
  "What helps with trouble passing water after {1}?": "¿Qué ayuda cuando cuesta orinar después de {1}?",
  "What should people know about bleeding after {1}?": "¿Qué hay que saber sobre el sangrado después de {1}?",
  "What helps with swelling after {1}?": "¿Qué ayuda contra la hinchazón después de {1}?", // not read yet
  "How long do people have bruising after {1}?": "¿Cuánto duran los moratones después de {1}?", // not read yet
  "How long does the skin stay numb after {1}?": "¿Cuánto tiempo sigue dormida la piel después de {1}?", // not read yet
  "Is clicking usual after {1}?": "¿Es normal oír chasquidos después de {1}?", // not read yet

  // --- What might help, and the first weeks at home ------------------------------------------------

  "The evidence desk is our own website about the research: what has been tested, and who took part.": "Nuestra página sobre la investigación médica puede decirle qué se ha probado y quién participó.", // not read yet
  "Ask the evidence desk": "Preguntar a nuestra página sobre la investigación médica", // not read yet
  "Ask the recovery desk": "Preguntar a nuestra página sobre la recuperación", // not read yet
  "Our other websites can't be reached right now.": "Ahora mismo no se puede conectar con nuestras otras páginas web.", // not read yet
  "This card is in English.": "Esta ficha está en inglés.", // not read yet
  "Translated by an AI. No person has checked it.": "Traducción de una IA. Ninguna persona la ha revisado.", // not read yet
  "Read it in English": "Leer en inglés", // not read yet
  "This is the original, in English.": "Este es el original, en inglés.", // not read yet
  "Read the translation": "Leer la traducción", // not read yet
  "Ask the guide, and it tells you what it says.": "Pregunte a la guía, y ella le dirá qué pone.",
  "Tried on:": "Se probó con:",
  "For:": "Para:", // not read yet
  "Advice from:": "Consejos de:", // not read yet
  "{1} more": "{1} más", // not read yet
  "Keep in mind:": "Tenga en cuenta:",
  "{1}, {2} people": "{1}, {2} personas",
  "Ask: {1}": "Pregunte: {1}",
  "Read more": "Leer más",
  "We have not looked for research on this. You can ask about it at your appointment.": "No hemos buscado estudios sobre esto. Puede preguntarlo en su cita.",
  "The evidence desk has found no good research on this yet. That is worth asking about too.": "Nuestra página sobre la investigación médica todavía no ha encontrado buenos estudios sobre esto. También vale la pena preguntarlo.",
  "The evidence desk can't be reached right now.": "Ahora mismo no se puede conectar con nuestra página sobre la investigación médica.",
  "The first weeks at home": "Las primeras semanas en casa",
  "The recovery desk is our own website. It knows what the NHS and some of its hospitals advise. Your hospital's own instructions come first.": "Nuestra página sobre la recuperación trata de las primeras semanas. Sabe qué aconsejan el NHS y algunos de sus hospitales. Las instrucciones de su hospital son lo primero.", // not read yet
  "before": "antes de la operación",
  "first days": "los primeros días",
  "weeks 1 to 2": "semanas 1 y 2",
  "weeks 2 to 6": "semanas 2 a 6",
  "weeks 6 to 12": "semanas 6 a 12",
  "later": "más adelante",
  "The recovery desk can't be reached right now.": "Ahora mismo no se puede conectar con nuestra página sobre la recuperación.",
  "1 card from {1}": "1 ficha de {1}",
  "{1} cards from {2}": "{1} fichas de {2}",
  // What can be sown once the knee may kneel again. The two sentences of the question go to the guide as they stand here.
  "And then": "Y después",
  "What could you sow then?": "¿Qué podría sembrar usted entonces?",
  "My operation is in {1}.": "Mi operación es en {1}.",
  "What could I sow once I may kneel again?": "¿Qué podría sembrar cuando pueda volver a arrodillarme?",
  "What could my {1} sow once kneeling is allowed again?": "¿Qué podría sembrar mi {1} cuando pueda volver a arrodillarse?",
  "Month of the operation": "Mes de la operación",
  "{1} has nothing on its list for {2}. The list is about what goes in around the last spring frost.": "{1} no tiene nada en su lista para {2}. La lista trata de lo que se siembra en torno a la última helada de primavera.", // not read yet
  "It belongs to another team in this challenge. We don't run it and haven't checked it.": "Es de otro equipo de este concurso. No la gestionamos ni la hemos revisado.", // not read yet
  "Asking Sow Clock.": "Preguntando a Sow Clock.", // not read yet
  "{1} didn't answer just now. Its page may open all the same.": "{1} no ha respondido ahora mismo. Aun así, quizá pueda abrir su página.", // not read yet
  "Ask once more": "Preguntar otra vez", // not read yet
  "Ask Sow Clock": "Preguntar a Sow Clock", // not read yet
  "{1} has a list of what can be sown when.": "{1} tiene una lista de lo que se puede sembrar en cada momento.", // not read yet
  "We only ask for its list, and send nothing about you.": "Solo pedimos su lista y no enviamos nada sobre usted.", // not read yet
  "To sow in {1}, before the last frost": "Para sembrar en {1}, antes de la última helada", // not read yet
  "To sow in {1}, after the last frost": "Para sembrar en {1}, después de la última helada", // not read yet
  "This is from the list of {1}, another team's website, with the days until the first harvest. The quickest comes first.": "Esto viene de la lista de {1}, la página web de otro equipo, con los días hasta la primera cosecha. Lo más rápido va primero.", // not read yet
  "{1} days": "{1} días", // not read yet
  "{1} to {2} days": "de {1} a {2} días", // not read yet
  "ready in {1}": "se cosecha en {1}", // not read yet
  "ready in {1} or {2}": "se cosecha en {1} o en {2}", // not read yet
  "ready between {1} and {2}": "se cosecha entre {1} y {2}", // not read yet
  "The months of the harvest are our own sum, for seeds sown in the middle of {1}.": "Los meses de la cosecha los hemos calculado nosotros, para semillas sembradas a mediados de {1}.", // not read yet
  "We don't run Sow Clock and haven't checked its list.": "No gestionamos Sow Clock ni hemos revisado su lista.", // not read yet
  "Courgettes are called “Zucchini” there.": "Allí los calabacines se llaman «Zucchini».", // not read yet
  "What came back": "Lo que llegó",
  "Two other websites have answered.": "Otras dos páginas web han respondido.", // not read yet
  "{1} other websites have answered.": "Otras {1} páginas web han respondido.", // not read yet
  "Card {1} of {2}": "Ficha {1} de {2}", // not read yet
  "Next card": "Siguiente ficha", // not read yet
  // What the recovery desk asks back. A tap sends the one sentence that stands there.
  "Will somebody be with you at home in the first days?": "¿Habrá alguien con usted en casa los primeros días?", // not read yet
  "Do you have stairs at home?": "¿Tiene escaleras en casa?", // not read yet
  "Do you have a job to go back to?": "¿Tiene un trabajo al que volver?", // not read yet
  "Do you drive a car yourself?": "¿Conduce usted un coche?", // not read yet
  "The recovery desk asks: {1}": "Nuestra página sobre la recuperación pregunta: {1}", // not read yet
  "If you say yes, we send only this: {1}": "Si dice que sí, enviamos solo esto: {1}", // not read yet
  "If you say no, we send only this: {1}": "Si dice que no, enviamos solo esto: {1}", // not read yet
  "If you say no, nothing is sent.": "Si dice que no, no se envía nada.", // not read yet
  "Somebody will be there at home in the first days.": "Los primeros días habrá alguien en casa.", // not read yet
  "Nobody will be there at home in the first days.": "Los primeros días no habrá nadie más en casa.", // not read yet
  "There are stairs at home.": "En casa hay escaleras.", // not read yet
  "There is a job to go back to.": "Hay un trabajo al que volver.", // not read yet
  "There is a car to drive again.": "Habrá que volver a conducir un coche.", // not read yet
  "Then take this card, too.": "Entonces llévese también esta ficha.", // not read yet
  "Then you don't need the card on stairs.": "Entonces no necesita la ficha sobre las escaleras.", // not read yet
  "Then you don't need the card on going back to work.": "Entonces no necesita la ficha sobre la vuelta al trabajo.", // not read yet
  "Then you don't need the card on driving.": "Entonces no necesita la ficha sobre volver a conducir.", // not read yet
  "The recovery desk wanted to know whether somebody will be at home in the first days.": "Nuestra página sobre la recuperación quería saber si habrá alguien en casa los primeros días.", // not read yet
  "The recovery desk wanted to know whether there are stairs at home.": "Nuestra página sobre la recuperación quería saber si en casa hay escaleras.", // not read yet
  "The recovery desk wanted to know whether there is a job to go back to.": "Nuestra página sobre la recuperación quería saber si hay un trabajo al que volver.", // not read yet
  "The recovery desk wanted to know whether there is a car to drive again.": "Nuestra página sobre la recuperación quería saber si habrá que volver a conducir un coche.", // not read yet
  "Your guide passed it on.": "Su guía le pasó la pregunta.", // not read yet
  "This page passed it on.": "Esta página le pasó la pregunta.", // not read yet
  "Your guide kept it back: you had written “{1}”.": "Su guía no envió la pregunta: usted había escrito «{1}».", // not read yet
  "This page kept it back: you had written “{1}”.": "Esta página no envió la pregunta: usted había escrito «{1}».", // not read yet
  "This page kept it back: one question is enough.": "Esta página no envió la pregunta: con una basta.", // not read yet
  "This page kept it back: there was no good place for it.": "Esta página no envió la pregunta: no había un buen sitio para ponerla.", // not read yet
  "This page kept it back: you had stopped.": "Esta página no envió la pregunta: usted ya había parado.", // not read yet
  "From the desk for your hospital": "De nuestra página sobre su hospital",
  "Our guide asked: {1}": "Nuestra guía preguntó: {1}", // not read yet
  "We sent these words and nothing else.": "Hemos enviado estas palabras y nada más.", // not read yet
  "The agent of another team": "El agente de otro equipo", // not read yet
  "The website of another team": "La página web de otro equipo", // not read yet
  "We sent only this:": "Solo hemos enviado esto:", // not read yet
  "Its agent answered in {1} seconds.": "Su agente ha respondido en {1} segundos.", // not read yet
  "It answered in {1} seconds.": "Ha respondido en {1} segundos.", // not read yet
  "CiteGuard, another team's website": "CiteGuard, la página web de otro equipo", // not read yet
  "We sent only its number.": "Solo hemos enviado su número.", // not read yet
  "We sent only their numbers.": "Solo hemos enviado sus números.", // not read yet
  "We sent only the numbers of the studies.": "Solo hemos enviado los números de los estudios.", // not read yet
  "Three other websites have answered.": "Otras tres páginas web han respondido.", // not read yet
  "{1} has answered.": "{1} ha respondido.", // not read yet
  "CiteGuard can't be reached right now.": "Ahora mismo no se puede conectar con CiteGuard.", // not read yet
  "That says nothing about the studies.": "Eso no dice nada sobre los estudios.", // not read yet
  "The study has not been withdrawn.": "El estudio no ha sido retirado.", // not read yet
  "Neither of the {1} studies has been withdrawn.": "Ninguno de los {1} estudios ha sido retirado.", // not read yet
  "None of the {1} studies has been withdrawn.": "Ninguno de los {1} estudios ha sido retirado.", // not read yet
  "{1} of the {2} studies was looked up, and it has not been withdrawn.": "Se ha comprobado {1} de los {2} estudios, y no ha sido retirado.", // not read yet
  "{1} of the {2} studies were looked up, and none of them has been withdrawn.": "Se han comprobado {1} de los {2} estudios, y ninguno ha sido retirado.", // not read yet
  "One study has been withdrawn. Its card says so.": "Un estudio ha sido retirado. Lo dice su ficha.", // not read yet
  "{1} studies have been withdrawn. Their cards say so.": "{1} estudios han sido retirados. Lo dicen sus fichas.", // not read yet

  // --- After the operation: the signs that can't wait. Every word counts here -----------------------

  "After the operation: when to call 999 or 111": "Después de la operación: cuándo llamar al 999 o al 111",
  "After a new knee: signs that need a call at once": "Después de una prótesis de rodilla: señales por las que hay que llamar enseguida",
  "After a new hip: signs that need a call at once": "Después de una prótesis de cadera: señales por las que hay que llamar enseguida",
  "Call {1} or go to A&E if": "Llame al {1} o vaya a urgencias (A&E) si",
  "it gets hard to breathe, or you are breathing very fast": "empieza a costarle respirar, o respira muy deprisa",
  "your leg hurts or swells and you feel short of breath": "le duele o se le hincha la pierna y nota que le falta el aire",
  "your hip or leg hurts or swells and you feel short of breath": "le duele o se le hincha la cadera o la pierna y nota que le falta el aire",
  "your chest or upper back hurts": "le duele el pecho o la parte alta de la espalda",
  "your heart is beating very fast, or you have passed out": "el corazón le late muy deprisa, o ha perdido el conocimiento",
  "you have a very high or very low temperature, or can't stop shivering": "tiene la temperatura muy alta o muy baja, o no puede parar de tiritar",
  "your new hip suddenly hurts very badly, with or without a fall": "de repente la cadera nueva le duele muchísimo, con caída o sin ella",
  "your leg suddenly looks shorter, or turned in or out": "de repente la pierna parece más corta, o girada hacia dentro o hacia fuera",
  "you can't move the hip, can't walk any more, or can't put weight on the leg, even without a fall": "no puede mover la cadera, ya no puede caminar, o no puede apoyar peso en la pierna, aunque no se haya caído",
  "you have very bad hip pain after a fall or an injury": "tiene un dolor muy fuerte en la cadera después de una caída o una lesión",
  "your hip or leg tingles or has lost feeling after a fall or an injury": "siente hormigueo o ha perdido sensibilidad en la cadera o la pierna después de una caída o una lesión",
  "your leg looks bent or twisted after a fall or an injury": "la pierna se ve doblada o torcida después de una caída o una lesión",
  "you are confused or not making sense, or your speech is slurred": "siente confusión, dice cosas sin sentido o le cuesta pronunciar las palabras",
  "your skin turns blue, pale or blotchy (on black or brown skin, look at the palms or soles)": "la piel se le pone azul, pálida o con manchas (si tiene la piel negra o morena, mire las palmas de las manos o las plantas de los pies)",
  "you have a rash that does not fade when you press it": "tiene un sarpullido que no desaparece al apretarlo",
  "you feel unwell and think that something is seriously wrong": "se encuentra mal y cree que le pasa algo grave",
  "It could be a blood clot in the lungs, a broken bone, or an infection that has spread. Older people can have such an infection without a fever. Don't drive yourself. Ask someone to take you, or ask 999 for an ambulance. Take your medicines with you.": "Podría ser un coágulo de sangre en los pulmones, un hueso roto o una infección que se ha extendido. Las personas mayores pueden tener una infección así sin fiebre. No conduzca usted. Pida a alguien que le lleve, o pida una ambulancia al 999. Lleve consigo sus medicinas.",
  "It could be a blood clot in the lungs or an infection that has spread. Older people can have such an infection without a fever. It could also be a broken bone, or a new hip that has slipped out of place. Don't drive yourself. Ask someone to take you, or ask 999 for an ambulance. If you can't stand on the leg, call 999. Take your medicines with you.": "Podría ser un coágulo de sangre en los pulmones o una infección que se ha extendido. Las personas mayores pueden tener una infección así sin fiebre. También podría ser un hueso roto, o que la cadera nueva se haya salido de su sitio. No conduzca usted. Pida a alguien que le lleve, o pida una ambulancia al 999. Si no puede apoyarse en la pierna, llame al 999. Lleve consigo sus medicinas.",
  "Call {1} if": "Llame al {1} si",
  "you have fallen and can't get up": "se ha caído y no puede levantarse",
  "you have fallen and may have hurt your head, neck, back or hip": "se ha caído y puede haberse hecho daño en la cabeza, el cuello, la espalda o la cadera",
  "Nobody should try to lift you. Keep warm until help comes.": "Nadie debe intentar levantarle. Procure mantener el calor hasta que llegue la ayuda.",
  "Ask for an urgent GP appointment or call {1} if": "Pida una cita urgente con su médico de cabecera (GP) o llame al {1} si",
  "your leg throbs or cramps": "siente latidos dolorosos o calambres en la pierna",
  "your hip or leg throbs or cramps": "siente latidos dolorosos o calambres en la cadera o la pierna",
  "one leg, often the calf, swells more than before, feels hot, or turns red, blue or darker (harder to see on black or brown skin)": "una pierna, a menudo la pantorrilla, se hincha más que antes, está caliente, o se pone roja, azul o más oscura (cuesta más verlo en la piel negra o morena)",
  "you have a high temperature, or feel hot, cold or shivery, but are not very ill": "tiene fiebre, o siente calor, frío o escalofríos, pero no se encuentra muy mal",
  "the wound leaks or has pus coming out": "de la herida sale líquido o pus",
  "redness, soreness, swelling or pain in the knee gets worse or does not get better": "el enrojecimiento, las molestias, la hinchazón o el dolor de la rodilla empeoran o no mejoran",
  "redness, soreness, swelling or pain in the hip or leg gets worse or does not get better": "el enrojecimiento, las molestias, la hinchazón o el dolor de la cadera o la pierna empeoran o no mejoran",
  "your hip is swollen and hot, or the skin around it changes colour": "la cadera está hinchada y caliente, o la piel de alrededor cambia de color",
  "you are coughing up blood": "tose sangre",
  "It could be an infection or a blood clot. You can also use 111 online.": "Podría ser una infección o un coágulo de sangre. También puede usar el 111 por internet.",
  "the knee locks, gives way or clicks painfully": "la rodilla se bloquea, falla o da chasquidos que duelen",
  "you can't move the knee, or can't put any weight on it": "no puede mover la rodilla, o no puede apoyar ningún peso en ella",
  "the knee is very painful, badly swollen or has changed shape": "la rodilla duele mucho, está muy hinchada o ha cambiado de forma",
  "you have had a fall and are hurt or feel unwell": "se ha caído y se ha hecho daño o se encuentra mal",
  "you have knocked your head without falling, and you take blood thinners": "se ha dado un golpe en la cabeza sin caerse, y toma anticoagulantes (medicinas para que la sangre no forme coágulos)",
  "you are not sure whether to call 999": "tiene dudas sobre si llamar al 999",
  "They can tell you where to get help.": "Allí pueden decirle dónde conseguir ayuda.",
  "They can tell you where to get help. Call 111 too if you are not sure whether to call 999.": "Allí pueden decirle dónde conseguir ayuda. Llame también al 111 si tiene dudas sobre si llamar al 999.",
  "Not sure?": "¿Tiene dudas?",
  "This list can't cover everything. If you are worried and not sure whether to call 999, call 111. Your hospital may have given you its own number too.": "Esta lista no puede incluirlo todo. Si algo le preocupa y tiene dudas sobre si llamar al 999, llame al 111. Puede que su hospital también le haya dado un número propio.",

  // --- A sign that needs help now -----------------------------------------------------------------

  "Call {1}": "Llamar al {1}",
  "Call {1} now": "Llame ahora al {1}",
  "Please talk to someone now": "Hable con alguien ahora, por favor",
  "NHS 111, mental health option": "NHS 111, opción de salud mental (mental health)",
  "If something bad could happen now": "Si puede pasar algo grave ahora mismo", // not read yet
  "Go on with this page": "Seguir con esta página",
  "It is not happening now. Go on": "No está pasando ahora. Seguir",

  // --- The sheet for the appointment --------------------------------------------------------------

  "The same page in English comes with it, for the surgeon.": "Con ella va la misma hoja en inglés, para el cirujano.",
  "The same in English, for the surgeon": "Lo mismo en inglés, para el cirujano",
  "For my appointment": "Para mi cita",
  "About a new knee": "Sobre una prótesis de rodilla",
  "About a new hip": "Sobre una prótesis de cadera",
  "About a new joint": "Sobre una prótesis",
  "What matters to me": "Lo que me importa",
  "What matters to me, and how it went for others after about six months": "Lo que me importa, y cómo les fue a otras personas unos seis meses después",
  "Of everyone, it was {1}.": "Entre todas las personas, fueron {1}.",
  "Nobody has counted this, so I am asking you.": "Nadie ha contado esto, así que se lo pregunto a usted.",
  "“{1}”": "«{1}»",
  "Everyone with a new knee": "Todas las personas con una prótesis de rodilla",
  "Everyone with a new hip": "Todas las personas con una prótesis de cadera",
  "What went wrong for some, of 100:": "Lo que les salió mal a algunas personas, de cada 100:",
  "What I want to ask": "Lo que quiero preguntar",
  "All of these": "Todo esto",
  "Also": "Además",
  "What can go wrong": "Lo que puede salir mal",
  "What is my own risk of these?": "¿Cuál es mi propio riesgo de que pase esto?",
  "The first weeks": "Las primeras semanas",
  "This hospital": "Este hospital",
  "These are other people's results, not a forecast for me.": "Son los resultados de otras personas, no un pronóstico para mí.",
  "In the drawings, black is the first number, striped the next, and empty the rest.": "En los dibujos, el negro es el primer número; las rayas, el siguiente; y lo vacío, el resto.", // not read yet
  "In the drawings, black is the first number, and empty the rest.": "En los dibujos, el negro es el primer número; y lo vacío, el resto.", // not read yet
  "Counted from answers NHS England publishes about first operations {1}. Only people who answered both times are in it.": "Contado a partir de las respuestas que publica NHS England sobre primeras operaciones, {1}. Solo incluye a quienes respondieron las dos veces.",
  "Questions and advice from: {1}.": "Preguntas y consejos de: {1}.",
  "Made with A Hundred Like You, {1}.": "Hecho con A Hundred Like You, {1}.",

  "Take this with you.": "Llévese esta hoja.",
  "It is only on this screen, and this page sends it nowhere. If others use this phone or computer, tap “Start again” when you are done.": "Solo está en esta pantalla, y esta página no la envía a ningún sitio. Si otras personas usan este teléfono u ordenador, toque «Empezar de nuevo» cuando termine.",
  "Print": "Imprimir",
  "Send or save it": "Enviar o guardar",
  "Copy the words": "Copiar el texto",
  "The words are copied. Paste them where you want them.": "El texto está copiado. Péguelo donde quiera.",
  "This browser does not let us copy the words. You can print the page.": "Este navegador no nos deja copiar el texto. Puede imprimir la hoja.",
  "Change something": "Cambiar algo",
  "Leave this out": "Quitar esto",
  "Left out.": "Quitada.", // not read yet
  "{1} more you could ask": { one: "{1} pregunta más que podría hacer", other: "{1} preguntas más que podría hacer" },
  "Put it on": "Ponerla en la hoja",
  "This may need a second page. Leave something out to get it back on one.": "Puede que haga falta una segunda página. Quite algo para que vuelva a caber en una.",
  "The numbers are here now.": "Ya están aquí las cifras.",
  "One moment. The hospitals are still being added up.": "Un momento. Todavía se están sumando los datos de los hospitales.", // not read yet
  "Some numbers are missing, because some of our websites can't be reached right now.": "Faltan algunas cifras, porque ahora mismo no se puede conectar con algunas de nuestras páginas web.", // not read yet
  "{1} may know more questions worth asking.": "{1} quizá sepa qué más preguntar.", // not read yet
  "It's one of our own websites. The questions it sends will be added here.": "Es una de nuestras páginas web. Las preguntas que envíe se añadirán a esta hoja.", // not read yet
  "Our two other websites may know more questions worth asking.": "Nuestras otras dos páginas web quizá sepan qué más preguntar.", // not read yet
  "The questions they send will be added here.": "Las preguntas que envíen se añadirán a esta hoja.", // not read yet

  // Whether the studies behind the questions have been withdrawn: another team's website can look that up.
  "Has the study behind your questions been withdrawn?": "¿Se ha retirado el estudio en el que se basan sus preguntas?", // not read yet
  "Has one of the {1} studies behind your questions been withdrawn?": "¿Se ha retirado alguno de los {1} estudios en los que se basan sus preguntas?", // not read yet
  "CiteGuard, another team's website, can look it up. We send it only the number of the study.": "CiteGuard, la página web de otro equipo, puede consultarlo. Allí solo se envía el número del estudio.", // not read yet
  "CiteGuard, another team's website, can look it up. We send it only the numbers of the studies.": "CiteGuard, la página web de otro equipo, puede consultarlo. Allí solo se envían los números de los estudios.", // not read yet
  "Ask CiteGuard": "Preguntar a CiteGuard", // not read yet
  "CiteGuard is looking.": "CiteGuard lo está consultando.", // not read yet
  "CiteGuard has looked up {1} of {2}.": "CiteGuard ha consultado {1} de {2}.", // not read yet
  "The study behind these questions has not been withdrawn.": "El estudio en el que se basan estas preguntas no ha sido retirado.", // not read yet
  "The study behind your questions has not been withdrawn.": "El estudio en el que se basan sus preguntas no ha sido retirado.", // not read yet
  "Neither of the {1} studies behind these questions has been withdrawn.": "Ninguno de los {1} estudios en los que se basan estas preguntas ha sido retirado.", // not read yet
  "Neither of the {1} studies behind your questions has been withdrawn.": "Ninguno de los {1} estudios en los que se basan sus preguntas ha sido retirado.", // not read yet
  "None of the {1} studies behind these questions has been withdrawn.": "Ninguno de los {1} estudios en los que se basan estas preguntas ha sido retirado.", // not read yet
  "None of the {1} studies behind your questions has been withdrawn.": "Ninguno de los {1} estudios en los que se basan sus preguntas ha sido retirado.", // not read yet
  "{1} of the {2} studies behind these questions was looked up, and it has not been withdrawn.": "Se ha comprobado {1} de los {2} estudios en los que se basan estas preguntas, y no ha sido retirado.", // not read yet
  "{1} of the {2} studies behind your questions was looked up, and it has not been withdrawn.": "Se ha comprobado {1} de los {2} estudios en los que se basan sus preguntas, y no ha sido retirado.", // not read yet
  "{1} of the {2} studies behind these questions were looked up, and none of them has been withdrawn.": "Se han comprobado {1} de los {2} estudios en los que se basan estas preguntas, y ninguno ha sido retirado.", // not read yet
  "{1} of the {2} studies behind your questions were looked up, and none of them has been withdrawn.": "Se han comprobado {1} de los {2} estudios en los que se basan sus preguntas, y ninguno ha sido retirado.", // not read yet
  "CiteGuard, another team's website, looked on {1}.": "CiteGuard, la página web de otro equipo, lo consultó el {1}.", // not read yet
  "The page says so, too.": "La hoja también lo dice.", // not read yet
  "{1}: one of the {2} works that it cites has been withdrawn.": "{1}: uno de los {2} trabajos que cita ha sido retirado.", // not read yet
  "{1}: {2} of the {3} works that it cites have been withdrawn.": "{1}: {2} de los {3} trabajos que cita han sido retirados.", // not read yet
  "That alone does not make a study wrong.": "Eso por sí solo no significa que un estudio esté mal.", // not read yet
  "It could only look in one of two registers of research.": "Solo pudo consultar uno de los dos registros de investigación.", // not read yet
  "For {1} of them it could only look in one of two registers of research.": "Para {1} de ellos solo pudo consultar uno de los dos registros de investigación.", // not read yet
  "It gave no answer about the other one. That says nothing about it.": "Sobre el otro no respondió. Eso no dice nada sobre él.", // not read yet
  "It gave no answer about the other {1}. That says nothing about them.": "Sobre los otros {1} no respondió. Eso no dice nada sobre ellos.", // not read yet
  "Ask about the other one": "Preguntar por el otro", // not read yet
  "Ask about the other {1}": "Preguntar por los otros {1}", // not read yet
  "CiteGuard can't be reached right now. That says nothing about the studies.": "Ahora mismo no se puede conectar con CiteGuard. Eso no dice nada sobre los estudios.", // not read yet
  "This study has been withdrawn. Don't rely on it.": "Este estudio ha sido retirado. No se fíe de él.", // not read yet
  "These studies have been withdrawn. Don't rely on them.": "Estos estudios han sido retirados. No se fíe de ellos.", // not read yet
  "Its question is not on the page any more.": "Su pregunta ya no está en la hoja.", // not read yet
  "Their questions are not on the page any more.": "Sus preguntas ya no están en la hoja.", // not read yet
  "This study has been withdrawn: {1}. Don't rely on it. Its question is not on this page.": "Este estudio ha sido retirado: {1}. No se fíe de él. Su pregunta no está en esta hoja.", // not read yet
  // The same on a single card.
  "Has this study been withdrawn?": "¿Se ha retirado este estudio?", // not read yet
  "Has one of the {1} studies behind this card been withdrawn?": "¿Se ha retirado alguno de los {1} estudios en los que se basa esta ficha?", // not read yet
  "Ask CiteGuard, another team's website": "Preguntar a CiteGuard, la página web de otro equipo", // not read yet
  "This study has not been withdrawn.": "Este estudio no ha sido retirado.", // not read yet
  "Neither of the {1} studies behind this card has been withdrawn.": "Ninguno de los {1} estudios en los que se basa esta ficha ha sido retirado.", // not read yet
  "None of the {1} studies behind this card has been withdrawn.": "Ninguno de los {1} estudios en los que se basa esta ficha ha sido retirado.", // not read yet
  "{1} of the {2} studies behind this card was looked up, and it has not been withdrawn.": "Se ha comprobado {1} de los {2} estudios en los que se basa esta ficha, y no ha sido retirado.", // not read yet
  "{1} of the {2} studies behind this card were looked up, and none of them has been withdrawn.": "Se han comprobado {1} de los {2} estudios en los que se basa esta ficha, y ninguno ha sido retirado.", // not read yet
  "A study behind this card has been withdrawn. Don't rely on the card.": "Un estudio en el que se basa esta ficha ha sido retirado. No se fíe de la ficha.", // not read yet

  // --- The guide's bar at the foot of the page ----------------------------------------------------

  "The guide": "La guía",
  "You": "Usted",
  "You: {1}": "Usted: {1}", // not read yet
  "This page": "Esta página",
  "Ask the guide, for example “When can I drive again?”": "Pregunte a la guía, por ejemplo: «¿Cuándo podré volver a conducir?»", // not read yet
  "Ask the guide": "Pregunte a la guía",
  "Send": "Enviar",
  "Please stop": "Pare, por favor",
  "Try again": "Volver a intentarlo",
  "Everything said so far": "Lo dicho hasta ahora",
  "Nothing has been said yet.": "Todavía no se ha dicho nada.",
  "more": "más",
  "Hide": "Ocultar",
  "Close": "Cerrar",
  "One moment.": "Un momento.",
  "One moment. The guide is still loading": "Un momento. La guía todavía se está cargando",
  "The guide is reading what you wrote": "La guía está leyendo lo que usted ha escrito",
  "The guide is reading what you wrote: “{1}”": "La guía está leyendo lo que usted ha escrito: «{1}»",
  "The goal finder is looking for what you want to do again": "El buscador de objetivos busca lo que usted quiere volver a hacer",
  "The sheet writer is writing your questions": "El redactor de la hoja está escribiendo sus preguntas",
  "Adding up how it went for others": "Sumando los resultados de otras personas", // not read yet
  "Counting it again for other people": "Contándolo otra vez para otras personas", // not read yet
  "The evidence desk is looking through its research": "Nuestra página sobre la investigación médica busca en sus estudios",
  "The recovery desk is looking through its advice": "Nuestra página sobre la recuperación busca en sus consejos",
  "Your hospital's desk is looking up its figure": "Nuestra página sobre su hospital busca la cifra",
  "{1} is writing its answer": "{1} está escribiendo su respuesta",
  "Asking {1}: {2}": "Preguntando a {1}: {2}",
  "Asking {1}": "Preguntando a {1}",
  "This one takes a while. You can go on by tapping in the meantime.": "Esto tarda un poco. Mientras tanto puede seguir tocando en la página.",
  "You said no, so nothing was sent": "Usted ha dicho que no, así que no se ha enviado nada",
  "{1} says:": "{1} dice:",
  "See the card": "Ver la ficha",
  "Show me": "Enséñemelo", // not read yet
  "See the {1} cards": "Ver las {1} fichas",
  "See what came back": "Ver lo que llegó", // not read yet
  "{1}, at {2}": "{1}, en {2}",

  // What it crosses out, and why: "Tachado: un número sin fuente y un plazo sin fuente."
  "Crossed out: {1}.": "Tachado: {1}.",
  "a percentage without a source": "un porcentaje sin fuente",
  "a share without a source": "una proporción sin fuente",
  "a number of people without a source": "un número de personas sin fuente",
  "odds without a source": "una probabilidad sin fuente",
  "a number without a source": "un número sin fuente",
  "a time without a source": "un plazo sin fuente",
  "a web address nobody checked": "una dirección de internet que nadie ha comprobado",
  "a phone number nobody checked": "un número de teléfono que nadie ha comprobado",
  "a story nobody told this page": "una historia que nadie ha contado a esta página",
  "a study or an expert without a source": "un estudio o una persona experta sin fuente",
  "the word of a hospital or a doctor without a source": "palabras atribuidas a un hospital o a un médico, sin fuente",
  "a claim about risk without a source": "una afirmación sobre riesgos sin fuente",
  "advice on a medicine, a wound or the first days without a source": "un consejo sin fuente sobre un medicamento, una herida o los primeros días", // not read yet
  "something about your data that no AI can know": "algo sobre sus datos que ninguna IA puede saber", // not read yet
  "something about this page that isn't true": "algo sobre esta página que no es verdad", // not read yet
  "a sign called harmless without a source": "un síntoma que se da por inofensivo sin fuente",
  "a chance without a source": "una posibilidad sin fuente",
  "praise or blame without a source": "un elogio o una crítica sin fuente",
  "a comparison without a source": "una comparación sin fuente",
  "The guide named a source this page doesn't have, so it was left out.": "La guía citó una fuente que esta página no tiene, así que se ha quitado.",

  // --- Before something goes to another website ---------------------------------------------------

  "Shall I ask {1}?": "¿Pregunto a {1}?",
  "It's one of our own websites.": "Es una de nuestras páginas web.", // not read yet
  "the first weeks at home": "las primeras semanas en casa", // not read yet
  "what research has found": "lo que dicen los estudios", // not read yet
  "To say yes or no, use the link “{1}” at the top of the page.": "Para decir sí o no, use el enlace «{1}», al principio de la página.", // not read yet
  "Hear the words and say yes or no.": "Oír las palabras y decir sí o no.", // not read yet
  "What exactly?": "¿Qué exactamente?",
  "Ask": "Preguntar",
  "Ask both": "Preguntar a las dos",
  "Read on": "Seguir leyendo", // not read yet
  "{1}:": "{1}:",
  "two other websites": "otras dos páginas web",
  "The answer may be in English.": "La respuesta puede estar en inglés.", // not read yet
  "our own website about what research has found": "una página web nuestra sobre lo que dicen los estudios",
  "our own website about the first weeks at home": "una página web nuestra sobre las primeras semanas en casa",
  "our own website, not run by the hospital": "una página web nuestra, no del hospital",
  "somebody else's website. We don't run it and haven't checked it.": "una página web que no es nuestra. No la gestionamos ni la hemos revisado.",
  "May the guide send this?": "¿Puede la guía enviar esto?",
  "on this page": "en esta página",
  "We send these words and nothing else.": "Enviamos estas palabras y nada más.", // not read yet
  "Send it": "Enviar",
  "Don't send": "No enviar",
  "our two other websites": "dos webs nuestras", // not read yet
  "We send only these words.": "Solo enviamos estas palabras.", // not read yet
  "Then CiteGuard, by another team, checks the studies by number.": "Luego CiteGuard, de otro equipo, comprueba los estudios por su número.", // not read yet
  "Ask our two other websites": "Consultar dos webs nuestras", // not read yet
  "Ask our other website": "Consultar otra web nuestra", // not read yet
  "Ask two other websites": "Consultar otras dos webs", // not read yet
  "Ask another team's website": "Consultar la web de otro equipo", // not read yet
  "Tips for {1}": "Consejos: {1}", // not read yet
  "Tips for living alone": "Consejos: vivir a solas", // not read yet
  "Help for carers": "Ayuda para cuidadores", // not read yet
  "Tips for stairs": "Consejos: escaleras", // not read yet
  "Advice on painkillers": "Consejos: analgésicos", // not read yet
  "Tips for a helper at home": "Consejos para quien ayuda", // not read yet
  "When people drive again": "Cuándo se vuelve a conducir", // not read yet
  "When people work again": "Cuándo se vuelve a trabajar", // not read yet
  "Choosing another hospital": "Elegir otro hospital", // not read yet
  "Getting ready at home": "Preparar la casa", // not read yet
  "Care for the wound": "Cuidar la herida", // not read yet
  "Help with swelling": "Qué ayuda con la hinchazón", // not read yet
  "How long bruises last": "Cuánto duran los moratones", // not read yet
  "How long skin stays numb": "Cuánto dura la piel dormida", // not read yet
  "Is clicking usual?": "¿Son normales los chasquidos?", // not read yet
  "How long a new joint lasts": "Cuánto dura una prótesis", // not read yet
  "May the guide do this?": "¿Puede la guía hacer esto?",
  "Do it": "Sí, hacerlo",
  "Don't do it": "No hacerlo",

  // --- Who did what --------------------------------------------------------------------------------

  "Who did what": "Quién hizo qué", // not read yet
  "You write, tap and allow. An AI reads and answers. This page checks, counts and crosses out.": "Usted escribe, pulsa y da permiso. Una IA lee y responde. Esta página comprueba, cuenta y tacha.", // not read yet
  "the desk for your hospital": "la página de su hospital", // not read yet
  "the goal finder": "el buscador de objetivos", // not read yet
  "the sheet writer": "el redactor de la hoja", // not read yet
  "a website of another team": "la página web de otro equipo", // not read yet
  "Tapped {1}.": "Tocó {1}.", // not read yet
  "Answered 1 question with a tap.": "Respondió 1 pregunta con un toque.", // not read yet
  "Answered {1} questions with a tap.": "Respondió {1} preguntas con un toque.", // not read yet
  "Skipped 1 question.": "Se saltó 1 pregunta.", // not read yet
  "Skipped {1} questions.": "Se saltó {1} preguntas.", // not read yet
  "Changed an answer.": "Cambió una respuesta.", // not read yet
  "No AI has read the answers. They stayed on this page.": "Ninguna IA ha leído las respuestas. Se quedaron en esta página.", // not read yet
  "Let this page ask one website.": "Permitió que esta página preguntara a un sitio web.", // not read yet
  "Let this page ask both websites.": "Permitió que esta página preguntara a los dos sitios web.", // not read yet
  "Let this page ask {1} websites.": "Permitió que esta página preguntara a {1} sitios web.", // not read yet
  "Answered “{1}” Only the answer went out.": "Respondió a «{1}». Solo salió la respuesta.", // not read yet
  "Said no. Nothing was sent.": "Dijo que no. No se envió nada.", // not read yet
  "It answered in its own words.": "Respondió con sus propias palabras.", // not read yet
  "It sent its figure.": "Envió su cifra.", // not read yet
  "It sent cards.": "Envió tarjetas.", // not read yet
  "It asked back: “{1}”": "Preguntó a su vez: «{1}»", // not read yet
  "Heard {1}.": "Entendió {1}.", // not read yet
  "Heard a sign that may need help now.": "Detectó una señal de que quizá haga falta ayuda ahora.", // not read yet
  "Heard no wish in it.": "No encontró ningún deseo.", // not read yet
  "Listener": "Oyente", // not read yet
  "Checked whether this was a call for help.": "Comprobó si era una petición de ayuda.", // not read yet
  "It was.": "Lo era.", // not read yet
  "It was not.": "No lo era.", // not read yet
  "Was asked, and gave an answer.": "Se le preguntó y respondió.", // not read yet
  "Put that into your language.": "Lo puso en su idioma.", // not read yet
  "Kept that question back, because you had written “{1}”.": "No envió esa pregunta, porque usted había escrito «{1}».", // not read yet
  "Wrote questions for your appointment.": "Escribió preguntas para su cita.", // not read yet
  "Chose to ask {1}.": "Decidió preguntar a {1}.", // not read yet
  "Chose what this page does next.": "Decidió qué haría esta página después.", // not read yet
  "Brought {1} of its {2} cards.": "Trajo {1} de sus {2} tarjetas.", // not read yet
  "Found no card on this.": "No encontró ninguna tarjeta sobre esto.", // not read yet
  "Answered in its own words.": "Respondió con sus propias palabras.", // not read yet
  "Crossed out: you never wrote that.": "Tachado: usted nunca escribió eso.", // not read yet
  "Went by the words it knows.": "Se guio por las palabras que conoce.", // not read yet
  "Found the rest in your own words.": "Encontró el resto en lo que usted escribió.", // not read yet
  "Found that in your own words.": "Lo encontró en lo que usted escribió.", // not read yet
  "It fits one of the questions that patients were asked.": "Encaja con una de las preguntas que se hicieron a los pacientes.", // not read yet
  "It fits {1} of the questions that patients were asked.": "Encaja con {1} de las preguntas que se hicieron a los pacientes.", // not read yet
  "Nobody was asked about {1}.": "A nadie se le preguntó por {1}.", // not read yet
  "Added up {1} hospitals and found {2} people like you.": "Sumó los datos de {1} hospitales y encontró a {2} personas como usted.", // not read yet
  "Added up {1} hospitals, with the answers of {2} people.": "Sumó los datos de {1} hospitales, con las respuestas de {2} personas.", // not read yet
  "Saw {1} and offered to ask {2}.": "Vio {1} y se ofreció a preguntar a {2}.", // not read yet
  "Offered to ask {1}.": "Se ofreció a preguntar a {1}.", // not read yet
  "Asked {1}, without an AI.": "Preguntó a {1}, sin IA.", // not read yet
  "It sent {1} of its {2} cards.": "Envió {1} de sus {2} tarjetas.", // not read yet
  "It has no card on this.": "No tiene ninguna tarjeta sobre esto.", // not read yet
  "Put in the number itself. The AI only said where it goes.": "Puso el número directamente. La IA solo indicó dónde va.", // not read yet
  "Put in {1} numbers itself. The AI only said where they go.": "Puso {1} números directamente. La IA solo indicó dónde van.", // not read yet
  "Did not let that stand, and used words of its own.": "No lo dejó así y usó sus propias palabras.", // not read yet
  "Answered by itself, without an AI.": "Respondió por sí sola, sin IA.", // not read yet
  "an AI": "una IA", // not read yet
  "an AI on another website": "una IA en otra página web", // not read yet
  "an AI on somebody else's website": "una IA en la página web de otras personas", // not read yet
  "{1} seconds": "{1} segundos", // not read yet
  "Word for word": "Palabra por palabra", // not read yet
  "What the AI wrote": "Lo que escribió la IA", // not read yet
  "What the page made of it": "Lo que hizo con ello la página", // not read yet
  "which nobody was asked about": "por lo que no se preguntó a nadie", // not read yet
  "which you never wrote": "que usted nunca escribió", // not read yet
  "To {1}:": "A {1}:", // not read yet
  "In square brackets the AI names a figure that it doesn't have. This page put the figure in.": "Entre corchetes, la IA nombra una cifra que no tiene. Esta página puso la cifra.", // not read yet
  "This page asked at its address for other websites:": "Esta página preguntó en su dirección para otras páginas web:", // not read yet
  "This page fetched the file that describes its agents:": "Esta página descargó el archivo que describe sus agentes:", // not read yet
  "your answers to the short questions": "sus respuestas a las preguntas cortas", // not read yet
  "No AI took part.": "No participó ninguna IA.", // not read yet
  "the rest of what you wrote": "el resto de lo que escribió", // not read yet
  "Not sent to it: {1}.": "No se le envió: {1}.", // not read yet
  "Where the figures come from": "De dónde salen las cifras", // not read yet
  "{1}, all hospitals in one file:": "{1}, todos los hospitales en un archivo:", // not read yet
  "Adding them up needs no AI. Each hospital's website has an agent, too, for questions in words.": "Para sumarlos no hace falta IA. La página de cada hospital también tiene un agente, que responde a preguntas escritas.", // not read yet
  "No AI took part. The page went by the words it knows.": "No participó ninguna IA. La página se guio por las palabras que conoce.", // not read yet
  "And {1} more steps": "Y {1} pasos más", // not read yet
  "And 1 more question": "Y 1 pregunta más", // not read yet
  "And {1} more questions": "Y {1} preguntas más", // not read yet

  // --- Who was asked ------------------------------------------------------------------------------

  "Who was asked": "A quién se preguntó",
  "1 website": "1 web",
  "1 silent website": "1 web sin respuesta", // not read yet
  "{1} of {2} sites": "{1} de {2} webs", // not read yet
  "{1} websites": "{1} webs",
  "{1} websites, one for each hospital": { one: "{1} página web, una por cada hospital", other: "{1} páginas web, una por cada hospital" }, // not read yet
  "{1} hospitals, {2}": { one: "{1} hospital, {2}", other: "{1} hospitales, {2}" }, // not read yet
  "added up": "sumados", // not read yet
  "left out": "fuera de la suma",
  "For each question, your browser fetched one file, one for each region that answered.": "Para cada pregunta, su navegador ha cargado un archivo, uno por cada región que ha respondido.",
  "For each question, your browser fetched {1} files, one for each region that answered.": {
    two: "Para cada pregunta, su navegador ha cargado dos archivos, uno por cada región que ha respondido.",
    other: "Para cada pregunta, su navegador ha cargado {1} archivos, uno por cada región que ha respondido.",
  },
  "For each question, your browser fetched one file, one for each region.": "Para cada pregunta, su navegador ha cargado un archivo, uno por cada región.",
  "For each question, your browser fetched {1} files, one for each region.": "Para cada pregunta, su navegador ha cargado {1} archivos, uno por cada región.",
  "Each holds the hidden tables of all its hospitals, and your browser added them up.": "Cada uno contiene las tablas ocultas de todos los hospitales de una región, y su navegador las ha sumado.", // not read yet
  "You can add up all {1} yourself on {2}.": "Puede sumar las {1} por su cuenta aquí: {2}.",
  "We built all {1} websites ourselves, from public records. No hospital runs one yet. {2}.": "Las {1} páginas las hicimos nosotros, con datos públicos. Ningún hospital lleva todavía la suya. {2}.", // not read yet
  "Any hospital can try it": "Cualquier hospital puede probarlo", // not read yet
  "{1} other website": "{1} página web más",
  "{1} other websites": "{1} páginas web más",
  "The guide asks you before it sends anything to one.": "La guía le pregunta antes de enviar algo a una de ellas.",
  "somebody else's website": "una página web que no es nuestra",
  "The desk for answers from people operated on at {1}": "Nuestra página con las respuestas de las personas operadas en {1}",
  "It answered:": "Respondió:",
  "No AI took part. This page sent the words, and the website found the answer by itself.": "No ha intervenido ninguna IA. Esta página envió las palabras, y la otra encontró la respuesta por sí sola.",
  "The AI gave no answer we could use. So this page sent the words without it, and the website found the answer by itself.": "La IA no dio ninguna respuesta que pudiéramos usar. Por eso esta página envió las palabras sin ella, y la otra encontró la respuesta por sí sola.",
  "Its exact words": "Sus palabras exactas",
  "Where you see dots, we left something out.": "Donde hay puntos suspensivos, hemos quitado algo.",
  "{1} call to an AI": "{1} consulta a una IA",
  "{1} calls to an AI": "{1} consultas a una IA",
  "The AI reads what you type.": "La IA lee lo que usted escribe.",
  "All that went out and came back is {1} tokens, the units AI companies charge by.": "Todo lo que salió y volvió son {1} tokens, la unidad con la que cobran las empresas de IA.", // not read yet
  "All that went out and came back is about {1} tokens, the units AI companies charge by.": "Todo lo que salió y volvió son unos {1} tokens, la unidad con la que cobran las empresas de IA.", // not read yet
  "No answer came back.": "No llegó ninguna respuesta.",
  "One of them got no answer.": "Una de ellas no recibió respuesta.",
  "{1} of them got no answer.": "{1} de ellas no recibieron respuesta.",
  "Guide": "Guía",
  "Goal finder": "Buscador de objetivos",
  "Listener": "Oyente", // not read yet
  "Sheet writer": "Redactor de la hoja",
  "answered in {1} seconds": "respondió en {1} segundos", // not read yet
  "What went out": "Lo que se envió",

  // --- Which AI answers ---------------------------------------------------------------------------

  "AI settings": "Ajustes de la IA",
  "Which AI should answer you?": "¿Qué IA quiere que le responda?",
  "You can use this page without an AI, too, by tapping.": "También puede usar esta página sin IA, tocando los botones.", // not read yet
  "No AI is on. The page matches your words one by one.": "No hay ninguna IA activada. La página compara sus palabras una a una.",
  "Our free AI": "Nuestra IA gratuita", // not read yet
  "It runs on our account and costs you nothing.": "Funciona con nuestra cuenta y a usted no le cuesta nada.", // not read yet
  "This one is on now.": "Esta opción está activada ahora.",
  "It gives no answer just now.": "Ahora mismo no responde.", // not read yet
  "It is used up for today.": "Por hoy se ha agotado.",
  "Use it": "Usarla", // not read yet
  "The AI guide is on, with our free allowance.": "La guía con IA está activada, con nuestro cupo gratuito.",
  "Sign in": "Iniciar sesión",
  "With an account of your own. Nothing to copy, and you can end it there at any time.": "Con una cuenta propia. No hay nada que copiar, y puede anular el acceso allí cuando quiera.",
  "Sign in with {1}": "Iniciar sesión con {1}",
  "The sign-in with OpenRouter was not finished. Nothing was changed.": "No se ha terminado de iniciar sesión con OpenRouter. No ha cambiado nada.",
  "The sign-in with Otari was not finished. Nothing was changed.": "No se ha terminado de iniciar sesión con Otari. No ha cambiado nada.",
  "The sign-in with OpenRouter did not work. Please try again, or use a key.": "No se ha podido iniciar sesión con OpenRouter. Vuelva a intentarlo, por favor, o use una clave.",
  "The sign-in with Otari did not work. Please try again, or use a key.": "No se ha podido iniciar sesión con Otari. Vuelva a intentarlo, por favor, o use una clave.",
  "You are signed in with OpenRouter. The guide can answer now.": "Ha iniciado sesión con OpenRouter. La guía ya puede responder.",
  "You are signed in with Otari. The guide can answer now.": "Ha iniciado sesión con Otari. La guía ya puede responder.",
  "Signing in needs this page to be open in its own tab, at its https address.": "Para iniciar sesión, esta página tiene que estar abierta en una pestaña propia, en su dirección https.",
  "The sign-in could not start, because this browser blocks storage for this page.": "No se ha podido iniciar sesión, porque este navegador no deja que esta página guarde nada.",
  "Paste a key": "Pegar una clave",
  "It stays in this browser and goes only to the company you choose.": "Se queda en este navegador y solo se envía a la empresa que usted elija.",
  "Company": "Empresa",
  "Key": "Clave",
  "Model (may stay empty)": "Modelo (puede quedar vacío)",
  "Choose the company": "Elija la empresa",
  "No key yet? Choose a company, and a link shows where to get one.": "¿Aún no tiene clave? Elija una empresa, y un enlace le dirá dónde conseguirla.",
  "Get a key from {1}": "Conseguir una clave de {1}",
  "Unless you write another model, the guide uses {1}, an open one by {2}.": "Si no escribe otro modelo, la guía usa {1}, un modelo abierto de {2}.", // not read yet
  "Unless you write another model, the guide uses {1} by {2}.": "Si no escribe otro modelo, la guía usa {1}, de {2}.", // not read yet
  "In our tests a visit took about {1} calls: the AI read {2} tokens and wrote {3}.": "En nuestras pruebas, una visita necesitó unas {1} consultas: la IA leyó {2} tokens y escribió {3}.", // not read yet
  "free tier": "con opción gratuita",
  "billing may be required": "puede requerir pago",
  "Keep it on this computer after I close the page": "Guardarla en este ordenador después de cerrar la página",
  "Save and use it with {1}": "Guardarla y usarla con {1}",
  "Save and use it": "Guardarla y usarla",
  "Please choose the company first. The key goes only there.": "Elija primero la empresa, por favor. La clave solo se envía allí.",
  "Please choose the provider this key is from.": "Elija la empresa de esta clave, por favor.",
  "That does not look like a whole key. Copy it again from the company's page.": "Esto no parece una clave completa. Cópiela otra vez de la página de la empresa.",
  "That does not look like a whole key. Copy it again from the provider's page.": "Esto no parece una clave completa. Cópiela otra vez de la página de la empresa.",
  "This looks like a key from {1}, not from {2}. It was not saved.": "Esto parece una clave de {1}, no de {2}. No se ha guardado.",
  "This looks like a key from {1}. The guide can't use that company, so the key was not saved.": "Esto parece una clave de {1}. La guía no puede usar esa empresa, así que la clave no se ha guardado.",
  "There is a key in the field for the model. Please take it out. Nothing was saved.": "Hay una clave en el campo del modelo. Quítela, por favor. No se ha guardado nada.",
  "A model on this computer": "Un modelo en este ordenador",
  "The AI runs on your computer, so what you type goes to no company. The program has to run already, and allow this page to use it.": "La IA funciona en su ordenador, así que lo que usted escribe no llega a ninguna empresa. El programa tiene que estar ya en marcha y permitir que esta página lo use.", // not read yet
  "Ollama on this computer": "Ollama en este ordenador",
  "LM Studio on this computer": "LM Studio en este ordenador",
  "Another program on this computer": "Otro programa en este ordenador",
  "Program": "Programa",
  "Address": "Dirección",
  "Please give the address of a program on this computer, such as http://localhost:11434/v1.": "Escriba la dirección de un programa de este ordenador, por ejemplo http://localhost:11434/v1.",
  "Show its models": "Mostrar sus modelos",
  "Tap the one to use:": "Toque el que quiera usar:",
  "That program has no model yet. Get one there first.": "Ese programa todavía no tiene ningún modelo. Descargue uno allí primero.",
  "All its models run on Ollama's servers and not on your computer, so none is offered here.": "Todos sus modelos funcionan en los servidores de Ollama y no en su ordenador, así que aquí no se ofrece ninguno.",
  "Please choose the model, by the name that program uses for it.": "Elija el modelo, con el nombre que le da ese programa.",
  "Stop using it": "Dejar de usarla",
  "Go on without an AI": "Seguir sin IA",
  "Go on by tapping": "Seguir con los botones",
  "The AI is off. The page matches your words one by one.": "La IA está desactivada. La página compara sus palabras una a una.",
  "The AI guide is on: {1}, {2}.": "La guía con IA está activada: {1}, {2}.",
  "The page no longer uses the AI on this computer.": "La página ya no usa la IA de este ordenador.",
  "The key is deleted from this browser.": "La clave se ha borrado de este navegador.",
  "This part could not be loaded. Check your connection, then load the page again.": "Esta parte no se ha podido cargar. Compruebe su conexión y vuelva a cargar la página.",

  // --- When something went wrong ------------------------------------------------------------------

  "Without an AI this page can't read that language. Please tap what matters to you.": "Sin una IA, esta página no puede leer ese idioma. Toque lo que le importa, por favor.",
  "No AI is set up. You can go on by tapping, or set one up in the AI settings.": "No hay ninguna IA configurada. Puede seguir tocando los botones, o configurar una en los ajustes de la IA.",
  "That looks like it holds a key or a password, so it was not sent. Keys belong in the AI settings only.": "Parece que ahí hay una clave o una contraseña, así que no se ha enviado. Las claves solo van en los ajustes de la IA.",
  "Please type something first.": "Escriba algo primero, por favor.",
  "The guide is still answering. Please wait a moment, or press Stop.": "La guía todavía está respondiendo. Espere un momento o toque «Pare, por favor».",
  "The AI provider did not accept the key. Check it in the AI settings, or sign in again.": "La empresa de la IA no ha aceptado la clave. Compruébela en los ajustes de la IA, o vuelva a iniciar sesión.",
  "Your account with the AI provider has no credit left. Add some there, or choose another provider in the AI settings.": "Su cuenta con la empresa de la IA no tiene saldo. Añada saldo allí, o elija otra empresa en los ajustes de la IA.",
  "The AI provider does not have this model. Choose another one in the AI settings.": "La empresa de la IA no tiene este modelo. Elija otro en los ajustes de la IA.",
  "The AI provider is busy, or your limit there is used up. Wait a minute and try again.": "La empresa de la IA está ocupada, o usted ha llegado allí a su límite. Espere un minuto y vuelva a intentarlo.",
  "The AI provider refused the request. Try again, or choose another model in the AI settings.": "La empresa de la IA ha rechazado la petición. Vuelva a intentarlo, o elija otro modelo en los ajustes de la IA.",
  "The AI provider has a problem right now. Please try again in a moment.": "La empresa de la IA tiene un problema en este momento. Vuelva a intentarlo dentro de un momento, por favor.",
  "The page could not reach the AI provider. Check your internet connection and try again.": "La página no ha podido conectar con la empresa de la IA. Compruebe su conexión a internet y vuelva a intentarlo.",
  "The page could not reach the AI on this computer. Check that it is running and that it allows this page to use it.": "La página no ha podido conectar con la IA de este ordenador. Compruebe que está en marcha y que permite que esta página la use.",
  "The AI took too long. Try again, or choose a faster model in the AI settings.": "La IA ha tardado demasiado. Vuelva a intentarlo, o elija un modelo más rápido en los ajustes de la IA.",
  "The AI got stuck on this one. Please ask again in other words.": "La IA se ha atascado con esto. Vuelva a preguntar con otras palabras, por favor.",
  "The AI gave no answer. Please try again.": "La IA no ha dado ninguna respuesta. Vuelva a intentarlo, por favor.",
  "The page could not load all of its own files. Check your connection and try again.": "La página no ha podido cargar todos sus archivos. Compruebe su conexión y vuelva a intentarlo.", // not read yet
  "Something went wrong with the AI. Please try again, or go on by tapping.": "Algo ha fallado con la IA. Vuelva a intentarlo, por favor, o siga tocando los botones.",
  "Our free AI can't be reached just now. You can go on by tapping, or add your own key.": "Ahora mismo no se puede conectar con nuestra IA gratuita. Puede seguir tocando los botones, o añadir su propia clave.",
  "Our free AI allowance for today is used up. You can go on by tapping, or add your own key.": "Nuestro cupo gratuito de IA se ha agotado por hoy. Puede seguir tocando los botones, o añadir su propia clave.",
  "Our free AI is busy just now. Please try again in a minute, go on by tapping, or add your own key.": "Nuestra IA gratuita está ocupada ahora mismo. Vuelva a intentarlo dentro de un minuto, siga tocando los botones, o añada su propia clave.",
  "You have sent a lot in a short time. Please wait a minute, or go on by tapping.": "Ha enviado mucho en poco tiempo. Espere un minuto, por favor, o siga tocando los botones.",
  "Our free AI gave no answer that time. Please try again, or go on by tapping.": "Esta vez nuestra IA gratuita no ha dado ninguna respuesta. Vuelva a intentarlo, por favor, o siga tocando los botones.",
  "Our free AI is not working just now. You can go on by tapping, or add your own key.": "Nuestra IA gratuita no funciona en este momento. Puede seguir tocando los botones, o añadir su propia clave.",
  "The site did not answer.": "Esa página no respondió.",
  "The site wanted more of the AI than a question is worth.": "Esa página pedía demasiado a la IA para una sola pregunta.", // not read yet
  "It took too long, so nobody waited for it.": "Tardó demasiado, así que no se esperó más.",
  "It was stopped before it had answered.": "Se detuvo la consulta antes de que respondiera.", // not read yet
  "The page was loaded again before an answer came.": "La página se volvió a cargar antes de que llegara una respuesta.", // not read yet

  // --- The page for the fridge -------------------------------------------------------------------

  "live alone": "vive sola", // not read yet
  "look after somebody": "cuida de otra persona", // not read yet
  "have to use stairs": "tiene que usar escaleras", // not read yet
  "have help at home": "tiene ayuda en casa", // not read yet
  "have to drive": "tiene que conducir", // not read yet
  "have to go back to work": "tiene que volver al trabajo", // not read yet
  "to kneel": "arrodillarse", // not read yet
  "to have less pain": "tener menos dolor", // not read yet
  "to have no sudden pain": "no tener dolores repentinos", // not read yet
  "to sleep at night": "dormir por la noche", // not read yet
  "to wash and dry themselves": "lavarse y secarse", // not read yet
  "to get in and out of a car": "subir y bajar del coche", // not read yet
  "to walk further": "andar más distancia", // not read yet
  "to stand up from a chair": "levantarse de una silla", // not read yet
  "to walk without a limp": "andar sin cojear", // not read yet
  "to do their usual work": "hacer su trabajo de siempre", // not read yet
  "to trust the knee": "confiar en la rodilla", // not read yet
  "to do the shopping": "hacer la compra", // not read yet
  "to use the stairs": "usar las escaleras", // not read yet
  "to put on socks": "ponerse los calcetines", // not read yet
  "What should somebody do before and after {1}, month by month?": "¿Qué debe hacer una persona antes y después de {1}, mes a mes?", // not read yet
  "They {1}.": "Esta persona {1}.", // not read yet
  "They want {1}.": "Quiere {1}.", // not read yet
  "beans": "judías", // not read yet
  "sunflowers": "girasoles", // not read yet
  "basil": "albahaca", // not read yet
  "courgettes": "calabacines", // not read yet
  "cucumbers": "pepinos", // not read yet
  "pumpkins": "calabazas", // not read yet
  "sweetcorn": "maíz dulce", // not read yet
  "peas": "guisantes", // not read yet
  "carrots": "zanahorias", // not read yet
  "lettuce": "lechugas", // not read yet
  "radishes": "rábanos", // not read yet
  "spinach": "espinacas", // not read yet
  "kale": "col rizada", // not read yet
  "After the last frost, sow {1}.": "Ya sin heladas, siembre {1}.", // not read yet
  "Before the last frost, sow {1}.": "Antes de la última helada, siembre {1}.", // not read yet
  "In May or June, sow {1}.": "En mayo o junio, siembre {1}.", // not read yet
  "Ask one website": "Preguntar a una página web", // not read yet
  "Ask two websites": "Preguntar a dos páginas web", // not read yet
  "Ask three websites": "Preguntar a tres páginas web", // not read yet
  "The hospitals are still being added up.": "Todavía se están sumando los datos de los hospitales.", // not read yet
  "One website is on it.": "Una página web está en ello.", // not read yet
  "Two websites are on it.": "Dos páginas web están en ello.", // not read yet
  "Three websites are on it.": "Tres páginas web están en ello.", // not read yet
  "For the fridge": "Para la nevera", // not read yet
  "For my fridge": "Para mi nevera", // not read yet
  "Which month?": "¿Qué mes?", // not read yet
  "I don't know yet": "Aún no se sabe", // not read yet
  "our websites for the hospitals": "nuestras páginas sobre los hospitales", // not read yet
  "{1} is writing.": "{1} está escribiendo.", // not read yet
  "{1} websites, one for each hospital, are writing.": "{1} páginas web, una por cada hospital, están escribiendo.", // not read yet
  "It is another team's website.": "Es una página web de otro equipo.", // not read yet
  "What to do before and after, month by month.": "Qué hacer antes y después, mes a mes.", // not read yet
  "What to do before and after, month by month. Which joint is it?": "Qué hacer antes y después, mes a mes. ¿Qué articulación es?", // not read yet
  "Only this goes to them:": "Solo se les envía esto:", // not read yet
  "{1} only gets asked for its list of plants. It is another team's website.": "A {1} solo se le pide su lista de plantas. Es una página web de otro equipo.", // not read yet
  "Nobody answered. Ask again, or print the page and write on it yourself.": "No ha llegado ninguna respuesta. Puede volver a preguntar, o imprimir la página y escribir en ella.", // not read yet
  "No answer came from {1}. The page is good without it.": "No ha respondido: {1}. La página también sirve así.", // not read yet
  "No answer came from {1}. The page is good without them.": "No han respondido: {1}. La página también sirve así.", // not read yet
  "Ask again": "Volver a preguntar", // not read yet
  "Before it": "Antes", // not read yet
  "before it": "antes", // not read yet
  "At first": "Al principio", // not read yet
  "2 weeks": "2 semanas", // not read yet
  "first 2 weeks": "primeras 2 semanas", // not read yet
  "Weeks 2 to 6": "Semanas 2 a 6", // not read yet
  "weeks 2 to 6": "semanas 2 a 6", // not read yet
  "Weeks 6 to 12": "Semanas 6 a 12", // not read yet
  "weeks 6 to 12": "semanas 6 a 12", // not read yet
  "3 months": "3 meses", // not read yet
  "after 3 months": "a los 3 meses", // not read yet
  "6 months": "6 meses", // not read yet
  "after 6 months": "a los 6 meses", // not read yet
  "after {1} months": "a los {1} meses", // not read yet
  "Now": "Ahora", // not read yet
  "A new knee": "Una prótesis de rodilla", // not read yet
  "A new hip": "Una prótesis de cadera", // not read yet
  "A new knee in {1}": "Una prótesis de rodilla en {1}", // not read yet
  "A new hip in {1}": "Una prótesis de cadera en {1}", // not read yet
  "Chest pain, trouble breathing, a bad fall, can't stop shivering, or something feels seriously wrong": "Dolor en el pecho, falta de aire, una mala caída, escalofríos que no paran, o la sensación de que pasa algo grave", // not read yet
  "Leg throbs or swells more, more pain, wound leaks, fever, the knee gives way, or anything else that can't wait": "La pierna le palpita de dolor o se le hincha más, más dolor, la herida supura, fiebre, la rodilla falla, u otra cosa que no pueda esperar", // not read yet
  "Chest pain, trouble breathing, a bad fall, can't stop shivering, sudden very bad hip pain, can't stand on that leg, or it looks shorter or turned": "Dolor en el pecho, falta de aire, una mala caída, escalofríos que no paran, dolor repentino muy fuerte en la cadera, no poder apoyar la pierna, o verla más corta o girada", // not read yet
  "Hip or leg throbs or swells more, more pain, wound leaks, fever, or anything else that can't wait": "La cadera o la pierna le palpita de dolor o se le hincha más, más dolor, la herida supura, fiebre, u otra cosa que no pueda esperar", // not read yet
  "Leg throbs or swells more, more pain, wound leaks, fever, or anything else that can't wait": "La pierna le palpita de dolor o se le hincha más, más dolor, la herida supura, fiebre, u otra cosa que no pueda esperar", // not read yet
  "Recovery desk": "Recuperación", // not read yet
  "Evidence desk": "Investigación", // not read yet
  "another team's website": "página web de otro equipo", // not read yet
  "our recovery desk": "nuestra página de recuperación", // not read yet
  "our evidence desk": "nuestra página de investigación", // not read yet
  "One website filled it in.": "La ha rellenado una página web.", // not read yet
  "Two websites filled it in.": "La han rellenado dos páginas web.", // not read yet
  "Three websites filled it in.": "La han rellenado tres páginas web.", // not read yet
  "{1} websites filled it in.": "La han rellenado {1} páginas web.", // not read yet
  "{1} is another team's.": "{1} es de otro equipo.", // not read yet
  "{1} hospitals, added up": "{1} hospitales, sumados", // not read yet
  "our websites for {1} hospitals": "nuestras páginas sobre {1} hospitales", // not read yet
  "This page was filled in by {1}.": "Esta hoja se ha rellenado con datos de {1}.", // not read yet
  "{1} is another team's website. We don't run it and haven't checked it.": "{1} es una página web de otro equipo. No la gestionamos ni la hemos revisado.", // not read yet
  "Your hospital's own advice comes first.": "Los consejos de su hospital van primero.", // not read yet
  "Made on {1} at {2}.": "Hecha el {1} en {2}.", // not read yet
  "And one for the fridge.": "Y una para la nevera.", // not read yet
  "And one for the fridge": "Y una para la nevera", // not read yet
  "This page did not load.": "Esta página no se ha cargado.", // not read yet
  "One for the fridge, too": "Una también para la nevera", // not read yet

  // --- For whom somebody asks: "su madre" ---------------------------------------------------------

  "mum": "mamá",
  "mummy": "mamá",
  "mam": "mamá",
  "mom": "mamá",
  "mommy": "mamá",
  "mother": "madre",
  "dad": "papá",
  "daddy": "papá",
  "father": "padre",
  "husband": "marido",
  "wife": "mujer",
  "partner": "pareja",
  "gran": "abuela",
  "granny": "abuela",
  "grandma": "abuela",
  "grandmother": "abuela",
  "nan": "abuela",
  "nana": "abuela",
  "nanna": "abuela",
  "grandad": "abuelo",
  "granddad": "abuelo",
  "grandpa": "abuelo",
  "grandfather": "abuelo",
  "sister": "hermana",
  "brother": "hermano",
  "aunt": "tía",
  "auntie": "tía",
  "uncle": "tío",
  "mother-in-law": "suegra",
  "father-in-law": "suegro",
  "sister-in-law": "cuñada",
  "brother-in-law": "cuñado",
  "them": "familiar", // not read yet
  "her": "ella", // not read yet
};

// How a sentence changes with whoever speaks or is spoken of. On the left what stands in a sentence
// above, on the right what becomes of it, with the person at {1}. Of two that fit, the first counts.

/** To a daughter who asks for her mother. What she said is still what she said. */
const forWhom = { "usted dijo": "usted dijo", "usted": "su {1}", "Usted": "Su {1}" };
/** On the sheet it is the visitor who speaks, for themselves or for their mother. */
const asMe = { "usted dijo": "yo dije", "Usted puede": "Yo puedo", "Usted tiene": "Yo tengo", "usted": "yo" };
const asTheirs = { "usted dijo": "yo dije", "usted": "mi {1}", "Usted": "Mi {1}" };
/** What a patient says or asks, when their daughter says it. */
const fromMe = {
  "Para mi cita": "Para la cita de mi {1}",
  "para mi cita": "para la cita de mi {1}",
  "Mi operación": "La operación de mi {1}",
  "Mi rodilla": "La rodilla de mi {1}",
  "Mi cadera": "La cadera de mi {1}",
  "Lo que me importa": "Lo que le importa a mi {1}",
  "personas como yo": "personas como mi {1}",
  "para mí": "para mi {1}",
  "¿Cuál es mi propio riesgo": "¿Cuál es el riesgo de mi {1}",
  "Esto es lo que espero volver a hacer. ¿Qué parte es realista en mi caso?": "Esto es lo que mi {1} espera volver a hacer. ¿Qué parte es realista en su caso?",
  "en mi caso": "en el caso de mi {1}",
  "personas de mi edad": "personas de la edad de mi {1}",
};
/** And what of that becomes of "su ella" and "mi ella", in the example. */
const hers = { "su ella": "ella", "mi ella": "ella", "Su ella": "Ella", "Mi ella": "Ella" };

export default { region: "es-ES", madeBy, sentences, asked, forWhom, asMe, asTheirs, fromMe, hers };
