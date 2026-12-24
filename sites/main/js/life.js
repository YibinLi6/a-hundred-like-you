// What visitors tell about their life beside their goals: "I live on my own", "my bed is upstairs". It
// may be worth asking one of the desks about, and offers.js says what. The goal finder reads the message
// anyway and reports such things. These words check what it says, and find what a small model overlooks.
//
// life/ has one file per language, with the phrases for each of KINDS. Its other lines:
//
//   worked        a job that is over: then `works` doesn't count
//   noStairs, noDriver, noJob
//                 whoever has no stairs at home, doesn't drive, or has no job to go back to
//   quiet         what only sounds like one of them
//   who, month    parts of the others. month is a list from January on
//   now, nextMonth, notMonth, operation, joint
//                 for months.js: words for the month it is, and for the next one, what only sounds like
//                 a month, the operation, and what else is about it, such as kneeling again
//
// ../agents/phrases.js explains how the phrases are written.

import { languagesOf } from "../agents/language.js";
import { LanguageFiles } from "../agents/language-files.js";
import { clauses, findExact, findNearest } from "../agents/quotes.js";
import { Reading } from "../agents/urgent/reading.js";
import { toldIn } from "../agents/words.js";
import { ABOUT_THEIR_LIFE } from "./action-list.js";
import en from "./life/en.js";

const PHRASES = new LanguageFiles(en, (code) => import(`./life/${code}.js`), (code) => `The words for what people tell about their life in "${code}" did not load, so an AI has to notice it.`);

/** What the page knows a question for, the most important first. */
export const KINDS = ["alone", "caring", "upstairs", "tablets", "helped", "drives", "works", "waits", "planned"];

// Of these somebody only tells. A job, a car and the stairs may be a goal in the same words, and what a
// medicine did to them a worry.
const NEVER_A_GOAL = new Set(["alone", "caring", "helped", "waits", "planned"]);

/** A quote has room for so many characters. */
const LONGEST = 80;

/** Fetches the phrases of the languages a text may be in. It never fails. */
export function learnLife(words, text) {
  const codes = words.language === null ? languagesOf(text) : [words.language];
  return PHRASES.learn(codes.length ? codes : undefined);
}

const says = (line, text, codes) => codes.some((code) => new Reading([text], PHRASES.get(code)).mentions(line));
// "I don't drive" has the word of a driver in it, and "There are no stairs at home" that of stairs. But somebody who can't
// just now is a driver: "With this knee I don't drive any more."
const AGAINST = { upstairs: "noStairs", drives: "noDriver", works: "noJob" };
const denies = (kind, clause, codes) => Boolean(AGAINST[kind]) && says(AGAINST[kind], clause, codes) && !says("joint", clause, codes);
/** Whether a sentence says that there is no such thing in their life. "My wife doesn't drive, so I drive" does not. */
function isDenied(kind, text, codes) {
  const all = clauses(text).map((clause) => clause.text);
  return all.some((one) => denies(kind, one, codes)) && !all.some((one) => says(kind, one, codes) && !denies(kind, one, codes));
}
const isOver = (kind, text, codes) => (kind === "works" && says("worked", text, codes)) || isDenied(kind, text, codes);
const kindsIn = (text, codes) => new Set(KINDS.filter((kind) => says(kind, text, codes) && !isOver(kind, text, codes)));

// The visitor's own words for it: the clause that says it, if one does by itself.
const inShort = (text) => (text.length <= LONGEST ? text : `${text.slice(0, text.lastIndexOf(" ", LONGEST) + 1 || LONGEST).trim()}…`);
function quoteFrom(sentence, kind, codes) {
  const { text } = clauses(sentence).find((clause) => kindsIn(clause.text, codes).has(kind)) ?? { text: sentence.trim().replace(/[.!。！]+$/u, "") };
  return inShort(text);
}

/** The languages whose phrases count for what somebody wrote. While theirs is not clear, all that are here do. */
export const wordsHere = ({ language }) => PHRASES.among(language === null ? PHRASES.codes : [language]);

/** The phrases of a language, by the names of their lines. */
export const lifeLines = (code) => PHRASES.get(code);

const namesAGoal = (words, quote) => ["knee", "hip"].some((joint) => {
  const { goals, unasked } = words.match(quote, joint);
  return goals.length + unasked.length > 0;
});

/**
 * Whether words only say how somebody lives, or when the operation is. Small models take such words for
 * something people want: "Me operan en febrero", "I live on my own". But "My wife puts my socks on" is a goal.
 */
export const isOnlyLife = (words, quote) => !words.asks("wish", quote) && !namesAGoal(words, quote) && [...kindsIn(quote, wordsHere(words))].some((kind) => NEVER_A_GOAL.has(kind));

/**
 * What somebody tells about their life: a Map of the kind to a quote. A question tells nothing.
 *
 * :param words: the Words of the visit
 * :param text: what the visitor typed
 * :param also: what the goal finder noticed in it, as in the schema of propose_goals
 */
export function lifeIn(words, text, also = []) {
  const codes = wordsHere(words);
  const told = toldIn(text).map((sentence) => ({ sentence, kinds: kindsIn(sentence, codes) }));
  const found = new Map(told.flatMap(({ sentence, kinds }) => [...kinds].map((kind) => [kind, quoteFrom(sentence, kind, codes)])));
  for (const { quote, about } of also) {
    const kind = ABOUT_THEIR_LIFE[about], theirs = findExact(quote ?? "", text) ?? findNearest(quote ?? "", text);
    if (!kind || !theirs || found.has(kind)) continue;
    const here = told.find(({ sentence }) => sentence.includes(theirs.text));
    // What we have words for is what our words say. And a small model takes a goal for more than that:
    // "I can't put my socks on by myself any more" is nobody who looks after somebody.
    if (!here || here.kinds.size || isGoal(words, kind, theirs.text) || isOver(kind, here.sentence, codes)) continue;
    found.set(kind, quoteFrom(theirs.text, kind, codes));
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
  const isNotSo = { upstairs: (clause) => words.asks("wish", clause), drives: (clause) => says("now", clause, codes) }[kind];
  const isTheirs = (clause) => denies(kind, clause, codes) && !says("who", clause, codes) && !isNotSo?.(clause);
  const said = toldIn(text).flatMap((sentence) => clauses(sentence)).find((clause) => isTheirs(clause.text));
  return said ? inShort(said.text) : null;
}

// A job and a car are goals and part of somebody's life in the same words.
const isGoal = (words, kind, text) => !["works", "drives"].includes(kind)
  && (words.asks("wish", text) || ["knee", "hip"].some((joint) => words.questionsIn(text, joint).strong));
