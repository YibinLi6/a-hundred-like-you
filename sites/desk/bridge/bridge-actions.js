// What other sites' agents may do at a hospital's desk: ask how a goal went there. All desks
// of a region share this file. Which desk it is stands in the address: /rrf/bridge/...

import { Words } from "../agents/words.js";
import { openOutcome, outcomeAction } from "../js/outcome.js";
import { MAIN_PAGE } from "./main-page.js"; // written by build.mjs

/** What we share, and with whom. It is written out here for those who read this file and don't run it, such as a search engine. */
const SHARED = { name: "how_did_it_go", effect: "read", callerOrigins: ["*"] };

export function registerActions({ register }) {
  const base = new URL("../", location.href).href;
  const outcome = async () => {
    const desk = await openOutcome(base);
    return { ...desk, words: new Words(desk.catalogue) };
  };
  register({ ...outcomeAction({ outcome, share: true, mainPage: MAIN_PAGE }), ...SHARED });
}
