// The words of both desks with cards. A number stays on one line with what it counts, and the numbers
// to call stand out, in every language that the pages are there in.

import { ENGLISH, moment, Sentence } from "../../../../../shared/ui/translate.js";
import { html } from "../../../../desk/js/page/build/html.mjs";

/** "March 2025", "1 July 2026" */
const DATE =
  /(?:\b\d{1,2} )?\b(?:January|February|March|April|May|June|July|August|September|October|November|December) (?=\d{4}\b)/g;
/** "6 to 12", "81 of 100", "3 out of 10", "24 and 36". Between two dates a line may end: a small phone has no room for both. */
const PAIR = /(?<!\u00a0\d{3})\d (?:to|of|out of|in|or|and) (?=\d)/g;
/** "12 weeks", "100 people" */
const COUNTED =
  /\d (?=(?:people|drivers|hospitals|trials|studies|metres|millimetres|(?:year|month|week|day|hour|minute)s?)\b)/g;
/** What has spaces between a number and its words. Chinese has none. */
const FIGURES = {
  en: [DATE, PAIR, COUNTED],
  es: [
    /\d de (?=\p{L})/gu, // "24 de diciembre", "3 de cada 10"
    /\d (?:a|o|y|en|cada|de cada) (?=\d)/g,
    /\d (?=(?:personas|conductores|hospitales|ensayos|estudios|metros|milímetros|años?|mes(?:es)?|semanas?|días?|horas?|minutos?)(?!\p{L}))/gu,
  ],
  zh: [],
};
/** 999 or 111, with "call" before it, but not as a part of a larger number, and not the website of 111. */
const CALL = /(?<![\d,.])((?:call |llame al |拨打)?(?:999|111))(?![,.]?\d| online| por internet|网)/i;

const boundIn = (text, { code }) =>
  FIGURES[code].reduce((words, figure) => words.replace(figure, (found) => found.replaceAll(" ", "\u00a0")), text);
/** The same words, with no line break inside a figure. */
export const bound = (words) =>
  words instanceof Sentence ? words.changed((text, i, language) => boundIn(text, language)) : boundIn(words, ENGLISH);

/** A date as people say it: "23 December 2026" */
export const dayOf = (date) =>
  bound(moment(new Date(date), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }));

/** The same words, and a phone can dial the numbers to call. */
export function withCalls(words) {
  return String(bound(words))
    .split(CALL)
    .map((piece, i) => (i % 2 === 1 ? html`<a href="tel:${piece.slice(-3)}">${piece}</a>` : piece));
}
