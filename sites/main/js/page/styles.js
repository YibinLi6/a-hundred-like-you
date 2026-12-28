// Styles for a part of the page that not everybody sees. They come with its code, when somebody opens it.

import { el } from "../../ui/dom.js";

/** Adds a stylesheet and resolves when it is there. After a failure the next call can try again. */
export function addStyles(href) {
  const link = el("link", { rel: "stylesheet", href });
  const here = new Promise((done, failed) => {
    link.addEventListener("load", done, { once: true });
    link.addEventListener("error", () => failed(new Error(`${href} did not load`)), { once: true });
  });
  document.head.append(link);
  return here.catch((error) => {
    link.remove();
    throw error;
  });
}
