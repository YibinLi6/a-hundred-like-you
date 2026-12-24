// What a request says about a person, read from its own words.
//
// A small model that has to fill in a form fills in all of it. "No disability" for somebody who
// never mentioned one gave a figure for other people. So nothing about a person counts here unless
// the words for it are there, and a "no" counts only for the word it belongs to: "a woman with a
// disability who can no longer kneel" has one.

import { isElsewhere, isOtherLabel, kindOf, namesIt, pointsBack } from "./about-what.js";
import { COUNT, isAtRest, isNotAlone, levelIn, numberIn } from "./how-hard.js";
import { endingOf } from "./in-a-list.js";
import { fold } from "./quotes.js";
import { aboutToday, AGAINST, ANY_MORE, AT_FIRST, DENIES, HOW_MANY, itemsOf, NO, NOW_LABEL, NOW_WORD, PAST, TODAY } from "./request-parts.js";
import { Cast } from "./whose.js";

const SMALL = "(?:a|an|any|the|this|that|her|his|my|their|other|known|registered|official|formal|real|actual|physical|underlying|considered|consider|considers|see|sees|think|thinks|of|herself|himself|myself|themselves|have|having|has|had|be|been|being|got|feel|feels|feeling|felt|suffer|suffers|suffering|from|with|at all|really|particularly|currently|seem|seems|appear|appears|sound|sounds|look|looks|to|as|very|health|medical)";
const DENIED = new RegExp(`\\b${NO}(?: ${SMALL}){0,6} $`);
/** After one of these a sentence starts anew, and a "no" before it is about something else. */
const ANEW = /\b(?:who|that|which|because|since|as|due|with)\b/;
/** "Disability: none", "Anxiety: not anxious". */
const DENIED_AFTER = /^(?: status)? (?:no|none|nil|false|negative|not (?:at all|any|anxious|low|depressed|disabled|present|a problem))$/;

const WOMAN = /\b(?:woman|women|female|females|lady|ladies)\b/;
const MAN = /\b(?:man|men|male|males|gentleman|gentlemen)\b/;

const DISABLED = /\b(?:(?:disabled|handicapped)(?! (?:parking|toilets?|loos?|bays?|badge|access|ramps?|facilities)\b)|disabilit(?:y|ies)|handicaps?)\b/;
// "Low" is a mood only after a word for feeling, or on its own in a list: "anxious and low".
const ANXIOUS = /\b(?:anxious(?! (?:to|for|that)\b)|anxiety|depressed|depression|panicky)\b|(?:\b(?:feel|feels|feeling|felt|been|am|im|shes|hes|get|gets|getting)(?: \w+)? |^(?:\w+ )?)low(?=$| (?:mood|spirits?|about|at times|sometimes|lately|since|now|today|too|as well|because|with it)\b)|\blow (?:mood|spirits?)\b|\b(?:feel|feels|feeling|felt)(?: \w+){0,2} down\b/;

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
const ILLNESS = "(?:(?:health|medical) )?(?:conditions?|illness(?:es)?|diseases?|ailments?|complaints?|problems?|issues?)";
const OTHERS = new RegExp(`\\b(?:other|further) ${ILLNESS}\\b|\\b(?:health|medical) (?:conditions?|problems?|issues?)\\b|\\b(?:illness(?:es)?|diseases|ailments?)\\b`);
const FAMILY = /\b(?:in|of) (?:the|my|our|his|her) family\b|\bfamily history\b/;
const HEALTHY = /\b(?:otherwise|generally|perfectly) (?:healthy|well|fit)\b|\bin good health\b|\bnothing else wrong\b/;
const ONE = new RegExp(`\\b(?:one|another|a single) (?:other )?${ILLNESS}\\b`);
const MORE = new RegExp(`\\b(?:two|three|four|five|[2-9]|several|many|multiple|a few|various) (?:or more )?(?:other )?${ILLNESS}\\b`);
/** "How many can kneel? A woman, 74, finds it very hard": who they are stands between the two. */
const WHO_THEY_ARE = /^(?:(?:(?:very|slight(?:ly)?|mild(?:ly)?|moderate(?:ly)?|severe(?:ly)?|registered) (?:disability|disabled)|disability (?:slight|mild|moderate|severe)|a|an|the|my|his|her|their|in|with|has|have|is|no|not|any|present|yes|none|aged?|years?|old|older|elderly|adult|person|patient|man|woman|male|female|lady|gentleman|mother|father|mum|dad|husband|wife|disability|disabled|\d+s?)(?: |$))+$/;
const onlyThis = (words) => new RegExp(`^(?:(?:now|nearly|almost) )*(?:${words})(?: now)?$`);
/** "Now: all the time." After "How many walk without a limp?" a "never" or a "sometimes" could be either, so they are not among these. */
const LIMPS = onlyThis(`all the time|always|constantly|most of the time|mostly|often|${AT_FIRST}`);
const HOW_OFTEN = { limp: LIMPS, giveway: LIMPS, night: onlyThis("(?:every|most|some|a couple of) nights?"), sudden: onlyThis("(?:every|most|some|a couple of) days?") };
/** And this one isn't about the pain because it names the nights: "How many sleep well? Now: no nights." */
const EITHER = onlyThis("no nights?");
/** Where the answers are the same for all: how hard it is. */
const HOW_HARD = new Set(["kneel", "shop", "stairs", "socks", "wash", "transport"]);
/** How long only counts next to the trouble it is about: "a member for 12 years" does not. */
const TROUBLE = /\b(?:knees?|hips?|joints?|pain\w*|hurt\w*|ach\w+|arthritis|problems?|trouble|bad|worse|sore|stiff|struggl\w*|suffer\w*|limp\w*|worn|(?:had|has|have) it|like (?:this|that)|put up with|lived with|it (?:all )?(?:started|began))\b/;
const OTHER_TIME = /\b(?:members?|group|club|married|retired|widow\w*|worked|working|job|lived here|friends?|known|teacher|nurse)\b/;
const ONLY_TIME = new RegExp(`^(?:for |over |about |nearly |almost |now )*${COUNT} years?(?: now)?$|^(?:for )?(?:decades|(?:many )?years|a long time|ages)$`);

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
  const parts = itemsOf(text), kind = kindOf(question);
  const names = (one) => namesIt(one, question, words);
  const whole = parts.map((part, i) => part.text + endingOf(parts, i));
  parts.forEach((part, i) => {
    part.fits = !EITHER.test(part.text) && names(whole[i]);
    if (part.fits) part.text = whole[i];
    part.isIt = part.fits || (pointsBack(part.text, kind) && !isElsewhere(part.text, question) && !(part.label && isOtherLabel(part.label) && !names(part.label)));
  });
  let last = null; // what was said last: "it" for the activity, "who" when only who they are came after it
  let isAsked = asksFirst(parts); // whether the last question is about the activity, and about nothing else. Before there is one, the first
  parts.forEach((part, i) => {
    const { isIt } = part, isBefore = part.asks && !part.isLast && parts[i + 1].fits; // "Of those who can't do it now, how many can kneel after that?"
    part.goesOn = isIt && (isBefore || last === "it" || (last === "who" && NOW_WORD.test(part.text)) || (isAsked && NOW_LABEL.test(part.label)));
    part.isAfterWho = isIt && last === "who" && HOW_HARD.has(kind);
    if (part.asks) isAsked = part.fits || (isAsked && isIt);
    if (part.fits) last = "it";
    else if (WHO_THEY_ARE.test(part.text) && !/^(?:yes|no)$/.test(part.text)) last &&= "who";
    else if (!isIt) last = null;
  });
  const able = (part) => { const says = abilityIn(part, question, words); return says && says.level !== "?" ? says.at : null; };
  const cast = new Cast(text, parts, able);
  const theirs = parts.filter(({ unknown }) => !unknown);
  // "How many women can do it? Her husband can't": he is not one of those that were asked for.
  const sex = sexIn(theirs.filter(({ asks }) => asks), cast);
  if (cast.patient?.sex && sex && cast.patient.sex !== sex) cast.patient = null;
  const found = {
    now: nowIn(theirs, cast, question, words),
    disability: yesOrNo(theirs, cast, DISABLED),
    sex: sexIn(theirs, cast),
    conditions: conditionsIn(theirs, cast),
    // In "How many people with anxiety could sleep?" the past is that of the others.
    anxious: yesOrNo(theirs.filter(({ text: part }) => !PAST.test(part) || TODAY.test(part) || ANY_MORE.test(part) || HOW_MANY.test(part)), cast, ANXIOUS),
    long: longIn(theirs, cast),
  };
  const entries = Object.entries(found).filter(([, value]) => value);
  return {
    facts: Object.fromEntries(entries.filter(([, value]) => value !== "?")),
    unclear: entries.filter(([, value]) => value === "?").map(([trait]) => trait),
  };
}

/** Whether the first question is about the activity: "Now: only with great difficulty. How many can kneel?" */
function asksFirst(parts) {
  const from = parts.findIndex(({ asks }) => asks), to = parts.findIndex(({ isLast }, i) => i >= from && isLast);
  return from >= 0 && parts.slice(from, to + 1).reduce((asked, { fits, isIt }) => fits || (asked && isIt), false);
}

/** True when the text gives an age, which these counts can't use. */
export function saysAge(text) {
  const folded = fold(text).text;
  return /\b\d{2,3} years? olds?\b|\b(?:is|im|am|hes|shes|aged?) (?:[4-9]\d|1[01]\d)\b(?! (?:minutes?|years? (?:ago|of)|of|in|out|percent|per cent|people))|(?<!\d )\bof (?:[4-9]\d|1[01]\d)\b|\bin (?:his|her|their|my) (?:\d0s|(?:fif|six|seven|eigh|nine)t?ies)\b/.test(folded) || /[,(]\s*(?:[4-9]\d|1[01]\d)\s*[,)]/.test(text);
}

/** "Disability: none mentioned", "Disability: uses a stick": before a colon the word says nothing yet. A yes, a no or a degree behind it does. */
const HOW_MUCH = "(?:very )?(?:slight|mild|minor|some|moderate|significant|considerable|severe|registered)";
const WHO_SAYS = "(?:(?:i|he|she|they) (?:has|have|says?|said) )?";
const SAYS_YES = new RegExp(`^${WHO_SAYS}(?:yes|one|present|true|positive)\\b|^${HOW_MUCH}(?: to ${HOW_MUCH})?$|\\bimpairment\\b`);
const SAYS_NO = new RegExp(`^${WHO_SAYS}(?:no|none|nil|absent|false|negative|not (?:any|present|at all))$|^${WHO_SAYS}(?:no|none)\\b(?! (?:\\w+ )?(?:one|info\\w*|details?|mention\\w*|idea|data|answer|said|stated|reported|recorded|given|specified)\\b)`);
const behind = (text) => (SAYS_NO.test(text) ? "no" : SAYS_YES.test(text) ? "yes" : null);

/** What a part says about a word: "yes", "no", "?" when it can't be told, or null without the word. */
function said(part, cast, cue) {
  const { heading, listed } = part, isHeading = cue === DISABLED && DISABLED.test(heading);
  const text = isHeading ? " ".repeat(heading.length) + part.text.slice(heading.length) : part.text; // the places stay the same
  const at = cue.exec(text);
  if (!at) return isHeading && cast.isTheirs(part, 0, heading.length) ? behind(text.trim()) : null;
  if (!cast.isTheirs(part, at.index, at.index + at[0].length)) return null;
  const before = text.slice(0, at.index);
  const after = text.slice(at.index + at[0].length);
  if (DENIED.test(before) || DENIED_AFTER.test(after)) return "no";
  if (listed) return "no";
  const no = DENIES.exec(before);
  return no && !ANEW.test(before.slice(no.index + no[0].length)) ? "?" : "yes";
}

function yesOrNo(parts, cast, cue) {
  const answers = new Set(parts.map((part) => said(part, cast, cue)).filter(Boolean));
  if (answers.size === 0) return null;
  return answers.size === 1 ? [...answers][0] : "?";
}

/** "Women" and "a man" say it. So does "my mother", or "she", if that is who it is about. */
function sexIn(parts, cast) {
  const [woman, man] = [WOMAN, MAN].map((cue) => parts.some((part) => said(part, cast, cue)));
  if (woman !== man) return woman ? "woman" : "man";
  return woman ? null : cast.patient?.sex ?? null;
}

function conditionsIn(all, cast) {
  const parts = all.filter(({ text }) => !FAMILY.test(text) && !(PAST.test(text) && DEPRESSED.test(text)));
  const says = (cue, answer = "yes") => parts.some((part) => said(part, cast, cue) === answer);
  const named = CONDITIONS.filter((condition) => says(condition)).length;
  if (named > 1 || says(MORE)) return "2+";
  if (named === 1 || says(ONE)) return "1";
  if (says(HEALTHY) || says(OTHERS, "no")) return "0";
  return says(OTHERS) ? "?" : null;
}

/** Whether it has been a problem for six years or more. "She is 74 years old" is about something else. */
function longIn(parts, cast) {
  for (const [i, part] of parts.entries()) {
    const { text } = part;
    if (OTHER_TIME.test(text)) continue;
    if (!TROUBLE.test(text) && !(ONLY_TIME.test(text) && part.joined && TROUBLE.test(parts[i - 1]?.text ?? ""))) continue;
    const years = new RegExp(`\\b(?:for|over|about|nearly|almost|than|last|past) ${COUNT} years?\\b(?! old)|\\b${COUNT} years? (?:ago|now)\\b`).exec(text);
    const since = /\bsince ((?:19|20)\d\d)\b/.exec(text);
    const vague = /\bfor (?:decades|(?:many )?years|a long time|ages)\b/.exec(text);
    const found = years ?? since ?? vague;
    if (!found || !cast.isTheirs(part, found.index)) continue;
    if (years) return numberIn(years[1] || years[2]) >= 6 ? "yes" : "no";
    if (since) return new Date().getFullYear() - Number(since[1]) >= 6 ? "yes" : "no";
    return /decades/.test(vague[0]) ? "yes" : "?";
  }
  return null;
}

/** Where on the question's five answers the person is today. */
function nowIn(parts, cast, question, words) {
  const found = parts
    .map((part) => ({ part, ...abilityIn(part, question, words) }))
    .filter(({ part, at }) => at && cast.isTheirs(part, ...at));
  if (found.length === 0 || cast.hadIt) return null;
  // What they call "now" counts more than the rest, and what names the activity more than what may be about it.
  const calledNow = found.filter(({ part }) => NOW_WORD.test(part.text) || NOW_LABEL.test(part.label)), left = calledNow.some(({ level }) => level !== "?") ? calledNow : found;
  // "She can get in easily, but not out", "... but only with help", "... but it is hard to get out": that is neither.
  const isTurned = ({ part, level }) => {
    const next = parts[parts.indexOf(part) + 1];
    if (!next?.goesOn || !AGAINST.has(next.joined)) return false;
    const says = left.find((one) => one.part === next)?.level;
    return says === undefined ? /^not\b/.test(next.text) || (level > 2 && /^only\b/.test(next.text)) : level > 2 && says === "?";
  };
  if (left.some(isTurned)) return "?";
  const best = left.some(({ fits }) => fits) ? left.filter(({ fits, part }) => fits || AGAINST.has(part.joined) || part.joined === "and") : left;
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
  const said = kind === "walk" && part.heading ? { ...part, text: " ".repeat(part.heading.length) + part.text.slice(part.heading.length) } : part;
  for (const { text, from } of aboutToday(said)) {
    // "How many women who can't climb the stairs can kneel?" says nothing about their kneeling.
    if (text !== said.text && !namesIt(text, question, words) && !pointsBack(text, kind)) continue;
    const read = levelIn(text, kind);
    // "A bit difficult" counts next to the stairs it is about, not after "my knee has been". "A man, no problems" may be about anything.
    const isBare = HOW_OFTEN[kind] !== undefined && !(HOW_OFTEN[kind].test(text) && (NOW_LABEL.test(part.label) || NOW_WORD.test(text)));
    if (read && (part.fits || (part.goesOn && !isBare) || (part.isAfterWho && read.level !== "4"))) return { level: read.level, at: read.at.map((place) => place + from), fits: part.fits };
  }
  return null;
}
