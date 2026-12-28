// What the guide asks the evidence desk and the recovery desk: the visitor's own words, with the
// joint in front. A small model that had to word it left out "I live on my own", and put in the name
// of a surgeon. Whoever is named stays here: then code words the request, from the catalogue and
// the desks' topics. The visitor reads it before it goes.

import { sentencesOf } from "../agents/caption.js";
import { isPersonal } from "../agents/personal.js";
import { fold } from "../agents/quotes.js";
import { asSaid, isElsewhere, topicsIn, TROUBLES } from "../agents/topics.js";
import { toldIn } from "../agents/words.js";
import { questionBesides } from "./route.js";
import { sentencesIn } from "./sentences.js";

const LONGEST = 140; // characters, as in shared/agents/agents.js
const NEW_JOINT = { knee: "a new knee", hip: "a new hip" };
const ABOUT = {
  evidence: (topics, joint, isBefore) => `What helps with ${topics || "daily life"} ${isBefore ? "for" : "after"} ${joint}?`,
  recovery: (topics, joint) => `What should somebody know about ${topics || "the first weeks"} with ${joint}?`,
};
const BEFORE_IT = new Set(["exercise before the operation", "without the operation", "which hospital"].map(asSaid));

const oneLine = (text) => text.replace(/\s+/g, " ").trim();
// "Quiero dormir" comes after a comma. Only in German a capital may belong to the word itself.
const inSentence = (quote, language) => (language === "de" ? quote : quote.replace(/^\p{Lu}(?!\p{Lu})/u, (letter) => letter.toLocaleLowerCase(language)));

// The goal somebody means when their words don't say what they are about: "What helps?"
function goalMeant(visit) {
  const kept = visit.goals.filter(({ question, state }) => question && state !== "dropped");
  const goal = kept.find(({ question }) => question === visit.question) ?? kept[0];
  if (!goal) return "";
  const { english, language } = visit.finder;
  return !english && goal.quote ? inSentence(goal.quote, language) : visit.questions.get(goal.question).name.toLowerCase();
}

// What a text is about, in words of ours: "driving, living alone".
function topicsOf({ finder, questions, joint }, text) {
  const topics = finder.topicsIn(text);
  if (topics.length) return topics.map(asSaid);
  const { asked, unasked } = finder.readRequest(text, joint ?? undefined);
  return [...asked.map((id) => questions.get(id).name.toLowerCase()), ...unasked.map(({ topic }) => `"${topic}"`)].filter((name) => !isPersonal(name));
}

// "They only replaced half my knee." There is a card on that, and the one on a full new knee says something else.
function hasHalf({ text }) {
  const told = topicsIn(toldIn(text).join(" "));
  return told.includes("partial knee") && !told.includes("full knee");
}

/**
 * :param desk: "evidence" or "recovery"
 * :param request: what the guide's model would ask, if one chose the desk
 * :param said: what the visitor wrote about it. Without it, that is their last message, or the question in it that
 *   came next to a goal
 */
export function requestForDesk(visit, desk, request = "", said = questionBesides(visit) || visit.words.at(-1)) {
  const { finder, joint } = visit;
  const words = oneLine(said ?? "");
  const topics = topicsOf(visit, words);
  const asks = (text) => finder.asksFor(text).includes(desk);
  const { label, labelled } = sentencesIn(finder.language);
  const withLabel = (text) => {
    if (isElsewhere(text)) return text; // a new knee has nothing to do with "When can I lift things after a hernia?"
    const about = [joint && !finder.jointIn(text) && label[joint], !topics.length && finder.onlyAsks(text) && goalMeant(visit)].filter(Boolean);
    return about.length ? labelled(about, text) : text;
  };
  const isFit = (text) => text.length > 0 && text.length <= LONGEST && !isPersonal(text, finder.language);

  // Next to a question for the other desk, each gets its own half, if that says what it is about.
  const half = finder.asksFor(words).filter((what) => what in ABOUT).length > 1 ? finder.partFor(desk, words) : "";
  const isClear = (text) => topicsOf(visit, text).length > 0;
  const shorter = sentencesOf(words).filter(asks).join(" ");
  const own = topics.length || asks(words) || finder.asksWhatNoCardTells(words) ? [isClear(half) && half, words, (!topics.length || isClear(shorter)) && shorter] : [];
  const inOurs = () => {
    const named = topics.slice(0, 3), isBefore = named.length > 0 && named.every((topic) => BEFORE_IT.has(topic));
    const theirs = hasHalf(visit) ? "a partial new knee" : NEW_JOINT[joint ?? finder.jointIn(words)] ?? "a new hip or knee";
    return ABOUT[desk](named.join(" and "), theirs, isBefore);
  };
  const fitting = own.filter(Boolean).map(withLabel).find(isFit);
  if (fitting) return fitting;
  return topics.length || !isFit(oneLine(request)) ? inOurs() : oneLine(request);
}

const WITH_LABEL = /^[^:：]{2,60}[:：]\s*/; // "New knee: "

/**
 * Whether a letter to a desk tells how somebody is, and asks nothing: "My scar smells." Whoever writes that
 * may need a doctor sooner than a desk, and our signs (agents/urgent.js) don't know every way to say it.
 */
export function tellsHowTheyAre({ finder, text }, letter) {
  const isTheirs = fold(text).text.includes(fold(letter.replace(WITH_LABEL, "")).text);
  return (isTheirs && !finder.asksSomething(letter) && !finder.asksFor(letter).length) || topicsIn(letter).some((topic) => TROUBLES.includes(topic));
}
