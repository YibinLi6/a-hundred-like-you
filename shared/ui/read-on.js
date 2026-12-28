// Nobody can say yes to words that they haven't had in sight. In a low window the buttons stay where they are, and the
// words go on behind them. Until every line has been in sight, "Read on" stands in the place of the yes. A tap brings the
// next lines and leaves none out. Whoever scrolls with a finger or with the keys comes to the yes in the same way.
//
//   const reading = readOn(box, part, "blockquote");
//   row.append(reading.place(yes), no);     the button that says yes to the words that stand there now
//   reading.look();                         they are drawn, or have got another look
//
// Where all of them fit, the yes stands there from the beginning, and nothing looks different.

import { calm, el, onResize } from "./dom.js";
import { t } from "./translate.js";

/** A tap so soon after another button has come to its place was meant for the one before, in milliseconds. */
export const UNDER = 1500;
/** This share of a line is above its letters, and as much is below them. */
const AIR = 1 / 12;
/** So much of what is around a letter stands above its first line, where the next lines begin with it, in pixels. */
const EDGE = 6;

/** The lines of these elements in the window, from top to bottom: { top, bottom, from }. The view of a line begins at `from`. */
function linesOf(elements) {
  const range = document.createRange();
  return [...elements]
    .flatMap((element) => {
      const lines = [],
        texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      while (texts.nextNode()) {
        range.selectNodeContents(texts.currentNode);
        for (const { top, bottom, width } of range.getClientRects()) {
          if (!width) continue;
          const last = lines.at(-1),
            air = (bottom - top) * AIR;
          if (last && (top + bottom) / 2 < last.bottom) {
            // bold words and others beside them
            last.top = Math.min(last.top, top + air);
            last.bottom = Math.max(last.bottom, bottom - air);
            last.from = Math.min(last.from, top);
          } else lines.push({ top: top + air, bottom: bottom - air, from: top });
        }
      }
      if (lines.length) lines[0].from = Math.min(lines[0].from, element.getBoundingClientRect().top - EDGE);
      return lines;
    })
    .sort((one, other) => one.top - other.top);
}

/**
 * :param box: what scrolls. The words are in it, and a row with the buttons
 * :param part: the element in it that has the words, whatever they are just now
 * :param words: a selector for those that the yes is for
 * :param look: the classes of "Read on"
 */
export function readOn(box, part, words, look = "btn") {
  const on = el("button", { class: `${look} on`, type: "button", onClick: go }, t`Read on`);
  const element = el("span", { class: "yes-place" });
  let yes = null;
  let drawn = null; // the words, and how much room they have
  const seen = new Set(); // which of their lines have been in sight, by their numbers from the top
  let state = ""; // "reading" while others are hidden, then "read". Where all of them fit it is neither
  let from = 0; // since then a tap counts

  const all = () => [...part.querySelectorAll(words)];
  // The row can lie over the words. Then they end where it begins.
  const isOver = () => getComputedStyle(element.parentElement).position === "sticky";

  // The box is never higher than the window, so where its buttons can be pressed, it is in sight.
  function sight() {
    const { top, bottom } = box.getBoundingClientRect();
    return { top, bottom: isOver() ? Math.min(bottom, element.parentElement.getBoundingClientRect().top) : bottom };
  }

  /** Notes which lines are in sight now. Returns whether all of them have been. */
  function count() {
    const lines = linesOf(all()),
      { top, bottom } = sight();
    for (const [i, line] of lines.entries()) if (line.top >= top - 1 && line.bottom <= bottom + 1) seen.add(i);
    return seen.size === lines.length;
  }

  // Both buttons keep their room, or "No" would move away from under a finger.
  function wear(next) {
    state = next;
    if (next) element.prepend(on);
    else on.remove();
    element.className = `yes-place ${next}`;
  }

  function decide() {
    if (!element.parentElement?.offsetHeight) {
      // nobody is asked just now. Whoever is asked again later reads again
      drawn = null;
      return;
    }
    const before = state,
      isHere = element.contains(document.activeElement),
      texts = all();
    const now = [
      box.clientWidth,
      getComputedStyle(box).maxHeight,
      linesOf(texts).length,
      ...texts.map(({ textContent }) => textContent),
    ].join();
    if (now !== drawn || !state) {
      // other words, another language, or somebody has turned the phone
      drawn = now;
      box.scrollTop = 0;
      seen.clear();
      wear("");
      if (!count()) {
        wear("reading");
        seen.clear(); // with this button the row can be higher
        count();
      }
    } else if (count() && state) wear("read");
    if (state === before) return;
    from = performance.now() + UNDER;
    if (isHere) (state === "reading" ? on : yes).focus({ preventScroll: true }); // nobody jumps past the words
  }

  function go() {
    decide();
    if (state !== "reading") return;
    if (document.activeElement !== on) on.focus({ preventScroll: true }); // Safari does not do that for a button that is tapped
    from = performance.now() + UNDER;
    const lines = linesOf(all()),
      left = box.scrollHeight - box.clientHeight - box.scrollTop;
    const next = () => lines.findIndex((_, i) => !seen.has(i)),
      way = () => Math.min(lines[next()].from - sight().top, left);
    // Letters can be larger than the room for them. Such a line is never whole in sight, and here it is as good as it gets.
    if (Math.abs(way()) < 1) seen.add(next());
    if (seen.size === lines.length) decide();
    else box.scrollBy({ top: way(), behavior: calm() ? "instant" : "smooth" });
  }

  element.addEventListener(
    "click",
    (event) => {
      if (performance.now() >= from) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true,
  );
  box.addEventListener(
    "scroll",
    () => {
      if (state === "reading") decide();
    },
    { passive: true },
  );
  addEventListener("resize", decide);
  onResize([box, part], decide);

  return {
    /** Takes the button that says yes, and returns the element for the row. */
    place(button) {
      yes = button;
      element.replaceChildren(yes);
      wear("");
      drawn = null;
      return element;
    },
    look: decide,
  };
}
