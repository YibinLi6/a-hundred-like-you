// The largest thing on the screen: a number out of a hundred, what it says, and what became of the others.

import { el, fill } from "../../ui/dom.js";

/** "12", or "fewer than 1". */
const DIGITS = /^(\D*)(\d+)$/;
/** How many people, in "For 10 it was the same, and 2 had more pain.", but not in "20 more could walk for 5 to 15 minutes." */
const HOW_MANY = /(?<=^(?:For )?|, and )((?:fewer|more) than \d+|\d+)/i;

/** How close the letters of "of 100 people like you" stand, in em. See .t-say in ui.css. */
const CLOSE = .03;

/** How many people of a hundred stand for a number in the picture: nobody for "fewer than 1". */
export function inPicture(number) {
  const [, than, digits] = DIGITS.exec(number);
  if (!than) return Number(digits);
  return digits === "1" ? 0 : 100;
}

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
  const line = (text) => el("span", {}, text.split(HOW_MANY).map((part, i) => (i % 2 ? el("b", {}, part) : part)));

  return {
    element,
    /**
     * `number` is "12" or "Fewer than 1", `of` goes on right beside it, `what` below that. `more` are sentences about
     * the others, with `aside` behind the last of them, and `loss` is for somebody who can do it already.
     */
    write({ number, of, what = "", more = [], aside = "", loss = "" }) {
      const [, than, digits] = DIGITS.exec(number);
      small.textContent = than.trim();
      figure.textContent = digits;
      // The first digit starts exactly on the page's left line, whatever its shape.
      pen.font = "700 100px Jost";
      figure.style.marginInlineStart = `${pen.measureText(digits).actualBoundingBoxLeft / 100}em`;
      // "of 100 people like you" has one line, and so has "of 100 people like your grandmother". The style needs its width for that.
      pen.font = "640 100px Jost";
      of100.style.setProperty("--wide", pen.measureText(of).width / 100 - CLOSE * of.length);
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
    },
  };
}
