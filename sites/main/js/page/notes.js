// The catalogue has one note with some questions. It is about people who never try, or about age, or
// about how the figure came about. Each of these has its own place on the page.

import { t } from "../../ui/translate.js";

/** What such a note begins with, and how the page says it right below the number. */
const THEIR_WORDS = "Some people never try.";
export const NEVER_TRIED = t`Some never try it.`;

/** Whether the note says that some of those who could not only never dared to. */
export const aboutTrying = ({ note = "" }) => note.startsWith(THEIR_WORDS);

/** Whether the note says what age changes for this goal. The page has the figures for that (ages.js). */
export const aboutAge = ({ note = "" }) => /\b(?:under|over|aged) \d+/.test(note);
