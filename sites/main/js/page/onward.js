// The end of an answer: a wide band in the colours of what comes next. After the last one that is a page for the
// appointment, and beside it one for the fridge.

import { el, fill } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { colours, person } from "./figures.js";

export function onward(page) {
  const button = el("button", { type: "button" });
  const fridge = el(
    "button",
    { class: "btn line", type: "button", onClick: () => page.places.go({ scene: "sheet", view: "fridge" }) },
    t`One for the fridge, too`,
  );
  const element = el("section", { class: "onward" }, button, fridge);
  return {
    element,
    /** `small` is a button that says the same at another place. */
    draw({ question }, small = null) {
      const { place, say } = page.after(question.id);
      const next = page.visit.questions.get(place.question);
      element.classList.toggle("paper-next", !next);
      fridge.hidden = Boolean(next);
      element.removeAttribute("style");
      if (next) for (const [key, colour] of Object.entries(colours(next.scene))) element.style.setProperty(key, colour);
      fill(button, el("span", { class: "t-title" }, say), next && person(next, { size: 260 }));
      if (small) fill(small, say);
      for (const one of [button, small]) if (one) one.onclick = () => page.places.go(place);
    },
  };
}
