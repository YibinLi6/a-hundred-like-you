// Whom a request is about, where that is more than one person's start: men and women side by side, people
// over 80, people in another country, or a question that only goes on from the one before.

import { saysAge } from "../agents/facts.js";
import { groupIn } from "../agents/groups.js";

/** "How many of 100 people" is how we say it ourselves, and "99 of 100" holds no age, either. */
const OF_HUNDRED = /\b(?:\d+ )?(?:of|in) (?:every |each )?(?:100|(?:a|one) hundred)\b/gi;
const AGE = "(?:[4-9]\\d|1[01]\\d)";
/** Ages in the words of a form or of a magazine, besides those that agents/groups knows. */
const AGED = new RegExp(
  `\\b(?:older|younger|more|less) than ${AGE}(?= years? old\\b|[.,;:?!)]|$| (?:who|can|could|with|after|and)\\b)|\\bat (?:the age of )?${AGE}(?=[.,;:?!)]|$| (?:i|we|he|she|they|you|can|could|is|are|with|after|and)\\b)|\\bturn(?:s|ed|ing)? ${AGE}\\b(?! \\w+s\\b)|, ${AGE}(?=[.;)?!]|$)|\\b${AGE} ?(?:y/?o|yrs?)\\b`,
  "i",
);

/** An address names streets and towns, and the code that reads facts would take them for people. */
const ADDRESS =
  /\b((?:lives?|living|resid\w+) (?:at|in|on|near)|(?:from|of|at|address:?)(?= \d)) (?:\d+\w?,? )?\p{Lu}[\p{L}'’]*(?:,? (?!(?:She|He|Her|His|I|My|We|They|How|What)\b)(?:\p{Lu}[\p{L}\d'’]*|\d\p{Lu}{2}\b))*/gu;
export const withoutAddress = (request) => request.replace(ADDRESS, "$1 home");

const ELSEWHERE =
  /\b(?:Scotland|Scottish|Wales|Welsh|(?:Northern )?Ireland|Irish|Britain|British|UK|United Kingdom|Europe\w*|German\w*|Austria\w*|Switzerland|Swiss|France|French|Spain|Spanish|Ital(?:y|ian)|Portug\w*|Netherlands|Dutch|Belgi\w+|Poland|Polish|Romania\w*|Turk(?:ey|ish)|Sweden|Swedish|Norw\w+|Denmark|Danish|Finland|Finnish|Greece|Greek|USA|US|U\.S\.|United States|America\w*|Canad\w+|Australia\w*|New Zealand|India\w*|Pakistan\w*|Bangladesh\w*|China|Chinese|Japan\w*|Africa\w*|Brazil\w*|Mexic\w+|worldwide)\b/;
/** Before a figure for people somewhere else. "The UK" is more than England, too. */
export const ONLY_ENGLAND = "Only people in England were asked.";
/** "Please answer in German" says nothing about where they live. */
const IN_A_LANGUAGE =
  /\b(?:in|into|to|speaks?|reads?|understands?) (?:(?:simple|plain|easy|only) )?[A-Z][a-z]+(?:ish|ch|man|ese|ian|ek)\b(?! (?:hospitals?|clinics?|people|patients?|wom[ae]n|m[ae]n|data|figures?|numbers?|registr\w+|stud\w+))/g;
export const isElsewhere = (request) => ELSEWHERE.test(request.replace(IN_A_LANGUAGE, ""));

/**
 * Whether a request says how old somebody is, and whether it wants men and women side by side. No figure here
 * goes by age, and a comparison needs two.
 */
export async function groupsIn(asked, question, words) {
  const request = asked.replace(OF_HUNDRED, "many");
  const group = await groupIn(request, question, words);
  return {
    isAged: Boolean(group?.aged) || saysAge(request) || AGED.test(request),
    isBoth: Boolean(group?.both) || /\bby (?:sex|gender)\b|\bbetween the sexes\b/i.test(request),
  };
}

/** "And the same figure for people without a disability?" Every request comes here without the ones before. */
const THE_SAME =
  /\bthe same (?:figure|number|question|share|one|thing|again|for|but|with)\b|\b(?:your|the) (?:last|previous|earlier) (?:figure|number|answer|reply|question|one)\b|\b(?:as|like) before\b|\byou (?:just |already )?(?:said|told|gave|mentioned|wrote)\b/i;
/** "And after a new hip?" has nothing but these words. */
const ONLY_WHOM =
  /^\W*(?:and|or|but|also|(?:and |or |but )?(?:what|how) about)(?:[ ,]+(?:for|after|with|without|about|on|in|the|an?|my|new|other|others|same|hips?|knees?|replacements?|operations?|surgery|ones?|women|men|woman|man|people|patients|older|younger|disabilit\w+|over|under|\d+))*\W*$/i;
/** Where no joint is named, these begin nothing new, either. */
const NOTHING_NAMED =
  /^\W*(?:and|but|or|also|so|then|why|how come|go on|continue|really|are you sure)\b|\b(?:what|how) about\b|\b(?:tell me|say) more\b/i;
/** "New knee. Question: and for men? Person: a man.": the form is there, and the question still goes on from another. */
const asksOnlyWhom = (request) =>
  request.split(/(?<=[.?!])\s+/).some((sentence) => sentence.endsWith("?") && ONLY_WHOM.test(sentence));
export const goesOn = (request, joint) =>
  THE_SAME.test(request) || ONLY_WHOM.test(request) || asksOnlyWhom(request) || (!joint && NOTHING_NAMED.test(request));
export const STANDS_ALONE =
  "Every request stands alone here. Name the joint and the goal again, for example how many people could climb the stairs after a new hip.";
