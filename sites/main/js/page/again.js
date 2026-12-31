// Going on where somebody was, and starting again. That can't be taken back, so it takes two taps.

import { urgentSign } from "../../agents/urgent.js";
import { el, fill } from "../../ui/dom.js";
import { SPACE, t } from "../../ui/translate.js";
import { THEM } from "./whose.js";

const button = (label, look, onClick) => el("button", { class: look, type: "button", onClick }, label);

/**
 * A question in `place`, and its two buttons. The question has the focus, not a button: whoever presses Enter twice would
 * have cleared everything before they could read what that means.
 */
function ask(place, words, first, second) {
  const says = el("p", { id: `${place.id}-says`, tabindex: "-1" }, words);
  fill(place, says, el("div", { class: "do" }, first, second));
  place.scrollIntoView({ block: "nearest" });
  says.focus({ preventScroll: true });
}

/** A button that clears the visit. `place` says what that means, and `words` are the first of a new one. */
function clearing(label, look, place, page, words = () => "") {
  const clear = button(label, look, () => page.startAgain(words()));
  clear.setAttribute("aria-describedby", `${place.id}-says`);
  clear.dataset.careful = "";
  return clear;
}

/**
 * Keeps the button "Start again" in `place`, behind what `before()` returns. The first tap asks, and
 * only the second clears the visit. The function it returns brings the button back.
 */
export function startingAgain(place, page, before = () => []) {
  const calm = () => fill(place, before(), button(t`Start again`, "words", sure));
  const keep = () => {
    calm();
    place.lastChild.focus();
  };
  // Where the finger still is stands the button that does no harm.
  const sure = () =>
    ask(
      place,
      t`This clears everything you said and tapped, and your sheet.`,
      button(t`Keep it`, "btn line small", keep),
      clearing(t`Clear it`, "btn small", place, page),
    );
  calm();
  return calm;
}

/** Whether something is still about the same person and the same joint, as a question to the visitor. */
function isItStill({ visit, whose }) {
  const isHip = visit.joint === "hip";
  if (whose === THEM)
    return isHip
      ? t`Is this still about the same person and a new hip?`
      : t`Is this still about the same person and a new knee?`;
  if (whose)
    return isHip
      ? t`Is this still about your ${t(whose)} and a new hip?`
      : t`Is this still about your ${t(whose)} and a new knee?`;
  return isHip ? t`Is this still about you and a new hip?` : t`Is this still about you and a new knee?`;
}

/** The strip on the first screen for somebody who comes back in the same tab. Returns { show(visited), isStillTheSame(box) }. */
export function comingBack(page) {
  const strip = document.getElementById("again"),
    examples = document.getElementById("examples-strip");
  const calm = startingAgain(strip, page, () => [
    el("p", {}, t`You were here before, in this tab.`),
    button(t`Go on where you were`, "words", () => page.places.go({ scene: "heard" })),
  ]);
  return {
    show(visited) {
      calm();
      strip.hidden = !visited;
      examples.hidden = visited;
    },
    /**
     * What somebody has kept and tapped is about one person and one joint, and so is every figure that comes of it. Whoever
     * writes something new on the first screen may mean another one: "Now for my husband: his hip hurts at night." The page
     * can't be certain of that in any language, so it asks. But nobody waits for that who needs help now.
     *
     * :return: a promise of true, as soon as they say yes. After a no the page starts again with the words in `box`, and
     *   nothing comes of the promise
     */
    async isStillTheSame(box) {
      if (await urgentSign(box.value, page.visit.finder.language).catch(() => true)) return true;
      return new Promise((goOn) => {
        const yes = () => {
          page.visit.saidOfTheSame = box.value.trim();
          calm();
          goOn(true);
        };
        ask(
          strip,
          [el("b", {}, isItStill(page)), SPACE, t`Starting again clears your answers and your sheet.`],
          button(t`Yes, go on`, "btn line small", yes),
          clearing(t`No, start again`, "btn small", strip, page, () => box.value),
        );
      });
    },
  };
}
