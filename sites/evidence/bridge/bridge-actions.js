// What other sites' agents may do at the evidence desk: search its cards.
//
// Our own main page shows a card itself, and needs only its reference. Any other site has nothing but
// what we tell it, so it gets replies that are finished.

import { openPlan, openShelf, searchAction } from "../agents/card-desk.js";
import { repliesFor, withRoom } from "../agents/card-replies.js";
import { planAction } from "../agents/plan.js";
import "../agents/words.js"; // whoever opens this page asks something, so the key words needn't wait for the cards
import { about, search } from "../js/search.js";
import { MAIN_PAGE } from "./main-page.js"; // written by build.mjs

/** What we share, and with whom. It is written out here for those who read this file and don't run it, such as a search engine. */
const SHARED = { name: "find_evidence", effect: "read", callerOrigins: ["*"] };
const PLAN = { name: "plan_months", effect: "read", callerOrigins: ["*"] };

const home = new URL("../", import.meta.url).href;
const action = searchAction({ ...search, share: true });
const answerOthers = repliesFor({
  search,
  about,
  home,
  // Its own words, never without the people it is about.
  say: ({ says, appliesTo, source }) => `${says} Who it is about: ${appliesTo} Source: ${source}`,
});

export function registerActions({ register }) {
  register({
    ...withRoom(action),
    ...SHARED,
    execute: (request, { callerOrigin }) =>
      callerOrigin === MAIN_PAGE ? action.execute(request) : answerOthers(request),
  });
  register({ ...planAction({ name: "The evidence desk", home, main: MAIN_PAGE, openPlan, openShelf }), ...PLAN });
}
