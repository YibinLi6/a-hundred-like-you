// The evidence desk's agent on its own page. After an answer the cards it is about are the only ones
// on show, until another goal is chosen.

import { HAS_FREE_AI } from "../../bridge/main-page.js"; // written by build.mjs
import { openDesk } from "../site.js";
import { showFound } from "./goals.js";
import { speak } from "./speak.js";

const WORDS = {
  box: "Ask what might help, in any language",
  boxNarrow: "Ask what might help",
  who: { guide: "The evidence desk" },
  doing: {
    guide: "The evidence desk is reading what you wrote",
    evidence_desk: "The evidence desk is reading what you wrote",
    find_evidence: "The evidence desk is looking through its cards",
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
    onTurn({ stopped }) {
      const refs = found.map(({ ref }) => ref);
      found = [];
      if (stopped || refs.length === 0) return [];
      showFound(refs);
      document.getElementById("cards").scrollIntoView();
      return [];
    },
  });
}
