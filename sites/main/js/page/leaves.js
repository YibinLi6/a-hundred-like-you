// What comes over a desk to the visitor: a card on paper, a hospital's figure, or the words of another team's
// website. Those are not ours, and nobody here has checked them. So they get a frame and no paper of ours.

import { ASKED_WORDS } from "../../ui/asked.js";
import { el, fill } from "../../ui/dom.js";
import { capital, SPACE, t } from "../../ui/translate.js";
import { keepInMind, signs, source, triedOn } from "./cards.js";
import { ownWords } from "./usual.js";
import { fromMe } from "./wording.js";

/**
 * A card on paper: what was found or what is advised, what to ask, and whom it was tried on or who says so. With
 * `brief` what to keep in mind waits behind one tap, so that the paper of a second website is in sight as well.
 * `nth` says which of several it is.
 */
export function leafOf(card, { whose = null, nth = null, brief = false, onUnfold = () => {} } = {}) {
  if (card.when === "urgent") return el("article", { class: "leaf" }, signs(card, { large: true }));
  const isStudy = card.desk === "evidence", limits = keepInMind(card), from = el("p", {}, source(card));
  const kind = el("b", {}, isStudy ? [capital(t(card.strength)), "."] : t`Official advice.`);
  const foot = el("div", { class: "leaf-foot" });
  const open = () => {
    foot.classList.add("open");
    fill(foot, isStudy ? el("div", {}, el("p", {}, kind, SPACE, triedOn(card)), from) : el("p", {}, kind, SPACE, source(card)), limits);
  };
  if (!brief) open();
  else {
    fill(foot, el("p", {}, kind, SPACE, isStudy ? triedOn(card) : source(card)), el("button", { class: "words", type: "button", onClick: () => {
      open();
      limits.tabIndex = -1;
      limits.focus({ preventScroll: true });
      onUnfold();
    } }, t`Read more`, el("span", { class: "ears" }, ": ", t(card.title))));
  }
  return el("article", { class: "leaf" },
    el("div", { class: "leaf-head" }, el("h3", {}, t(card.title)), (card.when || nth) && el("p", {}, card.when && el("span", {}, capital(t(card.when))), nth && el("span", {}, nth))),
    el("p", {}, t(card.says)),
    card.ask && el("p", { class: "leaf-ask" }, t`Ask: ${fromMe(t(card.ask), whose)}`),
    foot);
}

/** The more they wrote, the smaller it is set, so that all of it is in sight. */
const sizeOf = ({ length }) => (length > 600 ? "t-lead" : length > 320 ? "t-label" : length > 140 ? "t-sub" : "t-head");
/** With dots where something was left out. "(50–70 days)" never breaks in the middle. */
const asSet = (text) => text.replaceAll("[…]", "…").split(/(\([^()]{1,24}\))/).map((some, i) => (i % 2 ? el("span", {}, some) : some));

/** What another team's website wrote. Above it stands whose words they are, and below it the question, which explains it. */
export const theirWords = ({ site, url, what, reply: { text } }) => el("article", { class: "leaf quoted" },
  el("p", {}, t`${el("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, site)} is somebody else's website. We don't run it and haven't checked it.`),
  el("blockquote", { class: sizeOf(text), dir: "auto" }, el("q", {}, asSet(text))),
  text.includes("[…]") && el("p", {}, ASKED_WORDS.sites.left),
  el("p", {}, t`The guide asked: ${el("q", { dir: "auto" }, what)}`));

/** A hospital's figure on paper, for when it comes together with other words. What is usual there goes with it. */
export function figureLeaf(page, own) {
  const leaf = el("article", { class: "leaf" });
  ownWords(page, own).then(({ sentence, usual, chance, facts }) => fill(leaf, el("div", { class: "leaf-head" }, el("h3", {}, sentence)),
    chance && el("div", { class: "leaf-usual" }, usual && el("div", { class: "beside", "aria-hidden": "true" }, usual), el("p", {}, chance)), el("p", {}, facts)));
  return leaf;
}
