// Draws a line through what was struck, so that everybody notices: who sees the page, and who hears it.

import { crossedOutIn, noteIn } from "./words.js";

export { noteIn };

const STRUCK = /~~+([^~]+)~~+/;
// Most screen readers read a word with a line through it like any other. So the words "Crossed out" stand before it,
// where nobody sees them. Whoever copies the answer copies them as well.
const ONLY_HEARD = `display: inline-block; width: 1px; height: 1px; margin-right: -1px; overflow: hidden;
  clip-path: inset(50%); white-space: nowrap`;

function lineThrough(text, language) {
  const line = document.createElement("s"),
    heard = document.createElement("span");
  heard.style.cssText = ONLY_HEARD;
  heard.textContent = `${crossedOutIn(language)}:\u00a0`;
  line.append(heard, text);
  return line;
}

/** Makes lines of the "~~£11.99~~" in the answers of a chat. */
export function drawLines(chat, language) {
  for (const texts = document.createTreeWalker(chat, NodeFilter.SHOW_TEXT); texts.nextNode();) {
    const text = texts.currentNode,
      found = STRUCK.exec(text.data);
    if (!found || text.parentElement.closest(".ns-msg.user")) continue;
    const rest = text.splitText(found.index);
    rest.data = rest.data.slice(found[0].length);
    rest.before(lineThrough(found[1], language));
  }
}

/**
 * Shows a checked text anywhere on your page.
 *
 * :param element: what holds it. What was there before is gone
 * :param parts: what check() gave you
 */
export function show(element, parts, language = "en") {
  const struck = parts.filter(({ type }) => type === "struck");
  element.replaceChildren(...parts.map(({ type, text }) => (type === "struck" ? lineThrough(text, language) : text)));
  if (struck.length) element.append(document.createElement("br"), noteIn(language, struck));
}
