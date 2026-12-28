// Everything that was said on the page, by whom.

import { languageOf } from "./language.js";

/** Plain words as the parts of a caption. */
export const asParts = (text) => [{ type: "text", text }];

export class Transcript {
  /** [{ who: "visitor" | "guide" | "page", at, text | parts }], oldest first. */
  lines = [];
  #onLine;

  /** onLine(line) is called with each new one. */
  constructor(onLine) {
    this.#onLine = onLine;
  }

  /** The visitor has written this. */
  heard(text) {
    this.#add({ who: "visitor", text });
  }

  /** The guide or the page has said this. `more` goes into the line as well. */
  said(who, parts, more = {}) {
    this.#add({ who, ...more, parts });
  }

  #add(line) {
    const full = { at: new Date().toISOString(), ...line };
    this.lines.push(full);
    this.#onLine(full);
  }

  /** The visitor's last message, or "". */
  get lastWords() {
    return this.lines.findLast(({ who }) => who === "visitor")?.text ?? "";
  }

  /** Whether this was said since the visitor's last message. */
  has(text) {
    const from = this.lines.findLastIndex(({ who }) => who === "visitor") + 1;
    return this.lines.slice(from).some(({ parts = [] }) => parts.some((part) => part.text === text));
  }

  /** The language the visitor wrote in last, or null while it is not clear. */
  get language() {
    return this.lines
      .filter(({ who }) => who === "visitor")
      .reduce((known, { text }) => languageOf(text) ?? known, null);
  }
}
