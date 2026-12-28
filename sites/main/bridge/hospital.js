// "How did new hips go at Wigan?" is not for a count of all of England, and the number of one hospital never
// goes out without what is usual and what chance can do. Each hospital has a page of ours with all of that.
// So whoever asks about one gets the address of its page.

import { questionsOf, sayHospital } from "../agents/for-others.js";
import { hospitalsIn, nameWords } from "../agents/hospital-names.js";

const KIND = /\b(?:hospitals?|infirmary|trust|clinic|treatment centre)\b/i;
/** The list of names is long. So it is only fetched for a request with a name in it. */
const A_NAME = /(?<=[\p{L}\d,;:] )(?!(?:I|NHS|England|English)\b)\p{Lu}\p{Ll}+/u;
const THERE = /\b(?:there|(?:that|this|the|their|our|my|her|his) (?:hospital|infirmary|trust|clinic))\b/i;
/** "Which hospital is best?" Whatever name stood there would look like our choice. */
const [PLACES, BEST] = [
  "(?:hospitals?|clinics?|trusts?|surgeons?)",
  "(?:best|better|top|safest|worst|good|highest|lowest|most|least|fewest|should|recommend\\w*|choose|pick)",
];
const RANKS = new RegExp(
  [
    `\\b(?:which|what|where)\\b.*\\b${BEST}\\b.*\\b${PLACES}\\b`,
    `\\b(?:which|what) (?:\\w+ ){0,3}${PLACES}\\b.*\\b${BEST}\\b`,
    "\\b(?:who|where)\\b.*\\b(?:best|top|safest)\\b",
    `\\b(?:recommend|suggest|rank)\\b.*\\b${PLACES}\\b`,
    "\\bwhere should\\b.*\\b(?:have|get)\\b.*\\b(?:done|operat\\w*|new (?:hip|knee)|replace\\w*)\\b",
  ].join("|"),
  "i",
);
/** "Is Wigan any good?" "Compare Epsom and Wigan." */
const VERDICT =
  /^\W*(?:and |so |but )?(?:is|are|was|which|what|how|compare|rank|should|would|do you)\b.*\b(?:good|bad|best|better|worst|worse|safe|safest|quality|reputation|recommend\w*|rated?|ratings?|rank\w*|compare\w*)\b/i;

/**
 * The hospitals that a request asks about: { hospitals: [{ code, name, url }], isTown, isRanking }. Where a town
 * has one of the NHS and private ones, that is the one of the NHS, because it is the one that most people mean.
 * `isTown` is true for "in Leeds" and "from Leeds", which is not about the hospital there, and `isRanking` for a
 * request that wants to know which one is best.
 *
 * :param count: an open Count
 */
export async function hospitalsAsked(request, count) {
  const { asking, sentences } = questionsOf(request);
  const asks = asking.join(" ") || request,
    text = THERE.test(asks) ? sentences.join(" ") : asks;
  if (RANKS.test(asks)) return { hospitals: [], isRanking: true };
  if (!A_NAME.test(text)) return { hospitals: [] };
  const desks = await count.desks().catch(() => []); // without the list the figure for England still stands
  const words = new Map(desks.map((desk) => [desk.code, nameWords(desk)]));
  const codes = new Set(hospitalsIn(text, words));
  if (
    !codes.size ||
    !(
      KIND.test(text) ||
      isAtOne(text, words) ||
      (VERDICT.test(asks) && !/\b(?:in|from|near|people|women|men|patients)\b/i.test(asks))
    )
  )
    return { hospitals: [], isTown: codes.size > 0 };
  const named = desks.filter(({ code }) => codes.has(code)),
    ofTheNhs = named.filter(({ code }) => words.get(code).has("nhs"));
  return { hospitals: ofTheNhs.length === 1 ? ofTheNhs : named };
}

/** "At Wigan" is about the hospital there, and "in Leeds" or "from Leeds" is about a town. */
const isAtOne = (text, words) =>
  [...text.matchAll(/\b(?:at|by) (?:the )?(\p{Lu}[\p{L}'’]*)/gu)].some(
    ([, name]) => hospitalsIn(`at ${name}`, words).length > 0,
  );

export const ALL_OF_ENGLAND = "This is counted for all of England, not for one town.";
const ONLY_HOW_IT_WENT = "Only how it went for people is counted here.";

/**
 * Where the figure of one hospital stands: { sentences, lead, link }.
 *
 * :param question: what the request comes to, from the catalogue
 * :param isElse: true when it asks for something else, such as the waiting list there
 * :param first: sentences to say before the others
 */
export async function atHospital({ code, name, url }, question, count, { isElse, first = [] }) {
  const [own, usual] = await Promise.all([count.own(code, question.id), count.usual(code, question.id)]);
  const none = own.ok && !own.figure ? (own.leftOut ? "records" : "few") : null;
  const { sentences, lead } = sayHospital({ name, questions: [question], none, isUsualKnown: Boolean(usual.figure) });
  return {
    sentences: [...first, ...(isElse ? [ONLY_HOW_IT_WENT] : []), ...sentences],
    lead,
    link: `${url}#${question.id}`,
  };
}

/** For more than one of them, for a town with several, or for none that somebody named. */
export const atSeveral = (hospitals, site) => ({
  sentences: ["Hospitals and surgeons are not ranked here."],
  lead: "Each hospital has a page that shows how it went for people operated on there, and here is the list",
  link: oneList(hospitals) ?? site,
});
const oneList = (hospitals) => {
  const lists = new Set(hospitals.map(({ url }) => new URL("/", url).href));
  return lists.size === 1 ? [...lists][0] : null;
};
