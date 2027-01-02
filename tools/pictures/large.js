// What somebody needs who is drawn as large as a poster: fingers, socks, a scarf, and soft lines between arm and
// body where the small ones have gaps. Everything is in body units, beside the joints of a pose.

import { ANKLE, FRAME, HEAD, HIP, KNEE, L, NECK, PALM, R, WRIST, joints, pose } from "/shared/crowd/body.js";
import { drawPerson, POSES } from "/shared/crowd/draw.js";

/** Adds a pose seen exactly from the side. `angles` are those of shared/crowd/body.js. */
export function addPose(name, angles, hold = null) {
  const flat = { yaw: 0, outR: 0, inR: 0, outL: 0, inL: 0, wideR: 0, wideL: 0 };
  POSES[name] = { name, pose: pose({ ...flat, ...angles }), hold, shift: 0 };
}

/**
 * Where the joints of a person are who is drawn with { who, pose, x, y, size }. `k` is the size of a body unit.
 * `along(before, joint)` is a small frame that starts at `joint` and goes on from `before`: ahead, and to the side.
 */
export function frameOf({ who, pose: name, x, y, size }) {
  const S = joints(who.body, POSES[name].pose, new Float64Array(FRAME)),
    k = (size / 100) * who.tall;
  const at = (joint, ahead = 0, up = 0) => [x + (S[joint * 3] + ahead) * k, y + (S[joint * 3 + 1] - up) * k];
  const along = (before, joint) => {
    const [x0, y0] = at(before),
      [x1, y1] = at(joint),
      far = Math.hypot(x1 - x0, y1 - y0),
      a = ((x1 - x0) / far) * k,
      b = ((y1 - y0) / far) * k;
    return (u, v) => [x1 + a * u + b * v, y1 + b * u - a * v];
  };
  return { k, at, along };
}

export function line(pen, colour, wide, points, cap = "round") {
  pen.strokeStyle = colour;
  pen.lineWidth = wide;
  pen.lineCap = cap;
  pen.lineJoin = "round";
  pen.beginPath();
  for (const point of points) pen.lineTo(...point);
  pen.stroke();
}

/** What one sees of the socks between the trousers and the shoes. */
export function socks(pen, { k, at }, colour, end = 0.95) {
  for (const side of [R, L]) {
    const [x0, y0] = at(side + KNEE),
      [x1, y1] = at(side + ANKLE);
    const ends = [0.88, end].map((t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
    line(pen, colour, 5.6 * k, ends, "butt");
  }
}

const KNOT = [
  [0.8, 4],
  [8, 8.4],
  [7.2, 5.2],
  [9.8, 3],
  [2.2, 2.2],
];
const BAND = [
  [2.8, -4.9],
  [-1, -5],
  [-0.8, -2.4],
  [-0.3, 1.6],
  [-1, 4.9],
  [2.8, 5.2],
  [3.8, 2],
  [3.7, -2],
];
/** A cloth around the neck, with its knot in front. */
export function scarf(pen, { k, along }, colour) {
  const to = along(HEAD, NECK);
  for (const part of [KNOT, BAND]) {
    line(
      pen,
      colour,
      0.9 * k,
      [...part, part[0]].map((point) => to(...point)),
    );
    pen.fillStyle = colour;
    pen.fill();
  }
}

/** Four fingers around what a hand holds. `to(u, v)` is a place on that thing: along it, and across. */
export function fist(pen, k, to, colour, fold) {
  for (const u of [-2.7, -0.9, 0.9, 2.7]) line(pen, colour, 1.9 * k, [to(u, -1.7), to(u, 2.1)]);
  for (const u of [-1.8, 0, 1.8]) line(pen, fold, 0.34 * k, [to(u, -0.4), to(u, 2.7)]);
}

/** An open hand: the fingers ahead, the thumb apart from them. */
export function openHand(pen, { k, along }, side, colour, fold) {
  const to = along(side + WRIST, side + PALM);
  line(pen, colour, 2.1 * k, [to(-1, 1.4), to(2, 4.4), to(4.4, 4.9)]);
  for (const [v, far] of [
    [1.5, 6],
    [-0.4, 6.8],
    [-2, 5.8],
  ])
    line(pen, colour, 2 * k, [to(0, v * 0.8), to(far, v - 0.8)]);
  for (const v of [0.55, -1.2]) line(pen, fold, 0.34 * k, [to(2.6, v - 0.1), to(5.6, v - 0.8)]);
}

/**
 * Draws a person whose arms and legs are set off by lines in colours of their own: `above` the hem of the jumper
 * and `below` it. drawPerson takes the ground's colour for them, which looks like a cut through somebody so large.
 */
export function drawLarge(pen, person, { above, below }) {
  const { colours } = person,
    { width, height } = pen.canvas,
    [, hem] = frameOf(person).at(HIP, 0, -1.6),
    far = 1e5;
  for (const [seam, top, bottom] of [
    [above, -far, hem],
    [below, hem, far],
  ]) {
    const sheet = new OffscreenCanvas(width, height),
      own = sheet.getContext("2d");
    own.setTransform(pen.getTransform());
    own.beginPath();
    own.rect(-far, top, 2 * far, bottom - top);
    own.clip();
    drawPerson(own, { ...person, colours: { ...colours, ground: seam } });
    // The lines go a little beyond the person. Only what lies inside stays.
    own.globalCompositeOperation = "destination-in";
    drawPerson(own, { ...person, colours: { ...colours, shade: null }, quiet: true, pale: false });
    pen.save();
    pen.resetTransform();
    pen.drawImage(sheet, 0, 0);
    pen.restore();
  }
}

/**
 * A sunflower whose stem is `high` body units tall, with a leaf on each of the `sides`, -1 or 1. Its head has a
 * toothed edge and a dark middle, as on the drawn people of the pages.
 */
export function sunflower(pen, { x, y, k, high, size, petal, heart, green, sides }) {
  const to = (u, v) => [x + u * k, y - v * k];
  line(pen, green, 1.5 * k, [to(0, 0), to(0, high)]);
  pen.fillStyle = green;
  for (const side of sides) {
    pen.beginPath();
    pen.moveTo(...to(0, high * 0.12));
    pen.quadraticCurveTo(...to(side * 5.6, high * 0.16), ...to(side * 6.6, high * 0.52));
    pen.quadraticCurveTo(...to(side * 1.6, high * 0.48), ...to(0, high * 0.12));
    pen.fill();
  }
  pen.fillStyle = petal;
  pen.beginPath();
  const teeth = 13;
  for (let i = 0; i < 2 * teeth; i++) {
    const a = (i * Math.PI) / teeth,
      r = i % 2 ? size * 0.72 : size;
    pen.lineTo(...to(r * Math.cos(a), high + r * Math.sin(a)));
  }
  pen.fill();
  pen.fillStyle = heart;
  pen.beginPath();
  pen.arc(...to(0, high), size * 0.46 * k, 0, 2 * Math.PI);
  pen.fill();
}
