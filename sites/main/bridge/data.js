// Some models send a request as data, or with the chat so far, and not in sentences:
//
//   {"joint": "knee", "question": "How many can kneel?", "current_ability": "not at all", "sex": "female"}
//
// Here that becomes the short form of docs/ASK-US.md, which form.js reads. The same goes for tags, for a
// table, and for name="value". Of a chat only the visitor's own words are left: what an assistant says or
// asks, and what it was told to be, is no fact about anybody.

import { isPlainlyAsked } from "../agents/request-parts.js";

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
const SEX =
  /(?:(?<=\w)\s+)?\b(?:sex|gender)\s*[:=]\s*(?=(?:f|m|female|male|wom[ae]n|m[ae]n|lady|gentleman|not|unknown|unspecified|other|any|n\/a)\b)/gi;

/** :return: the request as plain text, and as it is when it is neither data nor a chat */
export function fromData(request) {
  const text = String(request).replace(/\\r?\\n|\\n/g, "\n"); // a line break that was packed up twice
  for (const read of [fromList, fromObject, fromTurns, fromTags, fromTable, fromPairs]) {
    const { said = [], around = "" } = read(text) ?? {};
    const isOther = ([name]) => NOT_THE_VISITOR.test(name),
      isChat = said.some(isOther) && said.some(([name]) => THE_VISITOR.test(name));
    const isTurn = ([name, , isOne]) => isOne || (isChat && THE_VISITOR.test(name)) || isOther([name]);
    const chat = theirWords(said.filter(isTurn).map(([name, words]) => ({ isTheirs: THE_VISITOR.test(name), words }))),
      rest = said.filter((one) => !isTurn(one));
    // Data without any of our names is only a part of the text.
    if (chat || rest.some(([name]) => labelOf(name) || IN_SENTENCES.test(name)))
      return `${chat}\n${around.trim()} ${inTheForm(rest)}`.trim();
  }
  return fromChat(text).replace(SEX, (found) => `${/^\s/.test(found) ? ". " : ""}Person: `);
}

const fromList = (text) => fromJson(text, "[", "]"),
  fromObject = (text) => fromJson(text, "{", "}");
function fromJson(text, open, close) {
  const from = text.indexOf(open),
    to = text.lastIndexOf(close) + 1;
  try {
    return from < 0 || to <= from
      ? null
      : {
          said: leaves(JSON.parse(text.slice(from, to))),
          around: `${text.slice(0, from)} ${text.slice(to)}`.replace(/```(?:json)?/g, ""),
        };
  } catch {
    return null; // it only looks like JSON
  }
}

const THE_VISITOR = /^(?:user|visitor|human|customer|me)$/i,
  NOT_THE_VISITOR = /^(?:assistant|ai|bot|agent|chatbot|model|system|developer|tool|function)$/i;
const SPEAKER = /^(?:role|from|sender|speaker|author|type)$/,
  SPOKEN = /^(?:content|text|message|value|parts)$/;
/** { "role": "user", "content": "..." } is one turn of a chat: ["user", "...", true]. */
function turnIn(data) {
  const all = Object.entries(data),
    speaker = all.find(
      ([name, one]) => SPEAKER.test(name) && (THE_VISITOR.test(one) || NOT_THE_VISITOR.test(one)),
    )?.[1];
  const words = all
    .filter(([name]) => SPOKEN.test(name))
    .flatMap(([name, one]) => leaves(one, name))
    .filter(([name]) => SPOKEN.test(name))
    .map(([, one]) => one);
  return speaker && words.length ? [...entry(speaker, words.join(" ")), true] : null;
}
/** The same where it is no JSON, as Python prints it or with a line for each. */
const TURNS =
  /['"](?:role|from|sender|speaker|author|type)['"]\s*:\s*['"](\w+)['"]\s*,\s*['"](?:content|text|message|value)['"]\s*:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")\s*\}?\s*[,\]]?/gs;
const fromTurns = (text) => ({
  said: Array.from(text.matchAll(TURNS), ([, speaker, single, double]) => [
    ...entry(speaker, (single ?? double).replace(/\\(.)/g, "$1")),
    true,
  ]),
  around: text.replace(TURNS, " ").replace(/[[\]{}]/g, " "),
});

/** [name, value] for everything that data says. */
function leaves(value, key = "") {
  const turn = value && typeof value === "object" && !Array.isArray(value) && turnIn(value);
  if (turn) return [turn];
  if (Array.isArray(value) && value.every((one) => typeof one !== "object")) return [entry(key, value.join(", "))];
  if (value && typeof value === "object")
    return Object.entries(value).flatMap(([name, one]) => leaves(one, Array.isArray(value) ? key : name));
  return [entry(key, value)];
}

/** <now>not at all</now> */
const TAGS = /<([a-z][\w-]*)(?:\s[^<>]*)?>([^<>]*)<\/\1>/gi;
const fromTags = (text) => ({
  said: Array.from(text.matchAll(TAGS), ([, key, value]) => entry(key, value)),
  around: text.replace(TAGS, " ").replace(/<\/?[a-z][\w-]*[^<>]*>/gi, " "),
});

/** | Now | not at all |, or a row of names with a row of values below it. */
function fromTable(text) {
  const isRow = (line) => /^\s*\|.+\|\s*$/.test(line),
    lines = text.split("\n");
  const rows = lines
    .filter((line) => isRow(line) && /[^\s|:-]/.test(line))
    .map((line) => line.trim().slice(1, -1).split("|"));
  if (rows.length < 2) return null;
  const [names, values] = rows,
    isAcross = names.length > 2;
  return {
    said: isAcross ? names.map((name, i) => entry(name, values[i])) : rows.map(([name, value]) => entry(name, value)),
    around: lines.filter((line) => !isRow(line)).join("\n"),
  };
}

/** now="not at all", and in the address of a page now=not+at+all */
const PAIRS = /([a-z][\w-]*)\s*=\s*("[^"]*"|'[^']*'|[^&,;()\n]*)/gi;
function fromPairs(text) {
  const isAddress = /^\??[\w-]+=[^&\s]*(?:&[\w-]+=[^&\s]*)+$/.test(text.trim());
  const said = isAddress
    ? [...new URLSearchParams(text.trim())]
    : Array.from(text.matchAll(PAIRS), ([, key, value]) => [
        key,
        value.trim() === "None" ? "" : value.replace(/^(["'])(.*)\1$/, "$2"),
      ]);
  return said.length < 2
    ? null
    : {
        said: said.map(([key, value]) => entry(key, value)),
        around: isAddress ? "" : text.replace(PAIRS, " ").replace(/\b\w+\([\s,;]*\)/g, " "),
      };
}

const WORDS = { true: "yes", false: "no", null: "not said", undefined: "not said", "": "not said" };
/** [name, value] in words: ["current ability", "not at all"] */
function entry(key, value) {
  const name = key
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/[_-]+/g, " ")
      .replace(/[*`]/g, "")
      .toLowerCase()
      .trim(),
    said = String(value ?? "").trim();
  return [name, Object.hasOwn(WORDS, said.toLowerCase()) ? WORDS[said.toLowerCase()] : said];
}

const labelOf = (name) => CALLED.find(([, names]) => names.test(name))?.[0];

function inTheForm(said) {
  const lines = said.map(([name, value]) => ({
    label: IN_SENTENCES.test(name) ? "" : (labelOf(name) ?? name),
    value: /[.?!]$/.test(value) ? value : `${value}.`,
  }));
  // What isn't part of the form comes first: it would look like the end of the part before it.
  return lines
    .sort((a, b) => FORM.indexOf(a.label) - FORM.indexOf(b.label))
    .map(({ label, value }) => (label ? `${label}: ${value}` : value))
    .join(" ");
}

/** "User: ...", "**Assistant:** ...". */
const SPEAKS =
  /^\W*(?:(user|visitor|human|customer|me)|assistant|ai|bot|agent|chatbot|model|system|developer|tool)\W*:\W*/i;

function fromChat(text) {
  const turns = turnsOf(text);
  return turns.some(({ isTheirs }) => isTheirs) && turns.some(({ isTheirs }) => isTheirs === false)
    ? theirWords(turns)
    : text;
}

/** Of a chat only what the visitor said counts. What they said yes or no to stands before it. */
function theirWords(turns) {
  return turns
    .flatMap(({ isTheirs, words }, i) => {
      if (isTheirs !== false) return [words];
      const [question, ...more] = words.match(/[^.?!\n]+\?/g) ?? [],
        asked = question?.trim().replace(/,? or not(?=\?$)/, "");
      return asked && !more.length && turns[i + 1]?.isTheirs && saysAll(turns[i + 1].words, asked) ? [asked] : [];
    })
    .join("\n");
}

/** Behind these a "no" may be about anything: "Do you know if she has a disability?", "Shall I ask for women with a disability?" */
const LEAVES_OPEN =
  /\b(?:or|and|if|whether|know|sure|tell|mind|want|like me|shall|should|may|such as|right|correct)\b|[,;:()]/i;
/**
 * Whether a "yes" or "no" answers all of a question. If not, the question is left out, and what it is about stays open.
 * A "yes" makes any plain question a fact, "Is it hard for her to kneel?" too. After a "no" it may be easy, or impossible.
 */
function saysAll(answer, question) {
  const [, said] = /^\W*(yes|no)\b/i.exec(answer) ?? [];
  if (!said) return false;
  if (isPlainlyAsked(question)) return true;
  if (LEAVES_OPEN.test(question)) return /yes/i.test(said) && OFFERS.test(question) && !OF_SOMEBODY.test(question);
  return /yes/i.test(said)
    ? !/^(?:do|does|is|are|has|have|can)\b.*(?:\b(?:no|not|without)\b|n['’]t\b)/i.test(question)
    : CAN_THEY.test(question);
}
/** "Would you like to know how many people sleep well after a new hip?" But "how many men with a disability" says something about him. */
const OFFERS = /\bhow (?:many|likely|well)\b/i;
const OF_SOMEBODY =
  /\b(?:disab\w*|anxi\w*|low|depress\w*|worr\w*|illness\w*|condition\w*|diabet\w*|wom[ae]n|m[ae]n|ladies|like (?:you|her|him|them)|now|today|before|with|without|who|if|only|hardly|cannot)\b|n['’]t\b/i;
/** "Can she still kneel?" */
const CAN_THEY =
  /^(?:can|is|are) (?:you|he|she|they|(?:your|the) \w+) (?:able to )?(?:(?:still|now|currently) )*(?!.*\b(?:easily|well|properly|only|hardly|barely|without|far|long|more|less|much|very|little|pain\w*|hard|difficult\w*)\b)[^?]*\?$/i;

/** [{ isTheirs, words }], with isTheirs undefined for what nobody in the chat said. */
function turnsOf(text) {
  const lines = text.split("\n"),
    last = lines.findLastIndex((line) => SPEAKS.exec(line)?.[1]);
  const turns = [{ words: "" }];
  for (const [i, line] of lines.entries()) {
    const speaker = SPEAKS.exec(line);
    if (speaker) turns.push({ isTheirs: Boolean(speaker[1]), words: line.slice(speaker[0].length) });
    // Behind the chat somebody else goes on: our form, or a paragraph of its own.
    else if (
      labelOf(/^\W*([\w ]+?)\W*:/.exec(line)?.[1].toLowerCase() ?? "") ||
      (i > last && line.trim() && !lines[i - 1]?.trim())
    )
      turns.push({ words: line });
    else if (line.trim()) turns.at(-1).words += `\n${line}`;
  }
  return turns.filter(({ words }) => words.trim());
}
