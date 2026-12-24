// The largest thing on the screen: a number out of a hundred, what it says, and what became of the others.

import { el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { Sentence, SPACE, t, together } from "../../ui/translate.js";
import { widthOf } from "./widest.js";

/** How close the letters of "of 100 people like you" stand, in em. See .t-say in ui.css. */
const CLOSE = .03;

/** A share as words and digits. Nobody is said as "Fewer than 1", and everybody as "More than 99". */
const inFigures = (of100) => (of100 === 0 ? [t`Fewer than`, 1] : of100 === 100 ? [t`More than`, 99] : ["", of100]);

/**
 * What stands before and behind the number in "12 of 100 people like you". In English nothing is before it.
 * In Chinese nearly all of it is.
 */
function around(sentence) {
  const [first] = sentence.pieces, pieces = first.pieces ?? sentence.pieces; // English in another language, for want of a line
  const at = pieces.findIndex((piece) => piece.text !== undefined);
  return [pieces.slice(0, Math.max(at, 0)), pieces.slice(at + 1)].map((some) => some.join("").trim());
}

/** The same sentence with what stands behind its first comma apart: "30 more could, " and "but with more difficulty." */
const inTwo = (sentence) => new Sentence((language) => {
  const pieces = sentence.say(language), at = pieces.findIndex((piece) => /[,，]/.test(piece)), end = pieces[at]?.search(/[,，]/) + 1;
  return at < 0 ? pieces : [...pieces.slice(0, at), pieces[at].slice(0, end), el("span", { class: "then" }, pieces[at].slice(end), ...pieces.slice(at + 1))];
});

/** How large the words of such a line can be if it is to stay one line. Its number has a size of its own, and so has what stands behind a comma. */
function fitting(line) {
  const wide = (some) => [...some].reduce((sum, { textContent }) => sum + widthOf(textContent), 0);
  const numbers = wide(line.querySelectorAll("b")), small = wide(line.querySelectorAll(".then, .aside"));
  return `(100cqi - ${numbers} * var(--large) - ${small} * var(--small)) / ${wide([line]) - numbers - small}`;
}

/** `id` is the id of the heading. */
export function headline(id) {
  const hundred = el("span", { class: "among t-say" });
  const small = el("span", { class: "than t-sub" });
  const figure = el("span", { class: "t-number" });
  const of100 = el("span", { class: "t-say" });
  const who = el("span", { class: "who" }); // for the first look on a phone (answer.css)
  const rest = el("span", { class: "rest" });
  const others = el("span", { class: "others" });
  const still = el("span", { class: "still" });
  const element = el("h1", { class: "result", id, tabindex: "-1" }, hundred, " ",
    el("span", { class: "figure" }, small, " ", figure), " ", el("span", { class: "sentence" }, of100, " ", rest, " ", others, " ", still));
  const pen = document.createElement("canvas").getContext("2d");

  /** A sentence about some of the hundred, with its numbers standing out. */
  const line = (sentence) => el("span", {}, inTwo(sentence.with(({ text }) => el("b", {}, text))));

  /**
   * `share` is how many of a hundred, or null while nobody is counted. `of` is what sayAmong() says, or words that
   * go on right beside the number. `what` comes below that. `more` are sentences about the others, with `aside`
   * behind the last of them, and `loss` is for somebody who can do it already. `like` is who these people are, if
   * they are like the visitor, and `name` what they are called: "women with a disability" and "People like you".
   */
  function write({ share, of, what = "", more = [], aside = "", loss = "", like = null, name = "" }) {
    const [than, digits] = share === null ? ["", 0] : inFigures(share), [before, beside] = around(of);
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
  element.addEventListener("focus", () => { isRead = true; });

  return {
    element,
    write,
    /** What stands there while so many desks are added up. The 0 is only for the eyes. */
    wait(desks) {
      write({ share: null, of: t`Adding up ${desks} hospital desks` });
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
