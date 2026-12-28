// What the button in the header says about the AI. The evidence desk and the recovery desk write it into
// their pages when they are built, so nothing in here needs a page.

import { beside, t } from "./translate.js";

export const AI_BUTTON = {
  off: t`Set up the AI\u00A0guide`,
  on: t`AI\u00A0guide: on`,
  out: t`AI\u00A0guide: off`, // there is one, and it gives no answer
};

/** The button is as wide as the longer of these two (ui.css), so nothing beside it moves when an AI fails or comes back. */
export const ROOM = beside(AI_BUTTON.on, "\n", AI_BUTTON.out);
