// The end of an answer: a wide band in the colours of what comes next.

import { el, fill } from "../../ui/dom.js";
import { colours, person } from "./figures.js";

export function onward(page) {
  const button = el("button", { type: "button" });
  const element = el("section", { class: "onward" }, button);
  return {
    element,
    draw({ question }) {
      const { place, say } = page.after(question.id);
      const next = page.visit.questions.get(place.question);
      element.classList.toggle("paper-next", !next);
      element.removeAttribute("style");
      if (next) for (const [key, colour] of Object.entries(colours(next.scene))) element.style.setProperty(key, colour);
      fill(button, el("span", { class: "t-title" }, say), next && person(next, { size: 260 }));
      button.onclick = () => page.places.go(place);
    },
  };
}
