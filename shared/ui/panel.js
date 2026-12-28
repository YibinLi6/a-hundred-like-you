// The dark floor of a page can rise and cover it: for settings, for a list, for a question that
// needs an answer. It is a <dialog>, so the browser keeps the keyboard inside, Escape closes it, and
// the focus goes back to where it was.

import { el } from "./dom.js";
import { t } from "./translate.js";

/**
 * Makes a panel. `name` is its class and the start of its ids. A `half` panel leaves the upper part
 * of the page in sight. Returns { element, title, body, open(), close() }.
 */
export function panel({ name, title: words, half = false, close = t`Close`, onClose = () => {} }) {
  const title = el("h2", { class: "t-title", id: `${name}-title`, tabindex: "-1" }, words);
  const body = el("div", { class: "panel-body" });
  const shut = close && el("button", { class: "words", type: "button", onClick: () => element.close() }, close);
  const element = el(
    "dialog",
    { class: `panel floor ${name}${half ? " half" : ""}`, "aria-labelledby": title.id },
    el("div", { class: "panel-head" }, title, shut),
    body,
  );
  element.addEventListener("close", onClose);
  document.body.append(element);
  return {
    element,
    title,
    body,
    open() {
      if (!element.open) element.showModal();
      element.scrollTop = 0;
      title.focus({ preventScroll: true });
    },
    close: () => element.close(),
  };
}
