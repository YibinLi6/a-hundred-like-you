// What the guide says in German. See en.js.

const JOINT = {
  knee: { inside: "im Knie", goes: "ihrem Knie", withIt: "mit dem Knie", because: "wegen des Knies", pain: "Knieschmerzen", trouble: "Kniebeschwerden", same: "am selben Knie", joint: "Kniegelenks" },
  hip: { inside: "in der Hüfte", goes: "ihrer Hüfte", withIt: "mit der Hüfte", because: "wegen der Hüfte", pain: "Hüftschmerzen", trouble: "Hüftbeschwerden", same: "an derselben Hüfte", joint: "Hüftgelenks" },
};

const COULD = {
  kneel: () => "konnten sich mit wenig oder keiner Mühe hinknien und wieder aufstehen",
  pain: ({ inside }) => `hatten keine oder nur sehr leichte Schmerzen ${inside}`,
  sudden: ({ pain }) => `hatten keine plötzlichen, stechenden ${pain}, oder nur an ein oder zwei Tagen in vier Wochen`,
  night: ({ pain }) => `hatten nachts im Bett keine ${pain}, oder nur in ein oder zwei Nächten in vier Wochen`,
  wash: ({ withIt }) => `konnten sich waschen und abtrocknen und hatten dabei kaum oder keine Mühe ${withIt}`,
  transport: ({ withIt }) => `konnten in ein Auto ein- und aussteigen oder mit Bus und Bahn fahren und hatten dabei kaum oder keine Mühe ${withIt}`,
  walk: () => "konnten länger als eine Viertelstunde ohne starke Schmerzen gehen",
  stand: ({ inside }) => `konnten nach dem Essen vom Stuhl aufstehen und hatten dabei kaum oder keine Schmerzen ${inside}`,
  limp: ({ because }) => `hinkten ${because} nicht, oder nur ab und zu`,
  work: () => "konnten ihre übliche Arbeit und den Haushalt machen, und Schmerzen störten dabei kaum oder nicht",
  giveway: () => "hatten nicht das Gefühl, dass das Knie nachgeben könnte, oder nur ab und zu",
  socks: () => "konnten sich mit wenig oder keiner Mühe selbst Socken, Strümpfe oder eine Strumpfhose anziehen",
  shop: () => "konnten die Einkäufe für den Haushalt mit wenig oder keiner Mühe allein erledigen",
  stairs: ({ inside }) => `konnten mit wenig oder keiner Mühe eine Treppe ${inside === JOINT.knee.inside ? "hinuntergehen" : "hinaufgehen"}`,
  better: ({ goes }) => `sagten, ${goes} gehe es viel besser als vorher`,
  result: () => "nannten das Ergebnis gut, sehr gut oder ausgezeichnet",
  again: ({ same }) => `waren inzwischen schon noch einmal ${same} operiert worden`,
  readmitted: () => "waren seit der Operation noch einmal im Krankenhaus gewesen",
  wound: () => "berichteten von Problemen mit der Wunde",
  urine: () => "berichteten von Problemen beim Wasserlassen",
  bleeding: () => "berichteten von Blutungen",
  allergy: () => "berichteten von einer Allergie oder Reaktion auf ein Medikament",
};

// What became of the others: first those who came close. After a worry it is everybody else.
const HARDER = ["{n} weitere konnten es, aber mit mehr Mühe", "{n} konnten es nicht"];
const NOT_SO = ["bei {n} war das nicht so"];
const NOT_SAID = ["{n} berichteten nicht davon"];
const OTHERS = {
  kneel: HARDER, shop: HARDER, socks: HARDER, stairs: HARDER, wash: HARDER, transport: HARDER,
  pain: ["{n} weitere hatten leichte Schmerzen", "{n} hatten mäßige oder starke Schmerzen"],
  night: ["{n} hatten sie in manchen Nächten", "{n} hatten sie in den meisten Nächten oder jede Nacht"],
  sudden: ["{n} hatten sie an manchen Tagen", "{n} hatten sie an den meisten Tagen oder jeden Tag"],
  walk: ["{n} weitere konnten 5 bis 15 Minuten gehen", "{n} konnten nur in der Wohnung oder gar nicht gehen"],
  stand: ["{n} weitere konnten es, aber mit mäßigen Schmerzen", "{n} hatten sehr starke Schmerzen"],
  limp: ["{n} hinkten oft", "{n} hinkten meistens oder immer"],
  work: ["bei {n} störte der Schmerz mäßig", "bei {n} störte er sehr oder völlig"],
  giveway: ["{n} hatten es oft", "{n} hatten es meistens oder immer"],
  better: ["{n} weitere sagten, es gehe etwas besser", "{n} sagten, es sei gleich geblieben oder schlechter geworden"],
  wound: NOT_SAID, urine: NOT_SAID, bleeding: NOT_SAID, allergy: NOT_SAID,
  result: ["{n} nannten es mittelmäßig", "{n} nannten es schlecht"],
};

// How the age mattered, where it did.
const BY_AGE = { young: ", und bei den unter 60-Jährigen war diese Zahl etwas niedriger", old: ", und ab 80 Jahren war diese Zahl etwas niedriger", each: ", und diese Seite kann diese Zahl für jedes Alter einzeln zählen", none: "" };

export default {
  label: { knee: "Neues Knie", hip: "Neue Hüfte" },
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ kind, joint }) => `${kind === "worry" ? "befragt " : ""}etwa sechs Monate nach dem Einsetzen eines neuen ${JOINT[joint].joint}`,
  others: ({ id, joint }) => OTHERS[id.slice(joint.length + 1)] ?? NOT_SO,

  likeYou: (n, could, when) => `${n} von 100 Menschen, denen es vor der Operation ähnlich ging wie Ihnen, ${could}, ${when}.`, // not read yet
  everyone: (n, could, when) => `${n} von 100 Menschen ${could}, ${when}.`,
  there: (n, place, could, when) => `${n} von 100 Menschen, die in ${place} operiert wurden, ${could}, ${when}.`,
  inEngland: (n, could) => `${n} von 100 Menschen in ganz England ${could}.`,
  compared: (n, could, all) => `${n} von 100 Menschen, denen es vor der Operation ähnlich ging wie Ihnen, ${could}. Bei allen zusammen waren es ${all} von 100.`, // not read yet

  between: [", ", ", und ", "."],
  thanBefore: ["bei {n} von 100 war es besser als vor der Operation", "bei {n} war es gleich", "bei {n} war es schlechter", "bei {n} von 100 war es so wie vor der Operation", "bei niemandem war es schlechter"],
  worseFirst: (joint) => [`sagten, ihre ${JOINT[joint].trouble} seien gleich geblieben oder schlechter geworden`, "{n} nannten sie viel besser"],

  within: (usual, low, high) => `So eine Zahl kann allein durch Zufall entstehen, denn ${usual}, und allein durch Zufall liegen die meisten Krankenhäuser mit so vielen Antworten zwischen ${low} und ${high}.`, // not read yet
  outside: (usual, low, high) => `So eine Zahl entsteht nicht oft allein durch Zufall, denn ${usual}, und allein durch Zufall liegen die meisten Krankenhäuser mit so vielen Antworten zwischen ${low} und ${high}, aber nicht alle.`, // not read yet
  far: (usual, low, high) => `Zufall allein erklärt den Unterschied kaum, denn ${usual}, und durch Zufall liegen die meisten Krankenhäuser mit so vielen Antworten zwischen ${low} und ${high}.`, // not read yet
  usual: (n, alike) => `${alike ? "bei ähnlicher Ausgangslage vor der Operation" : "in ganz England"} sind ${n} von 100 üblich`, // not read yet
  form: (usual) => `${usual}, aber der Unterschied kann vom Formular kommen: Viele Bögen dieses Krankenhauses wurden offenbar auf andere Weise eingesammelt.`,
  noUsual: "Diese Seite kann nicht sagen, was dort üblich wäre, deshalb sagt die Zahl allein wenig.",
  everybodyThere: "Diese Zahl gilt für alle zusammen, die dort geantwortet haben. Keine Klinikseite nennt sie nur für einen Teil von ihnen, weil man sonst jemanden erkennen könnte.",

  topics: { now: "wie es vor der Operation war", disability: "eine Behinderung oder keine", conditions: "andere Krankheiten", sex: "ob Frau oder Mann", long: "wie lange es das Problem schon gab", anxious: "ob sie ängstlich oder niedergeschlagen waren" },
  sameAnswers: (n, topics) => `Das sind ${n} Menschen, die hierzu dasselbe geantwortet haben wie Sie: ${topics}.`,
  everybody: (n, joint) => `Das sind alle mit ${{ knee: "einem neuen Knie", hip: "einer neuen Hüfte" }[joint]}, die diese Frage beantwortet haben: ${n} Menschen.`,
  ages: ({ joint, byAge }) => `Die meisten Menschen mit ${{ knee: "einem neuen Knie", hip: "einer neuen Hüfte" }[joint]} waren zwischen 60 und 79 Jahre alt${BY_AGE[byAge]}.`,

  wentWrong: ({ when, joint, wound, urine, allergy, bleeding, readmitted, again }) =>
    `${when} berichteten ${wound} von 100 Menschen von Problemen mit der Wunde, ${urine} von Problemen beim Wasserlassen, ${allergy} von einer Reaktion auf ein Medikament und ${bleeding} von Blutungen; ${readmitted} waren wieder im Krankenhaus gewesen, und ${again} waren ${JOINT[joint].same} noch einmal operiert worden.`,
  withHips: (figures) => `Bei einer neuen Hüfte waren es ${figures}, und wie viele gestorben sind, hat hier niemand gezählt.`,
  notCounted: "Wie viele gestorben sind und wie es denen ging, die nicht geantwortet haben, hat hier niemand gezählt.",

  notAForecast: "So ging es anderen, und das sagt nicht, wie es Ihnen gehen wird.",
  tooFew: "Für Menschen, denen es vor der Operation ähnlich ging wie Ihnen, gibt es zu wenige Antworten für eine verlässliche Zahl, deshalb ist das die Zahl für alle zusammen.", // not read yet
  tooFewThere: (place) => `Zu wenige Menschen, die in ${place} operiert wurden, haben darauf geantwortet, um etwas Verlässliches zu sagen.`,
  notUsed: (place) => `Die Antworten der Menschen, die in ${place} operiert wurden, werden hierfür nicht benutzt, weil beim Erfassen etwas schiefgegangen ist.`,
  unreadable: "Die Zahlen dieses Krankenhauses lassen sich gerade nicht lesen. Bitte versuchen Sie es gleich noch einmal.",
  noneReadable: "Gerade lassen sich keine Zahlen lesen. Bitte versuchen Sie es gleich noch einmal.",
  missing: (regions) => `Das ist ohne ${regions} gezählt, denn die Zahlen von dort lassen sich gerade nicht verwenden.`,
  notSent: (site) => `Es wurde nichts gesendet, deshalb weiß ich nicht, was diese Seite sagen würde. Fragen Sie mich gern noch einmal, oder öffnen Sie sie selbst: ${site}.`,
  noAnswer: (site) => `Diese Seite hat nicht geantwortet, deshalb weiß ich nicht, was sie sagen würde. Versuchen Sie es gleich noch einmal, oder öffnen Sie sie selbst: ${site}.`,
  tooMuch: (site) => `${site} hat mehr von der KI verlangt, als eine Frage wert ist, deshalb habe ich das abgebrochen. Sie können die Seite selbst öffnen.`,
  noHospital: "Sie haben kein Krankenhaus ausgewählt, deshalb wurde niemand gefragt. Fragen Sie mich noch einmal, wenn Sie eins auswählen möchten.",
  takeToo: "Dann nehmen Sie auch diese Karte mit.",
  notNeeded: "Dann brauchen Sie diese Karte nicht.",

  desks: { evidence: "Die Auskunft zur Forschung", recovery: "Die Auskunft zur Genesung", hospital: (place) => `Die Auskunft für ${place}` },
  says: (site) => `${site} sagt:`,
  othersSay: (site) => `${site}, eine Website, die nicht von uns ist, sagt:`,
  nothingThere: (site) => `${site} hat dazu nichts.`,
  mayKnow: "Vielleicht kann Ihnen Ihr Chirurg oder Physiotherapeut mehr sagen.", // not read yet

  whenIsIt: "In welchem Monat ist die Operation?",
  whichMonth: "Welchen Monat meinen Sie?",
  byThen: (planned, then) => `Nach einer Operation im ${planned} kann man das Knien frühestens im ${then} ausprobieren.`,
  askSowClock: "Sow Clock, die Website eines anderen Teams, hat eine Liste, was man wann säen kann, und dorthin wird nur die Anfrage nach dieser Liste geschickt. Soll ich dort nachfragen?",
  isAskingSowClock: "Ich frage bei Sow Clock nach.",
  sown: (month, isBefore, plants) => `Für ${month} (${isBefore ? "vor" : "nach"} dem letzten Frost) steht in der Liste von Sow Clock Folgendes, jeweils mit den Tagen bis zur ersten Ernte: ${plants.join(", ")}.`,
  plant: (name, from, to) => `${name} (${from} bis ${to})`,
  plants: { "bush-bean": "Bohnen", sunflower: "Sonnenblumen", basil: "Basilikum", zucchini: "Zucchini", cucumber: "Gurken", pumpkin: "Kürbisse", "sweet-corn": "Zuckermais", pea: "Erbsen", carrot: "Karotten", lettuce: "Kopfsalat", radish: "Radieschen", spinach: "Spinat", kale: "Grünkohl" },

  whomToCall: "Schmerzen in der Brust, Atemnot oder ein schlimmer Sturz: Rufen Sie 999 an. Alles andere, was nicht warten kann: Rufen Sie 111 an.", // written by an AI, checked by another one, no person has read it
  whatThisIs: "Diese Seite zeigt, wie es Menschen in England ging, die eine neue Hüfte oder ein neues Knie bekommen haben. Sagen Sie mir, was Sie wieder tun möchten, und Sie sehen, wie viele von 100 Menschen, denen es vor der Operation ähnlich ging wie Ihnen, das danach konnten.", // not read yet
  whereFrom: "Der NHS in England hat Menschen vor der ersten Hüft- oder Knieprothese und etwa sechs Monate danach dieselben Fragen gestellt. NHS England veröffentlicht die Antworten ohne Namen, und diese Seite zählt sie: Operationen von April 2022 bis März 2025.",
  whoseIsIt: "Das ist nicht der NHS: Es ist eine unabhängige Seite, und kein Krankenhaus betreibt sie oder hat sie geprüft. Sie zählt Antworten, die Patienten dem NHS gegeben haben, und verkauft nichts.",
  whoAmI: "Ich bin ein Computerprogramm, eine KI, kein Mensch und kein Arzt. Ich kann Ihnen zeigen, wie es anderen ging, und Ihnen helfen, die Fragen für Ihren Chirurgen aufzuschreiben.",
  whoSees: "Wenn die KI an ist, liest sie, was Sie schreiben, und die Ziele auf Ihrer Liste. Ihre Antworten über sich selbst verlassen diese Seite nie, und ich frage Sie, bevor etwas an eine andere Website geht.",
  aboutDesks: "Jede Auskunft ist eine kleine Website von uns, die für die Menschen spricht, die in einem Krankenhaus operiert wurden. Wenn Sie sich ein Ziel ansehen, zählen alle zusammen.",
  whoRuns: (all) => `Noch betreibt kein Krankenhaus selbst eine. Wir haben alle${all ? ` ${all}` : ""} aus einer öffentlichen Liste gemacht und wissen deshalb, was in jeder Tabelle steht. Wenn Krankenhäuser ihre eigene betreiben, kann niemand eine einzelne dieser Tabellen lesen, auch wir nicht.`,
  neverCounts: "Eine KI kann Dinge erfinden, darum findet sie hier die Worte und zählt nie: Die Antworten der Menschen zählt die Seite selbst.", // not read yet
  crossesOut: "Die Seite sucht nach Zahlen, die eine KI erfindet, und streicht sie durch.", // not read yet
  withoutAi: "Sie können die KI ausschalten und durch Antippen weitermachen: Die Seite zählt genauso.", // not read yet
  hidesTables: "Die Website jedes Krankenhauses versteckt ihre Tabelle unter Zufallszahlen, und lesen kann man nur die Summe einer ganzen Region.", // not read yet
  whatAgentsAre: "Ein Agent ist eine KI mit einer einzigen Aufgabe: Hier findet einer Ihre Ziele, einer achtet auf Notfälle, einer schreibt Fragen für Ihren Chirurgen, und ich frage die Agenten anderer Websites.", // not read yet
  othersCanAsk: "Auch der Agent einer anderen Website kann uns fragen: Geben Sie ihm unsere Adresse, und unser Agent antwortet dort, im Browser der Besucher. Wie das geht, steht auf unserer ersten Seite unter \"How to ask us\".", // not read yet
  codeIsOpen: "All das ist offen: \"Source code\" ganz unten auf unserer ersten Seite führt zum Code, und jeder darf ihn unter der Apache-Lizenz nutzen.", // not read yet
  assistants: "Auch ein KI-Assistent, der MCP-Server nutzen kann, kann uns fragen, und wie, steht bei unserem Quellcode. Mit zwei KIs hat das geklappt, aber mit ChatGPT oder Claude hat es noch niemand versucht.", // not read yet
  whoToTalkTo: "Dafür sind Ihre Hausarztpraxis und Ihr Krankenhaus da: Fragen Sie im Krankenhaus, wen Sie anrufen können, wenn Ihnen etwas Sorgen macht. Wenn Sie nicht sicher sind, ob es warten kann, rufen Sie 111 an.", // not read yet
  howToJoin: "Ein Krankenhaus zählt die Antworten seiner Patienten mit unserem Baukasten und stellt eine eigene kleine Website ins Netz. Wie das geht, zeigt \"Run a desk of your own\" auf unserer ersten Seite.", // not read yet
  areReal: "Die Krankenhäuser gibt es wirklich, und die Zahlen stammen aus dem, was Patienten dem NHS gesagt haben. Die kleinen Websites der Krankenhäuser haben wir gemacht, und noch betreibt kein Krankenhaus seine eigene.", // not read yet
  checkIt: "Das können Sie selbst prüfen: Zählen Sie unter \"Check our work\" auf unserer ersten Seite eine Zahl nach, oder lassen Sie dort ein Krankenhaus lügen.", // not read yet
  falseTable: "Wenn ein Krankenhaus eine falsche Tabelle liefert, lässt die Seite seine Region weg, falls diese nicht zu den anderen passt. Eine kleinere Lüge kommt trotzdem durch.", // not read yet
  sheetToSend: "Ihr Blatt steht auf der Seite. Lesen Sie es, ändern Sie, was Sie möchten, und kopieren oder teilen Sie dann den Text.", // not read yet
  changeAnswers: "Tippen Sie bei der Zahl auf die Wörter, die nicht stimmen, und die Seite zählt neu. Einen Schritt zurück geht es mit der Zurück-Taste Ihres Browsers.", // not read yet
  howToStartAgain: "Tippen Sie ganz oben auf den Namen \"A Hundred Like You\" und danach auf \"Start again\". Damit wird alles gelöscht, was Sie gesagt und angetippt haben.", // not read yet
  howToListen: "Tippen Sie unter der Zahl auf \"Read this aloud\". Vorgelesen wird auf Englisch.", // not read yet
  howToEnlarge: "Auf dem Handy ziehen Sie die Seite mit zwei Fingern auseinander, am Computer halten Sie Strg oder Cmd und drücken die Plustaste.", // not read yet
  anyLanguage: "Schreiben Sie einfach in Ihrer Sprache, dann antworte ich darin. Auf Spanisch und Chinesisch wechselt auch die ganze Seite, und auf Deutsch stehen die wichtigsten Sätze unter den englischen.", // not read yet
  oneMoreGoal: "Sagen Sie mir einfach, was Sie noch wieder tun möchten, dann kommt es auf Ihre Liste.", // not read yet
  thePicture: "Das Bild zeigt hundert Menschen, und die in Farbe sind die, die die Zahl zählt. Wer es mit mehr Mühe konnte, steht in blasserem Licht, die anderen im Schatten.", // not read yet
  howAgentsTalk: "Fragen Sie mich, was nach der Operation hilft, und schauen Sie zu: Ich schreibe dem Agenten einer anderen Website, die mehr weiß, und Sie sehen jedes Wort, bevor es hinausgeht. Die Antwort kommt mit ihrer Quelle zurück.", // not read yet
  whyAHundred: "Hundert Menschen kann man sich leichter vorstellen als Prozente, darum zeigt die Seite, wie viele von ihnen es konnten.", // not read yet
  leaveOneOut: "Gehen Sie mit der Zurück-Taste Ihres Browsers zurück, bis Sie Ihre Liste sehen, und tippen Sie neben dem Ziel auf \"Not this\".", // not read yet
  anyDevice: "Diese Seite läuft im Browser auf dem Handy, dem Tablet oder dem Computer, und es gibt nichts zu installieren.", // not read yet
  otherSites: (all) => `Es gibt eine kleine Website für jedes ${all ? `der ${all} Krankenhäuser` : "Krankenhaus"}, eine zur Forschung und eine zur Genesung, alle von uns gemacht. Wenn Sie Ja sagen, kann ich auch drei Websites anderer Teams fragen: CiteGuard zu Studien, Endpoint Primer zu Wörtern aus der Forschung und Sow Clock zum Säen.`, // not read yet
  noCookies: "Hier gibt es keine Konten und keine Cookies, und wir zählen Ihren Besuch nicht.", // not read yet
  slow: "Ich bin nach Stichwörtern vorgegangen, weil die KI gerade langsam ist.",
  noAi: "Ohne KI habe ich nach Wörtern gesucht, die ich kenne.",
  needsAi: "Ohne KI kann ich das nicht beantworten.",
  askLater: "Bitte fragen Sie mich später noch einmal.",
  setOneUp: "Sie können eine einrichten oder durch Antippen weitermachen.",
  inEnglish: "Das ist auf Englisch. Ohne KI kann ich es nicht übersetzen.",
  byWords: "Ich habe in Ihrem Text nach Stichwörtern gesucht.",
  check: "Bitte prüfen Sie es.",
  leaveOut: "Lassen Sie weg, was nicht passt, und gehen Sie dann weiter.",
  nothingNew: "Ich habe in Ihrem Text nach Stichwörtern gesucht und nichts Neues gefunden.",
  noGoal: "Darin habe ich kein Ziel gefunden. Tippen Sie an, was Ihnen wichtig ist, oder sagen Sie es mit anderen Worten.",
  otherFigure: "Von hier aus kann niemand sagen, wie die andere Zahl zustande kam.",
  onlyThen: "Nach der Operation wurde nur einmal gefragt, nach etwa sechs Monaten, deshalb kann diese Seite nicht sagen, wie es früher oder später ist.",
  whateverHealth: "Diese Zahlen sagen nicht, wie es mit der einen oder anderen Krankheit ist. Ihr Chirurg kann Ihnen mehr über jemanden mit Ihrer Gesundheit sagen.",
  ownWords: "Das sind die Antworten der Menschen selbst, nicht der Befund eines Arztes, und nach dem Warum wurde niemand gefragt.",
  abroad: "Hier sind nur Operationen gezählt, die der NHS in England bezahlt hat, deshalb kann diese Seite nicht sagen, wie es in einem anderen Land ist.",
  partial: "Die Daten sagen nicht, welche Knieprothesen Teilprothesen waren, deshalb kann das hier niemand zählen. Ihr Chirurg weiß, welche gemeint ist.",
  both: "Diese Seite zählt Operationen, deshalb kann jemand mit zwei Operationen zweimal vorkommen. Wer das ist, sagen die Daten nicht.",
  otherJoint: "Niemand wurde gefragt, ob auch ein anderes Gelenk wehtut. Die Zahlen gelten für das operierte Gelenk.",
  redone: "Hier sind nur erste Operationen gezählt, deshalb kann diese Seite nicht sagen, wie es ist, wenn ein neues Gelenk noch einmal gewechselt wird.",
  paid: "Hier sind nur Operationen gezählt, die der NHS bezahlt hat, egal, wo sie gemacht wurden.",
  waiting: "Alle, die hier gezählt sind, wurden operiert, deshalb kann diese Seite nicht sagen, was beim Abwarten wäre.",
  whoAnswered: "Etwa eine von vier Personen hat dem NHS gesagt, wie es ihr ergangen ist; nur diese Menschen sind hier gezählt, und wie es den anderen geht, weiß niemand.", // not read yet
  ifTheyDidWorse: (worse, everyone) => `Wenn es ihnen um so viel schlechter ginge wie Menschen, die Hilfe beim Formular brauchten, wären es unter allen ${worse} von 100 und nicht ${everyone}.`,
  howSure: "Wie sicher das ist, steht genauer auf dieser Seite im Abschnitt \"How sure is this?\".",
  itsRange: "In welchem Bereich diese Zahl liegen kann und wie wir ihn berechnet haben, steht auf dieser Seite im Abschnitt \"How sure is this?\".", // not read yet
  nobodyCounted: "Das hat hier niemand gezählt. Ihr Chirurg kann Ihnen sagen, wie hoch das Risiko für jemanden mit Ihrer Gesundheit ist.",
  sorry: "Das tut mir sehr leid.",
  lasts: "Wie lange ein neues Gelenk hält, wurde niemand gefragt. Ihr Chirurg kann Ihnen sagen, was man darüber weiß.",
  notOurs: "Das entscheiden Sie zusammen mit Ihrem Chirurgen. Diese Seite zeigt nur, wie es anderen ging.",
  noRanking: "Über einzelne Chirurgen weiß diese Seite nichts, und sie stellt keine Rangliste der Krankenhäuser auf. Nennen Sie mir Ihr Krankenhaus, dann kann ich fragen, wie es den dort Operierten ging.",
  noCoward: "Es ist nicht feige, über eine Operation gut nachzudenken. Wer recht hat, kann ich nicht sagen, aber ich kann Ihnen zeigen, wie es anderen ging, oder Ihnen helfen, Ihre Fragen für den Chirurgen aufzuschreiben.",
  afraid: "Für Angst vor einer Operation muss sich niemand schämen. Ich kann Ihnen zeigen, wie es anderen ging, oder Ihnen helfen, Ihre Fragen für den Chirurgen aufzuschreiben.",

  onTheCards: "Auf jeder Karte steht, wie viele Menschen untersucht wurden und was man dabei bedenken sollte.",
  askCiteGuard: "CiteGuard, die Website eines anderen Teams, kann nachsehen, ob eine Studie zurückgezogen wurde, und dorthin werden nur die Nummern der Studien geschickt. Soll ich dort nachfragen?",
  isLooking: "CiteGuard sieht nach.",
  notWithdrawn: (n, name) => (n === 1 ? `Diese Studie wurde nicht zurückgezogen: ${name}.` : `Keine dieser ${n} Studien wurde zurückgezogen.`),
  withdrawn: (name) => `Diese Studie wurde zurückgezogen: ${name}. Verlassen Sie sich nicht darauf.`,
  lookedOn: (day) => `CiteGuard, die Website eines anderen Teams, hat am ${day} nachgesehen.`,
  citesWithdrawn: (name) => `Diese Studie (${name}) zitiert eine Arbeit, die zurückgezogen wurde, aber das allein bedeutet noch nicht, dass die Studie falsch ist.`,
  halfLooked: "CiteGuard konnte nicht immer in beiden Forschungsverzeichnissen nachsehen.",
  noWordOn: (n) => `Zu ${n === 1 ? "einer" : n} weiteren kam keine Antwort, und das sagt nichts über sie aus.`,
  noCiteGuard: "CiteGuard ist gerade nicht erreichbar, und das sagt nichts über die Studien aus.",

  and: "und",
  or: "oder",
  heard: (words) => `Ich habe ${words} gehört.`,
  heardBut: (words, others) => `Ich habe ${words} gehört, aber nach ${others} wurde niemand gefragt.`,
  nobodyAsked: (others) => `Nach ${others} wurde niemand gefragt.`,
  notAsked: "Danach wurde niemand gefragt.",
  onlyThere: { kneel: "dem Hinknien", giveway: "einem nachgebenden Knie", sudden: "plötzlichen, stechenden Schmerzen", socks: "dem Anziehen von Socken oder Strümpfen" },
  notWith: (joint, topics) => `Menschen mit ${{ knee: "einem neuen Knie", hip: "einer neuen Hüfte" }[joint]} wurden nicht nach ${topics} gefragt.`,
  whatElse: "Was ist Ihnen sonst noch wichtig?",
  closest: (question, could) => `Am nächsten kommt diese Frage: Wie viele ${could}?`,
  whichJoint: "Geht es um das Knie oder um die Hüfte?",
  choice: "Ob Sie sich operieren lassen, entscheiden Sie zusammen mit Ihrem Chirurgen.",
  ifRight: "Wenn das stimmt, gehen Sie weiter.",
  onePerson: "Ich kann immer nur für eine Person nachsehen.", // not read yet
  forAnother: "Für jemand anderen beginnen Sie bitte neu und schreiben nur über diese Person.", // not read yet
  nothingHeard: "Darin habe ich nichts zum Zählen gefunden: Was möchten Sie wieder tun können?",
  ifHelpIsNeeded: "Wenn jemand sofort Hilfe braucht, rufen Sie 999 an. Alles andere, was nicht warten kann: Rufen Sie 111 an.", // not read yet
  thereAlready: "Das steht schon auf der Seite.",
  ofEveryone: "Das gilt für alle zusammen.",
  thenLikeYou: "Für die Zahlen zu Menschen, denen es vor der Operation ähnlich ging wie Ihnen, beantworten Sie bitte die Fragen zu Ihrer Person auf der Seite durch Antippen.", // not read yet
  tapFirst: "Bitte beantworten Sie zuerst die Fragen zu Ihnen auf der Seite, durch Antippen. Diese Antworten verlassen die Seite nie.",
  sheetReady: "Ihr Blatt steht auf der Seite. Lesen Sie es, ändern Sie, was Sie möchten, und drucken Sie es aus.",
  whatAgain: "Was möchten Sie wieder tun können?",
  whatNext: "Sie können sich ein anderes Ziel ansehen, mich fragen, was hilft oder wie es in Ihrem Krankenhaus war, oder ein Blatt für Ihren Termin schreiben lassen.",

  askGoal: "Was könnte das bei mir mehr oder weniger wahrscheinlich machen?",
  askHospital: "Wie ging es damit Menschen wie mir, die Sie hier operiert haben?",
  askNever: (quote) => `Ich habe gesagt: ${quote}. Ist das für mich realistisch, und wann?`,
};
