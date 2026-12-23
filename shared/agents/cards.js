// Finding cards at the evidence and the recovery desk. The search is plain code, so that
// the desk's agent only chooses among cards that exist and fit.

import { contentWords } from "./quotes.js";
import { topicsIn } from "./topics.js";

const MOST = 4;

/** What a desk says when it has no card on a request. Our main page reads it, too. */
export const NO_CARD = "There is no card on this.";

// These words say nothing about the topic: every card here is about people with a new joint. For work
// as a job there is a topic of its own.
const NO_TOPIC = new Set(`knee knees hip hips replacement replacements replaced operation op surgery people person help helps helped before after
  what which who when where why how many much time times long back even actually really still good better best first start thing things anything something
  day days week weeks work works worked`.split(/\s+/));
// Somebody who tells this wants to hear about it first, whatever else they ask.
const ABOUT_THEM = new Set(["living alone", "looking after"]);
const FEW_GOALS = 4; // a card with more is about everything

const sameStart = (one, other) => one === other || (Math.min(one.length, other.length) >= 4 && (one.startsWith(other) || other.startsWith(one)));
const suffixesOf = (ids) => new Set((ids ?? []).map((id) => id.slice(id.indexOf("-") + 1)));

// How well the goals of a card fit those of the request. A card about one goal is not the best answer
// to somebody who names none.
function fitOfGoals(card, wanted) {
  const goals = suffixesOf(card.goals);
  if (!wanted.size) return goals.size === 1 ? -2 : 0;
  const both = [...goals].filter((goal) => wanted.has(goal)).length;
  return both && (goals.size > FEW_GOALS ? 4 : 6) + (both - 1) * 2;
}

function pick(cards, { joint, about, questions }) {
  const asked = [...new Set(contentWords(about))].filter((word) => !NO_TOPIC.has(word));
  const named = topicsIn(about);
  // A card whose title is about the topic comes before one that only touches on it.
  const worthOf = (topic, title) => (ABOUT_THEM.has(topic) ? 14 : 6) + (title.includes(topic) ? 2 : 0);
  const wanted = suffixesOf(questions);
  const hits = (text) => {
    const there = contentWords(text);
    return asked.filter((word) => there.some((other) => sameStart(word, other))).length;
  };
  const found = cards
    .filter((card) => !joint || !card.joints?.length || card.joints.includes(joint))
    .map((card) => {
      const title = named.length ? topicsIn(card.title) : [];
      const topics = named.filter((topic) => card.topics?.includes(topic)).reduce((sum, topic) => sum + worthOf(topic, title), 0);
      const words = hits([...(card.topics || []), ...(card.situations || []), card.when || ""].join(" "));
      const score = fitOfGoals(card, wanted) + topics + words * 4 + hits(card.title) * 3;
      const inText = hits(card.says);
      // A card that says "put weight on the leg" is not about losing weight.
      return { card, score: score > 0 || inText > asked.length / 2 ? score + Math.min(inText, 2) : 0 };
    })
    .sort((one, other) => other.score - one.score);
  // A card that only shares a word with the best ones would lead a small model astray.
  const least = Math.max(1, (found[0]?.score ?? 0) / 3);
  return found.filter(({ score }) => score >= least).slice(0, MOST).map(({ card }) => card);
}

/**
 * The cards that fit a request, best first.
 *
 * :param cards: all cards of the desk
 * :param words: a Words, which knows the questions of the catalogue
 * :param joint: "knee", "hip" or undefined
 * :param about: a goal or a topic in a few words, or a question id
 */
export function findCards(cards, words, { joint, about = "" }) {
  return pick(cards, { joint, about, questions: words.readRequest(about, joint).asked });
}

/** The cards on what comes closest to something no card is about: on walking, for "dancing". */
export function closestCards(cards, words, { joint, about = "" }) {
  const { unasked } = words.readRequest(about, joint);
  return pick(cards, { joint, about: "", questions: unasked.flatMap(({ closest }) => closest.slice(0, 1)) });
}
