// Finds what a request asks about. Only the question counts, not the story around it: "She can't
// walk far. How many can sleep through the night?" is about the night. The words for each question
// come from words.js. This file adds where to look, and when a word means something else.

import { questionsOf } from "../agents/for-others.js";
import { joinLittleOrNo } from "../agents/question-start.js";
import { clauses, fold } from "../agents/quotes.js";

/** Other forms of a word, and two things that are one: "kneel down and get up again". */
const SAME = [
  [/\b(kneel|sleep|wake|shower|shop|wound|infection)s\b/gi, "$1"],
  [/\bknelt\b/gi, "kneel"],
  [/\bslept\b/gi, "sleep"],
  [/\bwoken\b/gi, "awake"],
  [/\bwalked\b/gi, "walk"],
  [/\bwashed\b/gi, "wash"],
  [/\bshoe ?laces\b/gi, "laces"],
  [/\b(?:stable|steady|shaky)\b/gi, "unstable"],
  [/\btrust(?:ing)? (?:\w+ ){1,3}(?:knee|joint)\b/gi, "trust the knee"],
  [/\bbetter off\b/gi, "better"],
  [/\bhow happy\b/gi, "how pleased"],
  [/\bsudden,? (?:and |or )?(?:severe|sharp|bad|strong)\b/gi, "sudden"], // one kind of pain, and not two
  [
    /\b(how many(?: people| patients| others| women| men| of them)?|people|patients|others|anyone|anybody|someone|somebody|chances? of|risk of) ((?:will|would|could|might|may|can|do) )?(?:(?:get|gets|getting|got|feel|feeling|felt|be|being|are|were|end up|ending up|ended up|become|becoming|became) )?(?:any |even |much )?worse(?: off)?\b(?! (?:pain|than (?:the|a|an|my|his|her|their)))/gi,
    "$1 $2get better",
  ],
  // "Do" and "work" together are taken for "How do these desks work?".
  [/\b(do|does|doing|did) (my|her|his|our|their) (?:(?:usual|normal|own|daily|everyday) )?work\b/gi, "$1 $2 housework"],
  [/\b(?:back|return\w*) (?:in|into|to) (?:the |a )?hospital\b/gi, "back in hospital"],
  [/\b(kneel\w*(?: down)?),? and (?:then )?(?:get|stand)\w* (?:back )?up\b/gi, "$1"],
];

/**
 * How well something goes, and no goal of its own: "do the housework with little pain". But "live
 * without pain" and "are pain free" are one.
 */
const PAINLESSLY =
  /(?<!\b(?:live|lives|living|lived|be|are|is|was|were|been|being|become|left|end up|ends up|ending up|stay|feel|go|cope|coping|deal|dealing|help|helps|trouble|problems?) )(?:\bwithout (?:\w+ ){0,4}?(?:pain\w*|hurt\w*|ach\w+|sore)\b|\bwith (?:(?:only|just|very|hardly|barely|any|little|no|less|minimal|mild|slight|some|much|more|a|bit|lot|of|moderate|severe|great|deal|bad|terrible|constant) ){1,5}(?:pain|aches?|aching|discomfort)\b|\bpain ?free\b|\bpainlessly\b)/g;
/** Words in another role: "walk down the stairs", "climb them without pain". They count only when nothing else is asked. */
const ASIDE = {
  walk: /\bwalk\w*(?= (?:\w+ ){0,2}(?:up|down|(?:up|down)?stairs?|steps)\b| (?:\w+ ){0,5}limp)|\b(?:join\w*|on|during|for|at|the|our|your|next|this|a|weekly|group) (?:(?!can|could|will|would|to|who)\w+ )?walks?\b|\bwalking (?:group|club|gang|with (?:us|this|the|you))\b|\bwalkers?\b|\b(?:once|when|while|now) (?:\w+ ){0,3}walk\w*/g,
  stand: /\bget(?:ting)? up\b/g,
  pain: PAINLESSLY,
};
/**
 * Words that lead to a question although people were asked something a little different: there is a
 * figure for walking, but none for golf. On our own page visitors see which question was taken, and
 * can change it. On another site they can't, so there the reply has to say it.
 */
const NEARLY = {
  kneel:
    /\b(?:garden\w*|allotments?|weed\w*|pray\w*|floors?|ground|carpet|rug|playmat|all fours|crawl(?:ing)?|grandchildren|grandkids)\b/g,
  night: /\bsleep\w* (?:\w+ ){0,2}on (?:\w+ ){1,2}sides?\b/g,
  wash: /\b(?:in|into|out of) (?:\w+ )?baths?\b/g,
  transport: /\btravel\w*/g,
  walk: /\b(?:golf\w*|hik(?:es?|ing)|rambl\w*)\b|\b(?:the|a|my|our|your|his|her|their) dogs?\b|\bon (?:my|your|his|her|their) feet\b|\bwalk\w* (?:\w+ ){0,3}(?:hills?|uphill)\b|\bwalk\w* (?:(?!down|up|stairs|steps)\w+ ){0,4}without (?:\w+ )?(?:sticks?|canes?|crutch\w*|frames?|aids?|help)\b/g,
  // With a new knee, getting up from the floor is closer to kneeling.
  stand: { knee: /\btoilets?\b/g, hip: /\bget(?:ting)? (?:back )?up (?:\w+ ){0,2}floor\b|\btoilets?\b/g },
  limp: /\b(?:sticks?|canes?)\b/g,
  result: /\bregret\w*/g,
  work: /\b(?:back|return\w*) (?:to|at) (?:(?!usual|normal)\w+ ){0,2}(?:work|job)\b|\b(?:jobs?|diy|decorating)\b/g,
  giveway: /\b(?:fall(?:s|ing)?|fell)\b/g,
  // Those with a new knee were asked about the way down, those with a new hip about the way up.
  stairs: {
    knee: /(?<!\bdown (?:and|or) )\b(?:climb\w*|up) (?:(?!down)\w+ ){0,3}(?:stairs?|staircase|steps|flight)\b|\bupstairs\b/g,
    hip: /(?<!\bup (?:and|or) )\bdown (?:(?!up)\w+ ){0,3}(?:stairs?|staircase|steps|flight)\b|\bdownstairs\b/g,
  },
  socks: /\b(?:shoes?|boots|laces|dress\w*|toenails?)\b/g,
  pain: /\bpain ?killers?\b/g,
  readmitted: /\bcomplications?\b|\bback (?:in|to) (?:a e|casualty)\b/g,
  wound: /\b(?:infect\w*|scars?|stitch\w*)\b/g,
};
/** "Keep going for twenty minutes" is about walking, unless the clause names something else. */
const A_WHILE = /\b(?:\w+ minutes?|quarter of an hour|half an hour)\b|\bhow far\b/;
/** But not "It takes ten minutes", "sit for half an hour": there somebody does something else for so long. */
const ELSE_FOR_A_WHILE =
  /(?<!\bwithout )\b(?:tak(?:es?|ing|en)|took|sit\w*|lie|lying|stand\w*|wait\w*|driv\w*|cook\w*|read\w*|play\w*|exercis\w*|stiff\w*|spend\w*|spent|within|away)\b/;
/** "Kneel again after the operation" is not about a second operation. */
const SECOND_OPERATION =
  /\b(?:another|second|further|repeat|more) (?:(?:knee|hip|joint) )?(?:operation|op|surgery|replacement)s?\b|\b(?:operat\w*(?: on)?|surgery|replac\w*|done|fixed) again\b|\boperat\w* on the same\b|\bre ?(?:do|done|doing|operat\w*)\b|\brevision\b/;

/** "She can't kneel. How many can do that again?" is about the story, and so are "How many can after a new knee?" and "How will it be?" */
const POINTS_BACK =
  /\b(?:do|does|did|doing|done|manage\w*|back to|with|about) (?:it|that|this|so|them|these|those)\b|\b(?:can|could|will|would|do|did)(?: (?:again|still|afterwards|later|too))*(?= (?:after|once|with|when)\b| ?[?.!]|$)|\bhow (?:will|would|is|was|did|does|has) (?:it|things|that|this)\b|\bwhat happen/i;

const kindOf = (id) => id.slice(id.indexOf("-") + 1);
const unique = (found) => [...new Set(found.map(({ id }) => id))];

/**
 * :param request: what somebody wrote, in English
 * :param joint: "knee" or "hip"
 * :param words: Words for the catalogue
 * :return: { asked, nearly, near, beside }. The first three are lists of question ids in the order
 *   of the text. `nearly` has those of `asked` that people were asked a little differently, as with
 *   golf. `near` has the closest ones to what nobody was asked about, such as dancing. `beside` is
 *   true when only the story around the question names them, and the question doesn't point there
 */
export function askedIn(request, joint, words) {
  const text = SAME.reduce((same, [form, plain]) => same.replace(form, plain), joinLittleOrNo(request, "little"));
  const { sentences, asking, parts } = questionsOf(text);
  const found = [parts, asking, sentences].map((texts) => ({ texts, ...inTexts(texts, joint, words) }));
  // "How many can do it without pain?" is about what "it" is, if the story says that.
  const isInTheStory = (one) => one.isAside && POINTS_BACK.test(asking.join(" ")) && !found.at(-1).isAside;
  const { asked, nearly, near, texts } =
    found.find((one) => (one.asked.length || one.near.length) && !isInTheStory(one)) ?? found.at(-1);
  return {
    asked,
    nearly,
    near,
    beside: texts === sentences && asking.length > 0 && !POINTS_BACK.test(asking.join(" ")),
  };
}

/** What some sentences are about. A word in another role counts only when there is nothing else. */
function inTexts(texts, joint, words) {
  const found = texts
    .flatMap((text) => clauses(text))
    .flatMap((clause) => inClause(fold(clause.text).text, joint, words));
  const [exactly, nearly, near, aside] = ["asked", "nearly", "near", "aside"].map((role) =>
    unique(found.filter((one) => one.role === role)),
  );
  const asked = unique(found.filter(({ role }) => role === "asked" || role === "nearly")),
    isAside = !asked.length && !near.length && aside.length > 0;
  return {
    asked: isAside ? aside.slice(0, 1) : asked,
    nearly: nearly.filter((id) => !exactly.includes(id)),
    near,
    isAside,
  };
}

/** What one folded clause is about: [{ id, role }], where role is "asked", "nearly", "near" or "aside". */
function inClause(text, joint, words) {
  const fits = words.questions
    .filter((question) => question.joint === joint)
    .map(({ id }) => ({ id, ...howItFits(id, text, words) }))
    .sort((a, b) => a.at - b.at);
  const [strong, weak, aside] = ["strong", "weak", "aside"].map((how) => fits.filter(({ fit }) => fit === how));
  const near = words.neverAsked(text, joint, { weak: !strong.length });
  if (near && strong.every(({ id }) => near.includes(id))) return near.map((id) => ({ id, role: "near" }));
  if (strong.length || weak.length)
    return (strong.length ? strong : weak.slice(0, 1)).map(({ id, isNearly }) => ({
      id,
      role: isNearly ? "nearly" : "asked",
    }));
  if (!aside.length && A_WHILE.test(text) && !ELSE_FOR_A_WHILE.test(text))
    return [{ id: `${joint}-walk`, role: "asked" }];
  return aside.map(({ id }) => ({ id, role: "aside" }));
}

/**
 * How well a folded clause fits a question, and where in it: { fit, isNearly, at }. `fit` is
 * "strong", "weak", "aside" or null. isNearly says that people were asked a little differently.
 */
function howItFits(id, text, words) {
  const kind = kindOf(id);
  if (kind === "again")
    return { fit: SECOND_OPERATION.test(text) ? "strong" : null, at: text.search(SECOND_OPERATION) };
  const fit = words.fit(id, text, "en");
  const isOnly = (these) => Boolean(fit && these) && !words.fit(id, text.replace(these, " "), "en");
  const at = Math.min(
    ...words.lists
      .get(id)
      .map(({ find }) => text.search(find))
      .filter((place) => place >= 0),
  );
  const isNearly = isOnly(NEARLY[kind]?.[id.slice(0, id.indexOf("-"))] ?? NEARLY[kind]);
  return { fit: !isNearly && isOnly(ASIDE[kind]) ? "aside" : fit, isNearly, at };
}
