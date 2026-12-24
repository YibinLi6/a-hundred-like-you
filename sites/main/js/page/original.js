// The cards of our two desks are written in English. What they say in the visitor's language comes from the desk, too:
// an AI has translated it, and nobody has checked that. So each card says so in one quiet line, and one tap shows the
// original. A card that nobody has translated is in English, and says that before anything else.
//
// Whoever reads English needs none of this. It comes along with another language (translation.js).

import { textsOn } from "../../agents/card-texts.js";
import { el } from "../../ui/dom.js";
import { asItIs, canSay, original, SPACE, t } from "../../ui/translate.js";

const asWritten = new Set(); // the cards that the visitor wants to read in English, by their references
const untranslated = new WeakMap(); // the element of a card that stands there in English, for lack of anything else > draws it again
const line = (...words) => el("p", { class: "by-ai" }, words);

/** All that can be read on it. Where there are signs that need a call, a card shows nothing else (cards.js). */
const shownOn = ({ when, title, signs, limits, ...rest }) => textsOn({ title, signs, limits, ...(when !== "urgent" && rest) });

/**
 * Draws a card in the visitor's language, as inTheirLanguage() in cards.js says.
 *
 * :param hasAi: whether the guide can tell what a card says that nobody has translated
 */
export function drawCard(card, draw, { hasAi = false } = {}) {
  let element;
  function make() {
    if (!shownOn(card).every(canSay)) { // one sentence in English among the others would only confuse
      element = draw({ say: original, first: line(t`This card is in English.`, hasAi && [SPACE, t`Ask the guide, and it tells you what it says.`]) });
      untranslated.set(element, () => { if (element.contains(document.activeElement)) anew(); else element.replaceWith(make()); });
      return element;
    }
    const isOriginal = asWritten.has(card.ref);
    element = draw({
      say: isOriginal ? original : asItIs,
      last: line(isOriginal ? t`This is the original, in English.` : t`Translated by an AI. No person has checked it.`, SPACE,
        el("button", { class: "words", type: "button", onClick: () => {
          if (!asWritten.delete(card.ref)) asWritten.add(card.ref);
          anew();
        } }, isOriginal ? t`Read the translation` : t`Read it in English`)),
    });
    return element;
  }
  /** For somebody who is at this card. Whoever wants to read it begins with its title. */
  function anew() {
    element.replaceWith(make());
    const title = element.querySelector("h2, h3");
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    title.scrollIntoView({ block: "nearest" });
  }
  return make();
}

/** What the cards of a desk say has only come now, and some of them stand on the page in English. */
export const drawAgain = () => { for (const card of document.querySelectorAll("article")) untranslated.get(card)?.(); };
