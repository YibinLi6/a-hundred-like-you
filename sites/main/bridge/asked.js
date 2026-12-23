// Finds what a request asks about. Only the question counts, not the story around it: "She can't
// walk far. How many can sleep through the night?" is about the night. The words for each question
// come from words.js. This file adds where to look, and when a word means something else.

import { clauses, fold } from "../agents/quotes.js";

const HOW_MANY = /\bhow (?:many|often|likely)\b|\bwhat (?:share|percentage|proportion|number|are the (?:chances|odds))\b/i;
/** Asks without a question mark, too: "I'd like to know if ...", but not "I don't know if he can walk far". */
const WONDERS = /(?<!(?:n[’']?t|not|never) )\b(?:know|hear|wonder\w*|curious|ask\w*|tell (?:me|us)) (?:if|whether)\b/i;
const IN_OTHER_WAYS = /\bhow (?:much|far|well|did|do|does|was|were|is|are)\b|\bwhat (?:happens|happened)\b|\bwhether\b|\b(?:know|say|see|sure|heard|idea|out) if\b|\b(?:know|knows|have|has|is|are|did|does|do) (?:of )?any(?:one|body)\b|(?:^|[,;:] |\b(?:and|so|but|then|also) )(?:can|could|will|would|does|do|did|is|are|has|have|was|were) (?:i|you|we|he|she|they|it|people|others|patients|women|men|most|many|any\w*|the|a|my|your|our|her|his|their|this|that|these|those)\b/i;
/** Where a sentence begins to ask: "My mum can't walk far, so I wonder how many can kneel." */
const START = new RegExp([HOW_MANY, WONDERS, IN_OTHER_WAYS].map(({ source }) => source).join("|"), "i");

/** Other forms of a word, and two things that are one: "kneel down and get up again". */
const SAME = [
  [/\b(kneel|sleep|wake|shower|shop|wound|infection)s\b/gi, "$1"],
  [/\bknelt\b/gi, "kneel"], [/\bslept\b/gi, "sleep"], [/\bwoken\b/gi, "awake"], [/\bwalked\b/gi, "walk"], [/\bwashed\b/gi, "wash"], [/\bshoe ?laces\b/gi, "laces"], [/\b(?:stable|steady|shaky)\b/gi, "unstable"],
  [/\btrust(?:ing)? (?:\w+ ){1,3}(?:knee|joint)\b/gi, "trust the knee"], [/\bbetter off\b/gi, "better"],
  [/\b(?:back|return\w*) (?:in|into|to) (?:the |a )?hospital\b/gi, "back in hospital"],
  [/\b(kneel\w*(?: down)?),? and (?:then )?(?:get|stand)\w* (?:back )?up\b/gi, "$1"],
];

/** Words in another role: "walk down the stairs", "climb them without pain". They count only when nothing else is asked. */
const ASIDE = {
  walk: /\bwalk\w*(?= (?:\w+ ){0,2}(?:up|down|(?:up|down)?stairs?|steps)\b| (?:\w+ ){0,5}limp)|\b(?:join\w*|on|during|for|at|the|our|your|next|this|a|weekly|group) (?:(?!can|could|will|would|to|who)\w+ )?walks?\b|\bwalking (?:group|club|gang|with (?:us|this|the|you))\b|\bwalkers?\b|\b(?:once|when|while|now) (?:\w+ ){0,3}walk\w*/g,
  stand: /\bget(?:ting)? up\b/g,
  pain: /\bwithout (?:\w+ ){0,4}?(?:pain\w*|hurt\w*|ach\w+|sore)\b/g,
};
/** "Keep going for twenty minutes" is about walking, unless the clause names something else. */
const A_WHILE = /\b(?:\w+ minutes?|quarter of an hour|half an hour)\b|\bhow far\b/;
/** "Kneel again after the operation" is not about a second operation. */
const SECOND_OPERATION = /\b(?:another|second|further|repeat|more) (?:(?:knee|hip|joint) )?(?:operation|op|surgery|replacement)s?\b|\b(?:operat\w*(?: on)?|surgery|replac\w*|done|fixed) again\b|\boperat\w* on the same\b|\bre ?(?:do|done|doing|operat\w*)\b|\brevision\b/;

/** "She can't kneel. How many can do that again?" is about the story, and so are "How many can after a new knee?" and "How will it be?" */
const POINTS_BACK = /\b(?:do|does|did|doing|done|manage\w*|back to|with|about) (?:it|that|this|so|them|these|those)\b|\b(?:can|could|will|would|do|did)(?: (?:again|still|afterwards|later|too))*(?= (?:after|once|with|when)\b| ?[?.!]|$)|\bhow (?:will|would|is|was|did|does|has) (?:it|things|that|this)\b|\bwhat happen/i;

const kindOf = (id) => id.slice(id.indexOf("-") + 1);
const unique = (found) => [...new Set(found.map(({ id }) => id))];

/**
 * :param request: what somebody wrote, in English
 * :param joint: "knee" or "hip"
 * :param words: Words for the catalogue
 * :return: { asked, near, beside }. The first two are lists of question ids in the order of the
 *   text. `near` has the closest ones to what nobody was asked about, such as dancing. `beside` is
 *   true when only the story around the question names them, and the question doesn't point there
 */
export function askedIn(request, joint, words) {
  const text = SAME.reduce((same, [form, plain]) => same.replace(form, plain), request);
  const sentences = text.split(/(?<=[.!?])\s+|\n+/);
  const [first, others] = [true, false].map((so) => sentences.filter((one) => HOW_MANY.test(one) === so));
  const questions = [...first, ...others.filter((one) => /\?\s*$/.test(one) || WONDERS.test(one))];
  // "I can't believe how much better I feel" is no question, unless nothing else is.
  const asking = questions.length ? questions : sentences.filter((one) => START.test(one));
  const parts = asking.map((one) => one.slice(Math.max(0, one.search(START))));
  const found = [parts, asking, sentences].map((texts) => ({ texts, ...inTexts(texts, joint, words) }));
  const { asked, near, texts } = found.find((one) => one.asked.length || one.near.length) ?? found.at(-1);
  return { asked, near, beside: texts === sentences && asking.length > 0 && !POINTS_BACK.test(asking.join(" ")) };
}

/** What some sentences are about. A word in another role counts only when there is nothing else. */
function inTexts(texts, joint, words) {
  const found = texts.flatMap((text) => clauses(text)).flatMap((clause) => inClause(fold(clause.text).text, joint, words));
  const [asked, near, aside] = ["asked", "near", "aside"].map((role) => unique(found.filter((one) => one.role === role)));
  return { asked: asked.length || near.length ? asked : aside.slice(0, 1), near };
}

/** What one folded clause is about: [{ id, role }], where role is "asked", "near" or "aside". */
function inClause(text, joint, words) {
  const fits = words.questions
    .filter((question) => question.joint === joint)
    .map(({ id }) => ({ id, ...howItFits(id, text, words) }))
    .sort((a, b) => a.at - b.at);
  const [strong, weak, aside] = ["strong", "weak", "aside"].map((how) => fits.filter(({ fit }) => fit === how));
  const near = words.neverAsked(text, joint, { weak: !strong.length });
  if (near && strong.every(({ id }) => near.includes(id))) return near.map((id) => ({ id, role: "near" }));
  if (strong.length || weak.length) return (strong.length ? strong : weak.slice(0, 1)).map(({ id }) => ({ id, role: "asked" }));
  if (!aside.length && A_WHILE.test(text)) return [{ id: `${joint}-walk`, role: "asked" }];
  return aside.map(({ id }) => ({ id, role: "aside" }));
}

/** How well a folded clause fits a question, and where in it: { fit: "strong", "weak", "aside" or null, at }. */
function howItFits(id, text, words) {
  const kind = kindOf(id);
  if (kind === "again") return { fit: SECOND_OPERATION.test(text) ? "strong" : null, at: text.search(SECOND_OPERATION) };
  const fit = words.fit(id, text, "en");
  const isAside = fit && ASIDE[kind] && !words.fit(id, text.replace(ASIDE[kind], " "), "en");
  const at = Math.min(...words.lists.get(id).map(({ find }) => text.search(find)).filter((place) => place >= 0));
  return { fit: isAside ? "aside" : fit, at };
}
