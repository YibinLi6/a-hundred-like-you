// What the guide asks the evidence desk and the recovery desk: the visitor's own words, with the
// joint in front. A small model that had to word it left out "I live on my own", and put in the name
// of a surgeon. Whoever is named stays here: then code words the request, from the catalogue and
// the desks' topics. The visitor reads it before it goes.

import { sentencesOf } from "../agents/caption.js";
import { isPersonal } from "../agents/personal.js";
import { topicsIn } from "../agents/topics.js";
import { sentencesIn } from "./sentences.js";

const LONGEST = 140; // characters, as in shared/agents/agents.js
const NEW_JOINT = { knee: "a new knee", hip: "a new hip" };
const ABOUT = {
  evidence: (topics, joint, isBefore) => `What helps with ${topics || "daily life"} ${isBefore ? "for" : "after"} ${joint}?`,
  recovery: (topics, joint) => `What should somebody know about ${topics || "the first weeks"} with ${joint}?`,
};
// The visitor reads the question before it goes, and some topics have names that are no English there: "about pass
// water". The desk knows the topic by these words, too.
const IN_WORDS = {
  "told not to": "being told not to do something", "before the operation": "getting fitter beforehand", "without the operation": "doing without the operation", "which hospital": "choosing a hospital",
  goals: "setting goals", approach: "the way in, from the front or the back,", "looking after": "looking after somebody", "how long in hospital": "how long people stay in hospital", passenger: "getting into a car as a passenger",
  shower: "having a shower", "pass water": "passing water", stick: "walking with a stick", "back to work": "going back to work", "full knee": "having the full knee replaced", "partial knee": "having half the knee replaced",
  groin: "pain in the groin", aids: "gadgets", further: "walking further",
};
const BEFORE_IT = new Set(["before the operation", "without the operation", "which hospital"]);

const TOPICS_OF = { evidence: "onEvidence", recovery: "onRecovery" }; // their lines in shared/agents/asks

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
  const topics = topicsIn(text);
  if (topics.length) return topics;
  const { asked, unasked } = finder.readRequest(text, joint ?? undefined);
  return [...asked.map((id) => questions.get(id).name.toLowerCase()), ...unasked.map(({ topic }) => `"${topic}"`)].filter((name) => !isPersonal(name));
}

/**
 * :param desk: "evidence" or "recovery"
 * :param request: what the guide's model would ask, if one chose the desk
 * :param said: what the visitor wrote about it, if that is not their whole last message
 */
export function requestForDesk(visit, desk, request = "", said = visit.words.at(-1)) {
  const { finder, joint } = visit;
  const words = oneLine(said ?? "");
  const topics = topicsOf(visit, words);
  const asks = (text) => finder.asksFor(text).includes(desk);
  const { label, labelled } = sentencesIn(finder.language);
  const withLabel = (text) => {
    const about = [joint && !finder.jointIn(text) && label[joint], !topics.length && finder.onlyAsks(text) && goalMeant(visit)].filter(Boolean);
    return about.length ? labelled(about, text) : text;
  };
  const isFit = (text) => text.length > 0 && text.length <= LONGEST && !isPersonal(text, finder.language);

  // Next to a question for the other desk, each gets its own half, if that says what it is about.
  const half = finder.asksFor(words).filter((what) => what in ABOUT).length > 1 ? finder.partFor(desk, words) : "";
  const isClear = topicsOf(visit, half).length > 0 || finder.asks(TOPICS_OF[desk], half);
  const own = topics.length || asks(words) ? [isClear && half, words, sentencesOf(words).filter(asks).join(" ")] : [];
  const inOurs = () => {
    const named = topics.slice(0, 3), about = named.map((topic) => IN_WORDS[topic] ?? topic).join(" and ");
    return ABOUT[desk](about, NEW_JOINT[joint ?? finder.jointIn(words)] ?? "a new hip or knee", named.length > 0 && named.every((topic) => BEFORE_IT.has(topic)));
  };
  const fitting = own.filter(Boolean).map(withLabel).find(isFit);
  if (fitting) return fitting;
  return topics.length || !isFit(oneLine(request)) ? inOurs() : oneLine(request);
}
