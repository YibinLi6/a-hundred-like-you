// Experiment 4, second part. The reader plays a partner desk that somebody has broken into. It shows
// what the main page makes of such an answer: it looks only for the names of cards, takes the cards
// from the list the desk published, and tells the guide nothing else.

import { readReference, referencesIn } from "../../guard/references.js";
import { fill, list, number } from "../../ui/dom.js";

/** The main page takes at most this many cards from one answer (showReply in js/agents.js). */
const MOST = 4;
/** The guide hears of so many of them (TOLD in shared/agents/agents.js). */
const TOLD = 2;
const PAUSE = 900;

/**
 * :param part: the element of this part
 * :param partners: an open Partners
 */
export function hostile(part, partners) {
  const find = (name) => part.querySelector(`[data-${name}]`);
  const box = find("answer");
  let asked = 0;
  let timer = 0;

  /** :param aloud: whether a screen reader should say it. Not when the page opens: nobody asked yet. */
  async function show(aloud) {
    const turn = (asked += 1);
    const named = [...new Set(referencesIn(box.value).map(({ ref }) => ref))];
    const taken = named.filter((ref) => readReference(ref)?.kind === "card" && ref.startsWith("E")).slice(0, MOST);
    let cards = [];
    try {
      cards = await partners.cards("evidence");
    } catch {
      if (turn === asked) find("card").textContent = "The list of cards can't be reached right now. Then the page shows none.";
    }
    if (turn !== asked) return;
    const published = (ref) => cards.find((card) => card.ref === ref);
    const shown = taken.map(published).filter(Boolean);
    fill(find("quote"), box.value.trim() || "Nothing.");
    if (cards.length > 0) find("card").textContent = sayCards({ named, shown, published, all: cards.length });
    // Word for word what the guide gets to read. The words come from #partnerReply in shared/agents/agents.js, and a test holds both next to each other.
    find("told").textContent = shown.length > 0
      ? `Tell the visitor this, and copy what stands in square brackets as it is: The evidence desk says: ${shown.slice(0, TOLD).map(({ ref, title }) => `${title} [${ref}]`).join(". ")}.`
      : "Tell the visitor this: The evidence desk has nothing on this.";
    clearTimeout(timer);
    if (aloud) timer = setTimeout(() => { find("aloud").textContent = `The guide is told: ${find("told").textContent} Nothing goes back to the desk.`; }, PAUSE);
  }

  box.addEventListener("input", () => show(true));
  show(false);
}

/** What became of everything the answer names. */
function sayCards({ named, shown, published, all }) {
  if (named.length === 0) return "It names no card.";
  const refs = shown.map(({ ref }) => ref);
  const unknown = named.filter((ref) => !published(ref));
  const tooMany = named.filter((ref) => published(ref) && !refs.includes(ref));
  return [
    refs.length > 0 && `${list(refs)}: the page shows ${refs.length === 1 ? "this card as the desk published it" : "these cards as the desk published them"}.`,
    unknown.length > 0 && `${list(unknown)}: not among the ${number(all)} cards the desk published, so the page shows nothing.`,
    tooMany.length > 0 && `${list(tooMany)}: left out, because the page takes only the first ${number(MOST)}.`,
  ].filter(Boolean).join(" ");
}
