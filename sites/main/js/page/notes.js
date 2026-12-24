// The catalogue has one note with some questions. It is about people who never try, or about age, or
// about how the figure came about. Each of these has its own place on the page.

import { inEnglish, t } from "../../ui/translate.js";

export const NEVER_TRIED = t`Some people never try.`;

/** Whether the note says that some of those who could not only never dared to. */
export const aboutTrying = ({ note = "" }) => note.startsWith(inEnglish(NEVER_TRIED));

/** Whether the note says what age changes for this goal. The page has the figures for that (ages.js). */
export const aboutAge = ({ note = "" }) => /\b(?:under|over|aged) \d+/.test(note);
