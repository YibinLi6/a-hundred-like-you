// What our recovery desk may ask back. With its cards it can ask one thing about the person they are for, such as
// whether there are stairs at home, when the answer brings one more card. It never asks about anybody's health.
//
// The question stands in words at the end of the desk's answer, so that the agent of any website can pass it on. Our
// own pages know the same few questions. So whatever an AI may write there, nobody who comes to us is asked anything else.

import { topicsIn } from "./topics.js";

/**
 * asks      the question
 * told      the topics (topics.js) under which a request says it already
 * yes, no   { says, card }: the answer that goes back to the desk, and the card that comes for it. An answer that would
 *           bring no card is left out, and doesn't have to go back
 */
export const QUESTIONS = {
  home: {
    asks: "Will somebody be with you at home in the first days?", told: ["living alone", "looking after"],
    yes: { says: "Somebody will be there at home in the first days.", card: "H05" }, no: { says: "Nobody will be there at home in the first days.", card: "H04" },
  },
  stairs: { asks: "Do you have stairs at home?", told: ["stairs"], yes: { says: "There are stairs at home.", card: "H08" } },
  job: { asks: "Do you have a job to go back to?", told: ["back to work"], yes: { says: "There is a job to go back to.", card: "H20" } },
  driving: { asks: "Do you drive a car yourself?", told: ["driving"], yes: { says: "There is a car to drive again.", card: "H19" } },
};
const IDS = Object.keys(QUESTIONS);
const answersOf = ({ yes, no }) => [yes, no].filter(Boolean);

/** The card for a request that answers one of our questions, by its reference, or null. */
export const cardFor = (request) => IDS.flatMap((id) => answersOf(QUESTIONS[id])).find(({ says }) => request.includes(says))?.card ?? null;

/**
 * What the desk asks back when it has found these cards for a request: the id of a question, or null.
 *
 * :param wish: what its agent wants to know, in a word or two. When none of our questions is in it, nothing is asked.
 *     Without an agent, or when it wants to know what the request says, the first question counts that is still open
 */
export function questionFor(request, cards, wish) {
  if (!/[?？]/.test(request) || cards.some(({ when }) => when === "urgent")) return null; // an answer to a question gets no other one
  const topics = topicsIn(request), isThere = (ref) => cards.some((card) => card.ref === ref);
  const open = IDS.filter((id) => !QUESTIONS[id].told.some((topic) => topics.includes(topic)) && !answersOf(QUESTIONS[id]).some(({ card }) => isThere(card)));
  const [wanted] = new RegExp(`\\b(?:${IDS.join("|")})\\b`).exec(String(wish ?? "").toLowerCase()) ?? [];
  if (wish && !wanted) return null;
  return open.find((id) => id === wanted) ?? open[0] ?? null;
}

/** The question in a desk's answer, by its id, or null. */
export const questionIn = (text) => IDS.find((id) => text.includes(QUESTIONS[id].asks)) ?? null;
