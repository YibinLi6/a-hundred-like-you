// What the guide says in Romanian. See en.js.

const JOINT = {
  knee: { at: "la genunchi", because: "din cauza genunchiului", of: "de genunchi", same: "la același genunchi" },
  hip: { at: "la șold", because: "din cauza șoldului", of: "de șold", same: "la același șold" },
};

const COULD = {
  kneel: () => "puteau să îngenuncheze și să se ridice la loc cu puțină dificultate sau fără nicio dificultate",
  pain: ({ at }) => `nu aveau dureri ${at} sau aveau doar dureri foarte ușoare`,
  sudden: ({ at }) => `nu aveau junghiuri bruște ${at} sau le aveau doar una sau două zile în patru săptămâni`,
  night: ({ at }) => `nu aveau noaptea în pat dureri ${at} sau le aveau doar una sau două nopți în patru săptămâni`,
  wash: ({ because }) => `puteau să se spele și să se șteargă cu probleme foarte mici sau fără nicio problemă ${because}`,
  transport: ({ because }) => `puteau să urce în mașină și să coboare sau să folosească transportul public cu probleme foarte mici sau fără nicio problemă ${because}`,
  walk: () => "puteau să meargă mai mult de un sfert de oră fără dureri puternice",
  stand: ({ at }) => `puteau, după ce mâncau, să se ridice de pe scaun cu puțină durere sau fără nicio durere ${at}`,
  limp: ({ because }) => `nu șchiopătau ${because}, sau doar din când în când`,
  work: () => "puteau să își facă munca obișnuită și treburile casei, iar durerea îi încurca puțin sau deloc",
  giveway: () => "nu simțeau că genunchiul ar putea ceda, sau doar din când în când",
  socks: () => "puteau să își pună singuri șosetele, ciorapii sau dresurile cu puțină dificultate sau fără nicio dificultate", // not read yet
  shop: () => "puteau să facă singuri cumpărăturile pentru casă cu puțină dificultate sau fără nicio dificultate",
  stairs: ({ at }) => `puteau să ${at === JOINT.knee.at ? "coboare" : "urce"} un rând de scări cu puțină dificultate sau fără nicio dificultate`,
  better: ({ at }) => `au spus că problemele ${at} erau mult mai mici decât înainte`,
  result: () => "au spus că rezultatul era bun, foarte bun sau excelent",
  again: ({ same }) => `fuseseră deja operați din nou ${same}`,
  readmitted: () => "fuseseră deja internați din nou după operație",
  wound: () => "au spus că au avut probleme cu rana",
  urine: () => "au spus că au avut probleme urinare",
  bleeding: () => "au spus că au avut sângerări",
  allergy: () => "au spus că au avut o alergie sau o reacție la un medicament",
};

// What became of the others: first those who came close. After a worry it is everybody else.
const HARDER = ["alți {n} puteau, dar mai greu", "{n} nu puteau"];
const NOT_SO = ["la {n} nu s-a întâmplat"];
const NOT_SAID = ["{n} nu au spus asta"];
const OTHERS = {
  kneel: HARDER, shop: HARDER, socks: HARDER, stairs: HARDER, wash: HARDER, transport: HARDER,
  pain: ["alți {n} aveau dureri ușoare", "{n} aveau dureri moderate sau puternice"],
  night: ["{n} le aveau în unele nopți", "{n} le aveau în majoritatea nopților sau în fiecare noapte"],
  sudden: ["{n} le aveau în unele zile", "{n} le aveau în majoritatea zilelor sau în fiecare zi"],
  walk: ["alți {n} puteau merge între 5 și 15 minute", "{n} puteau merge doar prin casă sau deloc"],
  stand: ["alți {n} puteau, dar cu dureri moderate", "{n} aveau dureri foarte mari"],
  limp: ["{n} șchiopătau des", "{n} șchiopătau în cea mai mare parte a timpului sau tot timpul"],
  work: ["la {n} durerea încurca moderat treburile", "la {n} le încurca foarte mult sau complet"],
  giveway: ["{n} simțeau asta des", "{n} simțeau asta în cea mai mare parte a timpului sau tot timpul"],
  better: ["alți {n} au spus că erau puțin mai mici", "{n} au spus că erau la fel sau mai mari"],
  wound: NOT_SAID, urine: NOT_SAID, bleeding: NOT_SAID, allergy: NOT_SAID,
  result: ["{n} au spus că era acceptabil", "{n} au spus că era slab"],
};

// How the age mattered, where it did.
const BY_AGE = { young: ", iar sub 60 de ani această cifră era puțin mai mică", old: ", iar de la 80 de ani în sus această cifră era puțin mai mică", each: ", iar această pagină poate număra această cifră pentru fiecare vârstă", none: "" };

export default {
  label: { knee: "Proteză de genunchi", hip: "Proteză de șold" },
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ kind, joint }) => `${kind === "worry" ? "întrebați " : ""}la aproximativ șase luni după o proteză ${JOINT[joint].of}`,
  others: ({ id, joint }) => OTHERS[id.slice(joint.length + 1)] ?? NOT_SO,

  likeYou: (n, could, when) => `${n} din 100 de oameni care înainte de operație erau într-o situație asemănătoare cu a dumneavoastră ${could}, ${when}.`, // not read yet
  everyone: (n, could, when) => `Din 100 de oameni, ${n} ${could}, ${when}.`,
  there: (n, place, could, when) => `Din 100 de oameni operați la ${place}, ${n} ${could}, ${when}.`,
  inEngland: (n, could) => `În toată Anglia, din 100 de oameni, ${n} ${could}.`,
  compared: (n, could, all) => `${n} din 100 de oameni care înainte de operație erau într-o situație asemănătoare cu a dumneavoastră ${could}. La toți oamenii la un loc, cifra a fost ${all} din 100.`, // not read yet

  between: [", ", ", iar ", "."],
  thanBefore: ["pentru {n} din 100 a fost mai bine decât înainte de operație", "pentru {n} a fost la fel", "pentru {n} a fost mai rău", "pentru {n} din 100 a fost la fel ca înainte de operație", "pentru nimeni nu a fost mai rău"],
  worseFirst: (joint) => [`au spus că problemele ${JOINT[joint].at} erau la fel ca înainte sau mai mari`, "{n} au spus că erau mult mai mici"],

  within: (usual, low, high) => `O cifră ca aceasta poate apărea și numai din întâmplare: ${usual}, iar numai din întâmplare, cele mai multe spitale cu atâtea răspunsuri ar fi între ${low} și ${high}.`, // not read yet
  outside: (usual, low, high) => `Rareori se ajunge atât de departe numai din întâmplare: ${usual}, iar numai din întâmplare, cele mai multe spitale cu atâtea răspunsuri ar fi între ${low} și ${high}, dar nu toate.`, // not read yet
  far: (usual, low, high) => `Numai întâmplarea cu greu explică diferența: ${usual}, iar numai din întâmplare, cele mai multe spitale cu atâtea răspunsuri ar fi între ${low} și ${high}.`, // not read yet
  usual: (n, alike) => `${alike ? "într-o situație asemănătoare înainte de operație, cifra obișnuită ar fi" : "în toată Anglia, cifra obișnuită este"} ${n} din 100`, // not read yet
  form: (usual) => `${usual}, dar diferența poate veni de la formular: multe formulare ale acestui spital par să fi fost adunate altfel.`,
  noUsual: "Această pagină nu poate spune ce ar fi obișnuit acolo, așa că cifra singură spune puțin.",
  everybodyThere: "Această cifră este pentru toți cei care au răspuns acolo, luați la un loc. Niciun site de spital nu o arată doar pentru o parte dintre ei, pentru că așa cineva ar putea fi recunoscut.",

  topics: { now: "cum era înainte de operație", disability: "dacă există sau nu un handicap", conditions: "alte boli", sex: "sexul (femeie sau bărbat)", long: "de cât timp exista problema", anxious: "stările de neliniște sau de tristețe" }, // not read yet
  sameAnswers: (n, topics) => `Dintre oamenii care au răspuns, ${n} au dat aceleași răspunsuri ca dumneavoastră despre: ${topics}.`,
  everybody: (n, joint) => `Sunt toți oamenii cu un ${{ knee: "genunchi", hip: "șold" }[joint]} nou care au răspuns la această întrebare: ${n}.`,
  ages: ({ joint, byAge }) => `Cei mai mulți oameni cu un ${{ knee: "genunchi", hip: "șold" }[joint]} nou aveau între 60 și 79 de ani${BY_AGE[byAge]}.`,

  wentWrong: ({ when, joint, wound, urine, allergy, bleeding, readmitted, again }) =>
    `${when}, ${wound} din 100 de oameni au spus că au avut probleme cu rana, ${urine} probleme urinare, ${allergy} o reacție la un medicament și ${bleeding} sângerări; ${readmitted} ajunseseră din nou în spital, iar ${again} fuseseră deja operați din nou ${JOINT[joint].same}.`,
  withHips: (figures) => `Cu un șold nou au fost ${figures}, iar câți au murit nu a numărat nimeni aici.`,
  notCounted: "Nimeni nu a numărat aici câți au murit sau cum a fost pentru cei care nu au răspuns.",

  notAForecast: "Este ce li s-a întâmplat altora, nu ce vi se va întâmpla dumneavoastră.",
  tooFew: "Au fost prea puțini oameni într-o situație asemănătoare cu a dumneavoastră înainte de operație pentru a vă putea da o cifră de încredere, de aceea aceasta este cifra pentru toți.", // not read yet
  tooFewThere: (place) => `Prea puțini oameni operați la ${place} au răspuns la asta pentru a spune ceva de încredere.`,
  notUsed: (place) => `Răspunsurile oamenilor operați la ${place} nu sunt folosite aici, pentru că ceva nu a mers bine când au fost înregistrate.`,
  unreadable: "Cifrele acelui spital nu pot fi citite acum. Încercați din nou peste puțin timp.",
  noneReadable: "Acum nu se poate citi nicio cifră. Încercați din nou peste puțin timp.",
  missing: (regions) => `Aici nu sunt numărate ${regions}: cifrele de acolo nu pot fi folosite acum.`,
  notSent: (site) => `Nu s-a trimis nimic, așa că nu știu ce ar spune acel site. Mă puteți întreba din nou sau puteți deschide singur pagina lui: ${site}.`,
  noAnswer: (site) => `Acel site nu a răspuns, așa că nu știu ce ar spune. Încercați din nou peste puțin timp sau deschideți singur pagina lui: ${site}.`,
  tooMuch: (site) => `${/^Punctul /.test(site) ? "" : "Site-ul "}${site} voia să folosească inteligența artificială mai mult decât merită o întrebare, așa că l-am oprit. Îi puteți deschide pagina chiar dumneavoastră.`, // not read yet
  noHospital: "Nu ați ales niciun spital, așa că nu a fost întrebat nimeni. Întrebați-mă din nou când vreți să alegeți unul.",
  takeToo: "Atunci luați și această fișă.",
  notNeeded: "Atunci nu aveți nevoie de acea fișă.",

  desks: { evidence: "Punctul de informare despre studii", recovery: "Punctul de informare despre recuperare", hospital: (place) => `Punctul de informare pentru ${place}` },
  says: (site) => `${site} spune:`,
  othersSay: (site) => `${site}, un site care nu este al nostru, spune:`,
  nothingThere: (site) => `${site} nu are nimic despre asta.`,
  mayKnow: "Poate că știe chirurgul sau fizioterapeutul dumneavoastră.", // not read yet

  whenIsIt: "În ce lună este operația?",
  whichMonth: "La ce lună vă referiți?",
  byThen: (planned, then) => `După o operație în ${planned}, se poate încerca îngenuncherea cel mai devreme în ${then}.`,
  askSowClock: "Sow Clock, site-ul altei echipe, are o listă cu ce se poate semăna și când, iar acolo ajunge doar cererea pentru această listă. Să întreb?",
  isAskingSowClock: "Întreb site-ul Sow Clock.",
  sown: (month, isBefore, plants) => `Pentru ${month}, ${isBefore ? "înainte de" : "după"} ultimul îngheț, lista Sow Clock include următoarele, cu numărul de zile până la prima recoltă: ${plants.join(", ")}.`,
  plant: (name, from, to) => `${name} (de la ${from} la ${to})`,
  plants: { "bush-bean": "fasole", sunflower: "floarea-soarelui", basil: "busuioc", zucchini: "dovlecei", cucumber: "castraveți", pumpkin: "dovleci", "sweet-corn": "porumb dulce", pea: "mazăre", carrot: "morcovi", lettuce: "salată", radish: "ridichi", spinach: "spanac", kale: "varză kale" },

  whomToCall: "Durere în piept, respirație grea sau o căzătură urâtă: sunați la 999. Orice altceva care nu poate aștepta: sunați la 111.", // written by an AI, checked by another one, no person has read it
  whatThisIs: "Pagina aceasta arată cum a fost pentru oameni din Anglia care au primit un șold sau un genunchi nou. Spuneți-mi ce ați vrea să puteți face din nou și vedeți câți din 100 de oameni care înainte de operație erau într-o situație asemănătoare cu a dumneavoastră puteau după aceea.", // not read yet
  whereFrom: "În Anglia, NHS a pus aceleași întrebări înainte de prima proteză de șold sau de genunchi și la aproximativ șase luni după. NHS England publică răspunsurile fără nume, iar pagina aceasta le numără: operații din aprilie 2022 până în martie 2025.",
  whoseIsIt: "Acesta nu este NHS: este o pagină independentă, pe care niciun spital nu o administrează și nu a verificat-o. Numără răspunsurile pe care pacienții le-au dat NHS-ului și nu vinde nimic.",
  whoAmI: "Sunt un program de calculator, o inteligență artificială, nu o persoană și nici medic. Vă pot arăta cum a fost pentru alții și vă pot ajuta să scrieți întrebările pentru chirurg.",
  whoSees: "Când AI-ul este pornit, citește ce scrieți și obiectivele din lista dumneavoastră. Răspunsurile despre dumneavoastră nu părăsesc niciodată această pagină, iar înainte să trimit ceva către alt site vă întreb.",
  aboutDesks: "Fiecare punct de informare este un mic site al nostru care vorbește pentru oamenii operați la un spital. Când vă uitați la un obiectiv, numără toate împreună.",
  whoRuns: (all) => `Niciun spital nu îl administrează încă pe al lui. Noi le-am făcut pe toate${all ? ` cele ${all}` : ""} dintr-o listă publică, așa că știm ce este în fiecare tabel. Când spitalele le vor administra pe ale lor, nimeni nu va putea citi niciunul dintre aceste tabele, nici noi.`,
  neverCounts: "Un AI poate inventa lucruri, de aceea aici găsește cuvintele și nu numără niciodată: pagina însăși numără răspunsurile pe care le-au dat oamenii.", // not read yet
  crossesOut: "Pagina caută cifrele pe care le inventează un AI și le taie.", // not read yet
  withoutAi: "Puteți opri AI-ul și puteți continua atingând butoanele: pagina numără la fel.", // not read yet
  hidesTables: "Site-ul fiecărui spital își ascunde tabelul sub numere aleatorii și se poate citi doar suma unei regiuni întregi.", // not read yet
  whatAgentsAre: "Un agent este un AI cu o singură sarcină: aici unul găsește obiectivele dumneavoastră, unul e atent la urgențe, unul scrie întrebări pentru chirurg, iar eu, ghidul, întreb agenții altor site-uri.", // not read yet
  othersCanAsk: "Și agentul altui site ne poate întreba: dați-i adresa noastră, iar agentul nostru răspunde acolo, în browserul vizitatorului. Pe prima noastră pagină, \"How to ask us\" spune cum.", // not read yet
  codeIsOpen: "Totul aici este deschis: \"Source code\", în josul primei noastre pagini, duce la cod, iar oricine îl poate folosi sub licența Apache.", // not read yet
  assistants: "Și un asistent AI care știe să folosească servere MCP ne poate întreba, iar codul nostru sursă spune cum. A mers cu două AI, dar nimeni nu a încercat încă cu ChatGPT sau Claude.", // not read yet
  whoToTalkTo: "Medicul de familie și spitalul sunt acolo pentru asta: întrebați la spital pe cine să sunați dacă vă îngrijorează ceva. Dacă nu știți sigur dacă poate aștepta, sunați la 111.", // not read yet
  howToJoin: "Un spital numără răspunsurile pacienților săi cu setul nostru și pune online un mic site propriu. Pe prima noastră pagină, \"Run a desk of your own\" arată cum.", // not read yet
  areReal: "Spitalele sunt reale, iar cifrele vin din ce au spus pacienții la NHS. Micile site-uri ale spitalelor le-am făcut noi, și niciun spital nu îl administrează încă pe al lui.", // not read yet
  checkIt: "Puteți verifica singur: la \"Check our work\", pe prima noastră pagină, numărați din nou o cifră sau puneți un spital să mintă.", // not read yet
  falseTable: "Când un spital dă un tabel fals, pagina lasă deoparte regiunea lui dacă aceasta nu se potrivește cu celelalte. O minciună mai mică tot se strecoară.", // not read yet
  sheetToSend: "Foaia dumneavoastră este pe pagină. Citiți-o, schimbați ce doriți și apoi copiați sau distribuiți textul.", // not read yet
  changeAnswers: "Lângă cifră, atingeți cuvintele care nu sunt corecte, iar pagina numără din nou. Pentru a reveni un pas înapoi, folosiți butonul Înapoi al browserului.", // not read yet
  howToStartAgain: "Atingeți \"A Hundred Like You\" sus, apoi \"Start again\". Asta șterge tot ce ați spus și ați atins.", // not read yet
  howToListen: "Atingeți \"Read this aloud\" sub cifră. Citirea este în engleză.", // not read yet
  howToEnlarge: "Pe telefon, depărtați două degete pe pagină; pe calculator, țineți apăsat Ctrl sau Cmd și apăsați tasta plus.", // not read yet
  anyLanguage: "Scrieți în limba dumneavoastră, iar eu răspund în ea. În spaniolă și în chineză se schimbă și toată pagina, iar în română propozițiile cele mai importante stau sub cele englezești.", // not read yet
  oneMoreGoal: "Spuneți-mi ce altceva vreți să faceți din nou, și adaug pe lista dumneavoastră.", // not read yet
  thePicture: "Desenul arată o sută de oameni, iar cei în culori sunt cei pe care îi numără cifra. Cei care reușeau cu mai multă greutate sunt într-o lumină mai palidă, iar ceilalți în umbră.", // not read yet
  howAgentsTalk: "Întrebați-mă ce ajută după operație și priviți: îi scriu agentului altui site, care știe mai multe, iar dumneavoastră vedeți fiecare cuvânt înainte să plece. Răspunsul vine înapoi cu sursa lui.", // not read yet
  whyAHundred: "O sută de oameni sunt mai ușor de imaginat decât niște cifre, așa că pagina arată câți dintre ei puteau.", // not read yet
  leaveOneOut: "Mergeți înapoi cu butonul Înapoi al browserului până vedeți lista și atingeți \"Not this\" lângă obiectiv.", // not read yet
  anyDevice: "Această pagină merge în browserul telefonului, al tabletei sau al calculatorului și nu trebuie instalat nimic.", // not read yet
  otherSites: (all) => `Există câte un mic site pentru fiecare ${all ? `dintre cele ${all} de spitale` : "spital"}, unul despre studii și unul despre recuperare, toate făcute de noi. Dacă spuneți da, pot întreba și trei site-uri ale altor echipe: CiteGuard despre studii, Endpoint Primer despre cuvintele din cercetare și Sow Clock despre semănat.`, // not read yet
  noCookies: "Aici nu există conturi și nici cookie-uri, iar vizita dumneavoastră nu este numărată.", // not read yet
  slow: "M-am ghidat după cuvinte-cheie, pentru că inteligența artificială este lentă acum.", // not read yet
  noAi: "Fără AI, am căutat cuvintele pe care le cunosc.",
  needsAi: "Fără un AI nu pot răspunde la asta.",
  askLater: "Întrebați-mă din nou mai târziu, vă rog.",
  setOneUp: "Puteți configura unul sau puteți continua atingând butoanele.",
  inEnglish: "Acest text este în engleză. Fără un AI nu îl pot traduce.",
  byWords: "Am căutat cuvinte-cheie în ce ați scris.",
  check: "Vă rog să verificați.",
  leaveOut: "Scoateți ce nu se potrivește, apoi mergeți mai departe.",
  nothingNew: "Am căutat cuvinte-cheie în ce ați scris și nu am găsit nimic nou.",
  noGoal: "Nu am găsit niciun obiectiv în asta. Atingeți ce este important pentru dumneavoastră sau spuneți cu alte cuvinte.",
  otherFigure: "De aici nimeni nu poate spune cum a fost calculată cealaltă cifră.",
  onlyThen: "După operație s-a întrebat o singură dată, la aproximativ șase luni, așa că pagina aceasta nu poate spune cum este mai devreme sau mai târziu.",
  whateverHealth: "Cifrele acestea nu spun cum este cu o boală sau alta. Chirurgul vă poate spune mai multe despre cineva cu sănătatea dumneavoastră.",
  ownWords: "Sunt răspunsurile oamenilor înșiși, nu ce a constatat un medic, și nimeni nu a fost întrebat de ce.",
  abroad: "Aici sunt numărate doar operații plătite de NHS în Anglia, așa că pagina aceasta nu poate spune cum este în altă țară.",
  partial: "Datele nu spun care proteze de genunchi au fost parțiale, așa că nimeni nu le poate număra aici. Chirurgul știe despre care este vorba.",
  both: "Pagina aceasta numără operații, așa că cineva care a avut două poate apărea de două ori. Datele nu spun cine este.",
  otherJoint: "Nimeni nu a fost întrebat dacă îl doare și altă articulație. Cifrele sunt despre articulația operată.",
  redone: "Aici sunt numărate doar primele operații, așa că pagina aceasta nu poate spune cum este când o proteză se schimbă din nou.",
  paid: "Aici sunt numărate doar operații plătite de NHS, oriunde au fost făcute.",
  waiting: "Toți cei numărați aici au fost operați, așa că pagina aceasta nu poate spune ce s-ar întâmpla dacă se așteaptă.",
  whoAnswered: "Cam una din patru persoane a spus NHS-ului cum i-a mers; doar aceste persoane sunt numărate aici, și nimeni nu știe cum le merge celorlalte.", // not read yet
  ifTheyDidWorse: (worse, everyone) => `Dacă le-ar fi mers mai rău în aceeași măsură ca celor care au avut nevoie de ajutor la formular, ar fi ${worse} din 100 pentru toți, și nu ${everyone}.`,
  howSure: "Partea \"How sure is this?\" de pe pagină spune mai multe.",
  itsRange: "Intervalul din jurul acestei cifre, și cum l-am calculat, este în partea \"How sure is this?\" de pe pagină.", // not read yet
  nobodyCounted: "Nimeni nu a numărat asta aici. Chirurgul vă poate spune care este riscul pentru cineva cu sănătatea dumneavoastră.",
  sorry: "Îmi pare foarte rău.",
  lasts: "Nimeni nu a fost întrebat cât ține o proteză. Chirurgul vă poate spune ce se știe despre asta.",
  notOurs: "Asta decideți dumneavoastră împreună cu chirurgul. Pagina aceasta arată doar cum a fost pentru alții.",
  noRanking: "Această pagină nu știe nimic despre un anumit chirurg și nu face un clasament al spitalelor. Spuneți-mi care este spitalul dumneavoastră și pot întreba cum a fost pentru persoanele operate acolo.",
  noCoward: "Nu este lașitate să vă gândiți bine înainte de o operație. Nu pot spune cine are dreptate, dar vă pot arăta cum a fost pentru alții sau vă pot ajuta să notați ce să întrebați chirurgul.",
  afraid: "Nu este nicio rușine să vă fie teamă de o operație. Vă pot arăta cum a fost pentru alții sau vă pot ajuta să notați ce să întrebați chirurgul.",

  onTheCards: "Fiecare fișă spune câte persoane au fost incluse în studiu și ce să aveți în vedere.",
  askCiteGuard: "CiteGuard, site-ul altei echipe, poate verifica dacă un studiu a fost retras, iar acolo ajung doar numerele studiilor. Să întreb?",
  isLooking: "CiteGuard verifică.",
  notWithdrawn: (n, name) => (n === 1 ? `Acest studiu nu a fost retras: ${name}.` : `Niciunul dintre aceste ${n}${n % 100 >= 20 || n % 100 === 0 ? " de" : ""} studii nu a fost retras.`),
  withdrawn: (name) => `Acest studiu a fost retras: ${name}. Nu vă bazați pe el.`,
  lookedOn: (day) => `CiteGuard, site-ul altei echipe, a verificat pe ${day}.`,
  citesWithdrawn: (name) => `Acest studiu (${name}) citează o lucrare care a fost retrasă, dar asta, în sine, nu înseamnă că studiul este greșit.`,
  halfLooked: "Nu a putut căuta de fiecare dată în ambele registre de cercetare.",
  noWordOn: (n) => (n === 1 ? "Nu a dat niciun răspuns despre încă un studiu, iar asta nu spune nimic despre el." : `Nu a dat niciun răspuns despre alte ${n}${n % 100 >= 20 || n % 100 === 0 ? " de" : ""} studii, iar asta nu spune nimic despre ele.`),
  noCiteGuard: "CiteGuard nu poate fi accesat acum, iar asta nu spune nimic despre studii.",

  and: "și",
  or: "sau",
  heard: (words) => `Am auzit ${words}.`,
  heardBut: (words, others) => `Am auzit ${words}, dar nimeni nu a fost întrebat despre ${others}.`,
  nobodyAsked: (others) => `Nimeni nu a fost întrebat despre ${others}.`,
  notAsked: "Nimeni nu a fost întrebat despre asta.",
  onlyThere: { kneel: "dacă puteau să îngenuncheze", giveway: "dacă simțeau că genunchiul ar putea ceda", sudden: "dacă aveau dureri bruște și puternice", socks: "dacă puteau să își pună singuri șosetele, ciorapii sau dresurile" }, // not read yet
  notWith: (joint, topics) => `Oamenii cu un ${{ knee: "genunchi", hip: "șold" }[joint]} nou nu au fost întrebați ${topics}.`,
  whatElse: "Ce altceva contează pentru dumneavoastră?",
  closest: (question, could) => `Cea mai apropiată întrebare: câți oameni ${could}?`,
  whichJoint: "Este vorba despre genunchi sau despre șold?",
  choice: "Dacă vă operați sau nu decideți dumneavoastră împreună cu chirurgul.",
  ifRight: "Dacă este corect, mergeți mai departe.",
  onePerson: "Mă pot ocupa doar de câte o persoană pe rând.", // not read yet
  forAnother: "Pentru altcineva, începeți din nou și scrieți doar despre acea persoană.", // not read yet
  nothingHeard: "Nu am găsit nimic de numărat aici: ce ați vrea să puteți face din nou?",
  ifHelpIsNeeded: "Dacă cineva are nevoie de ajutor acum, sunați la 999. Orice altceva care nu poate aștepta: sunați la 111.", // not read yet
  thereAlready: "Este deja pe pagină.",
  ofEveryone: "Asta este pentru toți.",
  thenLikeYou: "Pentru a vedea cum a fost la oameni care înainte de operație erau într-o situație asemănătoare cu a dumneavoastră, răspundeți la întrebările despre dumneavoastră de pe pagină, atingând răspunsurile.", // not read yet
  tapFirst: "Răspundeți mai întâi la întrebările despre dumneavoastră de pe pagină, atingând răspunsurile. Acele răspunsuri nu părăsesc niciodată pagina.",
  sheetReady: "Foaia dumneavoastră este pe pagină. Citiți-o, schimbați ce doriți și tipăriți-o.",
  whatAgain: "Ce ați vrea să puteți face din nou?",
  whatNext: "Puteți să vă uitați la alt obiectiv, să mă întrebați ce ajută sau cum a fost la spitalul dumneavoastră, ori să cereți o foaie pentru programare.",

  askGoal: "Ce ar putea face ca acest lucru să fie mai mult sau mai puțin probabil pentru mine?",
  askHospital: "Cum a fost cu acest lucru pentru oamenii ca mine pe care i-ați operat aici?",
  askNever: (quote) => `Am spus: ${quote}. Este realist pentru mine, și când?`,
};
