// Writes out what a request puts short, the way doctors' notes do: "72F w/o disability, denies pain".
// Read as it stands, "w/o disability" and "denies any disability" would count as having one.

const SEX = { f: "female", m: "male" };
/** Whoever "denies pain and disability" has neither. "Denies pain and can walk" goes on with something new. */
const AND_ALSO =
  /\band (?!(?:(?:also|now|still) )?(?:i|he|she|they|it|is|has|had|was|can(?:not|['’]t)?|does|did|will|would|wants?|needs?|takes?|uses?|walks?|lives?|says?|feels?|reports?|manages?|struggles?|the|her|his)\b)/gi;

const IN_FULL = [
  [/\bw\/o\b/gi, "without"],
  [/\bw\/\s?(?=\p{L})/giu, "with "],
  [/\b(?:hx|h\/o)\b(?: of\b)?/gi, "history of"],
  // She "denies" what she says she doesn't have. But "was denied disability benefits" is something else.
  [
    /\b(?:denies|denying|(?<!\b(?:am|is|are|was|were|been|being|got|get) )denied)\b(?: (?:any|having(?: any)?))?([^.;:!?\n]*)/gi,
    (_, what) => `has no${what.replace(AND_ALSO, "or ")}`,
  ],
  [/\b(?:tested |screened )?negative for\b(?: any\b)?/gi, "no"],
  [
    /\b(sex|gender|person|patient)\s*[:=]\s*(f|m)\b(?=\s*(?:[,.;|(\n\d]|$))/gi,
    (_, label, sex) => `${label}: ${SEX[sex.toLowerCase()]}`,
  ],
  [
    /\b((?:[4-9]\d|1[01]\d)(?:\s?(?:y\/?o|yrs?(?: old)?|years?[ -]old))?),?\s?([FM])\b(?![\w'\u2019/])/g,
    (_, age, sex) => `${age} ${SEX[sex.toLowerCase()]}`,
  ],
  [/(?<!\bthe )\b([FM])\s?([4-9]\d)\b(?![\w'\u2019/])/g, (_, sex, age) => `${SEX[sex.toLowerCase()]}, ${age}`],
  [/\bdisab(?:\.(?=[\s,;:)])|\b(?=\s*(?:[,;:)=\n.]|$)))/gi, "disability"],
  [/\bHTN\b/g, "hypertension"],
  [/\bT[12]DM\b/g, "diabetes"],
  [/\b(?:CHF|CAD|CHD|IHD)\b/g, "heart disease"],
  [/\bCVA\b/g, "stroke"],
  [/\bCKD\b/g, "kidney disease"],
  [/\bFHx?\b/g, "family history"],
];

export const inFull = (text) => IN_FULL.reduce((all, [short, full]) => all.replace(short, full), text);
