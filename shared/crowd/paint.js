// How a whole crowd is painted, those further back first. On the screen, in SVG and on paper alike.
import { FRAME, joints } from "./body.js";
import { figure } from "./figure.js";
import { HAIR, SKIN, tints } from "./people.js";
import { Ruler } from "./pen.js";

const S = new Float64Array(FRAME);
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const hex = (v) => Math.round(v).toString(16).padStart(2, "0");
const blend = (a, b, t) => {
  const p = rgb(a),
    q = rgb(b);
  return `#${p.map((v, i) => hex(v + (q[i] - v) * t)).join("")}`;
};

const isColour = (value) => typeof value === "string" && value[0] === "#";
/** The colours of a moment between two scenes. What only the old one has a colour for keeps it until it is put away. */
export function between(from, to, t) {
  const mixed = { ...from, ...to };
  for (const key in from) {
    const a = from[key],
      b = to[key];
    if (isColour(a) && isColour(b)) mixed[key] = blend(a, b, t);
    else if (isColour(a?.[0]) && isColour(b?.[0])) mixed[key] = b.map((colour, i) => blend(a[i % a.length], colour, t));
  }
  return mixed;
}

const WHITE = "#FFFFFF",
  BLACK = "#000000",
  strong = new WeakMap();
const brightness = (colour) => {
  const [r, g, b] = rgb(colour);
  return 0.3 * r + 0.59 * g + 0.11 * b;
};
/**
 * The same scene with its three groups further apart, for people who need more contrast. On a dark
 * ground there is a lot of room above it, and the light ones must not outshine the counted ones. There
 * nothing darker can be told from the ground, so those in the shade have a light line around them. Where
 * they are lighter than the ground anyway, that line is all they need.
 */
export function bolder(scene) {
  if (!strong.has(scene)) {
    const { ground, quiet } = scene,
      dark = brightness(ground) < 128,
      light = brightness(quiet) > brightness(ground);
    const pale = blend(scene.pale, WHITE, light ? 0.2 : dark ? 0.35 : 0.65),
      deeper = (colour, by = dark ? 0.35 : 0.44) => blend(colour, BLACK, by);
    // Faces that are lighter than the clothes around them get lighter still. The dark ones on a light ground get darker, and their clothes only half as much.
    const shade = light
      ? scene.shade
      : scene.shade.map((colour, i) =>
          i > 8
            ? dark
              ? colour
              : deeper(colour)
            : dark || i < 6
              ? i % 3
                ? deeper(colour)
                : blend(colour, WHITE, 0.4)
              : deeper(colour, i > 6 ? 0.2 : 0.44),
        );
    strong.set(scene, {
      ...scene,
      quiet: light ? blend(quiet, WHITE, 0.12) : deeper(quiet),
      pale,
      shade,
      ...(dark && { line: pale }),
    });
  }
  return strong.get(scene);
}

/** The gaps stay visible when people are small, and stay thin when they are large. */
export const gapAt = (scale) => Math.min(2.2, Math.max(1.5, 1.1 / scale));

const colours = new WeakMap(); // person -> { scene, own, shade, half }
/** The colours of a person in a scene, worked out once: their `own`, or those in the `shade` or in `half` light. */
export function tintsOf(who, scene, light = "own") {
  let known = colours.get(who);
  if (known?.scene !== scene) colours.set(who, (known = { scene, own: tints(who, scene) }));
  return (known[light] ??= LIGHTS[light](who, known.own, scene));
}

/** Somebody's colours, all in one plain tone. */
const plain = (own, tone) => ({
  ...Object.fromEntries(Object.keys(own).map((key) => [key, tone])),
  ground: own.ground,
  bloom: own.bloom.map(() => tone),
});

/** Somebody in few tones: two for the clothes above the waist, and the `rest` for all that has none of its own. */
function few(who, own, { skin, hair, line, cloth: [one, other], rest }) {
  const [top, more] = who.dye[0] % 2 ? [other, one] : [one, other];
  return {
    ...plain(own, rest),
    skin,
    lens: skin,
    stocking: who.bare ? skin : rest,
    hair,
    line,
    top,
    inner: more,
    trim: more,
    hat: more,
    pattern: more,
    bottom: who.top.kind === "sari" ? more : rest,
  };
}
/** Where the three colours begin that a scene's `shade` has for somebody's face and clothes: light, brown and dark skin have their own. */
const faceOf = (who) => 3 * (SKIN.indexOf(who.skin) >> 1);
const HAIRS = Object.values(HAIR);

const LIGHTS = {
  /**
   * Whoever is not counted stands in the shade. They keep their hair, their hat, their glasses and the cut of their
   * clothes, in a few tones near the ground. Trousers, skirts and whatever they sit on have the plain tone.
   */
  shade(who, own, { quiet, shade }) {
    if (!shade) return plain(own, quiet);
    const at = faceOf(who),
      [skin, ...cloth] = shade.slice(at, at + 3);
    return few(who, own, { skin, hair: shade[9 + HAIRS.indexOf(who.hairColour)], line: cloth[1], cloth, rest: quiet });
  },
  /** Whoever does it with more trouble stands in half light, all in the light tone and what lies next to it. */
  half(who, own, { ground, pale, shade }) {
    const tint =
      !shade || !isColour(pale)
        ? plain(own, pale)
        : few(who, own, {
            skin: blend(shade[faceOf(who)], WHITE, 0.35),
            hair: blend(pale, own.hair, 0.4),
            line: blend(pale, BLACK, 0.45),
            cloth: [blend(pale, ground, 0.16), blend(pale, WHITE, 0.16)],
            rest: pale,
          });
    return { ...tint, glass: own.ground };
  },
};

function settle(pen, item, d) {
  const scale = item.k * item.who.tall;
  joints(item.who.body, item.pose, S);
  pen.setTransform(scale * d, 0, 0, scale * d, item.x * d, item.y * d);
  return gapAt(scale * d > 0.6 ? scale : scale * d);
}

/** Everybody has a thin edge around them in the colour of the ground, or whoever stands in the shade in that of the scene's `line`. */
function drawEdge(pen, item, tint, d, { line = tint.ground }) {
  const gap = settle(pen, item, d),
    { tone, pale = 0 } = item;
  figure(
    pen,
    item.who,
    S,
    { ...tint, ground: part(line, tint.ground, Math.max(tone, pale)) },
    { gap, hold: item.hold, silhouette: tint.ground, edge: true },
  );
}

/** One of two colours, or something between them. The ends stay as they are, also if they are no colours. */
const part = (a, b, t) => (t <= 0.02 ? a : t >= 0.98 ? b : blend(a, b, t));

/** Somebody's colours between two lights. */
function mixed(from, to, t) {
  if (t <= 0.02 || t >= 0.98) return t < 0.5 ? from : to;
  const all = { ground: to.ground, bloom: to.bloom.map((colour, i) => blend(from.bloom[i], colour, t)) };
  for (const key in to) all[key] ??= part(from[key], to[key], t);
  return all;
}

/** Somebody is in the shade, or by `pale` on the way to half light, or by `tone` on the way to their own colours. */
const lit = (who, scene, { tone, pale = 0 }) =>
  tone >= 0.98
    ? tintsOf(who, scene)
    : mixed(
        pale >= 0.98
          ? tintsOf(who, scene, "half")
          : mixed(tintsOf(who, scene, "shade"), tintsOf(who, scene, "half"), pale),
        tintsOf(who, scene),
        tone,
      );

/** The colours of somebody who is a flat shape. On paper the shape is empty, with a dark `line` around it. */
export const flat = (tint, { line }) => (line ? { ...tint, ground: line } : tint);

/** In a scene without `shade` whoever is not counted is a flat shape. */
function paintPerson(pen, item, tint, d, scene) {
  const { who, hold, tone, pale = 0, joined } = item;
  if (tone < 0.02 && pale < 0.02 && !scene.shade)
    return figure(pen, who, S, flat(tint, scene), {
      gap: settle(pen, item, d),
      hold,
      silhouette: scene.quiet,
      edge: !joined,
    });
  if (!joined) drawEdge(pen, item, tint, d, scene);
  figure(pen, who, S, lit(who, scene, item), { gap: settle(pen, item, d), hold });
}

/** What people stand on has its own place, so that it stays there while they walk. */
function drawUnder(pen, { who, under }, tint, d, scene) {
  settle(pen, { who, ...under }, d);
  const dim = (colour) => blend(scene.ground, colour, 0.3 + 0.7 * under.tone);
  figure(pen, who, S, under.tone < 0.98 ? { ...tint, seat: dim(tint.seat), accent: dim(tint.accent) } : tint, {
    only: under,
  });
}

/**
 * A picture of somebody who stands still, so that they need not be drawn anew in every frame. It
 * lands on whole pixels, exactly where the person would, and can be put anywhere else: { image, x, y, k },
 * with the way from their place to its corner, and their size in it, all in pixels.
 */
export function print(item, scene, d) {
  const { who, hold, k } = item,
    tint = tintsOf(who, scene),
    ruler = new Ruler(),
    pad = Math.ceil(3 * k * d) + 1;
  figure(ruler, who, S, tint, { gap: settle(ruler, item, d), hold });
  const [l, t, r, b] = ruler.box.map(Math.round),
    x = l - pad,
    y = t - pad,
    image = document.createElement("canvas");
  image.width = r - x + pad;
  image.height = b - y + pad;
  paintPerson(image.getContext("2d"), { ...item, x: item.x - x / d, y: item.y - y / d }, tint, d, scene);
  return { image, x: x - item.x * d, y: y - item.y * d, k: k * d };
}
/** Puts the picture of somebody where they are now. One may see it only in part: `clear` goes from 0 to 1. */
function paste(pen, { print, x, y, k, clear = 1 }, tint, d) {
  const { image } = print,
    size = (k * d) / print.k;
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.globalAlpha = clear;
  pen.drawImage(
    image,
    Math.round(x * d + print.x * size),
    Math.round(y * d + print.y * size),
    image.width * size,
    image.height * size,
  );
  pen.globalAlpha = 1;
}

/** Paints everybody, those further back first. `scene` gives the colours, `density` pixels per unit. */
export function paintCrowd(pen, items, scene, density = 1) {
  const list = [];
  for (const item of items) {
    const tint = item.print && !item.under && !item.joined ? null : tintsOf(item.who, scene);
    if (item.under) list.push([item.under.z - item.k * 7, drawUnder, item, tint]);
    if (item.joined) list.push([item.z - item.k * 7, drawEdge, item, tint]);
    list.push([item.z, item.print ? paste : paintPerson, item, tint]);
  }
  list.sort((a, b) => a[0] - b[0]);
  for (const [, draw, item, tint] of list) draw(pen, item, tint, density, scene);
}
