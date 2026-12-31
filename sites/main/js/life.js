// What visitors tell about their life beside their goals: "I live on my own", "my bed is upstairs". It
// may be worth asking one of the desks about, and offers.js says what. The goal finder reads the message
// anyway and reports such things. These words check what it says, and find what a small model overlooks.
//
// life/ has one file per language, with the phrases for each of KINDS. Its other lines:
//
//   worked        a job that is over: then `works` doesn't count
//   wantsJob      wanting that job back, which counts in a question, too
//   done, notDone, toCome
//                 the operation has been, it only sounds so (a neighbour's, or "if I had it done"), and another one is still to come
//   noStairs, noDriver, noJob
//                 whoever has no stairs at home, doesn't drive, or has no job to go back to
//   quiet         what only sounds like one of them
//   who, month    parts of the others. month is a list from January on
//   now, nextMonth, notMonth, operation, joint
//                 for months.js: words for the month it is, and for the next one, what only sounds like
//                 a month, the operation, and what else is about it, such as kneeling again
//
// ../agents/phrases.js explains how the phrases are written.

import { firstGuess, languagesOf } from "../agents/language.js";
import { breathe, goesFirst, inSlices, LanguageFiles, pause } from "../agents/language-files.js";
import { long, makeNext, quick } from "../agents/phrases.js";
import { clauses, findExact, findNearest, fold } from "../agents/quotes.js";
import { urgentSign } from "../agents/urgent.js";
import { Reading } from "../agents/urgent/reading.js";
import { sentencesIn as allSentencesIn, toldIn } from "../agents/questions.js";
import { ABOUT_THEIR_LIFE } from "./action-list.js";
import { learn, sentencesIn } from "./sentences.js";

const PHRASES = new LanguageFiles(
  undefined,
  (code) => import(`./life/${code}.js`),
  (code) => `The words for what people tell about their life in "${code}" did not load, so an AI has to notice it.`,
);
const READERS = new LanguageFiles(
  undefined,
  (code) => import(`./openly/${code}.js`),
  () => "What reads the visitor's own words did not load, so they are read like a request from another website.",
);

/** What the page knows a question for, the most important first. */
export const KINDS = ["alone", "caring", "upstairs", "tablets", "helped", "drives", "works", "waits", "planned"];

// Of these somebody only tells. A job, a car and the stairs may be a goal in the same words, and what a
// medicine did to them a worry.
const NEVER_A_GOAL = new Set(["alone", "caring", "helped", "waits", "planned"]);

const NOT_ONCE_DONE = ["waits", "planned"];

// A small model ticks "has to drive" at any word about getting about: "I've given up on the bus into town". So words that
// name a bus, a train, a taxi or a lift from somebody don't count for it, unless they also say that the person drives.
// Both are read in folded text, in all ten languages.
const either = (patterns) => long(new RegExp(patterns.join("|"), "u"));
const RIDES = either([
  "\\b(?:bus|buses|coach|train|trains|tram|trams|tube|underground|metro|taxi|taxis|cab|minibus|pullman)\\b",
  "\\b(?:a lift|lifts|(?:give|gives|giving) me lifts?)\\b",
  "autobus|\\b(?:tren|trenes|tranvia|me (?:lleva|llevan|acerca)|[ld]?autocar|memmene\\w*|me (?:conduit|depose))\\b",
  "\\b(?:busse?n?|zug|bahn|strassenbahn|ubahn|mitfahr\\w*|mitgenommen|fahrt mich|treno|passaggio|mi (?:accompagna|porta))\\b",
  "\\b(?:autocarro|onibus|comboio|trem|bonde|boleia|carona|me leva)\\b",
  "\\b(?:pociag\\w*|tramwaj\\w*|metrem|taksowk\\w*|podwoz\\w*|podwiez\\w*|autobuz\\w*|tramvai\\w*|ma duce)\\b",
  "\\b(?:otobus\\w*|tramvay\\w*|taksi\\w*|dolmus\\w*|birakiyor|goturuyor)\\b",
  "公交|公车|公車|巴士|火车|火車|电车|電車|地铁|地鐵|捷运|捷運|出租车|出租車|计程车|計程車|的士|接送|载我|載我|搭便车|搭便車",
]);
const DRIVES = either([
  "\\bi (?:\\w+ ){0,2}drive\\b|\\b(?:now drive|drive (?:now|myself))\\b|\\b(?:im|i am) (?:an? )?(?:\\w+ )?driver\\b",
  "\\b(?:conduzco|soy (?:\\w+ )?(?:conductora?|chofer|taxista)|je (?:\\w+ ){0,2}(?:conduis|conduire)|au volant|je suis (?:\\w+ )?chauffeur)\\b",
  "\\b(?:ich (?:\\w+ ){0,3}(?:selbst|selber|auto)|autofahren|(?:bus|taxi|lkw )fahrer(?:in)?|guido|(?:devo|posso) guidare|(?:sono|faccio) (?:\\w+ )?autista)\\b",
  "\\b(?:conduzo|dirijo|(?:tenho de|preciso) (?:conduzir|dirigir)|sou (?:\\w+ )?motorista|prowadze|jezdze (?:autem|samochodem)|jestem (?:\\w+ )?kierowca)\\b",
  "\\b(?:conduc|sunt (?:\\w+ )?sofer|araba (?:kullaniyorum|suruyorum)|soforum)\\b",
  "我(?:自己|现在|現在)?(?:开车|開車)|我是\\p{Script=Han}{0,3}(?:司机|司機)",
]);
const onlyRides = (text) => {
  const folded = fold(text).text;
  return quick(RIDES).test(folded) && !quick(DRIVES).test(folded);
};

/** A quote has room for so many characters. */
const LONGEST = 80;

/** Fetches what it takes to read what somebody writes of themselves in English (openly/en.js). It never fails. */
export async function learnEnglish(words) {
  await Promise.all([PHRASES, READERS].map((files) => files.learn(["en"])));
  const Reader = READERS.get("en");
  if (Reader) words.openly ??= new Reader(words);
}

// A browser makes a pattern when it is first used, and all of ours together take a slow phone a second. So they are made
// one by one, and then what reads English tries them on a few sentences.
const begun = new WeakMap(); // what reads English > what is left of its sentences
function goOn({ openly }) {
  if (makeNext()) return true;
  if (openly && !begun.has(openly)) begun.set(openly, openly.practise());
  return Boolean(openly) && !begun.get(openly).next().done;
}

/**
 * Gets ready to read while the visitor still writes, a little at a time. A message is first of all read for urgent signs,
 * so that comes first here, too, with a sentence of ours in the language of the page.
 */
export const practise = (words) =>
  goesFirst(async () => {
    const code = words.language ?? "en";
    await learn(code);
    await pause();
    urgentSign(sentencesIn(code).needsAi, code);
    await pause();
    await inSlices(() => goOn(words), pause);
  });

/** What is left of that once the message is here. */
export const getReady = (words) => inSlices(() => goOn(words), breathe);

/** Fetches the phrases of these languages. */
export const learnLines = (codes) => PHRASES.learn(codes);

/**
 * Fetches the phrases of the languages that a text may be in, and for English what reads the visitor's own words.
 *
 * :param text: what somebody wrote, or nothing yet when they have only begun to write
 */
export async function learnLife(words, text = "") {
  const may = words.language === null ? languagesOf(text) : [words.language],
    codes = may.length || text.trim() ? may : [firstGuess()];
  await Promise.all([
    learnLines(codes.length ? codes : undefined),
    (!codes.length || codes.includes("en")) && learnEnglish(words),
  ]);
}

// Whether a text says what a line of the phrases stands for. The text is read once for all lines.
const saidIn = (text, codes) => {
  const readings = codes.map((code) => new Reading([text], PHRASES.get(code)));
  return (line) => readings.some((reading) => reading.mentions(line));
};
const says = (line, text, codes) => saidIn(text, codes)(line);
// "I don't drive" has the word of a driver in it, and "There are no stairs at home" that of stairs. But somebody who can't
// just now is a driver: "With this knee I don't drive any more."
const AGAINST = { upstairs: "noStairs", drives: "noDriver", works: "noJob" };
const denies = (kind, said) => Boolean(AGAINST[kind]) && said(AGAINST[kind]) && !said("joint");
/** Whether a sentence says that there is no such thing in their life. "My wife doesn't drive, so I drive" does not. */
function isDenied(kind, text, codes) {
  if (!AGAINST[kind] || !says(AGAINST[kind], text, codes)) return false;
  const all = clauses(text).map((clause) => {
    const said = saidIn(clause.text, codes),
      doesnt = denies(kind, said);
    return { doesnt, does: !doesnt && said(kind) };
  });
  return all.some(({ doesnt }) => doesnt) && !all.some(({ does }) => does);
}
// Nobody waits for what has been, or knows its date: "I waited two years, and had it done in May." What comes after that
// may be about the other one: "Had my knee done in May, the hip is booked for March."
function isPast(kind, text, codes) {
  if (!NOT_ONCE_DONE.includes(kind) || !tellsItIsDone(text, codes) || says("toCome", text, codes)) return false;
  const all = clauses(text).map((clause) => clause.text),
    last = (is) => all.findLastIndex(is);
  return last((one) => tellsItIsDone(one, codes)) >= last((one) => says(kind, one, codes));
}
const isOver = (kind, text, codes) =>
  (kind === "works" && says("worked", text, codes)) || isPast(kind, text, codes) || isDenied(kind, text, codes);
function kindsIn(words, text, codes, all = text) {
  const said = saidIn(text, codes),
    tells = (kind) => said(kind) || (kind === "works" && codes.includes("en") && words.openly?.tellsOfAJob(text, all));
  return new Set(KINDS.filter((kind) => tells(kind) && !isOver(kind, text, codes)));
}

// The visitor's own words for it: the clause that says it, if one does by itself.
const inShort = (text) =>
  text.length <= LONGEST ? text : `${text.slice(0, text.lastIndexOf(" ", LONGEST) + 1 || LONGEST).trim()}…`;
function quoteFrom(words, sentence, kind, codes) {
  const { text } = clauses(sentence).find((clause) => kindsIn(words, clause.text, codes).has(kind)) ?? {
    text: sentence.trim().replace(/[.!。！]+$/u, ""),
  };
  return inShort(text);
}

// Whoever asks whether they will do their job again has one, though a question tells nothing else.
function jobWanted(words, text, codes) {
  if (ruledOut(words, text, "works")) return null;
  const wanted = allSentencesIn(text)
    .filter((sentence) => !isOver("works", sentence, codes))
    .flatMap((sentence) => clauses(sentence))
    .find((clause) => says("wantsJob", clause.text, codes));
  return wanted ? inShort(wanted.text) : null;
}

/** The languages whose phrases count for what somebody wrote. While theirs is not clear, all that are here do. */
export const wordsHere = ({ language }) => PHRASES.among(language === null ? PHRASES.codes : [language]);

/**
 * Whether somebody tells that they, or the one it is about, have had the operation: "Day 20 after my new knee." Not while
 * another one is still to come, nor when it was the neighbour's.
 */
export function hasBeenDone(words, text) {
  const codes = wordsHere(words),
    told = toldIn(text);
  return !told.some((one) => says("toCome", one, codes)) && told.some((one) => tellsItIsDone(one, codes));
}
const tellsItIsDone = (sentence, codes) =>
  clauses(sentence).some(({ text }) => says("done", text, codes) && !says("notDone", text, codes));

/** The phrases of a language, by the names of their lines. */
export const lifeLines = (code) => PHRASES.get(code);

const namesAGoal = (words, quote) =>
  ["knee", "hip"].some((joint) => {
    const { goals, unasked } = words.match(quote, joint);
    return goals.length + unasked.length > 0;
  });

/**
 * Whether words only say how somebody lives, or when the operation is. Small models take such words for
 * something people want: "Me operan en febrero", "I live on my own". But "My wife puts my socks on" is a goal.
 */
export const isOnlyLife = (words, quote) =>
  !words.asks("wish", quote) &&
  !namesAGoal(words, quote) &&
  [...kindsIn(words, quote, wordsHere(words))].some((kind) => NEVER_A_GOAL.has(kind));

/**
 * What somebody tells about their life: a Map of the kind to a quote. A question tells nothing.
 *
 * :param words: the Words of the visit
 * :param text: what the visitor typed
 * :param also: what the goal finder noticed in it, as in the schema of propose_goals
 */
export function lifeIn(words, text, also = []) {
  const codes = wordsHere(words);
  const told = toldIn(text).map((sentence) => ({ sentence, kinds: kindsIn(words, sentence, codes, text) }));
  // A model may tick what they say isn't so: a wait or a date once it has been done, a job when they are retired, or that they
  // live alone next to "my wife helps me".
  const isSaidToBeNo = (kind, sentence) =>
    (NOT_ONCE_DONE.includes(kind) && hasBeenDone(words, text)) ||
    (kind !== "alone" ? Boolean(ruledOut(words, text, kind)) : says("who", sentence, codes));
  const found = new Map(
    told.flatMap(({ sentence, kinds }) => [...kinds].map((kind) => [kind, quoteFrom(words, sentence, kind, codes)])),
  );
  const job = found.has("works") ? null : jobWanted(words, text, codes);
  if (job) found.set("works", job);
  for (const { quote, about } of also) {
    const kind = ABOUT_THEIR_LIFE[about],
      theirs = findExact(quote ?? "", text) ?? findNearest(quote ?? "", text);
    if (!kind || !theirs || found.has(kind)) continue;
    const here = told.find(({ sentence }) => sentence.includes(theirs.text));
    // What we have words for is what our words say. And a small model takes a goal for more than that:
    // "I can't put my socks on by myself any more" is nobody who looks after somebody.
    if (
      !here ||
      here.kinds.size ||
      isGoal(words, kind, theirs.text) ||
      (kind === "drives" && onlyRides(here.sentence)) ||
      isOver(kind, here.sentence, codes) ||
      isSaidToBeNo(kind, here.sentence)
    )
      continue;
    found.set(kind, quoteFrom(words, theirs.text, kind, codes));
  }
  return found;
}

/**
 * The visitor's own words that rule one of KINDS out, or null: "I'm retired" for a job. What they say of somebody else
 * doesn't, nor what this knee keeps them from.
 */
export function ruledOut(words, text, kind) {
  const codes = wordsHere(words);
  // Many dream of a bungalow, and a car may only stand still for now.
  const isNotSo = { upstairs: (clause) => words.asks("wish", clause), drives: (clause) => says("now", clause, codes) }[
    kind
  ];
  const isTheirs = (clause) => denies(kind, saidIn(clause, codes)) && !says("who", clause, codes) && !isNotSo?.(clause);
  const said = toldIn(text)
    .flatMap((sentence) => clauses(sentence))
    .find((clause) => isTheirs(clause.text));
  return said ? inShort(said.text) : null;
}

// A job and a car are goals and part of somebody's life in the same words.
const isGoal = (words, kind, text) =>
  !["works", "drives"].includes(kind) &&
  (words.asks("wish", text) || ["knee", "hip"].some((joint) => words.questionsIn(text, joint).strong));
