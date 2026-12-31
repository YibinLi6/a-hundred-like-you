// What the guide says in English when it has counted a figure again for other people. The files next to this one say
// the same in other languages.
//
// who is a group of people, such as "women". n, m and all are references such as [everyone:knee-kneel:woman]: the page
// puts the figure there. could is what people could do, as in ../../languages/en.js.

import { describeGroup } from "../../../count/say.js";

const EASILY = "could afterwards, with little or no difficulty", NO_TROUBLE = "had little or no trouble with it afterwards";
// The same as could, for people of whom was just said how it was for them before the operation.
const AFTERWARDS = {
  kneel: EASILY, shop: EASILY, socks: EASILY, stairs: EASILY, wash: NO_TROUBLE, transport: NO_TROUBLE,
  pain: "had none or only very mild pain afterwards",
  night: "had it on no more than one or two nights in four weeks afterwards",
  sudden: "had it on no more than one or two days in four weeks afterwards",
  walk: "could walk for more than a quarter of an hour without severe pain afterwards",
  stand: "had little or none afterwards",
  limp: "limped only now and then afterwards, or not at all",
  work: "had little or no pain in the way afterwards",
  giveway: "felt it only now and then afterwards, or not at all",
};
const aged = (people) => ({ "under 60": `${people} under 60`, "60 to 69": `${people} aged 60 to 69`, "70 to 79": `${people} aged 70 to 79`, "80 or over": `${people} aged 80 or over` });
const AGED = aged("people"), AGED_LIKE_YOU = aged("people like you");

export default {
  who: (question, fact, value) => AGED[value] ?? describeGroup(question, { match: { [fact]: value } }),
  // Several things at once: "women aged 80 or over with a disability"
  whoAll: (question, { age, ...match }) => (age ? describeGroup(question, { match }).replace(/^\S+/, (people) => AGED[age].replace("people", people)) : describeGroup(question, { match })),
  afterwards: ({ id, joint }) => AFTERWARDS[id.slice(joint.length + 1)],

  of: (who, n, could) => `Of 100 ${who}, ${n} ${could}.`,
  // The same, and whose they are: an AI translates it for somebody who sees the figures of people like them next to it.
  ofAll: (who, n, could) => `Of all ${who}, ${n} of 100 ${could}.`,
  was: (who, n) => `Of 100 ${who}, it was ${n}.`,
  both: (who, n, could, others, m) => `Of 100 ${who}, ${n} ${could}, and of 100 ${others}, ${m}.`,
  bothOfAll: (who, n, could, others, m) => `Among everyone counted here, ${n} of 100 ${who} ${could}, and ${m} of 100 ${others}.`,
  everyone: (all) => `Of everyone, it was ${all}.`,
  ages: (could, a, b, c, d) => `Of everyone under 60, ${a} of 100 ${could}. Between 60 and 69 it was ${b}, between 70 and 79 it was ${c}, and from 80 on it was ${d}.`,
  hardly: "That is hardly a difference.",
  chance: "Chance alone could make that difference.",

  // The same for the visitor alone, where there are enough people like them: first those who are like them in all they
  // told, but for this one thing. A language without these has the ones above for everybody.
  bothLikeYou: (who, n, could, others, m) => `Among people otherwise like you, ${n} of 100 ${who} ${could}, and ${m} of 100 ${others}.`,
  ofEveryone: (n, m) => `Of everyone, it was ${n} and ${m}.`,
  whoLikeYou: (age) => AGED_LIKE_YOU[age],
  everyoneLikeYou: (all) => `Of all people like you, it was ${all}.`,
  agesLikeYou: (could, a, b, c, d) => `Of 100 people like you under 60, ${a} ${could}. Between 60 and 69 it was ${b}, between 70 and 79 it was ${c}, and from 80 on it was ${d}.`,

  tooFew: (who) => `Fewer than 100 ${who} are counted here, which is too few for a fair figure.`,
  noAges: "I can't compare ages right now. A region is missing from the figure on the page, and the figures for each age are only there for all regions together.",

  // Why the figure of people like the visitor is another one than everyone's. The first is for an AI to read.
  counted: (all) => `I have counted it again for everyone who has just one thing in common with you, and the page shows what differs most from everyone's ${all} of 100. Nobody can say what caused it.`,
  largest: "That is the largest difference here, and nobody can say what caused it.",
  equal: "No other difference here is larger, and nobody can say what caused them.",
  alone: "Nobody can say what caused that.",
  butOf: (who, n) => `But of 100 ${who}, it was ${n}.`,
  butOfBoth: (who, n, others, m) => `But of 100 ${who}, it was ${n}, and of 100 ${others}, ${m}.`,
  asEveryone: "For people like you it was much the same as for everyone.",
  littleDifference: "Counted by one thing at a time, it was much the same, too.",
  untold: "You have said nothing about yourself for this, so the figure on the page is everyone's.",
  // For questions that count by nothing that people said about themselves. While a region is missing there are no ages either.
  onlyAges: (all) => `For this question this page counts by nothing but age. Of everyone, it was ${all} of 100.`,
  oneForAll: (all) => `For this question there is only one figure, for everyone: ${all} of 100.`,

  // topic is what a question can't be counted by, and topics what it can.
  notBy: (topic, topics) => `I can't compare this by ${topic}, only by ${topics}.`,
  age: "their age",
  countsBy: (topics) => `For this question this page counts by ${topics}.`,
  // what is one of untoldOf
  notTold: (what) => `The records behind these figures say nothing about ${what}.`,
  untoldOf: { weight: "people's weight", smoking: "smoking", drinking: "drinking", job: "the work people do or the money they have", skin: "the colour of people's skin or their faith" },
  askThem: "Your surgeon or your GP is the one to ask.",
  onTheirOwn: "People were asked whether they live alone, but this page doesn't count by that.",

  // The last word, for somebody who asked for a cause, or what would be if.
  noCause: "Nobody can say what caused the difference.",
  noPromise: "That is how it went for different people, not what would change for you.",
  noStick: "Nobody here was asked whether they use a stick, but they were asked whether they have a disability.",
  howManyIllnesses: "This page only knows how many illnesses people had, not which.",
};
