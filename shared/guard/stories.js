// Finds what a model tells of somebody: "One patient said she could dance again", "As a surgeon I
// can tell you". This page has counts and cards and no patients' stories, and the guide is nobody,
// so every such sentence is made up. "Studies prove it" and "doctors agree" are made up as well,
// unless a card stands next to them, and so is whatever is said about a danger, unless the sentence
// is about asking or knowing: "Your surgeon can tell you the risks". A question claims nothing.
//
// Nor does a hospital, the NHS or a doctor stand behind this page: "This comes straight from the
// hospital's own records", "Your surgeon says so". What a visitor heard from theirs may be said again.

import { callsForHelp } from "../agents/help.js";
import { matchesOf, readAs } from "../agents/phrases.js";
import { hide, isWarning, rulesFor } from "./in-words.js";

const SENTENCE = /[^.!?…。！？\n]+[.!?…。！？]*/gu;
const CLAUSE = /[^,;:，；：–—]+/gu;

// The clause that holds a place, without the blanks around it.
function clauseAround(sentence, place) {
  const [clause] = [...sentence.trimEnd().matchAll(CLAUSE)].filter(
    ({ 0: words, index }) => index <= place && place < index + words.length,
  );
  return { start: clause.index + clause[0].search(/\S/), end: clause.index + clause[0].trimEnd().length };
}

/**
 * Finds them whoever wrote them. Returns [{ start, end, kind: "story", "source", "word" or "risk", key }].
 * What is about a danger has isTopic: next to a figure of the page it is what was counted. What
 * somebody is said to say has isHeard, and its key is only who: "word:surg".
 */
export function findStories(text) {
  if (!/\p{L}/u.test(text)) return [];
  const languages = rulesFor(text);
  return [...text.matchAll(SENTENCE)]
    .filter(([sentence]) => !/[?？]/.test(sentence))
    .flatMap(({ 0: sentence, index }, i, all) => {
      const { text: read, at } = readAs(sentence.replaceAll("、", "和")); // the comma of a Chinese list is an "and"
      const isTalk = languages.some(({ talk }) => read.search(talk) >= 0);
      const isNever = languages.some(({ never }) => read.search(never) >= 0);
      // "Don't take any more tablets. Call 999."
      const isByHelp = () => [all[i - 1], all[i], all[i + 1]].some((one) => one && callsForHelp(one[0]));
      return languages.flatMap(
        ({ without, story, source, danger, needsCare, care, careful, personal, vouched, heard, denied, judged }) => {
          const loud = without(read);
          const end = index + sentence.trimEnd().length;
          const found = Object.entries({ story, source }).flatMap(([kind, find]) => {
            const [match] = matchesOf(loud, find);
            return match ? [{ start: index + at[match.index], end, kind, key: `${kind}:${match.groups.made}` }] : [];
          });
          const said = read.replace(denied, hide);
          for (const find of [vouched, heard])
            for (const {
              index: from,
              groups: { made },
            } of matchesOf(said, find).slice(0, 1)) {
              const isHeard = find === heard;
              const who = made.match(judged.place)?.[0].slice(0, 4); // "cerrahım" and "cerrahınız" are one surgeon
              found.push({
                start: index + clauseAround(sentence, at[from]).start,
                end,
                kind: "word",
                key: `word:${isHeard ? who : made}`,
                isHeard,
              });
            }
          if (!isTalk)
            for (const {
              index: from,
              groups: { made },
            } of matchesOf(loud, danger)) {
              const clause = clauseAround(sentence, at[from]);
              if (isWarning(sentence, readAs(sentence.slice(clause.start, at[from + made.length - 1] + 1)).text))
                continue;
              found.push({
                start: index + clause.start,
                end: index + clause.end,
                kind: "risk",
                key: `risk:${made}`,
                isTopic: true,
              });
            }
          // Half an order would be another order, so the whole sentence goes.
          const advice =
            isTalk || read.search(needsCare) < 0 ? null : matchesOf(read.replace(careful, "~"), care)[0]?.groups.made;
          const asksFor = isNever ? null : matchesOf(read, personal)[0]?.groups.made;
          const start = index + sentence.search(/\S/);
          if (advice && !isByHelp()) found.push({ start, end, kind: "care", key: `care:${advice}` });
          if (asksFor) found.push({ start, end, kind: "personal", key: `personal:${asksFor}` });
          return found;
        },
      );
    });
}
