// How colour gets onto the picture. People and the things around them are all drawn through these.
import { disc, taper } from "./shapes.js";

export let g; // the pen: a canvas context, or an SvgPen
let gap = 1.5,
  ground,
  plain = false,
  tracing = false; // width of the cut lines, in body units

/** From now on draw with `pen`. In silhouette mode everything joins into one path. */
export function take(pen, colour, width, silhouette) {
  g = pen;
  ground = colour;
  gap = width;
  plain = silhouette;
}

export const isPlain = () => plain;

/** A line in the colour of the ground along the present path, half of it outside. */
export function clear() {
  g.strokeStyle = ground;
  g.lineWidth = 2 * gap;
  g.lineJoin = g.lineCap = "round";
  g.stroke();
}

export function paint(colour, form, ...args) {
  if (plain) return form(...args);
  g.beginPath();
  form(...args);
  if (tracing) return clear();
  g.fillStyle = colour;
  g.fill();
}
/** Details inside the outline. A silhouette does without them. */
export const detail = (colour, form, ...args) => {
  if (!plain && !tracing) paint(colour, form, ...args);
};
/** Clears a thin line around the next form, as a paper cut would. The form itself is painted after it. */
export function cut(form, ...args) {
  if (plain) return;
  g.beginPath();
  form(...args);
  clear();
}
/** The same, and paints it. */
export function inlay(colour, form, ...args) {
  if (plain) return form(...args);
  cut(form, ...args);
  g.fillStyle = colour;
  g.fill();
}
/** Runs a drawing of several forms with one cut line around all of them. */
export function apart(draw, ...args) {
  if (!plain) {
    tracing = true;
    draw(...args);
    tracing = false;
  }
  draw(...args);
}
/** The outline of a line through [x, y, x, y, ...]. */
export function stroke(width, P) {
  for (let i = 0; i + 3 < P.length; i += 2) {
    taper(g, P[i], P[i + 1], width / 2, P[i + 2], P[i + 3], width / 2);
    if (i) disc(g, P[i], P[i + 1], width / 2);
  }
}
/** A line of cut-out or of a second colour inside the figure. */
export const rule = (colour, width, P) => detail(colour, stroke, width, P);
