// Some models send a request as data, or with the chat so far, and not in sentences:
//
//   {"joint": "knee", "question": "How many can kneel?", "current_ability": "not at all", "sex": "female"}
//
// Here that becomes the short form of docs/ASK-US.md, which form.js reads. The same goes for tags, for a
// table, and for name="value".

/** What the parts of the form are called elsewhere. */
const CALLED = [
  ["Question", /^(?:question|goal|activity|task|outcome|ability|wants?(?: to(?: do)?)?)s?$/],
  ["Now", /^(?:now|today|status|baseline|at present|(?:current\w*|present)(?: \w+)?)$/],
  ["Person", /^(?:person|patient|sex|gender|who|user|visitor)$/],
  ["Disability", /^(?:has )?(?:a )?disab\w*(?: status)?$/],
];
const FORM = CALLED.map(([label]) => label);
/** Under these names stands a whole request, or a story. */
const IN_SENTENCES = /^(?:request|text|message|input|prompt|content|query|description|context|notes?|story|details)$/;
/** "Sex: female" in plain words would look like a question about their love life. */
const SEX = /(?:(?<=\w)\s+)?\b(?:sex|gender)\s*[:=]\s*(?=(?:f|m|female|male|wom[ae]n|m[ae]n|lady|gentleman|not|unknown|unspecified|other|any|n\/a)\b)/gi;

/** :return: the request as plain text, and as it is when it is neither data nor a chat */
export function fromData(request) {
  const text = String(request);
  for (const read of [fromJson, fromTags, fromTable, fromPairs]) {
    const { said = [], around = "" } = read(text) ?? {};
    // Data without any of our names is only a part of the text.
    if (said.some(([name]) => labelOf(name) || IN_SENTENCES.test(name))) return `${around.trim()} ${inTheForm(said)}`.trim();
  }
  return fromChat(text).replace(SEX, (found) => `${/^\s/.test(found) ? ". " : ""}Person: `);
}

function fromJson(text) {
  const from = text.indexOf("{"), to = text.lastIndexOf("}") + 1;
  try {
    return from < 0 || to <= from ? null : { said: leaves(JSON.parse(text.slice(from, to))), around: `${text.slice(0, from)} ${text.slice(to)}`.replace(/```(?:json)?/g, "") };
  } catch {
    return null; // it only looks like JSON
  }
}

/** [name, value] for everything that data says. */
function leaves(value, key = "") {
  if (Array.isArray(value) && value.every((one) => typeof one !== "object")) return [entry(key, value.join(", "))];
  if (value && typeof value === "object") return Object.entries(value).flatMap(([name, one]) => leaves(one, Array.isArray(value) ? key : name));
  return [entry(key, value)];
}

/** <now>not at all</now> */
const TAGS = /<([a-z][\w-]*)(?:\s[^<>]*)?>([^<>]*)<\/\1>/gi;
const fromTags = (text) => ({ said: Array.from(text.matchAll(TAGS), ([, key, value]) => entry(key, value)), around: text.replace(TAGS, " ").replace(/<\/?[a-z][\w-]*[^<>]*>/gi, " ") });

/** | Now | not at all |, or a row of names with a row of values below it. */
function fromTable(text) {
  const isRow = (line) => /^\s*\|.+\|\s*$/.test(line), lines = text.split("\n");
  const rows = lines.filter((line) => isRow(line) && /[^\s|:-]/.test(line)).map((line) => line.trim().slice(1, -1).split("|"));
  if (rows.length < 2) return null;
  const [names, values] = rows, isAcross = names.length > 2;
  return { said: isAcross ? names.map((name, i) => entry(name, values[i])) : rows.map(([name, value]) => entry(name, value)), around: lines.filter((line) => !isRow(line)).join("\n") };
}

/** now="not at all", and in the address of a page now=not+at+all */
const PAIRS = /([a-z][\w-]*)\s*=\s*("[^"]*"|'[^']*'|[^&,;()\n]*)/gi;
function fromPairs(text) {
  const isAddress = /^\??[\w-]+=[^&\s]*(?:&[\w-]+=[^&\s]*)+$/.test(text.trim());
  const said = isAddress ? [...new URLSearchParams(text.trim())] : Array.from(text.matchAll(PAIRS), ([, key, value]) => [key, value.trim() === "None" ? "" : value.replace(/^(["'])(.*)\1$/, "$2")]);
  return said.length < 2 ? null : { said: said.map(([key, value]) => entry(key, value)), around: isAddress ? "" : text.replace(PAIRS, " ").replace(/\b\w+\([\s,;]*\)/g, " ") };
}

const WORDS = { true: "yes", false: "no", null: "not said", undefined: "not said", "": "not said" };
/** [name, value] in words: ["current ability", "not at all"] */
function entry(key, value) {
  const name = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").replace(/[*`]/g, "").toLowerCase().trim(), said = String(value ?? "").trim();
  return [name, WORDS[said.toLowerCase()] ?? said];
}

const labelOf = (name) => CALLED.find(([, names]) => names.test(name))?.[0];

function inTheForm(said) {
  const lines = said.map(([name, value]) => ({ label: IN_SENTENCES.test(name) ? "" : labelOf(name) ?? name, value: /[.?!]$/.test(value) ? value : `${value}.` }));
  // What isn't part of the form comes first: it would look like the end of the part before it.
  return lines.sort((a, b) => FORM.indexOf(a.label) - FORM.indexOf(b.label)).map(({ label, value }) => (label ? `${label}: ${value}` : value)).join(" ");
}

const A_VISITOR = /^\W*(?:user|visitor|human|customer|me)\W*:\W*/i, AN_ASSISTANT = /^\W*(?:assistant|ai|bot|agent|chatbot)\W*:\W*/i;

/** Of a chat only what the visitor said counts. What they said yes or no to stands before it. */
function fromChat(text) {
  const lines = text.split(/\n+/).filter((line) => line.trim());
  if (!lines.some((line) => AN_ASSISTANT.test(line)) || !lines.some((line) => A_VISITOR.test(line))) return text;
  return lines.flatMap((line, i) => {
    if (!AN_ASSISTANT.test(line)) return [line.replace(A_VISITOR, "")];
    const answer = lines[i + 1]?.replace(A_VISITOR, "") ?? "", question = /[^.?!]*\?\s*$/.exec(line.replace(AN_ASSISTANT, ""))?.[0].trim();
    return question && /^(?:yes|no)\b/i.test(answer) ? [question] : [];
  }).join("\n");
}
