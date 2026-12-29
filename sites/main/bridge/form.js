// The short form that docs/ASK-US.md asks other sites for:
//
//   New hip. Question: how many can climb the stairs? Now: can hardly climb them. Person: a man. Disability: yes.
//
// It keeps names, ages and illnesses out of a request, and fits on the card that a visitor sees
// before anything is sent. Here it becomes plain sentences, which the rest of this folder reads.

import { fromData } from "./data.js";

const LABELS = ["question", "now", "person", "disability"];
/** "Now:", also as "- **Now:**" in a list. */
const LABEL = new RegExp(`(?:^|[\\s/|])[-*•\\s]*(${LABELS.join("|")})\\s*:[*\\s]*`, "gi");
/** "Can climb the stairs" and "pain at night" ask nothing yet. "And for men?" does, though not alone. */
const ASKS =
  /^(?:and|or|but|so|how|what|which|who|when|where|whether|if|will|would|does|do|did|is|are|was|were|has|have|(?:can|could) (?:i|he|she|they|we|you|it|people|men|women|others|my|his|her|the|a|an)\b)\b/i;

/**
 * All parts of the form are about one person. "Will I sleep again?" and "it wakes her" are not, for
 * the code that reads them. So the question asks how many, and has no person of its own.
 */
const NOBODY = [
  [/^(can|could|will|would) (?:I|he|she|they|we|you)\b/i, "How many $1"],
  [/\b(like|as) (?:me|him|her|us|you)\b/gi, "$1 them"],
  [/\b(?:my|your)self\b/gi, "themselves"],
  [/\b(?:my|your)\b/gi, "their"],
];
const askingHowMany = (question) => NOBODY.reduce((same, [person, nobody]) => same.replace(person, nobody), question);
/** "They can't kneel" would be about others. */
const THEY = /^(?:they|we|you)(?: are|['’]re| have|['’]ve)? /i;

/**
 * :param asked: what another site's agent asks
 * :return: the same in plain sentences, the question before how it is now. A request that is not in
 *   the form, nor data that says the same, comes back as it is
 */
export function unfold(asked) {
  const request = fromData(asked),
    [before, ...rest] = request.split(LABEL);
  const said = new Map();
  for (let i = 0; i < rest.length; i += 2) said.set(rest[i].toLowerCase(), sentence(rest[i + 1]));
  if (!said.has("question")) return request;
  const [, question, told] = /^([^?]*\?)\s+([^?]+)$/.exec(said.get("question")) ?? [null, said.get("question")]; // "How many can kneel? She can't."
  const [, disabled, beyond] = /^(.*?[.;!?])\s+(\S.*)$/s.exec(said.get("disability") ?? "") ?? [
    null,
    said.get("disability"),
  ]; // "No. Her husband has one."
  return [
    sentence(before),
    TROUBLED.test(disabled) ? `Disability: ${disabled}` : null, // before the question: it may be about something else
    question && askingHowMany(ASKS.test(question) ? question : `How many ${question}`).replace(/[.?!]*$/, "?"),
    now(said.get("now")),
    told,
    said.has("person") ? `Person: ${said.get("person")}` : null, // so "her husband" behind it is somebody else
    disability(disabled),
    beyond,
  ]
    .filter(Boolean)
    .join(" ");
}

/** Our replies say how it was before: "had no trouble", "could easily kneel". Behind "Now:" that is today. */
const TODAY = [
  [/^had\b(?! to\b)/i, "has"],
  [/\bcould\b(?! not\b)/gi, "can"],
];

/**
 * What stands behind "Now:" counts more than anything else about today. So every part of it says so.
 * Not "Now can't climb them": that would read like somebody called Now.
 */
const now = (said) =>
  said &&
  TODAY.reduce((same, [past, today]) => same.replace(past, today), said.replace(THEY, ""))
    .split(/(?<=[.;!?])\s+/)
    .map(
      (one) =>
        `${one
          .split(/,\s+/)
          .map((part) => part.replace(/[.;!?]*$/, " now"))
          .join(", ")}${one.endsWith("?") ? "?" : "."}`,
    )
    .join(" ");

/** Some models write "present" or "none" behind "Disability:". Others tell there what it is, or what somebody can't do. */
const TROUBLED =
  /\b(?:can['’]?t|cannot|can (?:only|hardly|barely)|unable|(?:great|severe) (?:difficulty|trouble)|very (?:hard|difficult|painful(?:ly)?)|hurts)\b/i;
const DEGREE = "(?:very )?(?:slight|mild|minor|some|moderate|significant|considerable|severe|registered)";
const YES = new RegExp(
  `^(?:(?:yes|present|true|positive)\\b|${DEGREE}(?: to ${DEGREE})?(?=\\s*[.,;(]|\\s[-–]\\s|$))`,
  "i",
);
const NO =
  /^(?:no|none|absent|false|negative|not (?:any|present))\b(?! (?:\w+ )?(?:one|info|detail|mention|idea|data|answer|said|stated|reported|recorded|given|specified))/i;
function disability(said = "") {
  if (!said || (TROUBLED.test(said) && !NO.test(said) && !YES.test(said))) return undefined;
  if (/\bdisab|\bhandicap/i.test(said)) return TROUBLED.test(said) ? undefined : said;
  const answer = NO.test(said) ? "no" : YES.test(said) || /\bimpairment/i.test(said) ? "yes" : null;
  if (!answer) return `Disability: ${said}`; // agents/facts.js tells which words say that there is one
  const [, more] = /^[^.,;(]*[.,;(]\s*(\S.*)$/s.exec(said) ?? []; // "yes, anxious or low: no"
  return `Disability: ${answer}.${more && !TROUBLED.test(said) ? ` ${more}` : ""}`;
}

function sentence(text) {
  const words = text.replace(/[\s/|*•-]+$/, "").trim();
  return words && (/[.?!]$/.test(words) ? words : `${words}.`);
}
