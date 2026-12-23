// Many people double-click everything, a shaking finger taps twice, a stiff one holds a key down. By
// then something else can stand in that place ("Please stop" where "Send" was), or what was just
// chosen is given up again. So it counts once.

const SOON = 500; // ms between two taps of a finger
const NEAR = 30; // px

/** From now on a double click, a double tap and a key held down count once inside `element`. */
export function countOnce(element) {
  const drop = (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  let last = { at: -Infinity, x: 0, y: 0 }, again = false;
  // The browser counts the clicks of a mouse by itself, but not the taps of a finger.
  element.addEventListener("pointerdown", ({ pointerType, timeStamp, clientX, clientY }) => {
    again = pointerType !== "mouse" && timeStamp - last.at < SOON && Math.hypot(clientX - last.x, clientY - last.y) < NEAR;
  }, true);
  element.addEventListener("click", (event) => {
    const { detail, timeStamp: at, clientX: x, clientY: y } = event;
    if (!detail) return; // made by a key or by a script
    last = { at, x, y };
    if (again || detail > 1) drop(event);
  }, true);
  element.addEventListener("keydown", (event) => { if (event.repeat && event.key === "Enter") drop(event); }, true);
}
