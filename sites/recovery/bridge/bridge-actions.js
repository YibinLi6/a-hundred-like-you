// What other sites' agents may do at the recovery desk: search its cards.
//
// Our own main page shows a card itself, and needs only its reference. Any other site has nothing but
// what we tell it, and may build on it, such as what can be sown by the time that somebody may kneel
// again. So it gets replies that are finished. A model there, which may be a small one, only has to
// choose and to copy.

import { searchAction } from "../agents/card-desk.js";
import { answersFrom } from "../agents/cards.js";
import { search } from "../js/search.js";
import { MAIN_PAGE } from "./main-page.js"; // written by build.mjs

/** The card's own words, whose advice it is, and a link that can be clicked in a chat. */
function replyOf({ ref, says, source, also = [] }) {
  const others = also.length ? `, and ${also.length === 1 ? "one other" : `${also.length} others`}` : "";
  return `${says} Source: ${source}${others}, on [A Hundred Like You](${new URL(`../#${ref}`, import.meta.url).href}).`;
}

/** What we share, and with whom. It is written out here for those who read this file and don't run it, such as a search engine. */
const SHARED = { name: "first_weeks", effect: "read", callerOrigins: ["*"] };

const action = searchAction({ ...search, share: true });

export function registerActions({ register }) {
  register({ ...action, ...SHARED, execute: (request, { callerOrigin }) => (callerOrigin === MAIN_PAGE ? action.execute(request) : repliesTo(request)) });
}

async function repliesTo(request) {
  let cards = [], fits = true;
  // A card on washing also tells how to dress. Whoever asks about a bath gets the sentences on that.
  const nearest = (card, { words, request }) => ({ ...card, says: answersFrom([card], words, request, { isAlone: true })[0].text });
  const found = (some, fit, asked) => { [cards, fits] = [fit ? some.map((card) => nearest(card, asked)) : some, fit]; };
  const result = await searchAction({ ...search, found, share: true }).execute(request);
  if (!cards.length) return result; // It says that there is no card on this.
  const replies = cards.map(replyOf);
  return {
    // Where no card is about it, the search may name the closest ones. That has to be said with them.
    replies: fits ? replies : [`There is no card on this. What comes closest: ${replies[0]}`],
    next: "Answer with the reply that fits the question, word for word, from its first word to its link. Add a second or third one only if the question needs it.",
  };
}
