// Many people double-click everything, a shaking finger taps twice, a stiff one holds a key down. By
// then something else can stand in that place ("Please stop" where "Send" was), or what was just
// chosen is given up again. So it counts once.

const SOON = 500; // ms between two taps of a finger
const SLOW = 1000; // ms. A stiff hand needs longer, also with a mouse. Until then it counts only if the same button is still there
const NEAR = 30; // px

const CONTROL = "a, button, input, label, select, summary, textarea, [role=button]";
/** What somebody presses who taps there: a button, a link, or null for nothing of that kind. */
const controlAt = (x, y) => document.elementFromPoint(x, y)?.closest(CONTROL) ?? null;

/** From now on a double click, a double tap and a key held down count once inside `element`. */
export function countOnce(element) {
  const drop = (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  let last = { at: -Infinity, x: 0, y: 0, control: null }, isSoon = false, isSlow = false;
  // The browser counts the quick clicks of a mouse by itself, but not the taps of a finger.
  element.addEventListener("pointerdown", ({ pointerType, timeStamp, clientX, clientY }) => {
    const since = timeStamp - last.at, isNear = Math.hypot(clientX - last.x, clientY - last.y) < NEAR;
    isSoon = isNear && since < SOON && pointerType !== "mouse";
    isSlow = isNear && since < SLOW && controlAt(last.x, last.y) !== last.control;
  }, true);
  element.addEventListener("click", (event) => {
    const { detail, timeStamp: at, clientX: x, clientY: y } = event;
    if (!detail) return; // made by a key or by a script
    if (isSoon || detail > 1) last.at = at; // a third tap right after it is one of the same
    if (isSoon || isSlow || detail > 1) drop(event);
    else last = { at, x, y, control: controlAt(x, y) };
  }, true);
  element.addEventListener("keydown", (event) => { if (event.repeat && event.key === "Enter") drop(event); }, true);
}
