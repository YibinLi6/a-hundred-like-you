// Keeps the visit over a reload, in this browser tab and nowhere else. Closing the tab ends it.

const ITEM = "hundred-visit", LANGUAGE = "hundred-language";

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
    } catch { /* there was nothing to forget */ }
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
