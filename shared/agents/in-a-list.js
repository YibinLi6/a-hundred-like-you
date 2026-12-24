// In a list some words go for all of it. "She can't climb the stairs or kneel" names two things that she
// can't do, and in "Pain gets in the way of her job and hobbies a great deal" the end belongs to the job, too.

import { isJoining } from "./about-what.js";

const SUBJECT = "(?:i|im|ive|he|hes|she|shes|we|weve|it|its|they|theyre|theyve|you|youre|there|theres|who)";
const isSubject = (word) => new RegExp(`^${SUBJECT}$`).test(word);
const IN_THE_WAY = "(?:in the way of|limits?|affects?|restricts?|hampers?|hinders?|interferes? with|disrupts?)";

/** What the first begins with goes for the next, too: "great difficulty walking and kneeling". */
const OPENINGS = [
  { opens: /\b(?:cant|cannot|can not|couldnt|could not|can no longer|(?:unable|not able|no longer able) to|can (?:only|hardly|barely|scarcely)|(?:(?:very|extremely|really) )?(?:hard|difficult|impossible)(?: for \w+)? to)(?= \w)/, joins: ["or", "nor"], next: (word) => !isJoining(word) },
  { opens: /\b(?:(?:great|extreme|severe|considerable|some|moderate|slight|mild|little|no|any|much|a lot of) )?(?:difficulty|trouble)(?: (?:in|with))?(?= \w+ing\b)/, joins: ["or", "nor", "and", ","], next: (word) => word.endsWith("ing") },
  // "Pain gets in the way of shopping and housework a great deal."
  { opens: new RegExp(`^.*\\b${IN_THE_WAY}(?= \\w)`), joins: ["and", "or"], next: (word) => !isSubject(word) },
];
const HAS_VERB = /\w (?:is|isnt|are|arent|was|has|hasnt|can|cant|cannot|could|does|doesnt|hurts|helps|stops|makes|needs|gets|finds|manages|feels|keeps|takes)\b/;

/** Gives each part of a sentence what the list that it stands in began with. */
export function shareOpenings(parts) {
  parts.forEach((part, i) => {
    const opening = parts[i - 1]?.opening;
    const own = OPENINGS.map((one) => ({ ...one, words: one.opens.exec(part.text)?.[0] })).find(({ words }) => words);
    const isJoined = opening?.joins.includes(part.joined) || (part.joined === "," && inListWithOr(parts, i));
    if (own) part.opening = own;
    else if (opening && isJoined && opening.next(part.text.split(" ")[0]) && !HAS_VERB.test(part.text)) Object.assign(part, { opening, text: `${opening.words} ${part.text}` });
  });
}

/** Does the list go on to an "or"? "No diabetes, asthma or cancer" denies all three. */
export function inListWithOr(parts, i) {
  const next = parts.slice(i).find(({ joined }) => joined !== ",");
  return next !== undefined && ["or", "nor"].includes(next.joined);
}

const WITH_TROUBLE = "(?:only )?with (?:(?:very|really) )?(?:\\w+ ){1,3}(?:difficulty|trouble)";
const HOW = `(?:${WITH_TROUBLE}|(?:(?:both|all|only|very|really|quite|rather|extremely) )*(?:a great deal|a lot|a little|a bit|much|completely|hard|difficult|impossible|easy|unbearable|terrible|moderate|severe|mild|slight|moderately|severely|slightly|(?:every|most|some) (?:nights?|days?)|(?:all|most of) the time|often|sometimes))`;
const DOES = "(?:is|are|hurts?|gets?|wakes?|keeps?) (?:(?:me|her|him|them|up|awake) )*";
const THING = `(?!${SUBJECT} )(?:(?:the|my|her|his|their) )?(?:\\w+ ){1,3}?`;
const [ENDS, ENDS_WITH_VERB, ENDS_WITH_TROUBLE] = [HOW, `(?:${DOES})?${HOW}`, WITH_TROUBLE].map((end) => new RegExp(`^${THING}(${end}(?: now)?)$`));
/** "Pain", "pain in the hip", "getting up from chairs": the verb comes later, for all of them. */
const NO_VERB = /^(?:now )?(?:(?:(?:the|my|her|his|their) )?(?:\w+ )?(?:pain|ache|aching)(?: (?:in|from|at|when) .*)?|\w{3,}ing(?: .*)?)$/;
const HURTS = new RegExp(`\\b(?:${IN_THE_WAY}|wakes?|hurts?|bothers?|stops?) (?:\\w+ ){0,3}\\w+$`);
/** Whoever says already how it is needs no end from the next. */
const SAYS_HOW = /\b(?:cant|cannot|couldnt|not|no|never|without|free|hardly|barely|scarcely|difficult\w*|trouble|hard|easy|easily|severe\w*|mild\w*|moderate\w*|slight\w*|great|lot|little|often|always|sometimes|every|most|some|completely|all)\b/;

/** What the end of a list says of the part of it at i: " a great deal", or "". */
export function endingOf(parts, i) {
  const [part, next] = [parts[i], parts[i + 1]];
  if (part.isLast || part.asks || next.isApart || !["and", "or"].includes(next.joined) || SAYS_HOW.test(part.text)) return "";
  const isNew = /\b(?:can|could|to)\b/.test(part.text) && /^\w+s\b/.test(next.text); // "she can kneel and climbs the stairs with great difficulty"
  const ends = NO_VERB.test(part.text) && !HAS_VERB.test(part.text) ? ENDS_WITH_VERB : HURTS.test(part.text) ? ENDS : isNew ? null : ENDS_WITH_TROUBLE;
  const end = ends?.exec(next.own)?.[1];
  return end ? ` ${end}` : "";
}
