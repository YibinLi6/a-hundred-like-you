// What the guide says in Italian. See en.js.

const JOINT = {
  knee: { the: "il ginocchio", at: "al ginocchio", because: "del ginocchio", same: "allo stesso ginocchio" },
  hip: { the: "l'anca", at: "all'anca", because: "dell'anca", same: "alla stessa anca" },
};

const COULD = {
  kneel: () => "riuscivano a inginocchiarsi e a rialzarsi con poca o nessuna difficoltà",
  pain: ({ at }) => `non avevano dolore ${at}, o solo molto lieve`,
  sudden: ({ at }) => `non avevano fitte improvvise ${at}, o solo uno o due giorni in quattro settimane`,
  night: ({ at }) => `non avevano dolore ${at} di notte a letto, o solo una o due notti in quattro settimane`,
  wash: ({ because }) => `riuscivano a lavarsi e ad asciugarsi con problemi minimi o senza problemi a causa ${because}`,
  transport: ({ because }) => `riuscivano a salire in auto e a scenderne, o a usare i mezzi pubblici, con problemi minimi o senza problemi a causa ${because}`,
  walk: () => "riuscivano a camminare per più di un quarto d'ora senza un dolore forte",
  stand: ({ at }) => `riuscivano, dopo un pasto, ad alzarsi dalla sedia con poco o nessun dolore ${at}`,
  limp: ({ because }) => `non zoppicavano a causa ${because}, o solo ogni tanto`,
  work: () => "riuscivano a fare il lavoro di sempre e le faccende di casa, e il dolore le ostacolava poco o per niente",
  giveway: () => "non avevano la sensazione che il ginocchio potesse cedere, o solo ogni tanto",
  socks: () => "riuscivano a infilarsi da sole calzini, calze o collant con poca o nessuna difficoltà",
  shop: () => "riuscivano a fare da sole la spesa per la casa con poca o nessuna difficoltà",
  stairs: ({ at }) => `riuscivano a ${at === JOINT.knee.at ? "scendere" : "salire"} una rampa di scale con poca o nessuna difficoltà`,
  better: ({ the }) => `hanno detto che ${the} andava molto meglio di prima`,
  result: () => "hanno definito il risultato buono, molto buono o eccellente",
  again: ({ same }) => `erano già state operate di nuovo ${same}`,
  readmitted: () => "erano state di nuovo ricoverate in ospedale dopo l'operazione",
  wound: () => "hanno riferito problemi con la ferita",
  urine: () => "hanno riferito problemi urinari",
  bleeding: () => "hanno riferito sanguinamenti",
  allergy: () => "hanno riferito un'allergia o una reazione a un farmaco",
};

// What became of the others: first those who came close. After a worry it is everybody else.
const HARDER = ["altre {n} ci riuscivano, ma con più difficoltà", "{n} non ci riuscivano"];
const NOT_SO = ["a {n} non è successo"];
const NOT_SAID = ["{n} non lo hanno riferito"];
const OTHERS = {
  kneel: HARDER, shop: HARDER, socks: HARDER, stairs: HARDER, wash: HARDER, transport: HARDER,
  pain: ["altre {n} avevano un dolore lieve", "{n} avevano un dolore moderato o forte"],
  night: ["{n} lo avevano alcune notti", "{n} lo avevano la maggior parte delle notti o tutte le notti"],
  sudden: ["{n} le avevano alcuni giorni", "{n} le avevano la maggior parte dei giorni o tutti i giorni"],
  walk: ["altre {n} riuscivano a camminare da 5 a 15 minuti", "{n} riuscivano a camminare solo in casa, o per niente"],
  stand: ["altre {n} ci riuscivano, ma con un dolore moderato", "{n} avevano un dolore molto forte"],
  limp: ["{n} zoppicavano spesso", "{n} zoppicavano la maggior parte del tempo o sempre"],
  work: ["a {n} il dolore dava un fastidio moderato", "a {n} dava molto fastidio o impediva tutto"],
  giveway: ["{n} l'avevano spesso", "{n} l'avevano la maggior parte del tempo o sempre"],
  better: ["altre {n} hanno detto che andava un po' meglio", "{n} hanno detto che andava come prima o peggio"],
  wound: NOT_SAID, urine: NOT_SAID, bleeding: NOT_SAID, allergy: NOT_SAID,
  result: ["{n} lo hanno definito così così", "{n} lo hanno definito scarso"],
};

// How the age mattered, where it did.
const BY_AGE = { young: ", e sotto i 60 anni questa cifra era un po' più bassa", old: ", e dagli 80 anni in su questa cifra era un po' più bassa", each: ", e questa pagina può contare questa cifra per ogni età", none: "" };

export default {
  label: { knee: "Protesi al ginocchio", hip: "Protesi all'anca" },
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ kind, joint }) => `${kind === "worry" ? "secondo quanto hanno raccontato " : ""}circa sei mesi dopo una protesi ${JOINT[joint].at}`,
  others: ({ id, joint }) => OTHERS[id.slice(joint.length + 1)] ?? NOT_SO,

  likeYou: (n, could, when) => `${n} persone su 100, fra quelle che prima dell'operazione erano in una situazione simile alla sua, ${could}, ${when}.`, // not read yet
  everyone: (n, could, when) => `Su 100 persone, ${n} ${could}, ${when}.`,
  there: (n, place, could, when) => `Su 100 persone operate a ${place}, ${n} ${could}, ${when}.`,
  inEngland: (n, could) => `In tutta l'Inghilterra, su 100 persone, ${n} ${could}.`,
  compared: (n, could, all) => `${n} persone su 100, fra quelle che prima dell'operazione erano in una situazione simile alla sua, ${could}. Fra tutte le persone, la cifra era ${all} su 100.`, // not read yet

  between: [", ", ", e ", "."],
  thanBefore: ["per {n} su 100 andava meglio di prima dell'operazione", "per {n} era uguale", "per {n} andava peggio", "per {n} su 100 era come prima dell'operazione", "per nessuno andava peggio"],
  worseFirst: (joint) => [`hanno detto che i loro problemi ${JOINT[joint].at} erano uguali a prima o peggiori`, "{n} hanno detto che andavano molto meglio"],

  within: (usual, low, high) => `Una cifra così può uscire anche solo per caso: ${usual}, e se contasse solo il caso, la maggior parte degli ospedali con questo numero di risposte sarebbe fra ${low} e ${high}.`, // not read yet
  outside: (usual, low, high) => `Di rado il solo caso porta a una cifra così: ${usual}, e se contasse solo il caso, la maggior parte degli ospedali con questo numero di risposte sarebbe fra ${low} e ${high}, ma non tutti.`, // not read yet
  far: (usual, low, high) => `Difficilmente il solo caso basta a spiegare la differenza: ${usual}, e se contasse solo il caso, la maggior parte degli ospedali con questo numero di risposte sarebbe fra ${low} e ${high}.`, // not read yet
  usual: (n, alike) => `${alike ? "fra persone che prima dell'operazione erano in una situazione simile," : "in tutta l'Inghilterra"} il valore abituale è ${n} su 100`,
  form: (usual) => `${usual}, ma la differenza può venire dal modulo: molti moduli di questo ospedale sembrano essere stati raccolti in un altro modo.`,
  noUsual: "Questa pagina non può dire che cosa sarebbe abituale lì, quindi la cifra da sola dice poco.",
  everybodyThere: "Questa cifra vale per tutte le persone che hanno risposto lì. Il sito di un ospedale non la riporta mai solo per una parte di loro, perché si potrebbe riconoscere qualcuno.", // not read yet

  topics: { now: "com'era prima dell'operazione", disability: "avere o no una disabilità", conditions: "altre malattie", sex: "essere donna o uomo", long: "da quanto tempo durava il problema", anxious: "sentirsi in ansia o giù" },
  sameAnswers: (n, topics) => `Sono ${n} persone che hanno risposto come lei su questi punti: ${topics}.`,
  everybody: (n, joint) => `Sono tutte le persone con ${{ knee: "un ginocchio nuovo", hip: "un'anca nuova" }[joint]} che hanno risposto a questa domanda: ${n}.`,
  ages: ({ joint, byAge }) => `La maggior parte di chi ha avuto ${{ knee: "un ginocchio nuovo", hip: "un'anca nuova" }[joint]} aveva fra 60 e 79 anni${BY_AGE[byAge]}.`,

  wentWrong: ({ when, joint, wound, urine, allergy, bleeding, readmitted, again }) =>
    `${when}, ${wound} persone su 100 hanno riferito problemi con la ferita, ${urine} problemi urinari, ${allergy} una reazione a un farmaco e ${bleeding} sanguinamenti; ${readmitted} erano tornate in ospedale e ${again} avevano avuto un'altra operazione ${JOINT[joint].same}.`,
  withHips: (figures) => `Con un'anca nuova erano ${figures}, e qui nessuno ha contato quante sono morte.`,
  notCounted: "Qui nessuno ha contato quante sono morte, né com'è andata a chi non ha risposto.",

  notAForecast: "È quello che è successo ad altri, non quello che succederà a lei.",
  tooFew: "Troppo poche persone prima dell'operazione erano in una situazione simile alla sua per dire qualcosa di affidabile, quindi questa cifra riguarda tutti.", // not read yet
  tooFewThere: (place) => `Troppo poche persone operate a ${place} hanno risposto a questo per dire qualcosa di affidabile.`,
  notUsed: (place) => `Le risposte delle persone operate a ${place} non si usano per questo, perché qualcosa è andato storto quando sono state registrate.`,
  unreadable: "In questo momento non si possono leggere le cifre di quell'ospedale. Riprovi fra poco.",
  noneReadable: "In questo momento non si può leggere nessuna cifra. Riprovi fra poco.",
  missing: (regions) => `Questo è senza contare ${regions}: in questo momento non si possono usare le cifre di lì.`,
  notSent: (site) => `Non è stato inviato niente, quindi non so che cosa direbbe quel sito. Può chiedermelo di nuovo o aprire da sé la sua pagina: ${site}.`,
  noAnswer: (site) => `Quel sito non ha risposto, quindi non so che cosa direbbe. Riprovi fra poco o apra da sé la sua pagina: ${site}.`,
  tooMuch: (site) => `Quel sito chiedeva troppo all'IA per una sola domanda, quindi ho interrotto. Può aprirne la pagina da sé: ${site}.`, // not read yet
  noHospital: "Non ha scelto nessun ospedale, quindi non è stato chiesto a nessuno. Me lo chieda di nuovo quando vuole sceglierne uno.",
  takeToo: "Allora prenda anche questa scheda.",
  notNeeded: "Allora quella scheda non le serve.",

  desks: { evidence: "Lo sportello degli studi", recovery: "Lo sportello sulla convalescenza", hospital: (place) => `Lo sportello per ${place}` },
  says: (site) => `${site} dice:`,
  othersSay: (site) => `${site}, un sito che non è nostro, dice:`,
  nothingThere: (site) => `${site} non ha nulla su questo.`,
  mayKnow: "Forse lo sa il suo chirurgo o il suo fisioterapista.", // not read yet

  whenIsIt: "In quale mese è l'operazione?",
  whichMonth: "Quale mese intende?",
  byThen: (planned, then) => `Dopo un'operazione a ${planned}, si può provare a inginocchiarsi non prima di ${then}.`,
  askSowClock: "Sow Clock, il sito di un altro gruppo, ha un elenco di ciò che si può seminare nei vari periodi, e riceve solo la richiesta di quell'elenco. Vuole che glielo chieda?",
  isAskingSowClock: "Sto chiedendo l'elenco a Sow Clock.",
  sown: (month, isBefore, plants) => `Per ${month}, ${isBefore ? "prima dell'ultima" : "dopo l'ultima"} gelata, ecco che cosa c'è nell'elenco di Sow Clock, con i giorni fino al primo raccolto: ${plants.join(", ")}.`,
  plant: (name, from, to) => `${name} (da ${from} a ${to})`,
  plants: { "bush-bean": "fagioli", sunflower: "girasoli", basil: "basilico", zucchini: "zucchine", cucumber: "cetrioli", pumpkin: "zucche", "sweet-corn": "mais dolce", pea: "piselli", carrot: "carote", lettuce: "lattuga", radish: "ravanelli", spinach: "spinaci", kale: "cavolo riccio" },

  whomToCall: "Dolore al petto, fiato corto o una brutta caduta: chiami il 999. Per qualsiasi altra cosa che non può aspettare, chiami il 111.", // written by an AI, checked by another one, no person has read it
  whatThisIs: "Questa pagina mostra com'è andata a persone in Inghilterra che hanno ricevuto un'anca o un ginocchio nuovo. Mi dica che cosa vuole poter fare di nuovo, e vedrà quante persone su 100, fra quelle che prima dell'operazione erano in una situazione simile alla sua, ci riuscivano dopo.", // not read yet
  whereFrom: "In Inghilterra il NHS ha fatto le stesse domande prima di una prima protesi d'anca o di ginocchio e circa sei mesi dopo. NHS England pubblica le risposte senza nomi, e questa pagina le conta: operazioni da aprile 2022 a marzo 2025.",
  whoseIsIt: "Questo non è il NHS: è una pagina indipendente, e nessun ospedale la gestisce o l'ha controllata. Conta le risposte che i pazienti hanno dato al NHS e non vende niente.",
  whoAmI: "Sono un programma per computer, un'IA, non una persona né un medico. Posso mostrarle com'è andata ad altri e aiutarla a scrivere le domande per il suo chirurgo.",
  whoSees: "Quando l'IA è attiva, legge quello che scrive e gli obiettivi della sua lista. Le sue risposte su di sé non lasciano mai questa pagina, e le chiedo prima di mandare qualcosa a un altro sito.",
  aboutDesks: "Ogni sportello è un nostro piccolo sito che parla per le persone operate in un ospedale. Quando guarda un obiettivo, contano tutti insieme.",
  whoRuns: (all) => `Nessun ospedale gestisce ancora il suo. Li abbiamo fatti noi, tutti${all ? ` e ${all}` : ""}, da un elenco pubblico, quindi sappiamo che cosa c'è in ogni tabella. Quando gli ospedali gestiranno il proprio, nessuno potrà leggere una sola di quelle tabelle, e nemmeno noi.`,
  neverCounts: "Un'IA può inventare le cose, per questo qui trova le parole e non conta mai: è la pagina stessa a contare le risposte che hanno dato le persone.", // not read yet
  crossesOut: "La pagina cerca le cifre che un'IA inventa, e le barra.", // not read yet
  withoutAi: "Può spegnere l'IA e andare avanti toccando i pulsanti: la pagina conta allo stesso modo.", // not read yet
  hidesTables: "Il sito di ogni ospedale nasconde la sua tabella sotto numeri casuali, e si può leggere solo la somma di un'intera regione.", // not read yet
  whatAgentsAre: "Un agente è un'IA con un solo compito: qui uno trova i suoi obiettivi, uno sta attento alle emergenze, uno scrive le domande per il chirurgo, e io, la guida, chiedo agli agenti di altri siti.", // not read yet
  othersCanAsk: "Anche l'agente di un altro sito può chiedere a noi: gli dia il nostro indirizzo, e il nostro agente risponde lì, nel browser di chi lo visita. Sulla nostra prima pagina, \"How to ask us\" spiega come fare.", // not read yet
  codeIsOpen: "Tutto questo è aperto: \"Source code\", in fondo alla nostra prima pagina, porta al codice, e chiunque può usarlo con la licenza Apache.", // not read yet
  assistants: "Anche un assistente IA che sa usare i server MCP può chiedere a noi, e il nostro codice sorgente spiega come. Ha funzionato con due IA, ma nessuno l'ha ancora provato con ChatGPT o Claude.", // not read yet
  whoToTalkTo: "Il suo medico di base e il suo ospedale sono lì per questo: chieda in ospedale chi chiamare se qualcosa La preoccupa. Se non sa se può aspettare, chiami il 111.", // not read yet
  howToJoin: "Un ospedale conta le risposte dei suoi pazienti con il nostro kit e mette online un piccolo sito suo. Sulla nostra prima pagina, \"Run a desk of your own\" mostra come si fa.", // not read yet
  areReal: "Gli ospedali sono veri, e le cifre vengono da quello che i pazienti hanno detto all'NHS. I piccoli siti degli ospedali li abbiamo fatti noi, e nessun ospedale gestisce ancora il suo.", // not read yet
  checkIt: "Può verificarlo da sé: sotto \"Check our work\", sulla nostra prima pagina, riconti una cifra o faccia mentire un ospedale.", // not read yet
  falseTable: "Quando un ospedale dà una tabella falsa, la pagina lascia fuori la sua regione se questa non torna con le altre. Una bugia più piccola passa comunque.", // not read yet
  sheetToSend: "Il suo foglio è nella pagina. Lo legga, cambi quello che vuole e poi ne copi o ne condivida il testo.", // not read yet
  changeAnswers: "Accanto alla cifra, tocchi le parole che non sono giuste, e la pagina conta di nuovo. Per tornare indietro di un passo, usi il pulsante Indietro del browser.", // not read yet
  howToStartAgain: "Tocchi \"A Hundred Like You\" in alto e poi \"Start again\". Così si cancella tutto quello che ha detto e toccato.", // not read yet
  howToListen: "Tocchi \"Read this aloud\" sotto la cifra. La lettura è in inglese.", // not read yet
  howToEnlarge: "Sul telefono allarghi due dita sulla pagina; al computer tenga premuto Ctrl o Cmd e prema il tasto più.", // not read yet
  anyLanguage: "Scriva nella sua lingua, e le rispondo in quella. In spagnolo e in cinese cambia anche tutta la pagina, e in italiano le frasi più importanti stanno sotto quelle inglesi.", // not read yet
  oneMoreGoal: "Mi dica che cos'altro vuole tornare a fare, e lo aggiungo alla sua lista.", // not read yet
  thePicture: "Il disegno mostra cento persone, e quelle a colori sono quelle che la cifra conta. Chi ci riusciva con più difficoltà è in una luce più pallida, gli altri sono in ombra.", // not read yet
  howAgentsTalk: "Mi chieda che cosa aiuta dopo l'operazione e guardi: scrivo all'agente di un altro sito che ne sa di più, e lei vede ogni parola prima che parta. La risposta torna con la sua fonte.", // not read yet
  whyAHundred: "Cento persone sono più facili da immaginare di una percentuale, perciò la pagina mostra quante di loro ci riuscivano.", // not read yet
  leaveOneOut: "Torni indietro con il pulsante Indietro del browser fino alla sua lista e tocchi \"Not this\" accanto all'obiettivo.", // not read yet
  anyDevice: "Questa pagina funziona nel browser del telefono, del tablet o del computer, e non c'è niente da installare.", // not read yet
  otherSites: (all) => `C'è un piccolo sito per ${all ? `ognuno dei ${all} ospedali` : "ogni ospedale"}, uno sugli studi e uno sulla convalescenza, tutti fatti da noi. Se dice di sì, posso chiedere anche a tre siti di altri gruppi: a CiteGuard sugli studi, a Endpoint Primer sulle parole della ricerca e a Sow Clock sulla semina.`, // not read yet
  noCookies: "Qui non ci sono account né cookie, e non contiamo la sua visita.", // not read yet
  slow: "Ho cercato per parole chiave, perché l'IA è lenta in questo momento.",
  noAi: "Senza IA, ho cercato le parole che conosco.",
  needsAi: "Senza un'IA non posso rispondere a questo.",
  askLater: "Me lo chieda di nuovo più tardi, per favore.",
  setOneUp: "Può configurarne una o andare avanti toccando i pulsanti.",
  inEnglish: "Questo è in inglese. Senza un'IA non posso tradurlo.",
  byWords: "Ho cercato parole chiave in quello che ha scritto.",
  check: "Controlli, per favore.",
  leaveOut: "Tolga quello che non va bene, poi vada avanti.",
  nothingNew: "Ho cercato parole chiave in quello che ha scritto e non ho trovato niente di nuovo.",
  noGoal: "Non ho trovato nessun obiettivo in queste parole. Tocchi quello che conta per lei o lo dica in altre parole.",
  otherFigure: "Da qui nessuno può dire come sia stata calcolata l'altra cifra.",
  onlyThen: "Dopo l'operazione la domanda è stata fatta una volta sola, a circa sei mesi, quindi questa pagina non può dire come va più presto o più tardi.",
  whateverHealth: "Queste cifre non dicono come va con una malattia o con un'altra. Il suo chirurgo può dirle di più per chi ha la sua salute.",
  ownWords: "Sono le risposte delle persone stesse, non quello che ha visto un medico, e a nessuno è stato chiesto perché.",
  abroad: "Qui si contano solo operazioni pagate dal NHS in Inghilterra, quindi questa pagina non può dire come va in un altro paese.",
  partial: "I dati non dicono quali protesi di ginocchio fossero parziali, quindi qui nessuno può contarle. Il suo chirurgo sa di quale si tratta.",
  both: "Questa pagina conta operazioni, quindi chi ne ha fatte due può comparire due volte. I dati non dicono di chi si tratta.",
  otherJoint: "A nessuno è stato chiesto se fa male anche un'altra articolazione. I numeri riguardano l'articolazione operata.",
  redone: "Qui si contano solo le prime operazioni, quindi questa pagina non può dire come va quando una protesi viene cambiata di nuovo.",
  paid: "Qui si contano solo operazioni pagate dal NHS, ovunque siano state fatte.",
  waiting: "Tutte le persone contate qui sono state operate, quindi questa pagina non può dire che cosa succede se si aspetta.",
  whoAnswered: "Circa una persona su quattro ha raccontato al NHS com'è andata; qui si contano solo queste persone, e nessuno sa come stanno le altre.", // not read yet
  ifTheyDidWorse: (worse, everyone) => `Se a loro fosse andata peggio nella stessa misura di chi ha avuto bisogno di aiuto con il modulo, fra tutte le persone sarebbero ${worse} su 100, e non ${everyone}.`,
  howSure: "La parte \"How sure is this?\" di questa pagina spiega di più.",
  itsRange: "L'intervallo intorno a questa cifra, e come lo abbiamo calcolato, è nella parte \"How sure is this?\" di questa pagina.", // not read yet
  nobodyCounted: "Questo qui non l'ha contato nessuno. Il suo chirurgo può dirle qual è il rischio per chi ha la sua salute.",
  sorry: "Mi dispiace molto.",
  lasts: "A nessuno è stato chiesto quanto dura una protesi. Il suo chirurgo può dirle che cosa se ne sa.",
  notOurs: "Questo lo decide lei con il suo chirurgo. Questa pagina mostra solo com'è andata ad altri.",
  noRanking: "Questa pagina non sa nulla dei singoli chirurghi e non fa classifiche degli ospedali. Mi dica qual è il suo ospedale e posso chiedere come è andata alle persone operate lì.",
  noCoward: "Pensarci bene prima di un'operazione non è da vigliacchi. Non posso dire chi ha ragione, ma posso mostrarle com'è andata ad altri o aiutarla a scrivere che cosa chiedere al chirurgo.",
  afraid: "Non c'è da vergognarsi di avere paura di un'operazione. Posso mostrarle com'è andata ad altri o aiutarla a scrivere che cosa chiedere al chirurgo.",

  onTheCards: "Ogni scheda dice quante persone sono state studiate e che cosa tenere presente.",
  askCiteGuard: "CiteGuard, il sito di un altro gruppo, può controllare se uno studio è stato ritirato, e riceve solo i numeri degli studi. Vuole che glielo chieda?",
  isLooking: "CiteGuard sta controllando.",
  notWithdrawn: (n, name) => (n === 1 ? `Questo studio non è stato ritirato: ${name}.` : `Nessuno di questi ${n} studi è stato ritirato.`),
  withdrawn: (name) => `Questo studio è stato ritirato: ${name}. Non ci faccia affidamento.`,
  lookedOn: (day) => `CiteGuard, il sito di un altro gruppo, ha controllato in data ${day}.`,
  citesWithdrawn: (name) => `Lo studio (${name}) cita un lavoro che è stato ritirato, ma questo da solo non rende sbagliato uno studio.`, // not read yet
  halfLooked: "Non sempre ha potuto consultare entrambi i registri della ricerca.",
  noWordOn: (n) => (n === 1 ? "Su un altro studio non ha risposto, e questo non dice nulla al riguardo." : `Su altri ${n} studi non ha risposto, e questo non dice nulla al riguardo.`),
  noCiteGuard: "In questo momento CiteGuard non è raggiungibile, e questo non dice nulla sugli studi.",

  and: "e",
  or: "o",
  heard: (words) => `Ho sentito ${words}.`,
  heardBut: (words, others) => `Ho sentito ${words}, ma a nessuno è stato chiesto di ${others}.`,
  nobodyAsked: (others) => `A nessuno è stato chiesto di ${others}.`,
  notAsked: "Questo non è stato chiesto a nessuno.",
  onlyThere: { kneel: "se riuscivano a inginocchiarsi", giveway: "se avevano la sensazione che il ginocchio potesse cedere", sudden: "se avevano fitte improvvise", socks: "se riuscivano a infilarsi da sole calzini, calze o collant" },
  notWith: (joint, topics) => `Alle persone con ${{ knee: "un ginocchio nuovo", hip: "un'anca nuova" }[joint]} non è stato chiesto ${topics}.`,
  whatElse: "Che cos'altro conta per lei?",
  closest: (question, could) => `La domanda più vicina: quante persone ${could}?`,
  whichJoint: "Si tratta del ginocchio o dell'anca?",
  choice: "Se operarsi o no lo decide lei con il suo chirurgo.",
  ifRight: "Se è giusto, vada avanti.",
  onePerson: "Posso occuparmi di una sola persona alla volta.", // not read yet
  forAnother: "Per un'altra persona, ricominci e scriva solo di lei.", // not read yet
  nothingHeard: "Qui non ho trovato niente da contare: che cosa vorrebbe poter fare di nuovo?",
  ifHelpIsNeeded: "Se qualcuno ha bisogno di aiuto subito, chiami il 999. Per qualsiasi altra cosa che non può aspettare, chiami il 111.", // not read yet
  thereAlready: "È già nella pagina.",
  ofEveryone: "Questo vale per tutti.",
  thenLikeYou: "Per vedere com'è andata alle persone che prima dell'operazione erano in una situazione simile alla sua, risponda alle domande su di lei nella pagina, toccando le risposte.", // not read yet
  tapFirst: "Risponda prima alle domande su di lei nella pagina, toccando le risposte. Quelle risposte non lasciano mai questa pagina.",
  sheetReady: "Il suo foglio è nella pagina. Lo legga, cambi quello che vuole e lo stampi.",
  whatAgain: "Che cosa vorrebbe poter fare di nuovo?",
  whatNext: "Può guardare un altro obiettivo, chiedermi che cosa aiuta o com'è andata nel suo ospedale, oppure far scrivere un foglio per la visita.",

  askGoal: "Che cosa potrebbe renderlo più o meno probabile nel mio caso?",
  askHospital: "Com'è andata in questo alle persone come me che avete operato qui?",
  askNever: (quote) => `Ho detto: ${quote}. È realistico per me, e quando?`,
};
