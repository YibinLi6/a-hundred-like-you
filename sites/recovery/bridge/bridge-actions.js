// What other sites' agents may do at the recovery desk: search its cards.
//
// Our own main page shows a card itself, and needs only its reference. Any other site has nothing but
// what we tell it, and may build on it, such as what can be sown by the time that somebody may kneel
// again. So it gets replies that are finished.

import { openPlan, openShelf, searchAction } from "../agents/card-desk.js";
import { answersFrom } from "../agents/cards.js";
import { repliesFor, withRoom } from "../agents/card-replies.js";
import { planAction } from "../agents/plan.js";
import "../agents/words.js"; // whoever opens this page asks something, so the key words needn't wait for the cards
import { about, search } from "../js/search.js";
import { MAIN_PAGE } from "./main-page.js"; // written by build.mjs

/** What we share, and with whom. It is written out here for those who read this file and don't run it, such as a search engine. */
const SHARED = { name: "first_weeks", effect: "read", callerOrigins: ["*"] };
const PLAN = { name: "plan_months", effect: "read", callerOrigins: ["*"] };

const home = new URL("../", import.meta.url).href;
const action = searchAction({ ...search, share: true });
const answerOthers = repliesFor({
  search,
  about,
  home,
  say({ says, source, also = [] }) {
    const others = also.length ? `, and ${also.length === 1 ? "one other" : `${also.length} others`}` : "";
    return `${says} Source: ${source}${others}`;
  },
  // A card on washing also tells how to dress. Whoever asks about a bath gets the sentences on that.
  nearest: (card, { words, request }) => ({
    ...card,
    says: answersFrom([card], words, request, { isAlone: true })[0].text,
  }),
});

export function registerActions({ register }) {
  register({
    ...withRoom(action),
    ...SHARED,
    execute: (request, { callerOrigin }) =>
      callerOrigin === MAIN_PAGE ? action.execute(request) : answerOthers(request),
  });
  register({ ...planAction({ name: "The recovery desk", home, main: MAIN_PAGE, openPlan, openShelf }), ...PLAN });
}
