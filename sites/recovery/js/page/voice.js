// The recovery desk's agent on its own page. After an answer the card it is about comes into view.

import { el } from "../../ui/dom.js";
import { HAS_FREE_AI } from "../../bridge/main-page.js"; // written by build.mjs
import { openDesk } from "../site.js";
import { unfold } from "./fold.js";
import { speak } from "./speak.js";

const WORDS = {
  box: "Ask about the first weeks, in any language",
  boxNarrow: "Ask about these weeks",
  who: { guide: "The recovery desk" },
  doing: {
    guide: "The recovery desk is reading what you wrote",
    recovery_desk: "The recovery desk is reading what you wrote",
    first_weeks: "The recovery desk is looking through its cards",
  },
};

export async function openVoice() {
  const agents = await openDesk({ hasFreeAi: HAS_FREE_AI });
  let found = [];
  agents.on("shown", ({ cards }) => { found = cards; });
  speak({
    agents,
    words: WORDS,
    card(ref) {
      const card = agents.cards.find((card) => card.ref === ref);
      return card ? { title: card.title, href: `#${ref}` } : null;
    },
    onTurn(turn) {
      const [first, ...others] = found;
      found = [];
      if (turn.stopped || !first) return [];
      const writing = document.activeElement;
      location.hash = first.ref; // marks it
      writing.focus({ preventScroll: true }); // Chrome takes the focus away with every new address
      unfold(first.ref); // also when it was marked before, and folded since
      document.getElementById(first.ref).scrollIntoView();
      // An answer in words has links to the other cards already.
      return turn.byWords ? others.map(({ ref, title }) => el("a", { class: "btn small", href: `#${ref}` }, title)) : [];
    },
  });
}
