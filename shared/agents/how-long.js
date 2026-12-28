// Reads how long the knee or hip has been a problem: "yes" for six years or more, "no" for less.
//
// "How many new knees last 15 years?" and "Her other knee was done 8 years ago" have years in them, too.
// So they count only next to a word for the trouble, or behind a heading such as "How long:".

import { COUNT, numberIn } from "./how-hard.js";

const LONG = 6;
const HOW_LONG =
  /^(?:(?:for )?how long(?! (?:after|until|till|to|for|does|do|did|will|can|before|in|on)\b)|duration|since when|length of (?:time|(?:the |her |his |their )?(?:problems?|trouble|symptoms?|illness|(?:knee|hip) \w+)))\b/;
const IN_YEARS = /^(?:number of )?years (?:of|with)\b/;
const AROUND =
  "(?:for|over|under|below|about|around|nearly|almost|more|less|than|at|least|most|up|to|not|quite|just|only|(?:the|these|this) (?:last|past)|past)";
const SPAN = new RegExp(
  `((?:\\b${AROUND} )*)\\b(?:(?:${COUNT} to )?${COUNT}|an?|a couple of) (decades?|years?|months?|weeks?)\\b(?! old)`,
);
const SINCE = /\b(?:since|(?:started|began|begun) (?:back )?in) ((?:19|20)\d\d)\b/;
const VAGUE =
  /\bfor (?:(?:about|over|the (?:last|past)) )?(?:decades|(?:(?:many|several|some|a few) )?years|a long time|ages)\b/;

const TROUBLE =
  /\b(?:pains?(?! (?:relief|killers?|medic\w*|tablets?|management|clinic))|painful|hurt\w*|ach\w+|(?:osteo)?arthritis|problems?|trouble|symptoms?|bad|worse\w*|sore|stiff\w*|struggl\w*|suffer\w*|limp\w*|worn|(?:had|has|have) it|like (?:this|that)|put up with|liv(?:ed|ing) with)\b/;
const BEGAN = /\b(?:started|began|begun|came on|first|diagnosed)\b/;
/** "Severe for two years", "worse for a year", "trouble with the stairs for two years": the trouble as a whole may be older than that. */
const ONLY_THIS =
  /\b(?:worse\w*|severe\w*|constant\w*|terribl[ey]|awful|unbearable|sore|stiff\w*|struggl\w*|limp\w*|every|stairs?|climb\w*|kneel\w*|walk\w*|nights?|bed|sleep\w*|socks|wash\w*|shop\w*|housework|chairs?|cars?)\b/;
/** Next to one of these the years are about something else: a new joint, a wait, a job, another illness. */
const OTHER =
  /\b(?:stay|hospital|recover\w*|new|replac\w*|operat\w*|surgery|implant|done|free|rid|gone|away|without|no|not|never|hasnt|isnt|wait\w*|members?|group|club|married|retired|widow\w*|work(?:ed|ing|s)?|job|lived here|friends?|known|teacher|nurse|will|would|other (?:knee|hip|leg|side)|back|neck|spine|shoulders?|arms?|elbows?|hands?|wrists?|fingers?|thumbs?|foot|feet|ankles?|toes?|chest|heart|lungs?|stomach|head\w*|migraines?|eyes?|diabet\w*|asthma|cancer|depress\w*|anxi\w*|blood)\b|\b(?:after|within|in|next|every|each|last|lasts)$/;
const OTHER_JOINT = { knee: /\bhips?\b/, hip: /\bknees?\b/ };
const AFTER_IT = /^(?:after|later|on$|from now|to come|until|till)\b/;

/**
 * Reads how long it has been a problem.
 *
 * :param parts: the parts of the request, as itemsOf in request-parts.js gives them
 * :param isTheirs: isTheirs(part, place) tells whether what stands there is about the person
 * :param joint: "knee" or "hip"
 * :return: "yes" for six years or more, "no" for less, "?" when it is said but not clearly, or null
 */
export function howLong(parts, isTheirs, joint) {
  for (const [i, part] of parts.entries()) {
    const { text, heading } = part,
      isHeading = (HOW_LONG.test(heading) || (IN_YEARS.test(heading) && TROUBLE.test(heading))) && !OTHER.test(heading);
    const span = spanIn(isHeading && IN_YEARS.test(heading) ? `${text} years` : text);
    if (
      span &&
      (isHeading
        ? isTheirs(part, 0)
        : isTheirs(part, span.at) && isOfTheTrouble(part, span, parts[i - 1]?.text ?? "", joint))
    )
      return span.long;
  }
  return null;
}

/** The time that a part names: { at, end, long, isClear }, or null. Months may be only the worst of it, and "twice a year" is no time at all. */
function spanIn(text) {
  const since = SINCE.exec(text),
    span = SPAN.exec(text),
    vague = VAGUE.exec(text);
  const found = (match, long, isClear = true) => ({
    at: match.index,
    end: match.index + match[0].length,
    long,
    isClear,
  });
  if (since) return found(since, new Date().getFullYear() - Number(since[1]) >= LONG ? "yes" : "no");
  if (!span) return vague && found(vague, /decades/.test(vague[0]) ? "yes" : "?");
  const [, how, from, to, unit] = span,
    inYears = { decade: 10, year: 1, month: 1 / 12, week: 1 / 52 }[unit.replace(/s$/, "")];
  const [least, most] = [from ?? to, to].map((one) => isLong((one ? numberIn(one) : 1) * inYears, how));
  return found(span, least === most ? most : "?", inYears >= 1 && Boolean(how || to));
}

/** Whether so many years are six or more, with the words before them: "less than", "nearly", "over". */
function isLong(years, how) {
  if (/\b(?:nearly|almost|not quite|just under)\b/.test(how)) return years <= LONG ? "no" : "yes";
  if (/\b(?:less than|under|below|up to|at most)\b/.test(how)) return years <= LONG ? "no" : "?";
  if (/\b(?:more than|over|at least)\b/.test(how) && years >= LONG - 2 && years < LONG) return "?";
  return years >= LONG ? "yes" : "no";
}

function isOfTheTrouble({ text, asks, wished, joined }, { at, end, long, isClear }, previous, joint) {
  const before = text
      .slice(0, at)
      .replace(/^new (?:knee|hip)\b/, "")
      .trim(),
    after = text.slice(end).trim();
  const isIt = (near, trouble = TROUBLE) =>
    trouble.test(near) &&
    !OTHER.test(near) &&
    !OTHER_JOINT[joint].test(near) &&
    (long === "yes" || !ONLY_THIS.test(near));
  if (!isClear || AFTER_IT.test(after)) return false;
  if (/^(?:of|with)\b/.test(after)) return isIt(after) && !/\b(?:within|in|next)$/.test(before); // "ten years of pain"
  if (!before && (!after || after === "now"))
    return joined !== "" && joined !== "or" && !/\b[4-9]\d\b/.test(text) && isIt(previous); // "Knee trouble, ten years", but not "Bad knee, 74 years"
  const near = before ? before.split(" ").slice(-9).join(" ") : after;
  if (/^ago\b/.test(after)) return isIt(near, BEGAN);
  // "How many people who have had pain for ten years can kneel?" says it. "Will they have pain for ten years?" asks it.
  return isIt(near) && (!(asks || wished) || /\b(?:had|been|with(?! it)|suffer\w*)\b/.test(near));
}
