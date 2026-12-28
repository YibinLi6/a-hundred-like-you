// The numbers of those who help: 999 and 111, those of other countries, and Samaritans.

const NUMBERS = /(?<!\d)(?:999|111|112|911|116 ?123)(?!\d)/;

const CLAUSE = /[^,;:()、，；：.!?…。！？\n–—]+/gu;

/** True when a text tells somebody to call for help, in any language. */
export const callsForHelp = (text) => NUMBERS.test(text);

/** The clauses of a text that do: [{ start, end }]. */
export const callsIn = (text) =>
  [...text.matchAll(CLAUSE)]
    .filter(([clause]) => callsForHelp(clause))
    .map(({ 0: clause, index }) => ({ start: index, end: index + clause.length }));
