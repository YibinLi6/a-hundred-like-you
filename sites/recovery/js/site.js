// Opens the recovery desk for its own page: the cards, the ones on show, and the agent.

import { CardDesk } from "../agents/card-desk.js";
import { about, search } from "./search.js";

/** The options are those of CardDesk.open(): hasFreeAi, language and wordsIn. */
export const openDesk = (options) =>
  CardDesk.open({ base: new URL("../", import.meta.url).href, search, about, ...options });
