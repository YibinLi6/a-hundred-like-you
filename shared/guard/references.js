// References: the short names in square brackets that stand for a checked fact.
//
//   [count:knee-kneel] [everyone:knee-kneel] [people:knee-kneel]   a number the page counted
//   [partly:knee-kneel] [rest:knee-kneel]                          what became of the others
//   [everyone:knee-kneel:partly] [everyone:knee-kneel:rest]        the same, among everyone
//   [better:knee-kneel] [same:knee-kneel] [worse:knee-kneel]       next to their own answer before
//   [everyone:knee-kneel:woman]                                    the same for one group: all women
//   [count:knee-kneel:woman]                                       and the women who are like the visitor otherwise
//   [everyone:knee-kneel:woman:80-or-over]                         and for those who have several things in common
//   [E07] [H03]                                                    a card of a partner desk
//   [RRF:knee-kneel]                                               one hospital's own figure
//   [RRF:knee-kneel:usual] [RRF:knee-kneel:low] [RRF:...:high]     what is usual there, and chance
//
// Small models are careless with the form: [E7], [e07, E09], (E07), [E07: a title]. What is
// meant is clear, so it is read. Whether it is true is decided later, by looking it up.

const QUESTION = "(?:knee|hip)-[a-z]+";
/** What people have in common who are a group of their own. sites/main/js/compare/groups.js counts them. */
const GROUP =
  "(?:woman|man|(?:no-)?disability|(?:not-)?anxious|(?:not-)?long|before-[0-4]|illnesses-[0-2]|under-60|60-to-69|70-to-79|80-or-over)";
const NUMBER = new RegExp(
  `^(?:(?:count|everyone|people|partly|rest|better|same|worse):(${QUESTION})|everyone:(${QUESTION}):(?:partly|rest)|(?:count|everyone):(${QUESTION}):${GROUP}|everyone:(${QUESTION})(?::${GROUP}){2,4})$`,
  "i",
);
const BARE_QUESTION = new RegExp(`^${QUESTION}$`, "i");
const CARD = /^([EH])(\d{1,3})$/i;
const HOSPITAL = new RegExp(`^([A-Z0-9]{3,6}):(${QUESTION})(:(?:usual|low|high))?$`, "i");
const PLACEHOLDER = /^(?:count|everyone|people|references?|refs?|numbers?|sources?|cards?|links?|x{1,3}|n)$/i;
const NOISE = /^(?:cards?|refs?|references?|see|source|sources|and|or|y|et|und|e|i|&)$/i;

/** Reads one reference. Returns { kind, ref, question?, code? }, or null when it is none. */
export function readReference(raw) {
  const text = String(raw ?? "")
    .trim()
    .replace(/\s*:\s*/g, ":");
  let found = NUMBER.exec(text);
  if (found) {
    const [ref, ...questions] = found.map((part) => part?.toLowerCase());
    return { kind: "number", ref, question: questions.find(Boolean) };
  }
  if (BARE_QUESTION.test(text))
    return { kind: "number", ref: `count:${text.toLowerCase()}`, question: text.toLowerCase() };
  found = CARD.exec(text);
  if (found) return { kind: "card", ref: found[1].toUpperCase() + found[2].padStart(2, "0") };
  found = HOSPITAL.exec(text);
  if (found) {
    const [code, question, beside = ""] = [found[1].toUpperCase(), found[2].toLowerCase(), found[3]?.toLowerCase()];
    return { kind: beside ? "beside" : "hospital", ref: `${code}:${question}${beside}`, code, question };
  }
  return null;
}

// What one pair of brackets holds: references, something that only looks like one, or words.
function readBrackets(inner) {
  if (PLACEHOLDER.test(inner.trim())) return { odd: inner.trim() };
  const words = inner
    .replace(/\s*:\s*/g, ":")
    .split(/[\s,;|/]+/)
    .filter((word) => word && !NOISE.test(word));
  const read = words.map((word) => readReference(word.replace(/[.:]+$/, "")));
  if (read.length && read.every(Boolean)) return { refs: read };
  const leading = readReference(/^[EH]\d{1,3}(?=[\s:.,-])/i.exec(inner.trim())?.[0]); // "[E07: a title]"
  if (leading) return { refs: [leading] };
  const looksLikeOne = words.length <= 4 && /\d|:|-/.test(inner);
  return looksLikeOne ? { odd: inner.trim() } : { text: inner };
}

const BRACKETS = /[[【]{1,2}([^[\]【】\n]{1,160})[\]】]{1,2}|\(\s*([EH]\d{2,3}(?:\s*[,;]\s*[EH]\d{2,3})*)\s*\)/gu;

/**
 * Splits a text at its references. Other words lose their brackets.
 * Returns [{ text, at } | { refs: [reference], at } | { odd: "what stood in the brackets", at }]. at is the place in the text.
 */
export function splitReferences(text) {
  const out = [];
  let from = 0;
  for (const match of text.matchAll(BRACKETS)) {
    const found = readBrackets(match[1] ?? match[2]);
    if (match.index > from) out.push({ text: text.slice(from, match.index), at: from });
    out.push({ ...found, at: match.index });
    from = match.index + match[0].length;
  }
  if (from < text.length) out.push({ text: text.slice(from), at: from });
  return out;
}

/** The space that asRead() puts where something stood between two characters. No model writes this one. */
export const GAP = "\u200a";
const NEEDS_A_GAP = [
  [/[\p{L}\p{N}\])]$/u, /^[\p{L}\p{N}[(]/u],
  [/\p{N}\s*$/u, /^\s*\p{N}/u],
  [/\s$/u, /^[.,;…)]/u], // "It may help [E99]." is left without its last space below
];

const NO_GAP = new RegExp(`(?:\\s*${GAP})+(?=[.,;:!?…)]|$)`, "gu");

/**
 * A text as the visitor reads it: without the references that the page doesn't have, and without the brackets around
 * words. Whoever reads it for the visitor has to read it like this: "5[x]% of people" is five per cent.
 *
 * :param isKnown: whether the page has something for a reference, as readReference() returns it
 * :return: { text, left }. left has what was left out
 */
export function asRead(text, isKnown) {
  const left = [];
  const read = text.replace(BRACKETS, (match, inner, card, at) => {
    const { refs = [], odd, text: words = "" } = readBrackets(inner ?? card),
      known = refs.filter(isKnown);
    if (refs.length && known.length === refs.length) return match;
    left.push(...(odd === undefined ? [] : [odd]), ...refs.filter((one) => !isKnown(one)).map(({ ref }) => ref));
    if (words.trim()) return words;
    const gap = NEEDS_A_GAP.some(
      ([ends, starts]) => ends.test(text.slice(0, at)) && starts.test(text.slice(at + match.length)),
    )
      ? GAP
      : "";
    return gap + known.map(({ ref }) => `[${ref}]`).join("");
  });
  if (read === text) return { text: read.replace(NO_GAP, ""), left };
  const rest = asRead(read, isKnown); // "[[x]E99]"
  return { text: rest.text, left: [...left, ...rest.left] };
}

/** The references in a text, each once, in order. Cards without brackets count too. */
export function referencesIn(text) {
  const refs = new Map();
  for (const piece of splitReferences(String(text ?? ""))) {
    const found =
      piece.refs ||
      [...(piece.text || "").matchAll(/(?<![\p{L}\p{N}:-])[EH]\d{2}(?![\p{L}\p{N}:-])/gu)].map((match) =>
        readReference(match[0]),
      );
    for (const reference of found) refs.set(reference.ref, reference);
  }
  return [...refs.values()];
}
