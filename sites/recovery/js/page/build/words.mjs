// The words of both desks with cards. A number stays on one line with what it counts, and the numbers
// to call stand out.

import { html } from "../../../../desk/js/page/build/html.mjs";

/** "March 2025", "1 July 2026" */
const DATE = /(?:\b\d{1,2} )?\b(?:January|February|March|April|May|June|July|August|September|October|November|December) (?=\d{4}\b)/g;
/** "6 to 12", "81 of 100", "3 out of 10", "24 and 36". Between two dates a line may end: a small phone has no room for both. */
const PAIR = /(?<!\u00a0\d{3})\d (?:to|of|out of|in|or|and) (?=\d)/g;
/** "12 weeks", "100 people" */
const COUNTED = /\d (?=(?:people|drivers|hospitals|trials|studies|metres|millimetres|(?:year|month|week|day|hour|minute)s?)\b)/g;
/** 999 or 111, with "call" before it, but not as a part of a larger number. */
const CALL = /(?<![\d,.])((?:call )?(?:999|111))(?![,.]?\d| online)/i;

/** The same words, with no line break inside a figure. */
export const bound = (text) => [DATE, PAIR, COUNTED].reduce((words, figure) => words.replace(figure, (found) => found.replaceAll(" ", "\u00a0")), text);

/** A date as people say it: "23 December 2026" */
export const dayOf = (date) => bound(new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }));

/** The same words, and a phone can dial the numbers to call. */
export function withCalls(text) {
  return bound(text).split(CALL).map((piece, i) => (i % 2 === 1 ? html`<a href="tel:${piece.slice(-3)}">${piece}</a>` : piece));
}
