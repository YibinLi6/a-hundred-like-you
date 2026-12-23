// Whoever follows a link to one part of the page should stand in front of it. The parts above it grow
// while their numbers come in, and not every browser makes up for that.

/** Anything a visitor does to move by themselves. */
const MOVES = ["wheel", "touchstart", "pointerdown", "keydown"];

/**
 * Keeps the part that the address names at the top, until the visitor moves.
 *
 * :return: a function to call when nothing will grow any more
 */
export function keepPlace() {
  let target;
  const aim = () => { target = location.hash ? document.getElementById(location.hash.slice(1)) : null; };
  const letGo = () => { target = null; };
  const watch = new ResizeObserver(() => target?.scrollIntoView({ behavior: "instant" }));
  watch.observe(document.querySelector("main"));
  addEventListener("hashchange", aim);
  for (const move of MOVES) addEventListener(move, letGo, { capture: true, passive: true });
  aim();
  return () => {
    watch.disconnect();
    removeEventListener("hashchange", aim);
    for (const move of MOVES) removeEventListener(move, letGo, { capture: true });
  };
}
