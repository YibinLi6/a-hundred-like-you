// Opens the recovery desk for its own page: the cards, the ones on show, and the agent.

import { CardDesk } from "../agents/card-desk.js";
import { about, search } from "./search.js";

/** hasFreeAi: whether our free AI is on here. */
export const openDesk = ({ hasFreeAi } = {}) => CardDesk.open({ base: new URL("../", import.meta.url).href, search, about, hasFreeAi });
