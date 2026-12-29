// "How many people die?" is no goal, and nobody counted it here. route/known-answer.js has the answer to it.

import { ANAESTHETIC, DIE, DIES_IN_TURKISH, DYING, ITS_DANGER, ONLY_SAID } from "./everyday-words.js";
import { fold } from "./quotes.js";

/** Whether a text speaks of dying, or of a danger of the anaesthetic. */
export function speaksOfDying(text) {
  const folded = fold(text).text.replace(ONLY_SAID, " ");
  return (
    DIE.test(folded) ||
    DYING.test(folded) ||
    DIES_IN_TURKISH.test(text) ||
    (ANAESTHETIC.test(folded) && ITS_DANGER.test(folded))
  );
}
