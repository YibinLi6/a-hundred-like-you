// The catalogue has one note with some questions. It is about people who never try, or about age, or
// about how the figure came about. Each of these has its own place on the page.

import { inEnglish, t, together } from "../../ui/translate.js";

export const NEVER_TRIED = t`Some people never try.`;

/** Whether the note says that some of those who could not only never dared to. */
export const aboutTrying = ({ note = "" }) => note.startsWith(inEnglish(NEVER_TRIED));

/** Whether the note says what age changes for this goal. */
export const aboutAge = ({ note = "" }) => /\b(?:under|over|aged) \d+/.test(note);

/** Age changes the other goals by less than four of a hundred, whoever is asked (research/results/age.json). */
const LITTLE = t`We don't ask about age, because it changes little here.`;
/** The example of our first page: women with a disability who could not kneel. The numbers are facts of the catalogue. */
const EXAMPLE = { now: "0", disability: "yes", sex: "woman" };
const EXAMPLE_BY_AGE = t`Under 60 it was 10 of 100, and at 80 or over 15 of 100.`;

/** What age changes for a goal, in one line, or "". `match` says which people are counted, such as { now: "0" }. */
export function sayAge(question, match = {}) {
  if (question.kind !== "goal") return "";
  const isExample = question.id === "knee-kneel" && Object.keys(match).length === Object.keys(EXAMPLE).length && Object.entries(EXAMPLE).every(([trait, value]) => match[trait] === value);
  return aboutAge(question) ? t(question.note) : together(LITTLE, isExample && EXAMPLE_BY_AGE);
}
