// Finding cards at the evidence and the recovery desk. The search is plain code, so that
// the desk's agent only chooses among cards that exist and fit.

import { contentWords } from "./quotes.js";

const MOST = 4;

const sameStart = (one, other) => one === other || (Math.min(one.length, other.length) >= 4 && (one.startsWith(other) || other.startsWith(one)));

/**
 * The cards that fit a request, best first.
 *
 * :param cards: all cards of the desk
 * :param words: a Words, which knows the questions of the catalogue
 * :param joint: "knee", "hip" or undefined
 * :param about: a goal or a topic in a few words, or a question id
 */
export function findCards(cards, words, { joint, about = "" }) {
  const questions = new Set(words.questionsAbout(about, joint));
  const asked = contentWords(about).filter((word) => !["knee", "knees", "hip", "hips", "replacement", "operation", "surgery", "help", "helps", "after", "before"].includes(word));
  const hits = (text) => {
    const there = contentWords(text);
    return asked.filter((word) => there.some((other) => sameStart(word, other))).length;
  };
  const found = cards
    .filter((card) => !joint || !card.joints?.length || card.joints.includes(joint))
    .map((card) => {
      const goals = (card.goals || []).filter((goal) => questions.has(goal)).length;
      const topics = hits([...(card.topics || []), ...(card.situations || []), card.when || ""].join(" "));
      return { card, score: goals * 6 + topics * 4 + hits(card.title) * 3 + Math.min(hits(card.says), 2) };
    })
    .sort((one, other) => other.score - one.score);
  // A card that only shares a word with the best ones would lead a small model astray.
  const least = Math.max(1, (found[0]?.score ?? 0) / 3);
  return found.filter(({ score }) => score >= least).slice(0, MOST).map(({ card }) => card);
}
