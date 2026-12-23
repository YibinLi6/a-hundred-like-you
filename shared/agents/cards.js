// Finding cards at the evidence and the recovery desk. The search is plain code, so that
// the desk's agent only chooses among cards that exist and fit.

import { contentWords } from "./quotes.js";

const MOST = 4;

/** What a desk says when it has no card on a request. Our main page reads it, too. */
export const NO_CARD = "There is no card on this.";

// These words say nothing about the topic: every card here is about people with a new joint.
const NO_TOPIC = new Set(["knee", "knees", "hip", "hips", "replacement", "operation", "surgery", "people", "help", "helps", "before", "after", "what", "which", "who", "when", "many", "time", "times"]);

const sameStart = (one, other) => one === other || (Math.min(one.length, other.length) >= 4 && (one.startsWith(other) || other.startsWith(one)));

function pick(cards, { joint, about, questions }) {
  const asked = contentWords(about).filter((word) => !NO_TOPIC.has(word));
  const hits = (text) => {
    const there = contentWords(text);
    return asked.filter((word) => there.some((other) => sameStart(word, other))).length;
  };
  const found = cards
    .filter((card) => !joint || !card.joints?.length || card.joints.includes(joint))
    .map((card) => {
      const goals = (card.goals || []).filter((goal) => questions.includes(goal)).length;
      const topics = hits([...(card.topics || []), ...(card.situations || []), card.when || ""].join(" "));
      const score = goals * 6 + topics * 4 + hits(card.title) * 3;
      const inText = hits(card.says);
      // A card that says "put weight on the leg" is not about losing weight.
      return { card, score: score || inText > asked.length / 2 ? score + Math.min(inText, 2) : 0 };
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
