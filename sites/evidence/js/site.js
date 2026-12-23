// Opens the evidence desk for its own page: the cards, the ones on show, and the agent.

import { CardDesk } from "../agents/card-desk.js";
import { about, search } from "./search.js";

export const openDesk = () => CardDesk.open({ base: new URL("../", import.meta.url).href, search, about });
