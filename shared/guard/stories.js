// Finds what a model tells of somebody: "One patient said she could dance again", "As a surgeon I
// can tell you". This page has counts and cards and no patients' stories, and the guide is nobody,
// so every such sentence is made up. "Studies prove it" and "doctors agree" are made up as well,
// unless a card stands next to them, and so is whatever is said about a danger, unless the sentence
// is about asking or knowing: "Your surgeon can tell you the risks". A question claims nothing.

import { readAs } from "../agents/phrases.js";
import { rulesFor } from "./in-words.js";

const SENTENCE = /[^.!?…。！？\n]+[.!?…。！？]*/gu;
const CLAUSE = /[^,;:，；：–—]+/gu;

// The clause that holds a place, without the blanks around it.
function clauseAround(sentence, place) {
  const [clause] = [...sentence.trimEnd().matchAll(CLAUSE)].filter(({ 0: words, index }) => index <= place && place < index + words.length);
  return { start: clause.index + clause[0].search(/\S/), end: clause.index + clause[0].trimEnd().length };
}

/**
 * Finds them whoever wrote them. Returns [{ start, end, kind: "story", "source" or "risk", key }].
 * What is about a danger has isTopic: next to a figure of the page it is what was counted.
 */
export function findStories(text) {
  if (!/\p{L}/u.test(text)) return [];
  const languages = rulesFor(text);
  return [...text.matchAll(SENTENCE)].filter(([sentence]) => !/[?？]/.test(sentence)).flatMap(({ 0: sentence, index }) => {
    const { text: read, at } = readAs(sentence);
    const isTalk = languages.some(({ talk }) => read.search(talk) >= 0);
    return languages.flatMap(({ without, story, source, danger }) => {
      const loud = without(read);
      const found = Object.entries({ story, source }).flatMap(([kind, find]) => {
        const match = [...loud.matchAll(find)][0];
        return match ? [{ start: index + at[match.index], end: index + sentence.trimEnd().length, kind, key: `${kind}:${match.groups.made}` }] : [];
      });
      if (!isTalk) for (const { index: from, groups: { made } } of loud.matchAll(danger)) {
        const { start, end } = clauseAround(sentence, at[from]);
        found.push({ start: index + start, end: index + end, kind: "risk", key: `risk:${made}`, isTopic: true });
      }
      return found;
    });
  });
}
