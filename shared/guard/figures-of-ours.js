// A figure of the page stands in a model's sentence as a reference. The words around it can make another figure of it:
// "9[count:knee-kneel]", "[count:knee-kneel] in 10", "[count:knee-kneel] weeks". Here is what the guard strikes of them.

import { DIGITS, inDigits, START, valueOf } from "./numbers.js";
import { findTimes } from "./numerals.js";
import { GAP, splitReferences } from "./references.js";
import { isAge } from "./their-number.js";

const PART_OF = new RegExp(
  `${START}${DIGITS}\\s*(?:in|out\\s+of|of|/|de\\s+cada|sur|von|su|em\\s+cada|na|din)\\s*$`,
  "u",
);
// "9[count:knee-kneel]" would show another figure, and "9 [count:knee-kneel]" says nothing that anybody has counted. But
// "1. [count:knee-kneel] of 100" is the first line of a list, and all our figures are out of a hundred.
const NEXT_TO_OURS = {
  before: /\p{N}[\p{N}.,]*[-–—]?$|(?<![\p{N}.,])(?!100\s)\p{N}{1,3}(?=\s+$)/u,
  after: /^[-–—]?[.,]?\p{N}+|(?<=^\s+)(?!100(?!\p{N}))\p{N}{1,3}(?![\p{N}.,]*\p{N})/u,
};
const IN_PIECES = new RegExp(`(\\p{N}[\\p{N}.,]*\\s*)${GAP}\\s*(?=(\\p{N}[\\p{N}.,]*))`, "gu"); // "8[x]5"
const isPartOf = (text) => {
  const { text: read, place } = inDigits(text);
  const match = PART_OF.exec(read);
  return match && { start: place(match.index, match.index + 1).start, end: text.length, kind: "share" };
};
const WRONG_WHOLE =
  /^\s*(?:(?:in|out\s+of|of|de\s+cada|sur|von|su|em\s+cada|na)\s+|\/\s*)(?:every\s+)?(?!100(?!\d)|a\s+hundred|one\s+hundred|cien|cent|hundert|cento|cem|sto)(?:\d+|ten|twenty|five|diez|dix|zehn|dieci|dez|dziesięć)(?![\p{L}\p{N}])/iu;

const IS_A_SHARE_OF = /^\s*(?:in|out\s+of|of|de\s+cada|sur|von|su|em\s+cada|na|din|\/)\s*$/iu; // between two figures of ours

// Figures of the page, each by itself as { one }, and the words between two of them: { words, at, cards, ours, next }. A
// card in the middle of a sentence parts nothing: "A swollen calf [E07] is normal." Blanks stand for it, and cards has its place.
export function stretchesOf(text, isFigure) {
  const all = [];
  for (const { refs, text: words = "", at } of splitReferences(text)) {
    if (refs?.some(isFigure)) all.push(...refs.map((one) => ({ one })));
    else {
      if (!all.length || all.at(-1).one) all.push({ words: "", at, cards: [] });
      const last = all.at(-1),
        start = at - last.at;
      for (const card of last.cards) card.end = Math.min(card.end, start);
      last.words = last.words.padEnd(start) + words;
      if (refs) last.cards.push({ start, end: Infinity, refs });
    }
  }
  // The figure that comes next on this side of some words, whatever card stands between them.
  const nextOn = (i, step) => {
    let at = i + step;
    while (all[at] && (all[at].one ? !isFigure(all[at].one) : !all[at].words.trim())) at += step;
    return all[at]?.one ?? null;
  };
  return all.map((some, i) => (some.one ? some : { ...some, ours: nextOn(i, -1), next: nextOn(i, 1) }));
}

// What would turn a figure of the page into another one, or into nonsense, right before it (next) or after it (ours).
export function besideOurs({ words, ours, next }, own) {
  const found = [],
    strike = (match, kind = "number") =>
      match && found.push({ start: match.index, end: match.index + match[0].length, kind });
  const isTheirAge = (match) => {
    const item = { start: match.index, end: match.index + match[0].length, value: valueOf(match[0]) };
    return isAge(words, item) && own.number(item, words);
  };
  for (const [side, one] of Object.entries({ before: next, after: ours })) {
    const match = one && NEXT_TO_OURS[side].exec(words);
    if (match && !isTheirAge(match)) strike(match);
  }
  for (const match of words.matchAll(IN_PIECES)) {
    strike({ 0: match[1].trimEnd(), index: match.index });
    strike({ 0: match[2], index: match.index + match[0].length });
  }
  // The page's numbers are out of a hundred. "[count:...] in 10" would turn one into nonsense, and so would "[count:...] weeks".
  if (ours && !ours.ref.startsWith("people:")) {
    strike(WRONG_WHOLE.exec(words) ?? (next && IS_A_SHARE_OF.exec(words)), "share");
    const [time] = findTimes(`2${words}`);
    if (time?.start === 0) strike({ 0: words.slice(0, time.end - 1), index: 0 }, "time");
  }
  // Nor is it the group of a number the model made up: "5 in [count:...]".
  const partOf = next?.kind === "number" && isPartOf(words);
  if (partOf) found.push(partOf);
  return found;
}
