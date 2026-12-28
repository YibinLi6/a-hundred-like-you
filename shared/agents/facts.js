// What a request says about a person, read from its own words.
//
// A small model that has to fill in a form fills in all of it. "No disability" for somebody who
// never mentioned one gave a figure for other people. So nothing about a person counts here unless
// the words for it are there, and a "no" counts only for the word it belongs to: "a woman with a
// disability who can no longer kneel" has one.

import { isElsewhere, isOtherLabel, kindOf, namesIt, pointsBack } from "./about-what.js";
import { isAtRest, isNotAlone, levelIn } from "./how-hard.js";
import { howLong } from "./how-long.js";
import { endingOf } from "./in-a-list.js";
import { START } from "./question-start.js";
import { fold } from "./quotes.js";
import {
  aboutToday,
  AGAINST,
  ANY_MORE,
  AT_FIRST,
  DENIES,
  HOW_MANY,
  itemsOf,
  NO,
  NOW_LABEL,
  NOW_WORD,
  PAST,
  TODAY,
} from "./request-parts.js";
import { Cast } from "./whose.js";

const SMALL =
  "(?:a|an|any|the|this|that|her|his|my|their|other|known|registered|official|formal|real|actual|physical|underlying|considered|consider|considers|see|sees|think|thinks|of|herself|himself|myself|themselves|have|having|has|had|be|been|being|got|history|feel|feels|feeling|felt|suffer|suffers|suffering|from|with|at all|really|particularly|currently|seem|seems|appear|appears|sound|sounds|look|looks|to|as|very|health|medical)";
const DENIED = new RegExp(`\\b${NO}(?: ${SMALL}){0,6} $`);
/** After one of these a sentence starts anew, and a "no" before it is about something else. */
const ANEW = /\b(?:who|that|which|because|since|as|due|with)\b/;
/** "Diabetes: none", "Heart disease: not present". */
const DENIED_AFTER =
  /^(?: status)? (?:no|none|nil|absent|false|negative|not (?:at all|any|present|a problem|anxious|low|depressed))$/;

/** "The risk of a stroke", "afraid of ending up disabled", "she may get depressed": nobody says that they have it. */
const BECOMES =
  "(?:be|being|gets?|getting|becomes?|becoming|ends?|ending|have|having|feels?|feeling|suffers?|suffering|develops?|developing|leaves?|makes?|left)";
const SMALL_WORDS =
  "(?:up|in|with|from|me|you|her|him|them|an?|any|the|more|another|other|also|even|still|well|very|real|high|higher|of|for|about|to)";
const FEARED = new RegExp(
  `\\b(?:risks?|chances?|odds|danger|likelihood|afraid|scared|frightened|terrified|fear\\w*|dread\\w*|(?:worr\\w*|nervous|anxious|concerned) about|prevent\\w*|avoid\\w*|caus\\w*|leads? to|tested|checked|screened|appl(?:y|ies|ied|ying)|(?:work\\w*|help\\w*|volunteer\\w*) (?:with|for)|(?:house|home|club|group|charity) for|(?:will|would|could|might|may)(?: \\w+){0,3}? ${BECOMES})(?: (?:${BECOMES}|${SMALL_WORDS}))* $`,
);
/** "How many get depressed afterwards?" asks for it, too. "How many who are depressed can kneel?" tells who they are. */
const ASKED_FOR = new RegExp(
  `(?:${START.source}).*\\b(?:${BECOMES}|felt|are|is|am|been|has|had|were|was)(?: (?:${BECOMES}|${SMALL_WORDS}))* $`,
  "i",
);
/** "Is depression common?", "a diabetes clinic". */
const NOBODYS =
  /^ (?:(?:common|normal|usual|likely|rare|frequent)\b|(?:is|are) (?:\w+ )?(?:common|normal|usual|likely|rare|frequent|a (?:known )?risk)\b|(?:clinic|charity|ward|nurse|unit|research)\b)/;
/** "She works with people who have a disability": those are others. But "I work with a woman with a disability" may ask for her. */
const HAVE =
  "(?: (?:who|that|with|have|has|had|are|is|living|suffering|from|an?|the|any|some|type|severe|mild|learning|physical|mental))*";
const DOES_FOR =
  "(?:(?:works?|worked|working|volunteers?|volunteered|volunteering|cares?|cared|caring) (?:with|for|among)|look(?:s|ed|ing)? after)";
const DOES_TO = "(?:helps?|helped|teach(?:es)?|taught|supports?|supported|nurses?|nursed|assists?)";
const OTHER_PEOPLE =
  "(?:\\w+ ){0,2}?(?:people|persons|adults|children|kids|women|men|patients|clients|residents|students|pupils|others|those|youngsters|veterans)";
const OF_OTHERS = new RegExp(
  [
    `\\b(?:${DOES_FOR}|(?:nurse|carer|teacher|therapist|volunteer|doctor) (?:for|with)) ${OTHER_PEOPLE}${HAVE} $`,
    `(?:^|\\b(?:i|he|she) )(?:(?:also|still|often) )?${DOES_TO} ${OTHER_PEOPLE}${HAVE} $`,
    `(?:^|\\b(?:he|she) )(?:(?:also|still|often) )?(?:${DOES_FOR}|${DOES_TO}) (?:an?|another) (?:\\w+ )?(?:person|man|woman|child|boy|girl|patient|client)${HAVE} $`,
  ].join("|"),
);
const TELLS_WHO =
  /\b(?:who|that|with|if|when|as|because|since|being|having|like|whose|although|though)\b(?!(?<=\b(?:left|up) with)\b)/;

const WOMAN = /\b(?:woman|women|female|females|lady|ladies)\b/;
const MAN = /\b(?:man|men|male|males|gentleman|gentlemen)\b/;

const DISABLED =
  /\b(?:(?:disabled|handicapped)(?! (?:parking|toilets?|loos?|bays?|badge|access|ramps?|facilities)\b)|disabilit(?:y|ies)|handicaps?)\b/;
// "Low" is a mood only next to a word for feeling. "Now: low" may be the pain, and so may "low or none".
const FEELS = "(?:feel|feels|feeling|felt|been|am|im|shes|hes|get|gets|getting)";
const NO_MOOD = "(?:pains?|levels?|scores?|risks?|pressure|iron|sugar|weight|mobility|energy|chairs?|seats?)";
const ANXIOUS = /\b(?:anxious(?! (?:to|for|that)\b)|anxiety|panicky)\b/;
const LOW = new RegExp(
  [
    "\\b(?:depressed|depression)\\b",
    "\\blow (?:mood|spirits?)\\b",
    "(?<=^(?:(?:her|his|my|their|the) )?(?:mood|spirits?)(?: \\w+){0,3} )low\\b", // "mood is low"
    `(?<=\\b${FEELS}(?: \\w+){0,2} )(?<!\\b${NO_MOOD} .*)low(?=$| (?:about|at times|sometimes|lately|since|now|today|too|as well|because|with it)\\b)`,
    "(?<=^(?:(?:and|also|often|sometimes|very|quite|rather|a|bit|little|really|so|too|not) ){0,3})low (?:at times|sometimes|lately)\\b",
    "\\b(?:feel|feels|feeling|felt)(?: \\w+){0,2} down\\b",
  ].join("|"),
);

/** The conditions the NHS asked about. Two names for the same one count once. */
const CONDITIONS = [
  /\bheart (?:diseases?|conditions?|failure|trouble|problems?|issues?|attacks?)\b|\bangina\b|\b(?:bad|weak|dodgy) heart\b|^(?:my|his|her) heart$/,
  /\b(?:high|raised) blood pressure\b|\bhypertension\b/,
  /\bstrokes?\b/,
  /\b(?:poor|bad) circulation\b/,
  /\blung (?:diseases?|conditions?|trouble|problems?|issues?)\b|\basthma\w*\b|\bcopd\b|\bemphysema\b/,
  /\bdiabet\w*\b/,
  /\bkidney (?:diseases?|failure|trouble|problems?|issues?)\b/,
  /\bparkinson\w*\b|\bmultiple sclerosis\b|\bepilep\w*\b/,
  /\bliver (?:diseases?|trouble|problems?|issues?)\b/,
  /\bcancer\b/,
  /\bdepress(?:ion|ed)\b/,
];
const DEPRESSED = CONDITIONS.at(-1);
/** Nothing but such a name, as a list has it. */
const isIllness = (text) => {
  const name = text.replace(/^(?:any|type \w+) /, "");
  return CONDITIONS.some((condition) => condition.exec(name)?.[0] === name);
};
const ILLNESS =
  "(?:(?:health|medical|long term|chronic) )*(?:conditions?|illness(?:es)?|diseases?|ailments?|complaints?|problems?|issues?|(?:co ?)?morbidit(?:y|ies))";
const OTHERS = new RegExp(
  `\\b(?:other|further) ${ILLNESS}\\b|\\b(?:health|medical) (?:conditions?|problems?|issues?)\\b|\\b(?:long term|chronic) (?:conditions?|illness(?:es)?|diseases?)\\b|\\b(?:illness(?:es)?|diseases|ailments?|(?:co ?)?morbidit(?:y|ies))\\b`,
);
const FAMILY_HISTORY = /\bfamily history\b/,
  IN_THE_FAMILY = /\b(?:in|of) (?:the|my|our|his|her) family\b/;
const HEALTHY = /\b(?:otherwise|generally|perfectly) (?:healthy|well|fit)\b|\bin good health\b|\bnothing else wrong\b/;
const ONE = new RegExp(`\\b(?:one|another|a single) (?:other )?${ILLNESS}\\b`);
const SEVERAL = "(?:two|three|four|five|[2-9]|several|many|multiple|various|a couple(?: of)?|more than one)";
const MORE = new RegExp(`\\b(?:${SEVERAL}|a few)(?: plus)? (?:other )?${ILLNESS}\\b`);
/** "Other illnesses: two or more" counts them behind the heading. */
const NUMBERED = [
  ["0", /^(?:0|zero)$/],
  ["1", /^(?:(?:yes|he|she|they|i|has|have|just|only|exactly) )*(?:one|1)$/],
  [
    "2+",
    new RegExp(
      `^(?:(?:yes|he|she|they|i|has|have|just|only|exactly|at least|more than|over) )*${SEVERAL}(?: plus| to ${SEVERAL})?$`,
    ),
  ],
];
/** "Fewer than two", "at least one", "one or two": that could be either of our answers. */
const OPEN_NUMBER = new RegExp(
  `\\b(?:(?:fewer|less) than|under|up to|at most|(?:no|not) more than|not) (?:one|1|${SEVERAL})\\b|\\b(?:at least|no less than) (?:one|1)\\b|\\b(?:one|1) (?:plus|to ${SEVERAL})\\b`,
);
/** "How many can kneel? A woman, 74, finds it very hard": who they are stands between the two. */
const WHO_THEY_ARE =
  /^(?:(?:(?:very|slight(?:ly)?|mild(?:ly)?|moderate(?:ly)?|severe(?:ly)?|registered) (?:disability|disabled)|disability (?:slight|mild|moderate|severe)|a|an|the|my|his|her|their|in|with|has|have|is|no|not|any|present|yes|none|aged?|years?|old|older|elderly|adult|person|patient|man|woman|male|female|lady|gentleman|mother|father|mum|dad|husband|wife|disability|disabled|\d+s?)(?: |$))+$/;
const onlyThis = (words) => new RegExp(`^(?:(?:now|nearly|almost) )*(?:${words})(?: now)?$`);
/** "Now: all the time." After "How many walk without a limp?" a "never" or a "sometimes" could be either, so they are not among these. */
const LIMPS = onlyThis(`all the time|always|constantly|most of the time|mostly|often|${AT_FIRST}`);
const HOW_OFTEN = {
  limp: LIMPS,
  giveway: LIMPS,
  night: onlyThis("(?:every|most|some|a couple of) nights?"),
  sudden: onlyThis("(?:every|most|some|a couple of) days?"),
};
/** And this one isn't about the pain because it names the nights: "How many sleep well? Now: no nights." */
const EITHER = onlyThis("no nights?");
/** Where the answers are the same for all: how hard it is. */
const HOW_HARD = new Set(["kneel", "shop", "stairs", "socks", "wash", "transport"]);

/**
 * Reads a request.
 *
 * :param text: the request, in English
 * :param question: the question it asks about, from the catalogue
 * :param words: Words for that catalogue, to tell which part of the text is about the question
 * :return: { facts, unclear }. `facts` has what the text says about the person, by the catalogue's
 *   names: { now: "0", sex: "woman" }. `unclear` lists what it mentions without a clear answer.
 */
export function factsIn(text, question, words) {
  const parts = itemsOf(text),
    kind = kindOf(question);
  const names = (one) => namesIt(one, question, words);
  shareAmongIllnesses(parts);
  const whole = parts.map((part, i) => part.text + endingOf(parts, i));
  parts.forEach((part, i) => {
    part.fits = !EITHER.test(part.text) && names(whole[i]);
    if (part.fits) part.text = whole[i];
    part.isIt =
      part.fits ||
      (pointsBack(part.text, kind) &&
        !isElsewhere(part.text, question) &&
        !(part.label && isOtherLabel(part.label) && !names(part.label)));
  });
  let last = null; // what was said last: "it" for the activity, "who" when only who they are came after it
  let isAsked = asksFirst(parts); // whether the last question is about the activity, and about nothing else. Before there is one, the first
  parts.forEach((part, i) => {
    const { isIt } = part,
      isBefore = part.asks && !part.isLast && parts[i + 1].fits; // "Of those who can't do it now, how many can kneel after that?"
    part.goesOn =
      isIt &&
      (isBefore ||
        last === "it" ||
        (last === "who" && NOW_WORD.test(part.text)) ||
        (isAsked && NOW_LABEL.test(part.label)));
    part.isAfterWho = isIt && last === "who" && HOW_HARD.has(kind);
    if (part.asks) isAsked = part.fits || (isAsked && isIt);
    if (part.fits) last = "it";
    else if (WHO_THEY_ARE.test(part.text) && !/^(?:yes|no)$/.test(part.text)) last &&= "who";
    else if (!isIt) last = null;
  });
  const able = (part) => {
    const says = abilityIn(part, question, words);
    return says && says.level !== "?" ? says.at : null;
  };
  const cast = new Cast(text, parts, able);
  const theirs = parts.filter(({ unknown }) => !unknown);
  // "How many women can do it? Her husband can't": he is not one of those that were asked for.
  const sex = sexIn(
    theirs.filter(({ asks }) => asks),
    cast,
  );
  if (cast.patient?.sex && sex && cast.patient.sex !== sex) cast.patient = null;
  const now = nowIn(theirs, cast, question, words);
  const found = {
    now,
    disability:
      yesOrNo(theirs, cast, DISABLED) ?? (theirs.some((part) => describesOne(part, cast, names)) ? "yes" : null),
    sex: sexIn(theirs, cast, now !== null),
    conditions: conditionsIn(theirs, cast),
    anxious: moodIn(theirs, cast),
    long: howLong(theirs, (part, at) => cast.isTheirs(part, at), question.joint),
  };
  const entries = Object.entries(found).filter(([, value]) => value);
  return {
    facts: Object.fromEntries(entries.filter(([, value]) => value !== "?")),
    unclear: entries.filter(([, value]) => value === "?").map(([trait]) => trait),
  };
}

/**
 * What is said of one illness goes for those beside it. In "a family history of diabetes and stroke", in "diabetes and stroke
 * run in the family" and in "she nurses people with diabetes and asthma" neither is theirs. In "no diabetes, asthma" the
 * second may be denied, too, or it is what they have: nobody can tell.
 */
function shareAmongIllnesses(parts) {
  const isNext = (part) => [",", "and", "or"].includes(part?.joined);
  parts.forEach((part, i) => {
    const before = isNext(part) ? parts[i - 1] : null,
      isBare = isIllness(part.text);
    part.isOfOthers =
      [part.text, part.label].some((text) => FAMILY_HISTORY.test(text)) ||
      illnessIn(part.text, (ahead) => OF_OTHERS.test(ahead)) ||
      (isBare && Boolean(before?.isOfOthers));
    part.mayBeDenied =
      (isBare || /^disabilit(?:y|ies)$/.test(part.text)) &&
      !part.listed &&
      Boolean(before) &&
      (before.mayBeDenied || illnessIn(before.text, (ahead, behind) => !behind && DENIED.test(ahead)));
  });
  let runs = false; // whether what comes next is "stroke run in the family"
  for (const part of [...parts].reverse()) {
    runs = IN_THE_FAMILY.test(part.text) || (runs && isIllness(part.text));
    part.isOfOthers ||= runs;
    runs &&= isNext(part);
  }
}
/** Whether a text names an illness between such words. */
const illnessIn = (text, isBetween) =>
  CONDITIONS.some((condition) => {
    const at = condition.exec(text);
    return at !== null && isBetween(text.slice(0, at.index), text.slice(at.index + at[0].length));
  });

/** Whether the first question is about the activity: "Now: only with great difficulty. How many can kneel?" */
function asksFirst(parts) {
  const from = parts.findIndex(({ asks }) => asks),
    to = parts.findIndex(({ isLast }, i) => i >= from && isLast);
  return from >= 0 && parts.slice(from, to + 1).reduce((asked, { fits, isIt }) => fits || (asked && isIt), false);
}

/** True when the text gives an age, which these counts can't use. */
export function saysAge(text) {
  const folded = fold(text).text;
  return (
    /\b\d{2,3} years? olds?\b|\b(?:is|im|am|hes|shes|aged?) (?:[4-9]\d|1[01]\d)\b(?! (?:minutes?|years? (?:ago|of)|of|in|out|percent|per cent|people))|(?<!\d )\bof (?:[4-9]\d|1[01]\d)\b|\bin (?:his|her|their|my) (?:\d0s|(?:fif|six|seven|eigh|nine)t?ies)\b/.test(
      folded,
    ) || /[,(]\s*(?:[4-9]\d|1[01]\d)\s*[,)]/.test(text)
  );
}

/** "Disability: none mentioned", "Disability: the knee": before a colon the word says nothing yet. A yes, a no or a degree behind it does. */
const HOW_MUCH = "(?:very )?(?:slight|mild|minor|some|moderate|significant|considerable|severe|registered)";
const WHO_SAYS = "(?:(?:i|he|she|they) (?:has|have|says?|said) )?";
const SAYS_YES = new RegExp(
  `^${WHO_SAYS}(?:yes|one|present|true|positive)\\b|^${HOW_MUCH}(?: to ${HOW_MUCH})?$|\\bimpairment\\b`,
);
const SAYS_NO = new RegExp(
  `^${WHO_SAYS}(?:no|none|nil|never|absent|false|negative|not (?:any|present|at all|anxious|low|depressed))$|^(?:i|he|she|they) (?:isnt|arent|doesnt|dont|hasnt|havent|(?:is|are|am|does|do|has|have) not)$|^${WHO_SAYS}(?:no|none)\\b(?! (?:\\w+ )?(?:one|more|info\\w*|details?|mention\\w*|idea|data|answer|said|stated|reported|recorded|given|specified)\\b)`,
);
/** "Disability: walks with two sticks": whoever says what it is says that there is one. But trouble with the stairs may only be the joint. */
const WHAT_IT_IS =
  /\b(?:wheelchairs?|sticks?|canes?|crutch(?:es)?|frames?|zimmer|rollators?|walkers?|scooters?|blue badge|mobility|blind\w*|sight(?:ed)?|vision|deaf\w*|hearing|amput\w*|paraly\w*|housebound|(?:cant|cannot|can not|unable to|doesnt|does not) (?:leave|get out of) (?:the|her|his|their) (?:house|home|flat))\b/;
const NOT_SO =
  /\b(?:not|never|without|doesnt|dont|may|might|maybe|perhaps|avoid\w*|wants?|good|full|normal|excellent|fine|knees?|hips?|joints?|arthritis|husband|wife|partner|mother|father|mum|dad|daughter|son)\b/;
/** "Anxiety level: low", "Anxiety: 2 of 10": how much counts as a yes there? */
const SOME_MOOD =
  /^(?:(?:very|quite|fairly|relatively) )?(?:low|normal|minimal|average|usual|fine|ok|okay|good|stable|controlled|managed|under control|rare|rarely|maybe|perhaps|possib\w*|unlikely|unsure|not|isnt|doesnt|dont|hasnt|\d+)\b/;
/** What stands behind a heading says of the word in it: "yes", "no", "?" or null. */
const BEHIND = new Map([
  [DISABLED, (text) => (SAYS_NO.test(text) ? "no" : SAYS_YES.test(text) ? "yes" : null)],
  ...[ANXIOUS, LOW].map((cue) => [
    cue,
    (text) => (!text ? null : SAYS_NO.test(text) ? "no" : SOME_MOOD.test(text) ? "?" : "yes"),
  ]),
  ...[OTHERS, ...CONDITIONS]
    .filter((cue) => cue !== DEPRESSED)
    .map((cue) => [cue, (text) => (!text ? null : SAYS_NO.test(text) ? "no" : "yes")]),
]);

const isOnlyAskedFor = (before, after) =>
  FEARED.test(before) ||
  OF_OTHERS.test(before) ||
  (ASKED_FOR.test(before) && !TELLS_WHO.test(before)) ||
  NOBODYS.test(after);

/** What a part says about a word: "yes", "no", "?" when it can't be told, or null without the word. */
function said(part, cast, cue) {
  const { heading, listed } = part,
    isHeading = BEHIND.has(cue) && cue.test(heading);
  const text = isHeading ? " ".repeat(heading.length) + part.text.slice(heading.length) : part.text; // the places stay the same
  const at = cue.exec(text);
  if (!at) return isHeading && cast.isTheirs(part, 0, heading.length) ? BEHIND.get(cue)(text.trim()) : null;
  if (!cast.isTheirs(part, at.index, at.index + at[0].length)) return null;
  const before = text.slice(0, at.index);
  const after = text.slice(at.index + at[0].length);
  const isOwn =
    /\b(?:my|her|his|their) $/.test(before) &&
    !/^(?:disabled|handicapped|depressed|anxious|low|diabetic|panicky)\b/.test(at[0]); // "her heart disease is a risk"
  if (cue !== WOMAN && cue !== MAN && !isOwn && isOnlyAskedFor(before.slice(-200), after)) return null;
  if (DENIED.test(before) || DENIED_AFTER.test(after)) return "no";
  if (listed) return "no";
  if (part.mayBeDenied) return "?";
  const no = DENIES.exec(before);
  return no && !ANEW.test(before.slice(no.index + no[0].length)) ? "?" : "yes";
}

/** Whether a part describes a disability behind that word, and doesn't only repeat what was asked about: "Disability: can't kneel". */
function describesOne(part, cast, names) {
  const text = part.text.slice(part.heading.length),
    what = WHAT_IT_IS.exec(text),
    at = what?.index + part.heading.length;
  return (
    DISABLED.test(part.heading) &&
    what !== null &&
    !NOT_SO.test(text) &&
    !SAYS_NO.test(text.trim()) &&
    !names(text) &&
    cast.isTheirs(part, at, at + what[0].length)
  );
}

function yesOrNo(parts, cast, cue) {
  const answers = new Set(parts.map((part) => said(part, cast, cue)).filter(Boolean));
  if (answers.size === 0) return null;
  return answers.size === 1 ? [...answers][0] : "?";
}

/** Whether they are anxious or low. One of the two is enough: "Anxiety: yes. Low mood: no." */
function moodIn(all, cast) {
  // In "How many people with anxiety could sleep?" the past is that of the others.
  const parts = all.filter(
    ({ text }) => !PAST.test(text) || TODAY.test(text) || ANY_MORE.test(text) || HOW_MANY.test(text),
  );
  const says = [ANXIOUS, LOW].map((cue) => yesOrNo(parts, cast, cue));
  return ["yes", "?", "no"].find((answer) => says.includes(answer)) ?? null;
}

/**
 * "Women" and "a man" say it. So does "my mother", or "she", if that is who it is about.
 * `isDescribed` is true when the text says how it is for them now. Then it isn't clear in "A man
 * cares for his wife. She can hardly kneel."
 */
function sexIn(parts, cast, isDescribed = false) {
  const [woman, man] = [WOMAN, MAN].map((cue) => parts.some((part) => said(part, cast, cue)));
  const theirs = cast.patient?.sex ?? null,
    says = woman ? "woman" : "man";
  if (woman === man) return woman ? null : theirs;
  return isDescribed && theirs && theirs !== says ? "?" : says;
}

function conditionsIn(all, cast) {
  const parts = all.filter(({ text, isOfOthers }) => !isOfOthers && !(PAST.test(text) && DEPRESSED.test(text)));
  const says = (cue, answer = "yes") => parts.some((part) => said(part, cast, cue) === answer);
  const named = CONDITIONS.filter((condition) => says(condition)).length;
  const numbered = parts
    .filter(({ heading }) => OTHERS.test(heading))
    .map(({ text, heading }) => NUMBERED.find(([, how]) => how.test(text.slice(heading.length).trim()))?.[0]);
  if (named > 1) return "2+";
  if (parts.some((part) => OTHERS.test(part.text) && OPEN_NUMBER.test(part.text) && cast.isTheirs(part, 0))) return "?";
  if (says(MORE) || numbered.includes("2+")) return "2+";
  if (named === 1 || says(ONE) || numbered.includes("1")) return "1";
  if (numbered.includes("0")) return "0";
  if (says(HEALTHY) || says(OTHERS, "no")) return "0";
  return says(OTHERS) ? "?" : null;
}

/** Where on the question's five answers the person is today. */
function nowIn(parts, cast, question, words) {
  const found = parts
    .map((part) => ({ part, ...abilityIn(part, question, words) }))
    .filter(({ part, at }) => at && cast.isTheirs(part, ...at));
  if (found.length === 0 || cast.hadIt) return null;
  // What they call "now" counts more than the rest, and what names the activity more than what may be about it.
  const calledNow = found.filter(({ part }) => NOW_WORD.test(part.text) || NOW_LABEL.test(part.label)),
    left = calledNow.some(({ level }) => level !== "?") ? calledNow : found;
  // "She can get in easily, but not out", "... but only with help", "... but it is hard to get out": that is neither.
  const isTurned = ({ part, level }) => {
    const next = parts[parts.indexOf(part) + 1];
    if (!next?.goesOn || !AGAINST.has(next.joined)) return false;
    const says = left.find((one) => one.part === next)?.level;
    return says === undefined
      ? /^not\b/.test(next.text) || (level > 2 && /^only\b/.test(next.text))
      : level > 2 && says === "?";
  };
  if (left.some(isTurned)) return "?";
  const best = left.some(({ fits }) => fits)
    ? left.filter(({ fits, part }) => fits || AGAINST.has(part.joined) || part.joined === "and")
    : left;
  if (best.some(({ part }) => isNotAlone(part.text, kindOf(question)))) return "0"; // "only with help and great difficulty"
  if (best.some(({ part }) => isAtRest(part.text))) return "?";
  const levels = new Set(best.map(({ level }) => level).filter((level) => level !== "?"));
  return levels.size === 1 ? [...levels][0] : "?";
}

/** What a part says that somebody can do today: { level, at, fits }, or null. */
function abilityIn(part, question, words) {
  if (!question.nowQuestion || part.unknown) return null;
  const kind = kindOf(question);
  // In "Walk for more than a quarter of an hour: only around the house" the time is what was asked, and not how it is.
  const said =
    kind === "walk" && part.heading
      ? { ...part, text: " ".repeat(part.heading.length) + part.text.slice(part.heading.length) }
      : part;
  for (const { text, from } of aboutToday(said)) {
    // "How many women who can't climb the stairs can kneel?" says nothing about their kneeling.
    if (text !== said.text && !namesIt(text, question, words) && !pointsBack(text, kind)) continue;
    const read = levelIn(text, kind);
    // "A bit difficult" counts next to the stairs it is about, not after "my knee has been". "A man, no problems" may be about anything.
    const isBare =
      HOW_OFTEN[kind] !== undefined &&
      !(HOW_OFTEN[kind].test(text) && (NOW_LABEL.test(part.label) || NOW_WORD.test(text)));
    if (read && (part.fits || (part.goesOn && !isBare) || (part.isAfterWho && read.level !== "4")))
      return { level: read.level, at: read.at.map((place) => place + from), fits: part.fits };
  }
  return null;
}
