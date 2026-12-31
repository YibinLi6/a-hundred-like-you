// What our recovery desk may ask back. With its cards it can ask one thing about the person they are for, such as
// whether there are stairs at home, when the answer brings one more card. It never asks about anybody's health.
//
// The question stands in words at the end of the desk's answer, so that the agent of any website can pass it on. Our
// own pages know the same few questions. So whatever an AI may write there, nobody who comes to us is asked anything else.

import { topicsIn } from "./topics.js";

/**
 * asks      the question
 * told      the topics (topics.js) under which a request says it already
 * yes, no   { says, card }: the answer that goes back to the desk, and the card that comes for it
 * without   what we say after a "No" that brings no card. It doesn't have to go back
 */
export const QUESTIONS = {
  home: {
    asks: "Will somebody be with you at home in the first days?",
    told: ["living alone", "looking after"],
    yes: { says: "Somebody will be there at home in the first days.", card: "H05" },
    no: { says: "Nobody will be there at home in the first days.", card: "H04" },
  },
  stairs: {
    asks: "Do you have stairs at home?",
    told: ["stairs"],
    yes: { says: "There are stairs at home.", card: "H08" },
    without: "Then you don't need the card on stairs.",
  },
  job: {
    asks: "Do you have a job to go back to?",
    told: ["back to work"],
    yes: { says: "There is a job to go back to.", card: "H20" },
    without: "Then you don't need the card on going back to work.",
  },
  driving: {
    asks: "Do you drive a car yourself?",
    told: ["driving"],
    yes: { says: "There is a car to drive again.", card: "H19" },
    without: "Then you don't need the card on driving.",
  },
};
const IDS = Object.keys(QUESTIONS);
const AT_HOME = ["home", "stairs", "driving"];
/**
 * What somebody can be asked who wants to know about these, by the topics of the cards. Whoever asks when they can drive
 * may have a job to go back to. But next to an answer about living alone, pain or kneeling that would come out of the blue.
 */
const BESIDE = {
  "living alone": AT_HOME,
  "looking after": AT_HOME,
  "help at home": AT_HOME,
  "getting ready": AT_HOME,
  stairs: ["home"],
  shower: ["home"],
  housework: ["home"],
  shopping: ["home"],
  sleeping: ["stairs"],
  driving: ["job"],
  recovery: ["job"],
  "back to work": ["driving"],
  passenger: ["driving"],
  "public transport": ["driving"],
};
// Whoever says one of these is not asked about a job.
const PAST_WORK =
  /\bretired\b|\b(?:i am|i['’]?m|she is|she['’]?s|he is|he['’]?s|aged?) [789]\d\b|\b[789]\d[ -]years?[ -]old\b/i;
// "How many stairs should I be doing by now?" Their first days at home are over.
const PAST_THE_FIRST_DAYS = /\bby now\b|\b(?:weeks?|months?) ago\b/i;
const answersOf = ({ yes, no }) => [yes, no].filter(Boolean);

/** The card for a request that answers one of our questions, by its reference, or null. */
export const cardFor = (request) =>
  IDS.flatMap((id) => answersOf(QUESTIONS[id])).find(({ says }) => request.includes(says))?.card ?? null;

/**
 * What the desk asks back when it has found these cards for a request: the id of a question, or null.
 *
 * :param wish: what its agent wants to know, in a word or two. When none of our questions is in it, or one that does not
 *     belong there, nothing is asked. Without an agent, or when it wants to know what the request says, the first one counts
 */
export function questionFor(request, cards, wish) {
  if (cards.some(({ when }) => when === "urgent")) return null;
  const topics = topicsIn(request),
    isThere = (ref) => cards.some((card) => card.ref === ref);
  const isKnown = (id) =>
    QUESTIONS[id].told.some((topic) => topics.includes(topic)) ||
    answersOf(QUESTIONS[id]).some(({ card }) => isThere(card));
  const fits = (id) =>
    topics.some((topic) => BESIDE[topic]?.includes(id)) &&
    !(id === "job" && PAST_WORK.test(request)) &&
    !(id === "home" && PAST_THE_FIRST_DAYS.test(request));
  const open = IDS.filter((id) => fits(id) && !isKnown(id));
  const [wanted] = new RegExp(`\\b(?:${IDS.join("|")})\\b`).exec(String(wish ?? "").toLowerCase()) ?? [];
  if (wish && !(wanted && isKnown(wanted))) return open.find((id) => id === wanted) ?? null;
  return open[0] ?? null;
}

/** The question in a desk's answer, by its id, or null. */
export const questionIn = (text) => IDS.find((id) => text.includes(QUESTIONS[id].asks)) ?? null;
