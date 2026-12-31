// What the guide asks the evidence desk and the recovery desk: the visitor's own words, with the
// joint in front. A small model that had to word it left out "I live on my own", and put in the name
// of a surgeon. Whoever is named stays here: then code words the request, from the catalogue and
// the desks' topics. The visitor reads it before it goes.

import { sentencesOf } from "../agents/caption.js";
import { isPersonal } from "../agents/personal.js";
import { fold } from "../agents/quotes.js";
import { asSaid, DANGERS, isElsewhere, topicsIn, TROUBLES } from "../agents/topics.js";
import { wordsForADesk } from "./route/last-message.js";
import { sentencesIn } from "./sentences.js";
import { hasHalf } from "./sheet-questions.js";
import { asksIt, NO_SUBJECT } from "./told-and-asked.js";

const LONGEST = 140; // characters, as in shared/agents/step-tools.js
const MOST = 2; // topics in a letter that code words
const NEW_JOINT = { knee: "a new knee", hip: "a new hip" };
const ABOUT = {
  evidence: (topics, joint, isBefore) =>
    `What helps with ${topics || "daily life"} ${isBefore ? "for" : "after"} ${joint}?`,
  recovery: (topics, joint) => `What should somebody know about ${topics || "the first weeks"} with ${joint}?`,
};
const BEFORE_IT = new Set(["exercise before the operation", "without the operation", "which hospital"].map(asSaid));

const oneLine = (text) => text.replace(/\s+/g, " ").trim();
// "Quiero dormir" comes after a comma. Only in German a capital may belong to the word itself.
const inSentence = (quote, language) =>
  language === "de" ? quote : quote.replace(/^\p{Lu}(?!\p{Lu})/u, (letter) => letter.toLocaleLowerCase(language));

// The goal somebody means when their words don't say what they are about: "What helps?"
function goalMeant(visit) {
  const kept = visit.goals.filter(({ question, state }) => question && state !== "dropped");
  const goal = kept.find(({ question }) => question === visit.question) ?? kept[0];
  if (!goal) return "";
  const { english, language } = visit.finder;
  return !english && goal.quote
    ? inSentence(goal.quote, language)
    : visit.questions.get(goal.question).name.toLowerCase();
}

// Of these one is enough: "insomnia and sleeping". The one that says more comes first.
const ALIKE = [
  ["insomnia", "sleeping"],
  ["swelling", "a warm joint"],
  ["shower", "a bath"],
  ["stick", "crutches"],
  ["groin", "lasting pain", "painkillers", "pain"],
  ["back to work", "sick note"],
  ["first steps", "weight on the leg", "further"],
  ["exercise before the operation", "strength", "physiotherapy"],
  ["a fall", "balance"],
  ["help at home", "living alone", "looking after"],
];
const saysLess = (one, other) =>
  ALIKE.some((group) => group.includes(other) && group.indexOf(one) > group.indexOf(other));
// The topics that a letter names, the most telling ones first. "New knee" is said anyway.
function forALetter(topics) {
  const telling = topics.filter((topic) => !NO_SUBJECT.includes(topic)),
    first = [...telling].sort((one, other) => TROUBLES.includes(other) - TROUBLES.includes(one));
  return (first.length ? first : topics).filter((topic, _, all) => !all.some((other) => saysLess(topic, other)));
}

// What a text is about, in words of ours: "driving, living alone".
function topicsOf({ finder, questions, joint }, text) {
  const topics = finder.topicsIn(text);
  if (topics.length) return forALetter(topics).map(asSaid);
  const { asked, unasked } = finder.readRequest(text, joint ?? undefined);
  return [
    ...asked.map((id) => questions.get(id).name.toLowerCase()),
    ...unasked.map(({ topic }) => `"${topic}"`),
  ].filter((name) => !isPersonal(name));
}

/**
 * :param desk: "evidence" or "recovery"
 * :param request: what the guide's model would ask, if one chose the desk
 * :param said: what the visitor wrote about it. Without it, that is their last message, or the question in it that
 *   came next to a goal
 */
export function requestForDesk(visit, desk, request = "", said = wordsForADesk(visit)) {
  const { finder, joint } = visit;
  const words = oneLine(said ?? "");
  const topics = topicsOf(visit, words);
  const asks = (text) => finder.asksFor(text).includes(desk);
  const { label, labelled } = sentencesIn(finder.language);
  const withLabel = (text) => {
    if (isElsewhere(text)) return text; // a new knee has nothing to do with "When can I lift things after a hernia?"
    const about = [
      joint && !finder.jointIn(text) && label[joint],
      !topics.length && finder.onlyAsks(text) && goalMeant(visit),
    ].filter(Boolean);
    return about.length ? labelled(about, text) : text;
  };
  const isFit = (text) => text.length > 0 && text.length <= LONGEST && !isPersonal(text, finder.language);

  // Next to a question for the other desk, each gets its own half, if that says what it is about.
  const half = finder.asksFor(words).filter((what) => what in ABOUT).length > 1 ? finder.partFor(desk, words) : "";
  const isClear = (text) => topicsOf(visit, text).length > 0;
  const shorter = sentencesOf(words).filter(asks).join(" ");
  const own =
    topics.length || asks(words) || finder.asksWhatNoCardTells(words)
      ? [isClear(half) && half, words, (!topics.length || isClear(shorter)) && shorter]
      : [];
  const inOurs = () => {
    const named = topics.slice(0, MOST),
      isBefore = named.length > 0 && named.every((topic) => BEFORE_IT.has(topic));
    // "They only replaced half my knee." There is a card on that, and the one on a full new knee says something else.
    const theirs = hasHalf(visit.text)
      ? "a partial new knee"
      : (NEW_JOINT[joint ?? finder.jointIn(words)] ?? "a new hip or knee");
    return ABOUT[desk](named.join(" and "), theirs, isBefore);
  };
  const fitting = own.filter(Boolean).map(withLabel).find(isFit);
  // Of a long story only the question goes, and that has to say it is about half a knee.
  const leavesOutHalf = words !== oneLine(visit.words.at(-1) ?? "") && hasHalf(visit.words.at(-1)) && !hasHalf(words);
  if (fitting && !leavesOutHalf) return fitting;
  // "What helps with daily life?" is nobody's question. Their own is better, without what they tell around it.
  const alone =
    !topics.length && !isFit(oneLine(request)) && sentencesOf(words).filter(asksIt).map(withLabel).findLast(isFit);
  if (alone) return alone;
  return topics.length || !isFit(oneLine(request)) ? inOurs() : oneLine(request);
}

const WITH_LABEL = /^[^:：]{2,60}[:：]\s*/; // "New knee: "

/**
 * Whether a letter to a desk tells how somebody is, and asks nothing: "My scar smells." Or it names a trouble, or what can't
 * wait: "Should my calf be sore as well?" Whoever writes that may need a doctor sooner than a desk, and our signs
 * (agents/urgent.js) don't know every way to say it.
 */
export function tellsHowTheyAre({ finder, text }, letter) {
  const isTheirs = fold(text).text.includes(fold(letter.replace(WITH_LABEL, "")).text);
  return (
    (isTheirs && !finder.asksSomething(letter) && !finder.asksFor(letter).length) ||
    topicsIn(letter).some((topic) => DANGERS.includes(topic) || TROUBLES.includes(topic))
  );
}
