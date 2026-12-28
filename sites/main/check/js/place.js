// Whoever follows a link to one part of the page should stand in front of it. The parts above it grow
// while their numbers come in, and not every browser makes up for that.

/** Anything a visitor does to move by themselves. */
const MOVES = ["wheel", "touchstart", "pointerdown", "keydown"];

/**
 * Keeps the part that the address names at the top, until the visitor moves. It looks at the page's height in
 * every frame. A ResizeObserver on something this large would give errors: see watch() in frames.js.
 *
 * :return: a function to call when nothing will grow any more
 */
export function keepPlace() {
  const main = document.querySelector("main");
  let target,
    height = 0,
    frame;
  const look = () => {
    frame = requestAnimationFrame(look);
    if (main.offsetHeight === height) return;
    height = main.offsetHeight;
    target.scrollIntoView({ behavior: "instant" });
  };
  const letGo = () => cancelAnimationFrame(frame);
  const aim = () => {
    letGo();
    target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    if (target) frame = requestAnimationFrame(look);
  };
  addEventListener("hashchange", aim);
  for (const move of MOVES) addEventListener(move, letGo, { capture: true, passive: true });
  aim();
  return () => {
    letGo();
    removeEventListener("hashchange", aim);
    for (const move of MOVES) removeEventListener(move, letGo, { capture: true });
  };
}
