// A person who holds a table up, or in front of them. The hands stay on the table all the way: we
// say where the table is, and work out the arms from there.

import { FRAME, K, L, PALM, R, SHOULDER, joints, pose, reach } from "../../crowd/body.js";
import { figure } from "../../crowd/figure.js";
import { tints } from "../../crowd/people.js";

/** Where the middle of the table is, in body units above the ground: carried, and held up. */
const CARRIED = 57;
const RAISED = 134;
/** How far the hands reach over the edge of the table. */
const GRIP = 1.5;

const blend = (from, to, t) => from + (to - from) * t;
const S = new Float64Array(FRAME);

export class Holder {
  /**
   * :param person: one of the hundred, from the crowd
   * :param colours: a scene's colours: the clothes, the ground, the accent
   */
  constructor(person, colours) {
    this.person = person;
    this.tint = tints(person, colours);
    this.stance = pose({ yaw: 90, look: (person.temper - 0.5) * 30, tilt: (person.temper - 0.5) * 3 });
  }

  /**
   * Draws the person and the table.
   *
   * :param pen: a canvas context, set to CSS pixels
   * :param at: { x, y, scale }, the ground between the feet, and pixels for each body unit
   * :param up: 0 carried in front, 1 held up
   * :param board: { width, height, paint(x, y) } in pixels; paint gets the top left corner
   */
  draw(pen, { x, y, scale }, up, { width, height, paint }) {
    const k = scale * this.person.tall;
    const half = width / 2 / k;
    const tall = height / k;
    const middle = blend(CARRIED, Math.max(RAISED, 107 + tall / 2), up);
    const bottom = middle - tall / 2;
    // Carried, the hands hold the sides. On the way up they slide under it.
    const slide = Math.min(1, up * 1.6);
    const hand = { x: blend(half + 0.5, half * 0.66, slide), y: blend(middle - tall * 0.16, bottom + GRIP, slide) };
    const angles = this.#armsTo(hand, up);

    const base = pen.getTransform();
    pen.setTransform(base.a * k, 0, 0, base.d * k, base.e + x * base.a, base.f + y * base.d);
    joints(this.person.body, angles, S);
    figure(pen, this.person, S, this.tint, { gap: Math.max(1.5, 1.1 / (k * base.a)) });
    const palms = [R, L].map((side) => ({ x: x + S[(side + PALM) * 3] * k, y: y + S[(side + PALM) * 3 + 1] * k }));
    pen.setTransform(base.a, base.b, base.c, base.d, base.e, base.f);

    const left = x - width / 2;
    const top = y - (middle + tall / 2) * k;
    pen.fillStyle = this.tint.ground;
    pen.fillRect(left - 2.5, top - 2.5, width + 5, height + 5);
    paint(left, top);
    this.#thumbs(pen, palms, k, slide, x);
    return { left, top };
  }

  /** Bends the arms so that the palms get to `hand`, given for the left side of the body. */
  #armsTo(hand, up) {
    const angles = this.stance;
    angles[K.nod] = blend(4, -14, up); // they look up at what they hold
    joints(this.person.body, angles, S);
    const { upper, fore } = this.person.body;
    for (const [side, sign, first] of [
      [R, -1, K.armR],
      [L, 1, K.armL],
    ]) {
      const out = sign * (sign * hand.x - S[(side + SHOULDER) * 3]);
      const height = hand.y + S[(side + SHOULDER) * 3 + 1];
      const [above, below] = reach(upper, fore + 3.6, out, height, 1);
      angles[first] = 0;
      angles[first + 1] = above;
      angles[first + 2] = 0;
      angles[first + 3] = below;
    }
    return angles;
  }

  /** The thumbs lie on the front of the table, so that it is held and does not float. */
  #thumbs(pen, palms, k, slide, middle) {
    pen.fillStyle = this.tint.skin;
    for (const palm of palms) {
      const inward = palm.x < middle ? 1 : -1;
      pen.beginPath();
      pen.ellipse(
        palm.x + inward * blend(1.2, 0, slide) * k,
        palm.y - blend(0, 1.4, slide) * k,
        blend(2.6, 1.7, slide) * k,
        blend(1.7, 2.6, slide) * k,
        0,
        0,
        Math.PI * 2,
      );
      pen.fill();
    }
  }
}
