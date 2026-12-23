// What the guide says in Romanian. See en.js.

const JOINT = {
  knee: { at: "la genunchi", because: "din cauza genunchiului", of: "de genunchi", same: "la același genunchi" },
  hip: { at: "la șold", because: "din cauza șoldului", of: "de șold", same: "la același șold" },
};

const COULD = {
  kneel: () => "puteau să îngenuncheze și să se ridice la loc",
  pain: ({ at }) => `nu aveau dureri ${at} sau aveau doar dureri foarte ușoare`,
  sudden: ({ at }) => `aveau dureri bruște și puternice ${at} cel mult una sau două zile în patru săptămâni`,
  night: ({ at }) => `aveau dureri ${at} în pat cel mult una sau două nopți în patru săptămâni`,
  wash: ({ at }) => `puteau să se spele și să se șteargă cu probleme mici sau fără probleme ${at}`,
  transport: ({ at }) => `puteau să urce în mașină și să coboare sau să folosească transportul public cu probleme mici sau fără probleme ${at}`,
  walk: () => "puteau să meargă mai mult de un sfert de oră până când durerea devenea puternică",
  stand: ({ at }) => `puteau să se ridice de pe scaun după masă cu dureri mici sau fără dureri ${at}`,
  limp: ({ because }) => `nu șchiopătau ${because}, sau doar uneori ori doar la început`,
  work: () => "puteau să își facă munca obișnuită și treburile casei, iar durerea îi încurca puțin sau deloc",
  giveway: () => "nu simțeau niciodată, sau doar din când în când, că genunchiul ar putea ceda",
  socks: () => "puteau să își pună șosetele sau ciorapii fără ajutor",
  shop: () => "puteau să facă fără ajutor cumpărăturile pentru casă",
  stairs: ({ at }) => `puteau să ${at === JOINT.knee.at ? "coboare" : "urce"} un rând de scări`,
  better: ({ at }) => `au spus că problemele ${at} erau mult mai mici decât înainte`,
  result: () => "au spus că rezultatul era bun, foarte bun sau excelent",
  again: ({ same }) => `fuseseră operați din nou ${same}`,
  readmitted: () => "ajunseseră din nou în spital după operație",
  wound: () => "au spus că au avut probleme cu rana",
  urine: () => "au spus că au avut probleme urinare",
  bleeding: () => "au spus că au avut sângerări",
  allergy: () => "au spus că au avut o alergie sau o reacție la un medicament",
};

export default {
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ kind, joint }) => `${kind === "worry" ? "întrebați " : ""}la aproximativ șase luni după o proteză ${JOINT[joint].of}`,

  likeYou: (n, could, when) => `Din 100 de oameni care au pornit ca dumneavoastră, ${n} ${could}, ${when}.`,
  everyone: (n, could, when) => `Din 100 de oameni, ${n} ${could}, ${when}.`,
  there: (n, place, could, when) => `Din 100 de oameni operați la ${place}, ${n} ${could}, ${when}.`,
  england: (n) => `În toată Anglia au fost ${n} din 100.`,
  inEngland: (n, could) => `În toată Anglia, din 100 de oameni, ${n} ${could}.`,
  compared: (n, could, all) => `Din 100 de oameni care au pornit ca dumneavoastră, ${n} ${could}. Din toți oamenii au fost ${all} din 100.`,

  notAForecast: "Așa a fost pentru alții, nu ce vi se va întâmpla dumneavoastră.",
  tooFew: "Prea puțini oameni au pornit ca dumneavoastră pentru a spune ceva de încredere, de aceea cifra este pentru toți.",
  tooFewThere: (place) => `Prea puțini oameni operați la ${place} au răspuns la asta pentru a spune ceva de încredere.`,
  notUsed: (place) => `Răspunsurile oamenilor operați la ${place} nu sunt folosite aici, pentru că ceva nu a mers bine când au fost înregistrate.`,
  unreadable: "Cifrele acelui spital nu pot fi citite acum. Încercați din nou peste puțin timp.",
  noneReadable: "Acum nu se poate citi nicio cifră. Încercați din nou peste puțin timp.",

  helpNow: "Dacă cineva este în pericol acum, sunați la 999 (în afara Regatului Unit, la numărul dumneavoastră de urgență) sau la 111 dacă nu sunteți sigur. Dacă aveți nevoie să vorbiți cu cineva, sunați la Samaritans, 116 123, gratuit, zi și noapte.",
  whatThisIs: "Pagina aceasta arată cum a fost pentru oameni din Anglia care au primit un șold sau un genunchi nou. Spuneți-mi ce ați vrea să puteți face din nou și vedeți câți din 100 de oameni ca dumneavoastră puteau.",
  whereFrom: "În Anglia, NHS a pus aceleași întrebări înainte de prima proteză de șold sau de genunchi și la aproximativ șase luni după. NHS England publică răspunsurile fără nume, iar pagina aceasta le numără: operații din aprilie 2022 până în martie 2024.",
  whoseIsIt: "Aceasta este o pagină independentă: nu este administrată de NHS și niciun spital nu a verificat-o. Numără răspunsurile pe care pacienții le-au dat NHS-ului.",
  whoAmI: "Sunt o inteligență artificială, nu o persoană și nici medic. Vă pot arăta cum a fost pentru alții și vă pot ajuta să scrieți întrebările pentru chirurg.",
  whoSees: "Ce atingeți rămâne pe această pagină. Ce scrieți ajunge la AI-ul care vă răspunde, iar înainte să trimit ceva către alt site vă întreb.",
  nobodyCounted: "Nimeni nu a numărat asta aici. Chirurgul vă poate spune care este riscul pentru cineva cu sănătatea dumneavoastră.",
  notOurs: "Asta decideți dumneavoastră împreună cu chirurgul. Pagina aceasta arată doar cum a fost pentru alții.",

  and: "și",
  or: "sau",
  heard: (words) => `Am auzit ${words}.`,
  heardBut: (words, others) => `Am auzit ${words}, dar nimeni nu a fost întrebat despre ${others}.`,
  nobodyAsked: (others) => `Nimeni nu a fost întrebat despre ${others}.`,
  notAsked: "Nimeni nu a fost întrebat despre asta.",
  closest: (question, could) => `Cea mai apropiată întrebare: câți oameni ${could}?`,
  whichJoint: "Este vorba despre genunchi sau despre șold?",
  choice: "Dacă vă operați sau nu decideți dumneavoastră împreună cu chirurgul.",
  keep: () => 'Atingeți "Keep" la ce este corect.',
  nothingHeard: "Nu am găsit nimic de numărat aici: ce ați vrea să puteți face din nou? Dacă cineva are nevoie de ajutor acum, sunați la 999, sau la 111 dacă nu sunteți sigur.",
  thereAlready: "Este deja pe pagină.",
  tapFirst: "Răspundeți mai întâi la întrebările despre dumneavoastră de pe pagină, atingând răspunsurile. Eu nu văd niciodată ce atingeți.",
  sheetReady: "Foaia dumneavoastră este pe pagină. Citiți-o, schimbați ce doriți și tipăriți-o.",

  askGoal: "Ce ar putea face ca acest lucru să fie mai mult sau mai puțin probabil pentru mine?",
  askHospital: "Cum a fost cu acest lucru pentru oamenii ca mine pe care i-ați operat aici?",
  askNever: (quote) => `Am spus: ${quote}. Este realist pentru mine, și când?`,
};
