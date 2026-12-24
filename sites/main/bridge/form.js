// The short form that docs/ASK-US.md asks other sites for:
//
//   New hip. Question: how many can climb the stairs? Now: can hardly climb them. Person: a man. Disability: yes.
//
// It keeps names, ages and illnesses out of a request, and fits on the card that a visitor sees
// before anything is sent. Here it becomes plain sentences, which the rest of this folder reads.

const LABELS = ["question", "now", "person", "disability"];
/** "Now:", also as "- **Now:**" in a list. */
const LABEL = new RegExp(`(?:^|[\\s/|])[-*•\\s]*(${LABELS.join("|")})\\s*:[*\\s]*`, "gi");
/** "Can climb the stairs" and "pain at night" ask nothing yet. */
const ASKS = /^(?:how|what|which|who|when|where|whether|if|will|would|does|do|did|is|are|was|were|has|have|(?:can|could) (?:i|he|she|they|we|you|it|people|men|women|others|my|his|her|the|a|an)\b)\b/i;

/**
 * All parts of the form are about one person. "Will I sleep again?" and "it wakes her" are not, for
 * the code that reads them. So the question asks how many, and has no person of its own.
 */
const NOBODY = [
  [/^(can|could|will|would) (?:I|he|she|they|we|you)\b/i, "How many $1"],
  [/\b(like|as) (?:me|him|her|us|you)\b/gi, "$1 them"],
];
const askingHowMany = (question) => NOBODY.reduce((same, [person, nobody]) => same.replace(person, nobody), question);
/** "They can't kneel" would be about others. */
const THEY = /^(?:they|we|you)(?: are|['’]re| have|['’]ve)? /i;

/**
 * :param request: what another site's agent asks
 * :return: the same in plain sentences, the question before how it is now. A request that is not in
 *   the form comes back as it is
 */
export function unfold(request) {
  const [before, ...rest] = String(request).split(LABEL);
  const said = new Map();
  for (let i = 0; i < rest.length; i += 2) said.set(rest[i].toLowerCase(), sentence(rest[i + 1]));
  if (!said.has("question")) return request;
  const question = said.get("question");
  return [
    sentence(before),
    TROUBLED.test(said.get("disability")) ? said.get("disability") : null, // before the question: it may be about something else
    question && askingHowMany(ASKS.test(question) ? question : `How many ${question}`).replace(/[.?!]*$/, "?"),
    now(said.get("now")),
    said.get("person"),
    disability(said.get("disability")),
  ].filter(Boolean).join(" ");
}

/**
 * What stands behind "Now:" counts more than anything else about today. So every part of it says so.
 * Not "Now can't climb them": that would read like somebody called Now.
 */
const now = (said) => said?.replace(THEY, "").split(/(?<=[.;!?])\s+/).map((one) => one.split(/,\s+/).map((part) => part.replace(/[.;!?]*$/, " now")).join(", ")).join(". ").concat(".");

/**
 * "Disability: asthma" doesn't say that somebody has one. Only the word itself does, and what says yes
 * or no: some models write "present" or "none". Others tell there what somebody can't do.
 */
const TROUBLED = /\b(?:can['’]?t|cannot|can (?:only|hardly|barely)|unable|(?:great|severe) (?:difficulty|trouble)|very (?:hard|difficult|painful(?:ly)?)|hurts)\b/i;
const YES = /^(?:(?:yes|present|true|positive)\b|(?:very )?(?:slight|mild|minor|some|moderate|significant|considerable|severe|registered)(?=[.,;]|$))/i;
const NO = /^(?:no|none|absent|false|negative|not (?:any|present))\b(?! (?:info|detail|mention|idea|data))/i;
function disability(said = "") {
  if (/\bdisab|\bhandicap/i.test(said)) return TROUBLED.test(said) ? undefined : said;
  if (/\bimpairment/i.test(said) && !/^no\b/i.test(said)) return "Disability: yes.";
  if (YES.test(said)) return "Disability: yes.";
  return NO.test(said) ? "Disability: no." : undefined;
}

function sentence(text) {
  const words = text.replace(/[\s/|*•-]+$/, "").trim();
  return words && (/[.?!]$/.test(words) ? words : `${words}.`);
}
