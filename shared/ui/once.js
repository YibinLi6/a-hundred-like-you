// Many people double-click everything, a shaking finger taps twice, a stiff one holds a key down. By
// then something else can stand in that place ("Please stop" where "Send" was), or what was just
// chosen is given up again. So it counts once.

const SOON = 500; // ms between two taps of a finger
// A stiff hand needs longer. So long a second one counts only if the same button is still there, with the same words on it:
const SLOW = 1000; // ms for a finger,
const QUICK = 600; // ms for a mouse. Whoever knows the way clicks the next answer soon, and has to get it
const CAREFUL = "[data-careful]"; // but a button that sends something, stops it, clears it or takes it back always waits the whole second
const NEAR = 30; // px
/** With these a visitor pushes the page on, by a mouse's wheel or with a finger. When the page moves by itself, none of them comes. */
const PUSHES = ["wheel", "pointercancel"];

const CONTROL = "a, button, input, label, select, summary, textarea, [role=button]";
/** What somebody presses who taps there: { control, words }. The control is a button, a link, or null for nothing of that kind. */
function pressedAt(x, y) {
  const control = document.elementFromPoint(x, y)?.closest(CONTROL) ?? null;
  return { control, words: control?.textContent };
}

/** From now on a double click, a double tap and a key held down count once inside `element`. */
export function countOnce(element) {
  const drop = (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  let last = { at: -Infinity, x: 0, y: 0, control: null, words: "", isOver: false },
    isSoon = false,
    isSlow = false;
  // Whoever pushes the page on is done with their last press. The next one means what has come to that place by then.
  for (const push of PUSHES)
    addEventListener(
      push,
      () => {
        last.isOver = true;
      },
      { capture: true, passive: true },
    );
  // The browser counts the quick clicks of a mouse by itself, but not the taps of a finger.
  element.addEventListener(
    "pointerdown",
    ({ pointerType, timeStamp, clientX, clientY }) => {
      const since = timeStamp - last.at,
        isNear = Math.hypot(clientX - last.x, clientY - last.y) < NEAR,
        isMouse = pointerType === "mouse";
      isSoon = isNear && since < SOON && !isMouse;
      isSlow =
        isNear &&
        since < SLOW &&
        ((!last.isOver && (!isMouse || since < QUICK)) ||
          Boolean(pressedAt(clientX, clientY).control?.matches(CAREFUL)));
      if (!isSlow) return;
      const { control, words } = pressedAt(last.x, last.y);
      isSlow = control !== last.control || words !== last.words;
    },
    true,
  );
  element.addEventListener(
    "click",
    (event) => {
      const { detail, timeStamp: at, clientX: x, clientY: y } = event;
      if (!detail) return; // made by a key or by a script
      if (isSoon || detail > 1) last.at = at; // a third tap right after it is one of the same
      if (isSoon || isSlow || detail > 1) drop(event);
      else last = { at, x, y, ...pressedAt(x, y) };
    },
    true,
  );
  element.addEventListener(
    "keydown",
    (event) => {
      if (event.repeat && event.key === "Enter") drop(event);
    },
    true,
  );
}
