// What a question holds besides the thing it wants a figure for: "My surgeon said 9 out of 10 can kneel. Is that right?"
// "How many are still happy after ten years?" "Does that hold for a partial knee?" An answer that passes over it answers
// something that nobody asked. The words for it are in shared/agents/asks/, and the guard finds shares and times in what
// people type as it does in what an AI writes.

import { joined, sentencesOf } from "../agents/caption.js";
import { clauses, fold } from "../agents/quotes.js";
import { DANGERS, topicsIn, TROUBLES } from "../agents/topics.js";
import { facts } from "./page/facts.js";
import { sentencesIn } from "./sentences.js";

// Whom the records don't tell apart, or leave out. Each has a line in asks/ and a sentence in languages/.
const ABROAD = "abroad"; // "Can I fly to Spain after six weeks?" asks something else
const NOT_TOLD = ["ownWords", "partial", "both", "redone", ABROAD, "paid", "waiting"];
export const OTHER_JOINT = "otherJoint"; // "My hip hurts too. Does that matter?" "My other knee is just as bad."
const REMARK = 60; // characters
const SPANS = new Set(["day", "week", "fortnight", "month", "year"]),
  LONGEST = 40; // years. More is somebody's age
const isTheirAnswer = ({ unit, values }) => unit === "month" && values.length === 1 && values[0] === 6; // when people were asked
const FIGURE = /\[(count|everyone):([a-z-]+)\]/;

// "Can I trust this knee on the stairs?" and "No me fío de la rodilla" doubt a leg, and no figure. But "Can I trust this for
// a new knee?" and "¿Son fiables las cifras de rodilla?" ask about ours. The words are folded, in ten languages.
const LEG = new RegExp(
  "(?<!\\b(?:for|after|about|with|para|pour|apres|fur|nach|per|dopo|depois|dla|po|pentru|dupa|icin) (?:\\w+ ){0,2})\\b(?:knees?|legs?|hips?|joints?|rodillas?|piernas?|cadera|genoux?|jambes?|hanche|knien?|beine?n?|hufte|ginocchi[oa]|gamb[ae]|anca|joelhos?|pernas?|quadril|kolan\\w*|nog[aeiio]\\w*|biodr\\w*|genunchi\\w*|picior\\w*|sold\\w*|diz\\w*|baca[gk]\\w*|kalca\\w*)\\b|[膝腿髋髖胯]|\\btrust (?:it|this|that) (?:on|to|with|again|not|when|going|outside|down|up)\\b",
);
const OF_FIGURES =
  /number|figure|percent|stat[isz]|result|answer|\bdat[aeio]s?\b|numer|cifr|chiffre|donnee|repon|zahl|\bdaten|angabe|antwort|rispost|\bdados|respost|respond|contest|liczb|\bdan[ey]|odpowied|raspun|rakam|\bsayi|\bveri|cevap|yanit|%|[数數][字据據]|[统統][计計]|回答|回[复復]/;
// And "Can I trust my surgeon?" doubts a person.
const DOCTOR =
  /\b(?:surgeons?|doctors?|consultants?|nurses?|physios?|cirujan\w*|medic\w*|enferm\w*|chirurg\w*|docteur\w*|infirm\w*|arzt\w*|doktor\w*|cirurgi\w*|lekarz\w*|cerrah\w*)\b|[医醫][生师師]|大夫|[护護]士/;
// "Is it accurate that a sore calf is a bad sign?" is about the calf.
const isOnATrouble = (sentence) =>
  topicsIn(sentence).some((topic) => DANGERS.includes(topic) || TROUBLES.includes(topic));
const isAboutTheirs = (sentence) => {
  const { text } = fold(sentence);
  return (LEG.test(text) || DOCTOR.test(text) || isOnATrouble(sentence)) && !OF_FIGURES.test(text);
};
/** Whether somebody asks what our figures are worth when most people did not answer. */
const doubtsTheFigures = (finder, words) =>
  finder.asks("howManyAnswered", words) || finder.sentencesWith("doubt", words).some((one) => !isAboutTheirs(one));

// The guard's readers of shares and times. They come with the first message, as all of the guard does, so that the page
// opens fast. Until then nothing is found.
let readers = null;
const fetchReaders = () =>
  Promise.all([import("../guard/in-words.js"), import("../guard/numerals.js"), import("../guard/statistics.js")]).then(
    ([{ findShares }, { findTimes }, { findStatistics }]) => ({ findShares, findTimes, findStatistics }),
    () => null,
  );
const timesIn = (text) => readers?.findTimes(text) ?? [];
let known = null; // facts.json, once somebody has asked who did not answer

/**
 * What else is in the words of a visitor:
 *   told      somebody else has told them how it goes: a surgeon, a leaflet, a neighbour. With a figure, for a certain
 *             time, or they ask whether it is true
 *   theirs    the same with a figure: "9 out of 10"
 *   then      they ask about another time than about six months after the operation
 *   years     that time is years away
 *   doubt     they ask what the figures are worth when most people did not answer
 *   notTold   one of NOT_TOLD, or OTHER_JOINT when they want to know whether that matters, or remark no more than that
 *   choice    they also ask whether to have it
 */
export function whatElse(finder, words) {
  const isSpan = (time) =>
    SPANS.has(time.unit) &&
    !isTheirAnswer(time) &&
    !(time.unit === "year" && time.values.some((value) => value > LONGEST));
  const holdsAShare = (sentence) =>
    readers !== null && readers.findStatistics(sentence).length + readers.findShares(sentence).length > 0;
  // Without their answer's own time: "six months after" is no other time.
  const withoutTheirs = (one) =>
    timesIn(one)
      .filter(isTheirAnswer)
      .reduceRight((text, { start, end }) => `${text.slice(0, start)} ${text.slice(end)}`, one);
  const asking = finder.asking(words),
    isThen = (one) => timesIn(one).some(isSpan) || finder.wordsFor("anotherTime", withoutTheirs(one));
  const times = (asking.length ? asking : [words]).flatMap(timesIn).filter(isSpan); // "In four months will I be able to kneel" has no mark
  const said = finder.sentencesWith("saidSo", words),
    theirs = said.some(holdsAShare);
  const isAsked = finder.asksSomething(words),
    applies = finder.asks("applies", words);
  const isSoreToo = finder.wordsFor(OTHER_JOINT, words) !== "";
  const isElse = (line) =>
    (line === "partial" && finder.jointIn(words) === "hip") ||
    (line === "both" && isSoreToo) ||
    (line === ABROAD && !applies);
  const found = (line) =>
    !isElse(line) && ((isAsked && finder.asks(line, words)) || (applies && finder.wordsFor(line, words)));
  const isOnAnotherJoint =
    isSoreToo && (isAsked ? applies || finder.asks("matters", words) : words.trim().length <= REMARK);
  return {
    told: theirs || said.some(isThen) || (said.length > 0 && finder.asks("isItTrue", words)),
    theirs,
    then: [...said, ...(asking.length ? asking : [words])].some(isThen),
    years:
      finder.asks("inYears", words) || times.some(({ unit, values }) => unit === "year" && Math.max(...values) >= 2),
    doubt: doubtsTheFigures(finder, words),
    notTold: isOnAnotherJoint ? OTHER_JOINT : (NOT_TOLD.find(found) ?? ""),
    choice: finder.isAboutTheChoice(words) && clauses(words).some(({ text }) => finder.asksWhetherToOperate(text)),
  };
}

// The recovery desk has cards on the first weeks, and nobody was asked about them: "Is it normal that it still hurts after a fortnight?"
const IN_WEEKS = { day: 1 / 7, week: 1, fortnight: 2, month: 4.35 },
  FIRST_WEEKS = 12;
const THE_FIRST =
  /\b(?:first (?:few |couple of )?(?:night|day|week)s?|primer[ao]s? (?:noche|dia|semana)s?|premiere?s? (?:nuit|jour|semaine)s?|ersten? (?:paar )?(?:nacht|tag|woche)\w*|prim[aeio]\w* (?:nott|giorn|settiman|nopt|noapt|zile|saptaman)\w*|primeir[ao]s? (?:noite|dia|semana)s?|pierwsz\w* (?:noc|dni|tygodni)\w*|ilk (?:birkac )?(?:gece|gun|hafta)\w*)\b|[头頭最前][初一两兩三几幾]?[个個]?(?:晚上|天|夜|[周週]|星期)/;
/** Whether the time that they ask about lies in the first weeks. */
export function isInTheFirstWeeks(finder, words) {
  const asking = finder.asking(words),
    times = (asking.length ? asking : [words]).flatMap(timesIn);
  return times.length
    ? times.every(({ unit, values }) => unit in IN_WEEKS && Math.max(...values) * IN_WEEKS[unit] <= FIRST_WEEKS)
    : THE_FIRST.test(fold(words).text);
}

/** Fetches what the page has to know for whatElse(). It never fails: without it a figure of theirs is passed over, or ours is left out. */
export async function learnWhatElse(finder, words) {
  readers ??= await fetchReaders();
  if (!doubtsTheFigures(finder, words)) return;
  known = await facts().catch(() => null);
}

/**
 * A prepared answer with what else the question holds, right behind its figures: that is what somebody asked, and the
 * guide's bar shows two sentences.
 */
export function withWhatElse(said, { finder, questions }, words) {
  const [, whose, id] = FIGURE.exec(said ?? "") ?? [],
    question = questions.get(id);
  if (!question) return said;
  const { theirs, then, doubt, choice } = whatElse(finder, words),
    say = sentencesIn(finder.language),
    isNew = (one) => !said.includes(one);
  const all = sentencesOf(said),
    from = all.findIndex((one) => FIGURE.test(one)),
    length = all.slice(from).findIndex((one) => !FIGURE.test(one));
  const at = length < 0 ? all.length : from + length;
  return joined([
    ...all.slice(0, at),
    theirs ? say.otherFigure : "",
    then ? say.onlyThen : "",
    doubt ? sayWhoAnswered(finder, question) : "",
    finder.asks("ill", words) ? say.whateverHealth : "",
    ...all.slice(at),
    // Next to somebody else's figure it helps to see both of ours.
    theirs && whose === "count" && isNew(`[everyone:${id}]`) ? sentencesOf(say.comparisonOf(question)).at(-1) : "",
    choice && isNew(say.choice) ? say.choice : "",
  ]);
}

/** Who did not answer, and what that could mean for the figure of everyone. */
export function sayWhoAnswered({ language }, question) {
  const say = sentencesIn(language),
    fact = (what) => known?.[`${question?.id}-${what}`]?.value;
  const [worse, everyone] = [fact("if-worse"), fact("everyone")];
  return joined([say.whoAnswered, worse === undefined ? "" : say.ifTheyDidWorse(worse, everyone), say.howSure]);
}
