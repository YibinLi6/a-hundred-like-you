// The largest thing on the screen: a number out of a hundred, what it says, and what became of the others.

import { beats } from "../../crowd/crowd.js";
import { calm, el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { Sentence, SPACE, t, together } from "../../ui/translate.js";
import { widthOf } from "./widest.js";

/** How close the letters of "of 100 people like you" stand, in em. See .t-say in ui.css. */
const CLOSE = 0.03;

/** A share as words and digits. Nobody is said as "Fewer than 1", and everybody as "More than 99". */
const inFigures = (of100) => (of100 === 0 ? [t`Fewer than`, 1] : of100 === 100 ? [t`More than`, 99] : ["", of100]);

/**
 * What stands before and behind the number in "12 of 100 people like you". In English nothing is before it.
 * In Chinese nearly all of it is.
 */
function around(sentence) {
  const [first] = sentence.pieces,
    pieces = first.pieces ?? sentence.pieces; // English in another language, for want of a line
  const at = pieces.findIndex((piece) => piece.text !== undefined);
  return [pieces.slice(0, Math.max(at, 0)), pieces.slice(at + 1)].map((some) => some.join("").trim());
}

/** The same sentence with what stands behind its first comma apart: "30 more could, " and "but with more difficulty." */
const inTwo = (sentence) =>
  new Sentence((language) => {
    const pieces = sentence.say(language),
      at = pieces.findIndex((piece) => /[,，]/.test(piece)),
      end = pieces[at]?.search(/[,，]/) + 1;
    return at < 0
      ? pieces
      : [
          ...pieces.slice(0, at),
          pieces[at].slice(0, end),
          el("span", { class: "then" }, pieces[at].slice(end), ...pieces.slice(at + 1)),
        ];
  });

/** How large the words of such a line can be if it is to stay one line. Its number has a size of its own, and so has what stands behind a comma. */
function fitting(line) {
  const wide = (some) => [...some].reduce((sum, { textContent }) => sum + widthOf(textContent), 0);
  const numbers = wide(line.querySelectorAll("b")),
    small = wide(line.querySelectorAll(".then, .aside"));
  return `(100cqi - ${numbers} * var(--large) - ${small} * var(--small)) / ${wide([line]) - numbers - small}`;
}

/** The number is there with a small jump, and what is said about it comes as words do. In milliseconds. */
const JUMPS = 260,
  COMES = 140,
  GOES = 110;

/** `id` is the id of the heading. */
export function headline(id) {
  const hundred = el("span", { class: "among t-say" });
  const small = el("span", { class: "than t-sub" });
  const figure = el("span", { class: "t-number" });
  const of100 = el("span", { class: "t-say" });
  const who = el("span", { class: "who" }); // for the first look on a phone (answer.css)
  const rest = el("span", { class: "rest" });
  const closest = el("span", { class: "only-closest" });
  const others = el("span", { class: "others" });
  const still = el("span", { class: "still" });
  const element = el(
    "h1",
    { class: "result", id, tabindex: "-1" },
    hundred,
    " ",
    el("span", { class: "figure" }, small, " ", figure),
    " ",
    el("span", { class: "sentence" }, of100, " ", rest, " ", closest, " ", others, " ", still),
  );
  const pen = document.createElement("canvas").getContext("2d");

  /** A sentence about some of the hundred, with its numbers standing out. */
  const line = (sentence) => el("span", {}, inTwo(sentence.with(({ text }) => el("b", {}, text))));

  /**
   * `share` is how many of a hundred, or null while nobody is counted. `of` is what sayAmong() says, or words that
   * go on right beside the number. `what` comes below that. `more` are sentences about the others, with `aside`
   * behind the last of them, and `loss` is for somebody who can do it already. `like` is who these people are, if
   * they are like the visitor, and `name` what they are called: "women with a disability" and "People like you".
   * `instead` says that this is only the closest question to what the visitor said: see onlyClosest() in wording.js.
   */
  function write({ share, of, what = "", more = [], aside = "", loss = "", like = null, name = "", instead = null }) {
    const [than, digits] = share === null ? ["", 0] : inFigures(share),
      [before, beside] = around(of);
    fill(hundred, before);
    fill(small, than);
    fill(figure, String(digits));
    figure.removeAttribute("aria-hidden");
    // The first digit starts exactly on the page's left line, whatever its shape.
    pen.font = "700 100px Jost";
    figure.style.marginInlineStart = `${pen.measureText(digits).actualBoundingBoxLeft / 100}em`;
    // "of 100 people like you" has one line, and so has "of 100 people like your grandmother". The style needs its width for that.
    element.style.setProperty("--wide", widthOf(before || beside, CLOSE));
    // Where the hundred comes first, the sentence goes on right behind the number: "12" and "people could ...".
    fill(of100, before ? "" : beside);
    fill(rest, before ? together(beside, what) : what);
    // Where there is little room it is one line, and what they said is cut there, not the page's own words (answer.css).
    const inTheirDirection = (sentence) => sentence.with(({ text }) => el("bdi", {}, text)); // Arabic begins on the right
    fill(
      closest,
      instead && [
        el("span", { class: "whole" }, inTheirDirection(instead.whole)),
        el("span", { class: "brief" }, inTheirDirection(instead.brief)),
      ],
    );
    fill(others, more.map(line));
    if (aside) others.lastChild.append(String(SPACE), el("span", { class: "aside" }, aside));
    others.style.setProperty("--fit", `min(${["var(--large)", ...[...others.children].map(fitting)]})`);
    fill(still, loss);
    // In brackets behind "of 100 people like you". Where the hundred comes first, they would stand between the number and
    // what these people could do. So there they are a sentence of their own, below.
    fill(who, like && (before ? t`${name}: ${like}.` : ["(", like, ")"]));
    (before ? others : of100).after(who);
    // The next step stands below the number, and one line about the pain below the sentence.
    element.closest(".first")?.style.setProperty("--figure", `${figure.parentElement.offsetWidth}px`);
    // Beside a wide number some sentences would run over four lines. A little smaller, they don't.
    element.classList.remove("wordy");
    element.classList.toggle("wordy", rest.offsetHeight > 3.5 * parseFloat(getComputedStyle(rest).lineHeight));
  }

  let told = ""; // the last result that a screen reader got as a sentence
  let isRead = false; // whether the heading has had the focus since then, because that reads it out
  element.addEventListener("focus", () => {
    isRead = true;
  });

  return {
    element,
    write,
    /**
     * Shows what was written: the number at once, and what it says about the others each time the crowd shows them.
     * With `was`, what `old` returned before, the last number goes first. `after` are the parts of the page that come at the end.
     */
    come({ was = null, after = [] } = {}) {
      if (calm()) return;
      const { partly, others: last } = beats({ again: was !== null }),
        from = was ? GOES / 2 : 0;
      const show = (one, delay) =>
        one.animate([{ opacity: 0, offset: 0 }], { duration: COMES, delay, easing: "ease-out", fill: "backwards" });
      if (was) {
        element.closest("section").append(was);
        was
          .animate(
            { opacity: [1, 0], transform: ["none", "scale(.9)"] },
            { duration: GOES, easing: "ease-in", fill: "forwards" },
          )
          .finished.then(
            () => was.remove(),
            () => was.remove(),
          );
        show(figure.parentElement, from);
      }
      figure.parentElement.animate(
        { transform: ["scale(.86)", "scale(1.035)", "none"] },
        { duration: JUMPS, delay: from, easing: "ease-out", fill: "backwards" },
      );
      const lines = [...others.children, still].filter((one) => one.textContent);
      lines.forEach((one, i) => show(one, lines.length > 1 && i === 0 ? partly : last));
      for (const one of after) show(one, last);
    },
    get number() {
      return figure.parentElement.textContent;
    },
    /** The number that stands there, as a picture of itself where it is, for `come`. */
    old() {
      if (calm() || !figure.textContent) return null;
      const from = element.closest("section").offsetParent.getBoundingClientRect(),
        { left, top, width } = figure.parentElement.getBoundingClientRect(),
        copy = figure.parentElement.cloneNode(true);
      copy.classList.add("was");
      copy.setAttribute("aria-hidden", "true");
      Object.assign(copy.style, { left: `${left - from.left}px`, top: `${top - from.top}px`, width: `${width}px` });
      copy.lastElementChild.style.fontSize = getComputedStyle(figure).fontSize;
      return copy;
    },
    /** What stands there while so many desks are added up. The 0 is only for the eyes. */
    wait(desks) {
      write({ share: null, of: t`Adding up ${desks} hospitals` });
      figure.setAttribute("aria-hidden", "true");
      told = "";
    },
    /** Tells a screen reader the result as a sentence: once, and not if it reads the heading, which says the same. */
    tell(sentence) {
      const words = String(sentence);
      if (words === told) return;
      told = words;
      isRead = false;
      tell(sentence, () => words === told && !isRead && element.getClientRects().length > 0); // checkVisibility() is missing in Safari before 17.4
    },
  };
}
