// The cards of our two desks are written in English. What they say in the visitor's language comes from the desk, too:
// an AI has translated it, and nobody has checked that. So each card says so in one quiet line, and one tap shows the
// original. A card that nobody has translated is in English, and says that before anything else.

import { textsOn } from "../../agents/card-texts.js";
import { el } from "../../ui/dom.js";
import { canSay, ENGLISH, original, SPACE, spokenNow, t } from "../../ui/translate.js";

const asWritten = new Set(); // the cards that the visitor wants to read in English, by their references
const line = (...words) => el("p", { class: "by-ai" }, words);
export const asItIs = (sentence) => sentence;

/**
 * Makes a card in the visitor's language: draw({ say, first, last }) returns its element. `say` takes every sentence of
 * the card. `first` and `last` tell which language this is, where there is something to tell.
 *
 * :param hasAi: whether the guide can tell what a card says that nobody has translated
 */
export function inTheirLanguage(card, draw, { hasAi = false } = {}) {
  if (spokenNow() === ENGLISH) return draw({ say: asItIs });
  // One sentence in English among the others would only confuse.
  if (!textsOn(card).every(canSay)) return draw({ say: original, first: line(t`This card is in English.`, hasAi && [SPACE, t`Ask the guide, and it tells you what it says.`]) });
  let element;
  function make() {
    const isOriginal = asWritten.has(card.ref);
    element = draw({
      say: isOriginal ? original : asItIs,
      last: line(isOriginal ? t`This is the original, in English.` : t`Translated by an AI. No person has checked it.`, SPACE,
        el("button", { class: "words", type: "button", onClick: () => {
          if (!asWritten.delete(card.ref)) asWritten.add(card.ref);
          element.replaceWith(make());
          const title = element.querySelector("h2, h3"); // whoever wants to read it begins there
          title.tabIndex = -1;
          title.focus({ preventScroll: true });
          title.scrollIntoView({ block: "nearest" });
        } }, isOriginal ? t`Read the translation` : t`Read it in English`)),
    });
    return element;
  }
  return make();
}
