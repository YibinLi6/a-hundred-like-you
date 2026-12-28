// Files the visitor can keep or hand on. They are made in the page and saved by the browser.

import { el } from "../../../ui/dom.js";

/** A row for one file: its name, what it is for, and a button that saves it. */
export function fileRow({ name, about, text, type = "application/json" }) {
  return el(
    "li",
    { class: "file-row" },
    el("div", {}, el("h3", { class: "t-label" }, name), el("p", {}, about)),
    el(
      "button",
      { class: "btn small", type: "button", onclick: () => save(name, text(), type) },
      "Save",
      el("span", { class: "ears" }, ` ${name}`),
    ),
  );
}

function save(name, text, type) {
  const address = URL.createObjectURL(new Blob([text], { type }));
  const link = el("a", { href: address, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(address), 60_000); // some browsers read it only a little later
}
