// What other sites' agents may do at the evidence desk: search its cards.
//
// Our own main page shows a card itself, and needs only its reference. Any other site has nothing but
// what we tell it. So it gets replies that are finished. A model there, which may be a small one, only
// has to choose and to copy.

import { searchAction } from "../agents/card-desk.js";
import { search } from "../js/search.js";
import { MAIN_PAGE } from "./main-page.js"; // written by build.mjs

/** The card's own words, never without the people it is about, and a link that can be clicked in a chat. */
const replyOf = ({ ref, says, appliesTo, source }) => `${says} Who it is about: ${appliesTo} Source: ${source}, on [A Hundred Like You](${new URL(`../#${ref}`, import.meta.url).href}).`;

/** What we share, and with whom. It is written out here for those who read this file and don't run it, such as a search engine. */
const SHARED = { name: "find_evidence", effect: "read", callerOrigins: ["*"] };

const action = searchAction({ ...search, share: true });

export function registerActions({ register }) {
  register({ ...action, ...SHARED, execute: (request, { callerOrigin }) => (callerOrigin === MAIN_PAGE ? action.execute(request) : repliesTo(request)) });
}

async function repliesTo(request) {
  let cards = [], fits = true;
  const found = (some, fit = true) => { [cards, fits] = [some, fit]; };
  const result = await searchAction({ ...search, found, share: true }).execute(request);
  if (!cards.length) return result; // It says that there is no card on this.
  const replies = cards.map(replyOf);
  return {
    // Where no card is about it, the search may name the closest ones. That has to be said with them.
    replies: fits ? replies : [`There is no card on this. What comes closest: ${replies[0]}`],
    next: "Answer with the reply that fits the question, word for word, from its first word to its link. Add a second or third one only if the question needs it.",
  };
}
