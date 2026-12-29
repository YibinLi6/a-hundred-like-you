// A line from 0 to 100, and where on it a range lies. The words beside it say the same, so nobody hears it.

import { el } from "../../ui/dom.js";

/** { element, show([low, high]) } */
export function scale() {
  const bar = el("i");
  return {
    element: el("div", { class: "scale", "aria-hidden": "true" }, "0", el("span", {}, bar), "100"),
    show([low, high]) {
      bar.style.setProperty("--low", low);
      bar.style.setProperty("--high", Math.max(high, low + 1));
    },
  };
}
