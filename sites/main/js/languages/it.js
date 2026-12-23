// What the guide says in Italian. See en.js.

const JOINT = {
  knee: { at: "al ginocchio", because: "del ginocchio", same: "allo stesso ginocchio" },
  hip: { at: "all'anca", because: "dell'anca", same: "alla stessa anca" },
};

const COULD = {
  kneel: () => "riuscivano a inginocchiarsi e a rialzarsi",
  pain: ({ at }) => `non avevano dolore ${at}, o solo molto lieve`,
  sudden: ({ at }) => `avevano fitte improvvise ${at} al massimo uno o due giorni in quattro settimane`,
  night: ({ at }) => `avevano dolore ${at} a letto al massimo una o due notti in quattro settimane`,
  wash: ({ at }) => `riuscivano a lavarsi e ad asciugarsi con poco o nessun fastidio ${at}`,
  transport: ({ at }) => `riuscivano a salire in auto e a scenderne, o a usare i mezzi pubblici, con poco o nessun fastidio ${at}`,
  walk: () => "riuscivano a camminare per più di un quarto d'ora prima che il dolore diventasse forte",
  stand: ({ at }) => `riuscivano ad alzarsi dalla sedia dopo un pasto con poco o nessun dolore ${at}`,
  limp: ({ because }) => `non zoppicavano a causa ${because}, o solo a volte o solo all'inizio`,
  work: () => "riuscivano a fare il lavoro di sempre e le faccende di casa con poco o nessun dolore",
  giveway: () => "non avevano mai, o solo ogni tanto, la sensazione che il ginocchio potesse cedere",
  socks: () => "riuscivano a infilarsi calzini, calze o collant senza aiuto",
  shop: () => "riuscivano a fare la spesa per la casa senza aiuto",
  stairs: ({ at }) => `riuscivano a ${at === JOINT.knee.at ? "scendere" : "salire"} una rampa di scale`,
  better: ({ at }) => `hanno detto che i loro problemi ${at} andavano molto meglio di prima`,
  result: () => "hanno definito il risultato buono, molto buono o eccellente",
  again: ({ same }) => `avevano avuto un'altra operazione ${same}`,
  readmitted: () => "erano tornate in ospedale dopo l'operazione",
  wound: () => "hanno riferito problemi con la ferita",
  urine: () => "hanno riferito problemi urinari",
  bleeding: () => "hanno riferito sanguinamenti",
  allergy: () => "hanno riferito un'allergia o una reazione a un farmaco",
};

export default {
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ kind, joint }) => `${kind === "worry" ? "secondo quanto hanno raccontato " : ""}circa sei mesi dopo una protesi ${JOINT[joint].at}`,

  likeYou: (n, could, when) => `Su 100 persone che partivano come lei, ${n} ${could}, ${when}.`,
  everyone: (n, could, when) => `Su 100 persone, ${n} ${could}, ${when}.`,
  there: (n, place, could, when) => `Su 100 persone operate a ${place}, ${n} ${could}, ${when}.`,
  england: (n) => `In tutta l'Inghilterra erano ${n} su 100.`,
  inEngland: (n, could) => `In tutta l'Inghilterra, su 100 persone, ${n} ${could}.`,
  compared: (n, could, all) => `Su 100 persone che partivano come lei, ${n} ${could}. Fra tutte le persone erano ${all} su 100.`,

  notAForecast: "È quello che è successo ad altri, non quello che succederà a lei.",
  tooFew: "Troppo poche persone partivano come lei per dire qualcosa di affidabile, quindi questa cifra riguarda tutti.",
  tooFewThere: (place) => `Troppo poche persone operate a ${place} hanno risposto a questo per dire qualcosa di affidabile.`,
  notUsed: (place) => `Le risposte delle persone operate a ${place} non si usano per questo, perché qualcosa è andato storto quando sono state registrate.`,
  unreadable: "In questo momento non si possono leggere le cifre di quell'ospedale. Riprovi fra poco.",
  noneReadable: "In questo momento non si può leggere nessuna cifra. Riprovi fra poco.",

  helpNow: "Se qualcuno è in pericolo adesso, chiami il 999 (fuori dal Regno Unito, il suo numero di emergenza), o il 111 se non è sicuro. Se ha bisogno di parlare con qualcuno, chiami i Samaritans al 116 123, gratis, giorno e notte.",
  whatThisIs: "Questa pagina mostra com'è andata a persone in Inghilterra che hanno ricevuto un'anca o un ginocchio nuovo. Mi dica che cosa vuole poter fare di nuovo, e veda quante persone su 100 come lei ci riuscivano.",
  whereFrom: "In Inghilterra il NHS ha fatto le stesse domande prima di una prima protesi d'anca o di ginocchio e circa sei mesi dopo. NHS England pubblica le risposte senza nomi, e questa pagina le conta: operazioni da aprile 2022 a marzo 2024.",
  whoseIsIt: "Questa è una pagina indipendente: non la gestisce il NHS, e nessun ospedale l'ha controllata. Conta le risposte che i pazienti hanno dato al NHS.",
  whoAmI: "Sono un'IA, non una persona né un medico. Posso mostrarle com'è andata ad altri e aiutarla a scrivere le domande per il suo chirurgo.",
  whoSees: "Quello che tocca resta in questa pagina. Quello che scrive va all'IA che le risponde, e le chiedo prima di mandare qualcosa a un altro sito.",
  nobodyCounted: "Questo qui non l'ha contato nessuno. Il suo chirurgo può dirle qual è il rischio per chi ha la sua salute.",
  notOurs: "Questo lo decide lei con il suo chirurgo. Questa pagina mostra solo com'è andata ad altri.",

  and: "e",
  or: "o",
  heard: (words) => `Ho sentito ${words}.`,
  heardBut: (words, others) => `Ho sentito ${words}, ma a nessuno è stato chiesto di ${others}.`,
  nobodyAsked: (others) => `A nessuno è stato chiesto di ${others}.`,
  notAsked: "Questo non è stato chiesto a nessuno.",
  closest: (question, could) => `La domanda più vicina: quante persone ${could}?`,
  whichJoint: "Si tratta del ginocchio o dell'anca?",
  choice: "Se operarsi o no lo decide lei con il suo chirurgo.",
  keep: () => 'Tocchi "Keep" su ciò che è giusto.',
  nothingHeard: "Qui non ho trovato niente da contare: che cosa vorrebbe poter fare di nuovo? Se qualcuno ha bisogno di aiuto subito, chiami il 999, o il 111 se non è sicuro.",
  thereAlready: "È già nella pagina.",
  tapFirst: "Risponda prima alle domande su di lei nella pagina, toccando le risposte. Io non vedo mai quello che tocca.",
  sheetReady: "Il suo foglio è nella pagina. Lo legga, cambi quello che vuole e lo stampi.",

  askGoal: "Che cosa potrebbe renderlo più o meno probabile nel mio caso?",
  askHospital: "Com'è andata in questo alle persone come me che avete operato qui?",
  askNever: (quote) => `Ho detto: ${quote}. È realistico per me, e quando?`,
};
