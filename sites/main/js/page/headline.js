// The largest thing on the screen: a number out of a hundred, what it says, and what became of the others.

import { el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { t } from "../../ui/translate.js";

/** How close the letters of "of 100 people like you" stand, in em. See .t-say in ui.css. */
const CLOSE = .03;

/** A share as words and digits. Nobody is said as "Fewer than 1", and everybody as "More than 99". */
export const inFigures = (of100) => (of100 === 0 ? [t`Fewer than`, 1] : of100 === 100 ? [t`More than`, 99] : ["", of100]);

/** `id` is the id of the heading. */
export function headline(id) {
  const small = el("span", { class: "than t-sub" });
  const figure = el("span", { class: "t-number" });
  const of100 = el("span", { class: "t-say" });
  const rest = el("span", { class: "rest" });
  const others = el("span", { class: "others" });
  const still = el("span", { class: "still" });
  const element = el("h1", { class: "result", id, tabindex: "-1" },
    el("span", { class: "figure" }, small, " ", figure), " ", el("span", { class: "sentence" }, of100, " ", rest, " ", others, " ", still));
  const pen = document.createElement("canvas").getContext("2d");

  /** A sentence about some of the hundred, with its numbers standing out. */
  const line = (sentence) => el("span", {}, sentence.with(({ text }) => el("b", {}, text)));

  /**
   * `share` is how many of a hundred, or null while nobody is counted. `of` goes on right beside it, `what`
   * below that. `more` are sentences about the others, with `aside` behind the last of them, and `loss` is for
   * somebody who can do it already.
   */
  function write({ share, of, what = "", more = [], aside = "", loss = "" }) {
    const [than, digits] = share === null ? ["", 0] : inFigures(share), beside = String(of);
    fill(small, than);
    fill(figure, String(digits));
    figure.removeAttribute("aria-hidden");
    // The first digit starts exactly on the page's left line, whatever its shape.
    pen.font = "700 100px Jost";
    figure.style.marginInlineStart = `${pen.measureText(digits).actualBoundingBoxLeft / 100}em`;
    // "of 100 people like you" has one line, and so has "of 100 people like your grandmother". The style needs its width for that.
    pen.font = "640 100px Jost";
    of100.style.setProperty("--wide", pen.measureText(beside).width / 100 - CLOSE * beside.length);
    fill(of100, of);
    fill(rest, what);
    fill(others, more.map(line));
    if (aside) others.lastChild.append(" ", el("span", { class: "aside" }, aside));
    fill(still, loss);
    // The next step stands below the number, and one line about the pain below the sentence.
    element.closest(".first")?.style.setProperty("--figure", `${figure.parentElement.offsetWidth}px`);
    // Beside a wide number some sentences would run over four lines. A little smaller, they don't.
    element.classList.remove("wordy");
    element.classList.toggle("wordy", rest.offsetHeight > 3.5 * parseFloat(getComputedStyle(rest).lineHeight));
  }

  let read = ""; // what stood there when it got the focus. A screen reader reads it then
  let told = ""; // the last result that one was told
  element.addEventListener("focus", () => { read = element.textContent; });

  return {
    element,
    write,
    /** What stands there while so many desks are added up. The 0 is only for the eyes. */
    wait(desks) {
      write({ share: null, of: t`Adding up ${desks} hospital desks` });
      figure.setAttribute("aria-hidden", "true");
      told = "";
    },
    /** Tells a screen reader the result as a sentence: once, and not if it has just read the heading, which says the same. */
    tell(sentence) {
      const words = String(sentence);
      if (words === told) return;
      told = words;
      const isRead = () => document.activeElement === element && read === element.textContent;
      tell(sentence, () => words === told && element.checkVisibility() && !isRead());
    },
  };
}
