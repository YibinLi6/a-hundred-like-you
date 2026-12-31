// Keeps the visit over a reload, in this browser tab and nowhere else. Closing the tab ends it.

const ITEM = "hundred-visit",
  SHOWN = "hundred-shown",
  LANGUAGE = "hundred-language",
  WRITTEN = "hundred-written",
  TO_SEND = "hundred-to-send",
  NO_AI = "hundred-no-ai";
let last = null; // what this page kept last
let isOver = false; // after "Clear it" this page lives until the new one is there, and a desk may still answer

export const memory = {
  read() {
    try {
      return JSON.parse(sessionStorage.getItem(ITEM));
    } catch {
      return null; // no storage in this browser, or nothing kept
    }
  },
  keep(state) {
    if (isOver) return;
    try {
      const text = JSON.stringify(state);
      sessionStorage.setItem(ITEM, text);
      last = text;
    } catch {
      /* without storage a reload starts again, and everything else works */
    }
  },
  /** Whether another page in this tab has gone on with the visit since, or cleared it. */
  get isOld() {
    try {
      return sessionStorage.getItem(ITEM) !== last;
    } catch {
      return false;
    }
  },
  /**
   * Whether they have turned the AI off. It stays off when they start again, as the page stays in their language: what
   * they write next may be about somebody else, and no AI reads that before they turn one on.
   */
  get isAiOff() {
    const agents = this.read()?.agents;
    if (agents) return Boolean(agents.off);
    try {
      return sessionStorage.getItem(NO_AI) !== null;
    } catch {
      return false;
    }
  },
  /** Clears the visit. A new one can begin with `words`: they are sent as soon as the page is there again. */
  forget(words = "") {
    isOver = true;
    const { isAiOff } = this;
    try {
      for (const item of [ITEM, SHOWN, WRITTEN, TO_SEND, NO_AI]) sessionStorage.removeItem(item);
      if (isAiOff) sessionStorage.setItem(NO_AI, "yes");
      if (!words) return;
      sessionStorage.setItem(WRITTEN, words);
      sessionStorage.setItem(TO_SEND, "yes");
    } catch {
      /* there was nothing to forget */
    }
  },
  /**
   * The figure that was last on stage, for "Check our work", which counts it again: { question, about, match, people,
   * can, leftOut }.
   */
  get shown() {
    try {
      return JSON.parse(sessionStorage.getItem(SHOWN));
    } catch {
      return null;
    }
  },
  set shown(figure) {
    if (isOver) return;
    try {
      sessionStorage.setItem(SHOWN, JSON.stringify(figure));
    } catch {
      /* then that page counts without it */
    }
  },
  /** What stands in the first box when somebody leaves the page, and nobody has sent it. It comes back once. */
  putAside(words) {
    if (isOver) return;
    try {
      if (words) sessionStorage.setItem(WRITTEN, words);
      else sessionStorage.removeItem(WRITTEN);
    } catch {
      /* then they write it again */
    }
  },
  takeBack() {
    try {
      const words = sessionStorage.getItem(WRITTEN);
      sessionStorage.removeItem(WRITTEN);
      return words ?? "";
    } catch {
      return "";
    }
  },
  /** Whether those words are to be sent at once. It says so one time. */
  get isToSend() {
    try {
      const found = sessionStorage.getItem(TO_SEND) !== null;
      sessionStorage.removeItem(TO_SEND);
      return found;
    } catch {
      return false;
    }
  },
  /** The code of the language that the page turned into, or null. Whoever starts again still reads the same one. */
  get language() {
    try {
      return sessionStorage.getItem(LANGUAGE);
    } catch {
      return null;
    }
  },
  set language(code) {
    try {
      if (code) sessionStorage.setItem(LANGUAGE, code);
      else sessionStorage.removeItem(LANGUAGE);
    } catch {
      /* the page turns all the same */
    }
  },
};
