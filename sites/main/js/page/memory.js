// Keeps the visit over a reload, in this browser tab and nowhere else. Closing the tab ends it.

const ITEM = "hundred-visit";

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
};
