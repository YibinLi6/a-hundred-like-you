// What comes over a desk to the visitor: a card on paper, a hospital's figure, or the words of another team's
// website. Those are not ours, and nobody here has checked them. So they get a frame and no paper of ours.

import { ASKED_WORDS } from "../../ui/asked.js";
import { calm, el, fill } from "../../ui/dom.js";
import { beside, capital, langOf, SPACE, t, together } from "../../ui/translate.js";
import { adviceFrom, inTheirLanguage, keepInMind, signs, triedOn } from "./cards.js";
import { onCard } from "./still-stands.js";
import { source } from "./studies-words.js";
import { ownWords } from "./usual.js";
import { fromMe } from "./wording.js";

/**
 * A card on paper: what was found or what is advised, what to ask, and whom it was tried on or who says so. With
 * `brief` the rest waits behind one tap, so that the paper of a second website is in sight as well. `among` are all
 * the cards of this desk: each says which of them it is, and leads to the next, which is mostly below the window.
 */
export function leafOf(
  page,
  card,
  { among = [card], brief = false, isOfferedBelow = false, onUnfold = () => {} } = {},
) {
  const hasAi = page.voice.agents.mode !== "none";
  if (card.when === "urgent")
    return inTheirLanguage(
      card,
      ({ say, first, last }) => el("article", { class: "leaf" }, first, signs(card, { large: true, say }), last),
      { hasAi },
    );
  const isStudy = card.desk === "evidence",
    nth = among.length > 1 && among.indexOf(card) + 1,
    next = nth && among[nth],
    isFirst = !nth || nth === 1;
  let isBrief = brief;
  return inTheirLanguage(
    card,
    ({ say, first, last }) => {
      const limits = keepInMind(card, say),
        ask = card.ask && el("p", { class: "leaf-ask" }, say(t`Ask: ${fromMe(t(card.ask), page.whose)}`));
      const studies = onCard(page, card, ask, { isOfferedBelow });
      const more =
        isBrief &&
        el(
          "button",
          {
            class: "words",
            type: "button",
            onClick: () => {
              isBrief = false;
              foot.classList.remove("brief");
              more.remove();
              limits.tabIndex = -1;
              limits.focus({ preventScroll: true });
              foot.scrollIntoView({ block: "nearest" });
              onUnfold();
            },
          },
          t`Read more`,
          el("span", { class: "ears" }, ": ", say(t(card.title))),
        );
      const foot = el(
        "div",
        { class: isBrief ? "leaf-foot brief" : "leaf-foot" },
        el(
          "p",
          {},
          isStudy
            ? [el("b", {}, say(beside(capital(t(card.strength)), t`.`))), say(SPACE), triedOn(card, say)]
            : adviceFrom(card, say),
        ),
        more,
        el("div", {}, limits, isStudy && [el("p", {}, source(card)), !isFirst && studies.last]),
        isStudy && isFirst && studies.last, // another team can check it, and on the first card one sees that without "Read more"
        last,
      );
      return el(
        "article",
        { class: "leaf" },
        studies.first,
        first,
        el(
          "div",
          { class: "leaf-head" },
          (card.when || nth) &&
            el(
              "p",
              {},
              card.when && el("span", {}, capital(say(t(card.when)))),
              nth && el("span", {}, t`Card ${nth} of ${among.length}`),
              next &&
                el(
                  "button",
                  { class: "words", type: "button", onClick: toNext },
                  t`Next card`,
                  el("span", { class: "ears" }, ": ", t(next.title)),
                ),
            ),
          el("h3", {}, say(t(card.title))),
        ),
        el("p", {}, say(t(card.says))),
        ask,
        foot,
      );
    },
    { hasAi },
  );
}

/** The next paper comes up to the top of the window, and whoever listens hears its title. */
function toNext({ target }) {
  const next = target.closest(".leaf").nextElementSibling,
    title = next.querySelector("h2, h3");
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
  next.scrollIntoView({ behavior: calm() ? "instant" : "smooth", block: "start" });
}

/** What they wrote begins with what matters. So the first sentence is large, unless it is a long one, and all others have the size for reading. */
const LONG = 120;
const TO_THE_FIRST_MARK = /^.*?(?:[.!?]+(?=\s)|[。！？]+)/su;
function firstOf(text) {
  const first = Intl.Segmenter
    ? [...new Intl.Segmenter(langOf(text) ?? undefined, { granularity: "sentence" }).segment(text)][0].segment
    : (TO_THE_FIRST_MARK.exec(text)?.[0] ?? text); // Firefox before 125
  return [first.trim(), text.slice(first.length).trim()];
}
/** With dots where something was left out. "(50–70 days)" never breaks in the middle. */
const asSet = (text) =>
  text
    .replaceAll("[…]", "…")
    .split(/(\([^()]{1,24}\))/)
    .map((some, i) => (i % 2 ? el("span", { class: "whole" }, some) : some));

/**
 * What another team's website wrote: who speaks, what they were asked, and what they say to it. That nobody here has
 * checked it stands on their desk.
 */
export function theirWords({ site, url, what, byCode, reply: { text } }) {
  const [first, rest] = firstOf(text);
  return el(
    "article",
    { class: "leaf quoted" },
    el(
      "p",
      { class: "speaks" },
      el("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, site),
      SPACE,
      el("span", {}, byCode ? t`The website of another team` : t`The agent of another team`),
    ),
    el(
      "p",
      { class: "was-asked" },
      t`Our guide asked: ${el("q", { dir: "auto" }, what.replace(/"([^"]+)"/g, "‘$1’"))}`,
      SPACE,
      t`We sent these words and nothing else.`,
    ),
    el(
      "blockquote",
      { dir: "auto" },
      el(
        "q",
        {},
        el("span", { class: first.length > LONG ? "t-label" : "t-sub" }, asSet(first)),
        rest && [" ", el("span", { class: "rest-of-it" }, asSet(rest))],
      ),
    ),
    text.includes("[…]") && el("p", {}, ASKED_WORDS.sites.left),
  );
}

/** A hospital's figure on paper, for when it comes together with other words. What is usual there goes with it. */
export function figureLeaf(page, own) {
  const leaf = el("article", { class: "leaf" });
  ownWords(page, own).then(({ sentence, everyone, answered, usual, chance, facts }) =>
    fill(
      leaf,
      el("div", { class: "leaf-head" }, el("h3", {}, sentence)),
      everyone && el("p", {}, everyone),
      chance &&
        el(
          "div",
          { class: "leaf-usual" },
          usual && el("div", { class: "beside", "aria-hidden": "true" }, usual),
          el("p", {}, chance),
        ),
      el("p", {}, together(answered, facts)),
    ),
  );
  return leaf;
}
