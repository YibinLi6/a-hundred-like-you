// Draws the people of every line on the page. Only what is near the screen is drawn, and it is drawn
// again when the window changes its width.

import { drawLine } from "./line.js";

const widths = new WeakMap();
const resized = new ResizeObserver((entries) => {
  for (const {
    target,
    contentRect: { width },
  } of entries) {
    if (widths.get(target) === width) continue;
    widths.set(target, width);
    drawLine(target);
  }
});
const near = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries)
      isIntersecting ? resized.observe(target) : resized.unobserve(target);
  },
  { rootMargin: "800px" },
);

/** Draws a line as soon as it is near the screen. */
export const watch = (line) => near.observe(line);

document.querySelectorAll(".hundred").forEach(watch);
