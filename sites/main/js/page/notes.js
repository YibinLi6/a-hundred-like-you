// The catalogue has one note with some questions. It is about people who never try, or about age, or
// about how the figure came about. Each of these has its own place on the page. A question about the visitor can have one, too.

import { t } from "../../ui/translate.js";
import { HER } from "./whose.js";

/** What such a note begins with, and how the page says it right below the number. */
const THEIR_WORDS = "Some people never try.";
export const NEVER_TRIED = t`Some never try it.`;

const OWN_VIEW = t`Your own view counts. The others were asked the same.`,
  THEIR_VIEW = t`Their own view counts. The others were asked the same.`,
  HER_VIEW = t`Her own view counts. The others were asked the same.`;
/** What stands below a question about the visitor, or about somebody else. `note` is the one that the catalogue has. */
export const noteBelow = (trait, note, whose) =>
  trait === "disability" ? (whose === HER ? HER_VIEW : whose ? THEIR_VIEW : OWN_VIEW) : note && t(note);

/** Whether the note says that some of those who could not only never dared to. */
export const aboutTrying = ({ note = "" }) => note.startsWith(THEIR_WORDS);

/** Whether the note says that the figure is about one point too low. */
export const aboutOnePoint = ({ note = "" }) => note.startsWith("The true figure is probably about one point higher.");

/** Whether the note says what age changes for this goal. The page has the figures for that (ages.js). */
export const aboutAge = ({ note = "" }) => /\b(?:under|over|aged) \d+/.test(note);
