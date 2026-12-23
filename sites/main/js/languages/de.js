// What the guide says in German. See en.js.

const JOINT = {
  knee: { inside: "im Knie", withIt: "mit dem Knie", because: "wegen des Knies", pain: "Knieschmerzen", trouble: "Kniebeschwerden", same: "am selben Knie", joint: "Kniegelenks" },
  hip: { inside: "in der Hüfte", withIt: "mit der Hüfte", because: "wegen der Hüfte", pain: "Hüftschmerzen", trouble: "Hüftbeschwerden", same: "an derselben Hüfte", joint: "Hüftgelenks" },
};

const COULD = {
  kneel: () => "konnten sich hinknien und wieder aufstehen",
  pain: ({ inside }) => `hatten keine oder nur sehr leichte Schmerzen ${inside}`,
  sudden: ({ pain }) => `hatten in vier Wochen höchstens an ein oder zwei Tagen plötzliche, stechende ${pain}`,
  night: ({ pain }) => `hatten in vier Wochen höchstens in ein oder zwei Nächten ${pain} im Bett`,
  wash: ({ withIt }) => `konnten sich waschen und abtrocknen und hatten dabei kaum oder keine Mühe ${withIt}`,
  transport: ({ withIt }) => `konnten in ein Auto ein- und aussteigen oder mit Bus und Bahn fahren und hatten dabei kaum oder keine Mühe ${withIt}`,
  walk: () => "konnten länger als eine Viertelstunde gehen, bevor die Schmerzen stark wurden",
  stand: ({ inside }) => `konnten nach dem Essen vom Stuhl aufstehen und hatten dabei kaum oder keine Schmerzen ${inside}`,
  limp: ({ because }) => `hinkten ${because} nicht, oder nur manchmal oder nur am Anfang`,
  work: () => "konnten ihre übliche Arbeit und den Haushalt machen, und Schmerzen störten dabei kaum oder nicht",
  giveway: () => "hatten nie oder nur ab und zu das Gefühl, dass das Knie nachgeben könnte",
  socks: () => "konnten sich Socken oder Strümpfe selbst anziehen",
  shop: () => "konnten die Einkäufe für den Haushalt allein erledigen",
  stairs: ({ inside }) => `konnten eine Treppe ${inside === JOINT.knee.inside ? "hinuntergehen" : "hinaufgehen"}`,
  better: ({ trouble }) => `sagten, ihre ${trouble} seien viel besser als vorher`,
  result: () => "nannten das Ergebnis gut, sehr gut oder ausgezeichnet",
  again: ({ same }) => `waren ${same} noch einmal operiert worden`,
  readmitted: () => "waren seit der Operation noch einmal im Krankenhaus gewesen",
  wound: () => "berichteten von Problemen mit der Wunde",
  urine: () => "berichteten von Problemen beim Wasserlassen",
  bleeding: () => "berichteten von Blutungen",
  allergy: () => "berichteten von einer Allergie oder Reaktion auf ein Medikament",
};

export default {
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ kind, joint }) => `${kind === "worry" ? "befragt " : ""}etwa sechs Monate nach dem Einsetzen eines neuen ${JOINT[joint].joint}`,

  likeYou: (n, could, when) => `${n} von 100 Menschen, die angefangen haben wie Sie, ${could}, ${when}.`,
  everyone: (n, could, when) => `${n} von 100 Menschen ${could}, ${when}.`,
  there: (n, place, could, when) => `${n} von 100 Menschen, die in ${place} operiert wurden, ${could}, ${when}.`,
  england: (n) => `In ganz England waren es ${n} von 100.`,
  inEngland: (n, could) => `${n} von 100 Menschen in ganz England ${could}.`,
  compared: (n, could, all) => `${n} von 100 Menschen, die angefangen haben wie Sie, ${could}. Unter allen waren es ${all} von 100.`,

  notAForecast: "So ging es anderen, und es sagt nicht, wie es Ihnen gehen wird.",
  tooFew: "Zu wenige haben angefangen wie Sie, um etwas Verlässliches zu sagen, deshalb gilt diese Zahl für alle.",
  tooFewThere: (place) => `Zu wenige Menschen, die in ${place} operiert wurden, haben darauf geantwortet, um etwas Verlässliches zu sagen.`,
  notUsed: (place) => `Die Antworten der Menschen, die in ${place} operiert wurden, werden hierfür nicht benutzt, weil beim Erfassen etwas schiefgegangen ist.`,
  unreadable: "Die Zahlen dieses Krankenhauses lassen sich gerade nicht lesen. Bitte versuchen Sie es gleich noch einmal.",
  noneReadable: "Gerade lassen sich keine Zahlen lesen. Bitte versuchen Sie es gleich noch einmal.",

  helpNow: "Wenn gerade jemand in Gefahr ist, rufen Sie 999 an (außerhalb Großbritanniens Ihre Notrufnummer), oder 111, wenn Sie nicht sicher sind. Wenn Sie mit jemandem reden möchten, rufen Sie die Samaritans unter 116 123 an, kostenlos, Tag und Nacht.",
  whatThisIs: "Diese Seite zeigt, wie es Menschen in England ging, die eine neue Hüfte oder ein neues Knie bekommen haben. Sagen Sie mir, was Sie wieder tun möchten, und sehen Sie, wie viele von 100 Menschen wie Ihnen es konnten.",
  whereFrom: "Der NHS in England hat Menschen vor der ersten Hüft- oder Knieprothese und etwa sechs Monate danach dieselben Fragen gestellt. NHS England veröffentlicht die Antworten ohne Namen, und diese Seite zählt sie: Operationen von April 2022 bis März 2024.",
  whoseIsIt: "Das ist eine unabhängige Seite: Der NHS betreibt sie nicht, und kein Krankenhaus hat sie geprüft. Sie zählt Antworten, die Patienten dem NHS gegeben haben.",
  whoAmI: "Ich bin eine KI, kein Mensch und kein Arzt. Ich kann Ihnen zeigen, wie es anderen ging, und Ihnen helfen, die Fragen für Ihren Chirurgen aufzuschreiben.",
  whoSees: "Was Sie antippen, bleibt auf dieser Seite. Was Sie schreiben, geht an die KI, die Ihnen antwortet, und ich frage Sie, bevor etwas an eine andere Website geht.",
  nobodyCounted: "Das hat hier niemand gezählt. Ihr Chirurg kann Ihnen sagen, wie hoch das Risiko für jemanden mit Ihrer Gesundheit ist.",
  notOurs: "Das entscheiden Sie zusammen mit Ihrem Chirurgen. Diese Seite zeigt nur, wie es anderen ging.",

  and: "und",
  or: "oder",
  heard: (words) => `Ich habe ${words} gehört.`,
  heardBut: (words, others) => `Ich habe ${words} gehört, aber nach ${others} wurde niemand gefragt.`,
  nobodyAsked: (others) => `Nach ${others} wurde niemand gefragt.`,
  notAsked: "Danach wurde niemand gefragt.",
  closest: (question, could) => `Am nächsten kommt diese Frage: Wie viele ${could}?`,
  whichJoint: "Geht es um das Knie oder um die Hüfte?",
  choice: "Ob Sie sich operieren lassen, entscheiden Sie zusammen mit Ihrem Chirurgen.",
  keep: () => 'Tippen Sie auf "Keep" bei allem, was stimmt.',
  nothingHeard: "Darin habe ich nichts zum Zählen gefunden: Was möchten Sie wieder tun können? Wenn jemand sofort Hilfe braucht, rufen Sie 999 an, oder 111, wenn Sie nicht sicher sind.",
  thereAlready: "Das steht schon auf der Seite.",
  tapFirst: "Bitte beantworten Sie zuerst die Fragen zu Ihnen auf der Seite, durch Antippen. Ich sehe nie, was Sie antippen.",
  sheetReady: "Ihr Blatt steht auf der Seite. Lesen Sie es, ändern Sie, was Sie möchten, und drucken Sie es aus.",

  askGoal: "Was könnte das bei mir mehr oder weniger wahrscheinlich machen?",
  askHospital: "Wie ging es damit Menschen wie mir, die Sie hier operiert haben?",
  askNever: (quote) => `Ich habe gesagt: ${quote}. Ist das für mich realistisch, und wann?`,
};
