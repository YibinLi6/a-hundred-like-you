// What other sites' agents may do at a hospital's desk: ask how a goal went there. All desks
// of a region share this file. Which desk it is stands in the address: /rrf/bridge/...

import { openOutcome, outcomeAction } from "../js/outcome.js";
import { MAIN_PAGE } from "./main-page.js"; // written by build.mjs

export function registerActions({ register }) {
  const base = new URL("../", location.href).href;
  register(outcomeAction({ outcome: () => openOutcome(base), share: true, mainPage: MAIN_PAGE }));
}
