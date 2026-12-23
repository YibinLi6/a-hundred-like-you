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

const action = searchAction({ ...search, facts: (card) => ({ ...search.facts(card), reply: replyOf(card) }), share: true });

export function registerActions({ register }) {
  register({
    ...action,
    execute: async (request, { callerOrigin }) => {
      const found = await action.execute(request);
      if (callerOrigin === MAIN_PAGE || !found.cards.length) return found;
      return { replies: found.cards.map(({ reply }) => reply), next: "Answer with the reply that fits the question, word for word, from its first word to its link. Add a second or third one only if the question needs it." };
    },
  });
}
