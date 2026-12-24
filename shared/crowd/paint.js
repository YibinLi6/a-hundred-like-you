// How a whole crowd is painted, those further back first. On the screen, in SVG and on paper alike.
import { FRAME, joints } from "./body.js";
import { figure } from "./figure.js";
import { tints } from "./people.js";
import { SvgPen } from "./pen.js";

const S = new Float64Array(FRAME);
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const hex = (v) => Math.round(v).toString(16).padStart(2, "0");
const blend = (a, b, t) => { const p = rgb(a), q = rgb(b); return `#${p.map((v, i) => hex(v + (q[i] - v) * t)).join("")}`; };

const isColour = (value) => typeof value === "string" && value[0] === "#";
/** The colours of a moment between two scenes. What only the old one has a colour for keeps it until it is put away. */
export function between(from, to, t) {
  const mixed = { ...from, ...to };
  for (const key in from) {
    const a = from[key], b = to[key];
    if (isColour(a) && isColour(b)) mixed[key] = blend(a, b, t);
    else if (isColour(a?.[0]) && isColour(b?.[0])) mixed[key] = b.map((colour, i) => blend(a[i % a.length], colour, t));
  }
  return mixed;
}

const strong = new WeakMap();
/**
 * The same scene with its three groups further apart, for people who need more contrast. On a dark
 * ground there is a lot of room above it, and the light ones must not outshine the counted ones. There
 * nothing darker can be told from the ground, so the plain figures have a light line around them.
 */
export function bolder(scene) {
  if (!strong.has(scene)) {
    const [r, g, b] = rgb(scene.ground), dark = 0.3 * r + 0.59 * g + 0.11 * b < 128, pale = blend(scene.pale, "#FFFFFF", dark ? 0.35 : 0.65);
    strong.set(scene, { ...scene, quiet: blend(scene.quiet, "#000000", dark ? 0.35 : 0.4), pale, ...(dark && { line: pale }) });
  }
  return strong.get(scene);
}

/** The gaps stay visible when people are small, and stay thin when they are large. */
export const gapAt = (scale) => Math.min(2.2, Math.max(1.5, 1.1 / scale));

const colours = new WeakMap(); // person -> { scene, tint }
/** The colours of a person in a scene, worked out once. */
export function tintsOf(who, scene) {
  let known = colours.get(who);
  if (known?.scene !== scene) colours.set(who, (known = { scene, tint: tints(who, scene) }));
  return known.tint;
}

function settle(pen, item, d) {
  const scale = item.k * item.who.tall;
  joints(item.who.body, item.pose, S);
  pen.setTransform(scale * d, 0, 0, scale * d, item.x * d, item.y * d);
  return gapAt(scale * d > 0.6 ? scale : scale * d);
}

function drawEdge(pen, item, tint, d) {
  const gap = settle(pen, item, d);
  figure(pen, item.who, S, tint, { gap, hold: item.hold, silhouette: tint.ground, edge: true });
}

/** One of two colours, or something between them. The ends stay as they are, also if they are no colours. */
const part = (a, b, t) => (t <= 0.02 ? a : t >= 0.98 ? b : blend(a, b, t));

/**
 * The colours of somebody whose own ones show only in part. `tone` is how much of them, the rest is
 * one plain tone for the whole person: the quiet one, or with `pale` the light one of those who find
 * it harder. The gaps stay open, so that one can see the arms and legs, and how they manage.
 */
export function faint(tint, scene, { tone = 0, pale = 1 } = {}) {
  const plain = part(scene.quiet, scene.pale, pale), window = part(scene.quiet, tint.ground, pale), mixed = { ground: tint.ground, bloom: tint.bloom.map((colour) => part(plain, colour, tone)) };
  for (const key in tint) mixed[key] ??= part(key === "glass" ? window : plain, tint[key], tone);
  return mixed;
}

/** The colours of somebody who is a flat shape. On paper the shape is empty, with a dark `line` around it. */
export const flat = (tint, { line }) => (line ? { ...tint, ground: line } : tint);

/** With neither colours nor the light tone people are a flat shape. */
function paintPerson(pen, item, tint, d, scene) {
  const { hold, tone, pale = 0, joined } = item;
  if (tone < 0.02 && pale < 0.02) return figure(pen, item.who, S, flat(tint, scene), { gap: settle(pen, item, d), hold, silhouette: scene.quiet, edge: !joined });
  if (!joined) drawEdge(pen, item, tint, d);
  figure(pen, item.who, S, tone < 0.98 ? faint(tint, scene, { tone, pale }) : tint, { gap: settle(pen, item, d), hold });
}

/** What people stand on has its own place, so that it stays there while they walk. */
function drawUnder(pen, { who, under }, tint, d, scene) {
  settle(pen, { who, ...under }, d);
  const dim = (colour) => blend(scene.ground, colour, 0.3 + 0.7 * under.tone);
  figure(pen, who, S, under.tone < 0.98 ? { ...tint, seat: dim(tint.seat), accent: dim(tint.accent) } : tint, { only: under });
}

/**
 * A picture of somebody who stands still, so that they need not be drawn anew in every frame. It
 * lands on whole pixels, exactly where the person would.
 */
export function print(item, scene, d) {
  const tint = tintsOf(item.who, scene), ruler = new SvgPen(0, 0), pad = Math.ceil(3 * item.k * d) + 1;
  paintPerson(ruler, item, tint, d, scene);
  const [l, t, r, b] = ruler.bounds.map(Math.round), x = l - pad, y = t - pad, image = document.createElement("canvas");
  image.width = r - x + pad; image.height = b - y + pad;
  paintPerson(image.getContext("2d"), { ...item, x: item.x - x / d, y: item.y - y / d }, tint, d, scene);
  return { image, x, y };
}
function paste(pen, { print: { image, x, y } }) { pen.setTransform(1, 0, 0, 1, 0, 0); pen.drawImage(image, x, y); }

/** Paints everybody, those further back first. `scene` gives the colours, `density` pixels per unit. */
export function paintCrowd(pen, items, scene, density = 1) {
  const list = [];
  for (const item of items) {
    const tint = tintsOf(item.who, scene);
    if (item.under) list.push([item.under.z - item.k * 7, drawUnder, item, tint]);
    if (item.joined) list.push([item.z - item.k * 7, drawEdge, item, tint]);
    list.push([item.z, item.print ? paste : paintPerson, item, tint]);
  }
  list.sort((a, b) => a[0] - b[0]);
  for (const [, draw, item, tint] of list) draw(pen, item, tint, density, scene);
}
