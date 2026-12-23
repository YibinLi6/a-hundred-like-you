// What the guide says in English. The files next to this one say the same in other languages.
//
// n and all are references such as [count:knee-kneel]: the page puts the figure there.
// could is what people could do, when is when they were asked. words and others are quotes of
// what the visitor wrote. "Keep" is the word on the page's button, so it stays English.

import { inShort } from "../../agents/words.js";

const AFTER = { knee: "about six months after a new knee", hip: "about six months after a new hip" };

export default {
  could: inShort,
  when: ({ kind, joint }) => `${kind === "worry" ? "asked " : ""}${AFTER[joint]}`,

  likeYou: (n, could, when) => `${n} of 100 people like you ${could}, ${when}.`,
  everyone: (n, could, when) => `${n} of 100 people ${could}, ${when}.`,
  there: (n, place, could, when) => `${n} of 100 people operated on at ${place} ${could}, ${when}.`,
  england: (n) => `In all of England it was ${n} of 100.`,
  inEngland: (n, could) => `In all of England, ${n} of 100 people ${could}.`,
  compared: (n, could, all) => `${n} of 100 people like you ${could}. Of everyone, it was ${all} of 100.`,

  notAForecast: "That is how it went for others, not what will happen to you.",
  tooFew: "Too few people started out like you to say something fair, so this is the figure for everyone.",
  tooFewThere: (place) => `Too few people operated on at ${place} answered this to say something fair.`,
  notUsed: (place) => `The answers of people operated on at ${place} are not used for this, because something went wrong when they were recorded.`,
  unreadable: "The figures of that hospital could not be read just now. Please try again in a moment.",
  noneReadable: "None of the desks can be reached right now. Please try again in a moment.",
  notSent: (site) => `Nothing was sent to ${site.replace(/^The /, "the ")}, so I don't know what it would say. You can ask me again, or open its page yourself.`,
  noAnswer: (site) => `${site} did not answer, so I don't know what it would say. Please try again in a moment, or open its page yourself.`,
  noHospital: "You picked no hospital, so nobody was asked. Ask me again when you want to pick one.",

  helpNow: "If anyone is in danger right now, call 999 (outside the UK, your own emergency number), or 111 if you are not sure. If you need someone to talk to, call Samaritans on 116 123, free, day and night.",
  whatThisIs: "This page shows how it went for people in England who had a new hip or knee. Tell me what you want to be able to do again, and see how many of 100 people like you could.",
  whereFrom: "The NHS in England asked people the same questions before a first hip or knee replacement and about six months after. NHS England publishes the answers without names, and this page counts them: operations from April 2022 to March 2025.",
  whoseIsIt: "This is an independent page: the NHS does not run it, and no hospital has checked it. It counts answers that patients gave the NHS.",
  whoAmI: "I am an AI, not a person and not a doctor. I can show you how it went for others, and help you write the questions for your surgeon.",
  whoSees: "What you tap stays on this page. What you type goes to the AI that answers you, and I ask you before anything goes to another website.",
  nobodyCounted: "Nobody counted that here. Your surgeon can tell you the risk for someone with your health.",
  notOurs: "That is for you and your surgeon to decide. This page only shows how it went for others.",

  and: "and",
  or: "or",
  heard: (words) => `I heard ${words}.`,
  heardBut: (words, others) => `I heard ${words}, but nobody was asked about ${others}.`,
  nobodyAsked: (others) => `Nobody was asked about ${others}.`,
  notAsked: "Nobody was asked about that.",
  closest: ({ name }) => `The closest question is "${name.toLowerCase()}".`,
  whichJoint: "Is it about your knee or your hip?",
  choice: "Whether to have it is for you and your surgeon to decide.",
  keep: (several) => (several ? "Please keep what fits." : "Please keep it if that is right."),
  nothingHeard: "I found nothing in that to count, so what do you want to be able to do again? If somebody needs help right now, call 999, or 111 if you are not sure.",
  thereAlready: "That is on the page already.",
  tapFirst: "Please answer the questions about you on the page first, by tapping. I never see what you tap.",
  sheetReady: "Your sheet is on the page. Read it, change what you like, and print it.",

  askGoal: "What could make this more or less likely for me?",
  askHospital: "How did this go for people like me that you operated on here?",
  askNever: (quote) => `I said: ${quote}. Is that realistic for me, and when?`,
};
