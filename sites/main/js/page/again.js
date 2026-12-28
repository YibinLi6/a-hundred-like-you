// Going on where somebody was, and starting again. That can't be taken back, so it takes two taps.

import { el, fill } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";

const button = (label, look, onClick) => el("button", { class: look, type: "button", onClick }, label);

/**
 * Keeps the button "Start again" in `place`, behind what `before()` returns. The first tap asks, and
 * only the second clears the visit. The function it returns brings the button back.
 */
export function startingAgain(place, page, before = () => []) {
  const calm = () => fill(place, before(), button(t`Start again`, "words", ask));
  function ask() {
    const says = el(
      "p",
      { id: `${place.id}-says`, tabindex: "-1" },
      t`This clears everything you said and tapped, and your sheet.`,
    );
    const clear = button(t`Clear it`, "btn small", () => page.startAgain());
    clear.setAttribute("aria-describedby", says.id);
    clear.dataset.careful = "";
    // Where the finger still is stands the button that does no harm. And the question has the focus, not a button:
    // whoever presses Enter twice would have cleared everything before they could read what that means.
    fill(
      place,
      says,
      el(
        "div",
        { class: "do" },
        button(t`Keep it`, "btn line small", () => {
          calm();
          place.lastChild.focus();
        }),
        clear,
      ),
    );
    place.scrollIntoView({ block: "nearest" });
    says.focus({ preventScroll: true });
  }
  calm();
  return calm;
}

/** The strip on the first screen for somebody who comes back in the same tab. Returns show(visited). */
export function comingBack(page) {
  const strip = document.getElementById("again"),
    examples = document.getElementById("examples-strip");
  const calm = startingAgain(strip, page, () => [
    el("p", {}, t`You were here before, in this tab.`),
    button(t`Go on where you were`, "words", () => page.places.go({ scene: "heard" })),
  ]);
  return (visited) => {
    calm();
    strip.hidden = !visited;
    examples.hidden = visited;
  };
}
