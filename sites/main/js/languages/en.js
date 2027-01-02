// What the guide says in English. The files next to this one say the same in other languages.
//
// n, all and the names of the worries are references such as [count:knee-kneel]: the page puts the
// figure there. {n} stands for one, too. could is what people could do, when is when they were asked.
// words and others are quotes of what the visitor wrote.

const NEW = { knee: "a new knee", hip: "a new hip" };
// How the age mattered, where it did. Elsewhere the page can count each age, unless a region is missing.
const BY_AGE = { young: ", and for people under 60 this figure was a little lower", old: ", and for people aged 80 or over this figure was a little lower", each: ", and this page can count the figure for each age", none: "" };

export default {
  // What a request to another website is about: "New knee: When can I drive again?"
  label: { knee: "New knee", hip: "New hip" },
  could: ({ can }) => can,
  when: ({ kind, joint }) => `${kind === "worry" ? "asked " : ""}about six months after ${NEW[joint]}`,
  others: ({ others }) => others.map(({ text }) => text.replace(/\.$/, "").replace(/^For /, "for ")), // the catalogue says it: those who came close, and the rest

  likeYou: (n, could, when) => `${n} of 100 people like you ${could}, ${when}.`,
  everyone: (n, could, when) => `${n} of 100 people ${could}, ${when}.`,
  there: (n, place, could, when) => `${n} of 100 people operated on at ${place} ${could}, ${when}.`,
  inEngland: (n, could) => `In all of England, ${n} of 100 people ${could}.`,
  compared: (n, could, all) => `${n} of 100 people like you ${could}. Of everyone, it was ${all} of 100.`,

  between: [", ", ", and ", "."], // what stands between clauses, before the last one, and at the end
  // For how many it was better than before the operation, the same, and worse. The fourth is for somebody
  // who had nothing to gain, so that it starts with those who stayed the same. The last is for when it was
  // worse for nobody.
  thanBefore: ["for {n} of 100 it was better than before the operation", "for {n} it was the same", "for {n} it was worse", "for {n} of 100 it was the same as before the operation", "for nobody was it worse"],
  // For somebody who asks how many were worse, those come first, and whoever said "much better" last.
  worseFirst: (joint) => [`said their ${joint} problems were the same as before or worse`, "{n} said much better"],

  // How one hospital's figure lies next to what chance does, as on the page of its desk.
  within: (usual, low, high) => `Chance alone could give a figure like that: ${usual}, and by chance alone most hospitals with this many answers come out between ${low} and ${high}.`,
  outside: (usual, low, high) => `Chance alone does not often go that far: ${usual}, and by chance alone most hospitals with this many answers come out between ${low} and ${high}, but not all of them.`,
  far: (usual, low, high) => `Chance alone hardly explains the difference: ${usual}, and chance puts most hospitals with this many answers between ${low} and ${high}.`,
  usual: (n, alike) => (alike ? `${n} of 100 would be usual for people who started out alike` : `${n} of 100 is usual across England`),
  form: (usual) => `${usual}, but the difference may come from the form: many of this hospital's seem to have been collected in another way.`,
  noUsual: "This page can't say what would be usual there, so the figure alone tells you little.",
  everybodyThere: "That figure is for all who answered there together. No hospital's website tells it for some of them alone, because that could give somebody away.",

  // Who "people like you" are.
  topics: { now: "how it was before the operation", disability: "having a disability or not", conditions: "other illnesses", sex: "being a woman or a man", long: "how long it had been a problem", anxious: "feeling anxious or low" },
  sameAnswers: (n, topics) => `These are ${n} people who gave the same answers as you about ${topics}.`,
  everybody: (n, joint) => `These are all ${n} people who had ${NEW[joint]} and answered this question.`,
  ages: ({ joint, byAge }) => `Most people who had ${NEW[joint]} were between 60 and 79${BY_AGE[byAge]}.`,

  // What can go wrong. A second sentence goes with it: the same for hips while nobody has said which
  // joint it is, or what nobody counted.
  wentWrong: ({ when, joint, wound, urine, allergy, bleeding, readmitted, again }) =>
    `${when}, ${wound} of 100 people reported trouble with the wound, ${urine} trouble passing water, ${allergy} a reaction to a drug and ${bleeding} bleeding; ${readmitted} had been back in hospital, and ${again} had already had another operation on the same ${joint}.`,
  withHips: (figures) => `With a new hip it was ${figures}, and nobody counted here how many died.`,
  notCounted: "Nobody counted here how many died, or how it went for those who did not answer.",

  notAForecast: "That is how it went for others, not what will happen to you.",
  tooFew: "Too few people started out like you to say something fair, so this is the figure for everyone.",
  tooFewThere: (place) => `Too few people operated on at ${place} answered this to say something fair.`,
  notUsed: (place) => `The answers of people operated on at ${place} are not used for this, because something went wrong when they were recorded.`,
  unreadable: "The figures of that hospital could not be read just now. Please try again in a moment.",
  noneReadable: "No figures can be read right now. Please try again in a moment.",
  missing: (regions) => `This is without ${regions}: the figures from there can't be used right now.`,
  notSent: (site) => `Nothing was sent to ${site.replace(/^The /, "the ")}, so I don't know what it would say. You can ask me again, or open its page yourself.`,
  noAnswer: (site) => `${site} did not answer, so I don't know what it would say. Please try again in a moment, or open its page yourself.`,
  tooMuch: (site) => `${site} wanted more of the AI than a question is worth, so I stopped it. You can open its page yourself.`,
  noHospital: "You picked no hospital, so nobody was asked. Ask me again when you want to pick one.",
  // After an answer to what the recovery desk asks back.
  takeToo: "Then take this card, too.",
  notNeeded: "Then you don't need that card.",

  // The desks, as captions call them, and what they or somebody else's website say. card is a title with
  // its reference.
  desks: { evidence: "The evidence desk", recovery: "The recovery desk", hospital: (place) => `The desk for ${place}` },
  says: (site) => `${site} says:`,
  othersSay: (site) => `${site}, somebody else's website, says:`,
  nothingThere: (site) => `${site} has nothing on this.`,
  mayKnow: "Your surgeon or physiotherapist may know.", // stands behind it for our own two desks

  // What to sow depends on the month, and the month on when somebody may kneel or work in the garden again.
  whenIsIt: "In which month is the operation?",
  whichMonth: "Which month do you mean?",
  byThen: (planned, then) => `After an operation in ${planned}, people can try kneeling in ${then} at the earliest.`,
  askSowClock: "Sow Clock, another team's website, has a list of what can be sown when, and only the request for it goes there. Shall I ask it?",
  isAskingSowClock: "I'm asking Sow Clock.",
  sown: (month, isBefore, plants) => `For ${month}, ${isBefore ? "before" : "after"} the last frost, Sow Clock's list has these, with the days until the first harvest: ${plants.join(", ")}.`,
  plant: (name, from, to) => `${name} (${from} to ${to})`,
  plants: { "bush-bean": "beans", sunflower: "sunflowers", basil: "basil", zucchini: "courgettes", cucumber: "cucumbers", pumpkin: "pumpkins", "sweet-corn": "sweetcorn", pea: "peas", carrot: "carrots", lettuce: "lettuce", radish: "radishes", spinach: "spinach", kale: "kale" },

  whomToCall: "Chest pain, trouble breathing or a bad fall: call 999. Anything else that can't wait: call 111.",
  whatThisIs: "This page shows how it went for people in England who had a new hip or knee. Tell me what you want to be able to do again, and see how many of 100 people like you could.",
  whereFrom: "The NHS in England asked people the same questions before a first hip or knee replacement and about six months after. NHS England publishes the answers without names, and this page counts them: operations from April 2022 to March 2025.",
  whoseIsIt: "This is not the NHS: it is an independent page, and no hospital runs it or has checked it. It counts answers that patients gave the NHS, and it sells nothing.",
  whoAmI: "I am a computer program, an AI, not a person and not a doctor. I can show you how it went for others, and help you write the questions for your surgeon.",
  whoSees: "When the AI is on, it reads what you type and the goals on your list. Your answers about yourself never leave this page, and I ask you before anything goes to another website.",
  aboutDesks: "A desk is the small website that we made for one hospital. When you look at a goal, the tables of all of them are added up.",
  whoRuns: (all) => `No hospital runs one yet. We built all ${all ?? "of them"} from a public list, so we know what is in every table. When hospitals run their own, nobody can read a single one of them, and neither can we.`,
  neverCounts: "An AI can make things up, so here it finds the words and never counts: the page itself counts the answers that people gave.",
  crossesOut: "The page looks for figures that an AI makes up, and crosses them out.",
  withoutAi: "You can turn the AI off and go on by tapping: the page counts just the same.",
  hidesTables: "Each hospital's website hides its table under random numbers, and only the sum of a whole region can be read.",
  whatAgentsAre: "An agent is an AI with one job: the goal finder looks for your goals, the listener hears when somebody needs help at once, the sheet writer writes questions for your surgeon, the go-between turns another team's answer into a question for one of our own websites, and I, the guide, ask the agents of other websites.",
  othersCanAsk: "Another website's agent can ask us, too: give it our address, and our agent answers there, in the visitor's own browser. \"How to ask us\" on our first page says how.",
  codeIsOpen: "All of this is open: \"Source code\" at the foot of our first page leads to the code, and everybody may use it under the Apache License.",
  assistants: "An AI assistant that can use MCP servers can ask us, too, and our source code says how. That worked with two AIs, but nobody has tried it with ChatGPT or Claude yet.",
  whoToTalkTo: "Your GP and your hospital are there for that, so ask your hospital whom to call when something worries you. If you are not sure whether it can wait, call 111.",
  howToJoin: "A hospital counts its patients' answers with our kit and puts up a small website of its own. \"Run a desk of your own\" on our first page shows how.",
  areReal: "The hospitals are real, and the figures come from what patients told the NHS. We made the hospitals' small websites, and no hospital runs one yet.",
  checkIt: "You can test that yourself: under \"Check our work\" on our first page, count a figure again, or let a hospital lie.",
  falseTable: "When a hospital gives a false table, the page leaves out its region if that does not fit the others. A smaller lie still gets through.",
  sheetToSend: "Your sheet is on the page. Read it, change what you like, and then copy or share its words.",
  changeAnswers: "By the figure, tap the words that are not right, and the page counts again. To go back a step, use the back button of your browser.",
  howToStartAgain: "Tap \"A Hundred Like You\" at the top, and then \"Start again\". That clears all that you said and tapped.",
  howToListen: "Tap \"Read this aloud\" below the figure. If it isn't there, your browser has no voice for this language.",
  howToEnlarge: "On a phone, spread two fingers on the page, and on a computer, hold Ctrl or Cmd and press the plus key.",
  anyLanguage: "Just write in your own language, and I answer in it. In Spanish and Chinese the whole page turns, too, and in some others, such as Punjabi and Polish, the sentences that matter stand below the English.",
  oneMoreGoal: "Just tell me what else you want to do again, and it joins your list.",
  thePicture: "The picture shows a hundred people, and those in full colour are the ones that the figure counts. Whoever could do it with more difficulty stands in a paler light, and the others in the shade.",
  howAgentsTalk: "Ask me what helps after the operation, and watch: I write to the agent of another website that knows more, and you see every word before it goes. Its answer comes back with its source.",
  whyAHundred: "A hundred people are easier to picture than a percentage, so the page shows how many of them could.",
  leaveOneOut: "Go back with the back button of your browser until you see your list, and tap \"Not this\" next to the goal.",
  anyDevice: "This page works in the browser of a phone, a tablet or a computer, and there is nothing to install.",
  otherSites: (all) => `There is one small website for each ${all ? `of ${all} hospitals` : "hospital"}, one about what research says and one about recovery, all made by us. If you say yes, I can also ask three websites of other teams: CiteGuard about studies, Endpoint Primer about the words of research, and Sow Clock about sowing.`,
  noCookies: "There are no accounts and no cookies here, and we don't count your visit.",
  slow: "I went by key words, because the AI is slow right now.",
  noAi: "No AI here, so I went by words I know.",
  needsAi: "Without an AI I can't answer that.",
  askLater: "Please ask me again later.",
  setOneUp: "You can set one up, or go on by tapping.",
  inEnglish: "This is in English. Without an AI I can't translate it.",
  byWords: "I looked for key words in what you wrote.",
  check: "Please check.",
  leaveOut: "Leave out what doesn't fit, then go on.",
  nothingNew: "I looked for key words in what you wrote and found nothing new.",
  noGoal: "I found no goal in that. Please tap what matters to you, or say it in other words.",
  // What a question holds besides, see ../what-else.js. The last of them is the name of a part of the page.
  otherFigure: "Nobody can say from here how the other figure was counted.",
  onlyThen: "After the operation people were asked only once, at about six months, so this can't say how it is earlier or later.",
  whateverHealth: "These figures don't say how it goes with one illness or another. Your surgeon can tell you about somebody with your health.",
  ownWords: "These are people's own answers, not what a doctor found, and nobody was asked why.",
  abroad: "Only operations that the NHS in England paid for are counted here, so this can't say how it goes in another country.",
  partial: "The records don't say which new knees were partial, so nobody can count that here. Your surgeon knows which one is meant.",
  both: "This page counts operations, so somebody who had two done can be in here twice. The records don't say who that is.",
  otherJoint: "Nobody was asked whether another joint hurts, too. The figures are about the joint that was operated on.",
  redone: "Only first operations are counted here, so this can't say how it goes when a new joint is replaced again.",
  paid: "Only operations that the NHS paid for are counted here, wherever they were done.",
  waiting: "Everybody counted here had the operation, so this can't say what waiting would do.",
  whoAnswered: "About one in four told the NHS how it went; only they are counted here, and nobody knows how the others did.",
  ifTheyDidWorse: (worse, everyone) => `If they did as much worse as people who needed help with the form, it would be ${worse} of 100 for everyone, and not ${everyone}.`,
  howSure: "There is more under \"How sure is this?\" on this page.",
  itsRange: "The range around this figure, and how we worked it out, is under \"How sure is this?\" on this page.",
  nobodyCounted: "Nobody counted that here. Your surgeon can tell you the risk for someone with your health.",
  sorry: "I'm very sorry to hear that.",
  lasts: "Nobody was asked how long a new joint lasts. Your surgeon can tell you what is known.",
  notOurs: "That is for you and your surgeon to decide. This page only shows how it went for others.",
  noRanking: "This page knows nothing about single surgeons, and it ranks no hospitals. Tell me which hospital is yours, and I can ask how it went for people operated on there.",
  noCoward: "It is not cowardly to think hard about an operation. I can't say who is right, but I can show you how it went for others, or help you write down what to ask your surgeon.",
  afraid: "Being afraid of an operation is nothing to be ashamed of. I can show you how it went for others, or help you write down what to ask your surgeon.",

  // Whether the studies behind the cards have been withdrawn. CiteGuard, another team's website, can look that up.
  onTheCards: "Each card says how many people were studied, and what to keep in mind.",
  askCiteGuard: "CiteGuard, another team's website, can look up whether a study has been withdrawn, and only the numbers of the studies go there. Shall I ask it?",
  isLooking: "CiteGuard is looking.",
  notWithdrawn: (n, name) => (n === 1 ? `This study has not been withdrawn: ${name}.` : `${n === 2 ? "Neither" : "None"} of these ${n} studies has been withdrawn.`),
  withdrawn: (name) => `This study has been withdrawn: ${name}. Don't rely on it.`,
  lookedOn: (day) => `CiteGuard, another team's website, looked on ${day}.`,
  citesWithdrawn: (name) => `${name}, cites a work that has been withdrawn, but that alone does not make a study wrong.`,
  halfLooked: "It could not always look in both registers of research.",
  noWordOn: (n) => `It gave no answer about ${n} more, and that says nothing about ${n === 1 ? "it" : "them"}.`,
  noCiteGuard: "CiteGuard can't be reached right now, and that says nothing about the studies.",

  and: "and",
  or: "or",
  heard: (words) => `I heard ${words}.`,
  heardBut: (words, others) => `I heard ${words}, but nobody was asked about ${others}.`,
  nobodyAsked: (others) => `Nobody was asked about ${others}.`,
  notAsked: "Nobody was asked about that.",
  onlyThere: { kneel: "kneeling", giveway: "the knee giving way", sudden: "sudden sharp pain", socks: "putting on socks or tights" }, // what people with only one of the joints were asked about
  notWith: (joint, topics) => `People with ${NEW[joint]} were not asked about ${topics}.`,
  whatElse: "What else matters to you?",
  closest: ({ name }) => `The closest question is "${name.toLowerCase()}".`,
  whichJoint: "Is it about your knee or your hip?",
  choice: "Whether to have it is for you and your surgeon to decide.",
  ifRight: "If that is right, go on.",
  // "I'm asking for both my parents." "And what about Dad?"
  onePerson: "I can only look at one person at a time.",
  forAnother: "For somebody else, start again and write only about them.",
  nothingHeard: "I found nothing in that to count, so what do you want to be able to do again?",
  ifHelpIsNeeded: "If somebody needs help right now, call 999. Anything else that can't wait: call 111.",
  thereAlready: "That is on the page already.",
  ofEveryone: "That is of everyone.",
  thenLikeYou: "For people like you, please answer the questions about you on the page, by tapping.",
  tapFirst: "Please answer the questions about you on the page first, by tapping. Those answers never leave this page.",
  sheetReady: "Your sheet is on the page. Read it, change what you like, and print it.",
  whatAgain: "What do you want to be able to do again?",
  whatNext: "You can look at another goal, ask me what helps or how it went at your hospital, or have a sheet written for your appointment.",

  askGoal: "What could make this more or less likely for me?",
  askHospital: "How did this go for people like me that you operated on here?",
  askNever: (quote) => `I said: ${quote}. Is that realistic for me, and when?`,
};
