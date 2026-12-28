// The cards of our two desks are written in English. What they say in the visitor's language comes from the desk, too:
// an AI has translated it, and nobody has checked that. So each card says so in one quiet line, and one tap shows the
// original. A card that nobody has translated is in English, and says that before anything else.
//
// Whoever reads English needs none of this. It comes along with another language (translation.js).

import { joined, sentencesOf } from "../../agents/caption.js";
import { textsOn } from "../../agents/card-texts.js";
import { el } from "../../ui/dom.js";
import { asItIs, canSay, original, SPACE, t, together } from "../../ui/translate.js";

const asWritten = new Set(); // the cards that the visitor wants to read in English, by their references
const untranslated = new WeakMap(); // the element of a card that stands there in English, for lack of anything else > draws it again and returns the new one
/** What somebody can be reading on a page, in its order. A card has the same of it in both languages, but for the line about its language. */
const PARTS =
  ":is(h1, h2, h3, h4, p, li, summary, button, .stand):not(.by-ai, .by-ai *, details:not([open]) > :not(summary), details:not([open]) > :not(summary) *)";
/** Here somebody looks who reads: at this share of the window's height. */
const EYES = 1 / 3;
/** Whoever has scrolled no farther than this many pixels is still at the top of the page. */
const TOP = 2;
/** `other` is what stands there before or after these words. The line has room for both, so nothing moves when they change (answer.css). */
const line = (words, other = null) => el("p", { class: "by-ai", "data-other": other }, el("span", {}, words));

/** All that can be read on it. Where there are signs that need a call, a card shows nothing else (cards.js). */
const shownOn = ({ when, title, signs, limits, ...rest }) =>
  textsOn({ title, signs, limits, ...(when !== "urgent" && rest) });

/**
 * Draws a card in the visitor's language, as inTheirLanguage() in cards.js says.
 *
 * :param hasAi: whether the guide can tell what a card says that nobody has translated
 */
export function drawCard(card, draw, { hasAi = false } = {}) {
  const inEnglish = together(t`This card is in English.`, hasAi && t`Ask the guide, and it tells you what it says.`);
  const byAi = t`Translated by an AI. No person has checked it.`,
    toEnglish = t`Read it in English`;
  let element,
    isLate = false; // somebody has seen it in English. Then the line about its translation takes the place of the one above it
  function make() {
    if (!shownOn(card).every(canSay)) {
      // one sentence in English among the others would only confuse
      element = draw({ say: original, first: line(inEnglish, together(byAi, toEnglish)) });
      untranslated.set(element, () => {
        isLate = element.offsetHeight > 0;
        if (element.contains(document.activeElement)) anew();
        else element.replaceWith(make());
        return element;
      });
      return element;
    }
    const isOriginal = asWritten.has(card.ref);
    const about = line(
      [
        isOriginal ? t`This is the original, in English.` : byAi,
        SPACE,
        el(
          "button",
          {
            class: "words",
            type: "button",
            onClick: () => {
              if (!asWritten.delete(card.ref)) asWritten.add(card.ref);
              anew().scrollIntoView({ block: "nearest" });
            },
          },
          isOriginal ? t`Read the translation` : toEnglish,
        ),
      ],
      isLate && inEnglish,
    );
    element = draw({ say: isOriginal ? original : asItIs, [isLate ? "first" : "last"]: about });
    return element;
  }
  /** For somebody who is at this card. Whoever wants to read it begins with its title. */
  function anew() {
    element.replaceWith(make());
    const title = element.querySelector("h2, h3");
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    return title;
  }
  return make();
}

/**
 * What the cards of a desk say has only come now, and some of them stand on the page in English. In another language they
 * are longer or shorter. So the page moves along, and what somebody is just reading stays where it is in the window.
 * At the top of the page nothing moves. There a card begins where it began, and its top is what somebody sees first.
 */
export function drawAgain() {
  const late = [...document.querySelectorAll("article")].filter((card) => untranslated.has(card));
  const partsOf = (whole) => [...whole.querySelectorAll(PARTS)],
    eyes = EYES * innerHeight;
  const isAtTop = scrollY <= TOP;
  let read = null,
    top = 0,
    least = Infinity; // of two parts beside each other, the one on such a card counts
  for (const part of [...late.flatMap(partsOf), ...partsOf(document.getElementById("main"))]) {
    const box = part.getBoundingClientRect(),
      far = box.bottom > eyes ? Math.max(0, box.top - eyes) : Infinity;
    if (far < least) [read, top, least] = [part, box.top, far];
  }
  const card = late.find((one) => one.contains(read)),
    nth = card && partsOf(card).indexOf(read);
  const now = new Map(late.map((one) => [one, untranslated.get(one)()]));
  if (card) read = partsOf(now.get(card))[nth];
  if (isAtTop)
    scrollTo({ top: 0, behavior: "instant" }); // the browser itself may have kept another place
  else if (read) scrollBy({ top: read.getBoundingClientRect().top - top, behavior: "instant" });
}

/**
 * What the guide has said of such cards, now in the visitor's language: the same parts, without the line that said why they
 * were in English. Null when a sentence among them has no translation.
 *
 * :param translationOf: (sentence) => what it is in the visitor's language, or undefined
 */
export function sayAgain(parts, why, translationOf) {
  const said = parts
    .filter(({ text }) => text?.trim() !== why)
    .map((part) => {
      if (part.lang !== "en") return part;
      const [, before, words, after] = /^(\s*)(.*?)(\s*)$/s.exec(part.text);
      const theirs = sentencesOf(words).map((sentence) =>
        /\p{L}/u.test(sentence) ? translationOf(sentence) : sentence,
      );
      return (
        theirs.every((sentence) => sentence !== undefined) && {
          type: "text",
          text: `${before}${joined(theirs)}${after}`,
        }
      );
    });
  return said.every(Boolean) ? said : null;
}
