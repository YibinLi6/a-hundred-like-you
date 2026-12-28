// What other sites' agents may do at a hospital's desk: ask how a goal went there. All desks
// of a region share this file. Which desk it is stands in the address: /rrf/bridge/...

import { openOutcome, outcomeAction } from "../js/outcome.js";
import { SITES } from "./sites.js"; // written by build.mjs

/** What we share, and with whom. It is written out here for those who read this file and don't run it, such as a search engine. */
const SHARED = { name: "how_did_it_go", effect: "read", callerOrigins: ["*"] };

export function registerActions({ register }) {
  const base = new URL("../", location.href).href;
  let desk = null;
  const outcome = () =>
    (desk ??= openOutcome(base).catch((error) => {
      desk = null;
      throw error;
    }));
  register({ ...outcomeAction({ outcome, share: true, sites: SITES }), ...SHARED });
}
