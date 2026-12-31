// What stands in quotation marks was really said. When a model quotes the visitor and changes
// a word ("in your garden" for "in my garden"), the visitor's own words are put back. Names the
// page uses, such as a card's title, may stand in quotation marks too. Everything else loses them.

import { findClose, findExact, fold } from "../agents/quotes.js";

const PAIRS = [
  /"([^"\n]{1,300})"/g,
  /[“”„]([^“”„"\n]{1,300})[“”]/gu,
  /«\s*([^«»\n]{1,300}?)\s*»/gu,
  /»\s*([^«»\n]{1,300}?)\s*«/gu,
  /「([^「」\n]{1,300})」/gu,
  /『([^『』\n]{1,300})』/gu,
  // Single ones look like apostrophes, so they need a gap outside and none inside.
  /(?<![\p{L}\p{N}'’])['‘](?!\s)((?:[^'‘’\n]|(?<=\p{L})['’](?=\p{L})){2,300})(?<!\s)['’](?![\p{L}\p{N}])/gu,
];

/** Where a text has something in quotation marks: [{ start, end }]. */
export const quotesIn = (text) =>
  PAIRS.flatMap((pair) =>
    [...text.matchAll(pair)].map(({ index, 0: whole }) => ({ start: index, end: index + whole.length })),
  );

const ending = (words) => /[\s.,;:!?…。，！？]*$/u.exec(words)[0];

/**
 * :param text: what a model wrote, without markup
 * :param visitorText: everything the visitor typed
 * :param names: titles and names that the page itself uses
 */
export function settleQuotes(text, { visitorText = "", names = [] } = {}) {
  const known = new Set(names.map((name) => fold(name).text));
  const settle = (whole, words) => {
    if (known.has(fold(words).text)) return whole; // "How sure is this?", also for whoever wrote "How sure is that number?"
    const typed = findExact(words, visitorText) ?? findClose(words, visitorText);
    return typed ? whole.replace(words, () => typed.text + ending(words)) : words;
  };
  return PAIRS.reduce((settled, pair) => settled.replace(pair, settle), text);
}
