// "Why 256 hospitals?", the part of the answer. The window behind the line on top leads to it (asking.js). What stands there
// (many-people.js) is fetched with the first answer.

import { el, fill } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { isExample } from "../early.js";

export function many(page) {
  const title = el("h2", { class: "t-title", tabindex: "-1" }),
    element = el("section", { class: "part why-many folded", id: "many" }, title); // a phone shows it once somebody taps the link
  let below = null,
    latest = null; // the answer that is shown now

  return {
    element,
    /** A phone shows it only once somebody asks for it. */
    unfold: () => element.classList.remove("folded"),
    async draw(shown) {
      const { desks } = shown.answer;
      latest = shown;
      element.hidden = desks < 2;
      fill(title, t`Why ${desks} hospitals?`);
      try {
        const { manyPeople } = await import("./many-people.js");
        below ??= manyPeople(page, { part: element, proof: isExample ? "check/?example" : "check/" });
      } catch {
        element.hidden = true; // the answer is whole without it
        return;
      }
      if (shown === latest) below.draw(shown);
    },
  };
}
