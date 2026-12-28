// One person for any page: on your own canvas, or as SVG. This is all that a page needs that shows no
// crowd. draw.js has it too, with whole crowds and icons.
import { HEAD, L, PALM, R, FRAME, joints, mix } from "./body.js";
import { figure } from "./figure.js";
import { hundred } from "./people.js";
import { stance } from "./poses.js";
import { SCENES, sceneOf } from "./scenes.js";
import { SvgPen } from "./pen.js";
import { flat, gapAt, tintsOf } from "./paint.js";

export { SCENES, SvgPen, sceneOf };

const casts = new Map();
/** The hundred people of a seed. With `sex` ("woman" or "man") all of them are. */
export function cast(seed = 7, sex) {
  const key = `${seed}${sex ?? ""}`;
  if (!casts.has(key)) casts.set(key, hundred(seed, sex));
  return casts.get(key);
}

const S = new Float64Array(FRAME);

/**
 * Draws one person. `who` is a number from 0 to 99, or a person from `cast`. `from` and `t` draw a
 * moment between two poses. `quiet: true` puts them into the shade, `pale: true` into half light, and
 * `edge: true` draws a thin edge in the ground colour, for people who overlap. Returns where the hands
 * and the head are, so that you can put something into them.
 */
export function drawPerson(
  pen,
  {
    who = 0,
    pose = "stand",
    from,
    t = 1,
    facing = "right",
    x = 0,
    y = 0,
    size = 160,
    colours = SCENES.arrive,
    quiet = false,
    pale = false,
    edge = false,
    seed = 7,
  } = {},
) {
  const person = typeof who === "number" ? cast(seed)[who % 100] : who,
    now = stance(pose, facing),
    k = (size / 100) * person.tall,
    base = pen.getTransform();
  const angles = from && t < 1 ? mix(stance(from, facing).pose, now.pose, t) : now.pose,
    shape = quiet && !colours.shade,
    tint = shape
      ? flat(tintsOf(person, colours), colours)
      : tintsOf(person, colours, quiet ? "shade" : pale ? "half" : "own"),
    gap = gapAt(k * base.a),
    hold = now.hold;
  joints(person.body, angles, S);
  pen.setTransform(base.a * k, 0, 0, base.d * k, base.e + x * base.a, base.f + y * base.d);
  if (edge && !shape) figure(pen, person, S, tint, { gap, hold, silhouette: tint.ground, edge });
  figure(pen, person, S, tint, { gap, hold, silhouette: shape ? colours.quiet : null, edge });
  pen.setTransform(base.a, base.b, base.c, base.d, base.e, base.f);
  const at = (joint) => ({ x: x + S[joint * 3] * k, y: y + S[joint * 3 + 1] * k });
  return { right: at(R + PALM), left: at(L + PALM), head: at(HEAD) };
}
