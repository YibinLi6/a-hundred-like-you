// The evidence desk's agent on its own page. After an answer the cards it is about are the only ones
// on show, until another goal is chosen.

import { HAS_FREE_AI } from "../../bridge/main-page.js"; // written by build.mjs
import { t } from "../../ui/translate.js";
import { openDesk } from "../site.js";
import { showFound } from "./goals.js";
import { pageIn, speakLikeThePage, wordsIn } from "./language.js";
import { speak } from "./speak.js";

const WORDS = {
  box: t`Ask what might help, such as “Do exercises help?”`,
  boxNarrow: t`Ask what might help`,
  who: { guide: t`The evidence desk` },
  doing: {
    guide: t`The evidence desk is reading what you wrote`,
    evidence_desk: t`The evidence desk is reading what you wrote`,
    find_evidence: t`The evidence desk is looking through its cards`,
  },
};

/** Opens the guide, and returns the desk's agents. */
export async function openVoice() {
  const [agents] = await Promise.all([
    openDesk({ hasFreeAi: HAS_FREE_AI, language: document.documentElement.lang, wordsIn }),
    speakLikeThePage(),
  ]);
  let found = [];
  agents.on("shown", ({ cards }) => {
    found = cards;
  });
  speak({
    agents,
    words: WORDS,
    card(ref) {
      const card = agents.cards.find((card) => card.ref === ref);
      return card ? { title: agents.inTheirs(card.title), href: `#${ref}` } : null;
    },
    onTurn({ stopped }) {
      const refs = found.map(({ ref }) => ref);
      found = [];
      if (stopped || refs.length === 0) return [];
      showFound(refs);
      document.getElementById(refs[0]).scrollIntoView(); // its words begin the answer, wherever it stands among them
      return [pageIn(agents.language?.code, refs[0])];
    },
  });
  return agents;
}
