// Keeps the visit over a reload, in this browser tab and nowhere else. Closing the tab ends it.

const ITEM = "hundred-visit", SHOWN = "hundred-shown", LANGUAGE = "hundred-language";

export const memory = {
  read() {
    try {
      return JSON.parse(sessionStorage.getItem(ITEM));
    } catch {
      return null; // no storage in this browser, or nothing kept
    }
  },
  keep(state) {
    try {
      sessionStorage.setItem(ITEM, JSON.stringify(state));
    } catch { /* without storage a reload starts again, and everything else works */ }
  },
  forget() {
    try {
      sessionStorage.removeItem(ITEM);
      sessionStorage.removeItem(SHOWN);
    } catch { /* there was nothing to forget */ }
  },
  /**
   * The figure that was last on stage, for "Check our work", which counts it again: { question, about, match, people,
   * can, leftOut }. An example's as well: whoever comes from there wants to check that one.
   */
  get shown() {
    try {
      return JSON.parse(sessionStorage.getItem(SHOWN));
    } catch {
      return null;
    }
  },
  set shown(figure) {
    try {
      sessionStorage.setItem(SHOWN, JSON.stringify(figure));
    } catch { /* then that page counts without it */ }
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
    } catch { /* the page turns all the same */ }
  },
};
