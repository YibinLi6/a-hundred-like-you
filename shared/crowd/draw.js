// People for any page: on your own canvas, or as SVG. The calls are the same for both.
//
//   import { drawPerson, drawPeople, icon, picture, SvgPen, SCENES, POSES } from "/crowd/draw.js";
//   const pen = canvas.getContext("2d");         or   const pen = new SvgPen(820, 120);
//   drawPerson(pen, { who: 3, pose: "walkFrame", x: 140, y: 748, size: 270, colours: SCENES.work });
//   drawPeople(pen, { count: 60, doing: 30, pose: ["kneel", "kneelOne"], width: 820, height: 300, rows: 3 });
//   element.innerHTML = pen.toString();          with an SvgPen
//   element.innerHTML = icon("kneel", { joint: "knee", size: 96 });          one figure, open ground
//   const { svg, width, height } = row("kneel", { count: 13, pitch: 16, size: 60 });   a line beside words
//   element.innerHTML = picture({ scene: "kneel", counted: 12, partly: 30, width: 700, height: 160, mono: true });
//
// Those who do it with more trouble are `partly`, in half light. Whoever is not counted is `quiet` and stands
// in the shade. With `mono`, for paper without colour, people are black, hatched or an empty outline.
//
// `x`, `y` is the ground between the feet and `size` the height of an average person, both in the
// units your pen is set to. `colours` is a scene, or your own { ground, quiet, pale, accent, ink, wear: [4] }.
// Without the fourteen colours of a `shade` whoever is quiet is a flat shape in that one tone.
import { HEAD, L, PALM, R, FRAME, joints, mix } from "./body.js";
import { figure } from "./figure.js";
import { hundred, random, shuffle } from "./people.js";
import { POSES, stance } from "./poses.js";
import { SCENES, sceneOf } from "./scenes.js";
import { HATCH, HOLE, SvgPen } from "./pen.js";
import { rowsOf } from "./layout.js";
import { COUNT, arrange, costume } from "./stage.js";
import { flat, gapAt, paintCrowd, tintsOf } from "./paint.js";

export { HATCH, POSES, SCENES, SvgPen, sceneOf };

const casts = new Map();
/** The hundred people of a seed. With `sex` ("woman" or "man") all of them are. */
export function cast(seed = 7, sex) {
  const key = `${seed}${sex ?? ""}`;
  if (!casts.has(key)) casts.set(key, hundred(seed, sex));
  return casts.get(key);
}

/** The names of the poses in a scene, of those who do it, of those in the middle, or of those who don't. "about" is each their own way. */
export function posesOf(name, { joint = "knee", question, counted = true, partly = false } = {}) {
  const { can, partly: some, cannot } = sceneOf(name, question), list = partly ? some : counted ? can : cannot;
  return list[joint] ?? list;
}

const S = new Float64Array(FRAME);

/**
 * Draws one person. `who` is a number from 0 to 99, or a person from `cast`. `from` and `t` draw a
 * moment between two poses. `quiet: true` puts them into the shade, `pale: true` into half light, and
 * `edge: true` draws a thin edge in the ground colour, for people who overlap. Returns where the hands
 * and the head are, so that you can put something into them.
 */
export function drawPerson(pen, { who = 0, pose = "stand", from, t = 1, facing = "right", x = 0, y = 0, size = 160, colours = SCENES.arrive, quiet = false, pale = false, edge = false, seed = 7 } = {}) {
  const person = typeof who === "number" ? cast(seed)[who % COUNT] : who, now = stance(pose, facing), k = (size / 100) * person.tall, base = pen.getTransform();
  const angles = from && t < 1 ? mix(stance(from, facing).pose, now.pose, t) : now.pose, shape = quiet && !colours.shade, tint = shape ? flat(tintsOf(person, colours), colours) : tintsOf(person, colours, quiet ? "shade" : pale ? "half" : "own"), gap = gapAt(k * base.a), hold = now.hold;
  joints(person.body, angles, S);
  pen.setTransform(base.a * k, 0, 0, base.d * k, base.e + x * base.a, base.f + y * base.d);
  if (edge && !shape) figure(pen, person, S, tint, { gap, hold, silhouette: tint.ground, edge });
  figure(pen, person, S, tint, { gap, hold, silhouette: shape ? colours.quiet : null, edge });
  pen.setTransform(base.a, base.b, base.c, base.d, base.e, base.f);
  const at = (joint) => ({ x: x + S[joint * 3] * k, y: y + S[joint * 3 + 1] * k });
  return { right: at(R + PALM), left: at(L + PALM), head: at(HEAD) };
}

/**
 * Draws `count` people in `rows`, the first `doing` of them in colour and in `pose`, from the left of
 * the front row on. The others stand in the shade in the pose `rest`. `pose` and `rest` are names,
 * or lists of names to choose from; without `rest` people stand about, each in their own way.
 */
export function drawPeople(pen, { count = COUNT, doing = count, pose, rest, rows = 2, x = 0, y = 0, width, height, colours = SCENES.arrive, seed = 7, sex } = {}) {
  const people = cast(seed, sex), places = rowsOf({ x, y, w: width, h: height }, count, rows);
  const one = (list, who, i) => (Array.isArray(list) ? list[Math.floor(who.temper * 89 + i) % list.length] : list ?? who.habit);
  const draw = (i, quiet) => { const who = people[i % COUNT], name = one(quiet ? rest : pose, who, i); drawPerson(pen, { who, pose: name, facing: name === who.habit && who.left ? "left" : "right", ...places[i], colours, quiet, edge: true }); };
  for (let i = count - 1; i >= doing; i--) draw(i, true);
  for (let i = Math.min(doing, count) - 1; i >= 0; i--) draw(i, false);
}

/**
 * `count` people close together in a line, as { svg, width, height }: for a small row beside words.
 * `from` is the number of the first one, `pitch` the distance from one to the next. They do what the
 * scene is about, with `partly: true` with more trouble and in half light, or with
 * `counted: false` they stand there in the shade. `mono` is for black and white print. The
 * picture is as wide and high as they need, so that nobody is cut off. It is never wider than
 * count * pitch + 1.2 * size.
 */
export function row(name, { joint = "knee", question, from = 0, count, counted = true, partly = false, pitch = 16, size = 60, mono = false } = {}) {
  const scene = sceneOf(name, question), beds = scene.beds ?? 1;
  // Closer than this only the ends of beds and buses would show. Then the same people stand there.
  const does = (counted || partly) && ((beds < 2 && !scene.joined) || pitch * beds > size * 0.23), poses = !does ? ["stand"] : partly ? posesOf(name, { joint, question, partly }) : scene.row ?? posesOf(name, { joint, question });
  const high = does ? beds : 1, places = Array.from({ length: count }, (_, i) => ({ i, up: i % high, x: Math.floor(i / high) * high * pitch + ((i % high) % 2) * high * pitch * 0.5 }));
  // Everyone covers the next. Beds stand one above the other, and the head lies on the other side.
  places.sort((a, b) => b.up - a.up || (high > 1 ? a.i - b.i : b.i - a.i));
  const pen = new SvgPen(0, 0);
  for (const { i, up, x } of places) {
    const who = costume(cast()[(from + i) % COUNT], name), wanted = poses[(from + i) % poses.length], pose = wanted === "about" ? who.habit : wanted;
    drawPerson(pen, { who, pose, facing: wanted === "about" && who.left ? "left" : "right", x, y: -up * size * 0.31, size, colours: mono ? printed(scene) : scene, quiet: !counted && !partly, pale: partly, edge: true });
  }
  if (count > 0) pen.crop();
  return { svg: pen.toString(), width: pen.width, height: pen.height };
}

// For paper without colour: black clothes with white gaps, slanting lines for the middle group, and
// empty outlines for the others. A light grey would be gone after the first copy.
export const PRINT = { ground: "#FFFFFF", ink: "#000000", accent: "#000000", dark: "#111111", quiet: "#FFFFFF", line: "#333333", pale: HATCH, wear: ["#111111", "#4A4A4A", "#777777", "#111111"], bloom: ["#111111", "#4A4A4A", "#777777"], leaf: "#777777", seat: "#777777", mono: true };
const print = new Map();
const printed = (scene) => { if (!print.has(scene)) print.set(scene, { ...PRINT, outfit: scene.outfit }); return print.get(scene); };

/**
 * One of the scenes as SVG: `counted` of a hundred do it, the next `partly` with more trouble.
 * `ground: false` leaves the background open, `mono` is for black and white print. Works without a
 * page, for example in Node.
 */
export function picture({ scene = "arrive", joint = "knee", question, counted, mode = scene === "arrive" ? "arrive" : "show", share = 1, front = counted ?? 0, partly = 0, width = 720, height = 180, mono = false, ground = !mono, seed = 7, people = cast(seed), order } = {}) {
  const world = sceneOf(scene, question), colours = mono ? printed(world) : world;
  const pen = new SvgPen(width, height, { ground: ground ? colours.ground : null, label: mode === "show" || mode === "arrive" ? world.describe(front, partly) : "" });
  const goals = arrange({ name: scene, joint, question, mode, share, front, partly }, people, order ?? shuffle([...people.keys()], random(seed + 3)), { x: 0, y: 0, w: width, h: height }, seed);
  paintCrowd(pen, goals.map((goal, i) => ({ ...goal, who: costume(people[i], scene) })), colours);
  return pen.toString();
}

// Who stands for a scene, and who dances with them: people whose clothes stand out on white and on paper.
const FACES = { arrive: 95, kneel: 75, windows: 8, ease: 92, wash: 14, bus: 66, walk: 69, chair: 21, stride: 98, work: 56, steady: 60, shop: 37, stairs: 27, socks: 50, cheer: 35, hands: 57, "hip-sudden": 12 };
const PARTNER = 0, APART = 37; // body units between two who dance
const open = new Map(); // scene colours whose gaps are holes

/**
 * One figure as SVG, `size` pixels square, that says what the scene is about: `counted` does it, or not.
 * (In `cheer` it is a couple.) The ground stays open and the gaps in the figure are real holes; with
 * `ground` they are painted in that colour, which is a little faster. `colours` takes the clothes from
 * another scene. A `question` with a figure of its own shows that one, all others show the scene's.
 */
export function icon(name, { joint = "knee", question, counted = true, size = 96, mono = false, ground = null, colours, who = cast()[FACES[question] ?? FACES[name]], label = "" } = {}) {
  if (!SCENES[name]) throw new Error(`There is no scene "${name}". There are: ${Object.keys(SCENES).join(", ")}.`);
  const scene = sceneOf(name, question);
  const base = mono ? printed(scene) : colours ?? scene, key = `${ground ?? HOLE}`;
  if (!open.has(base)) open.set(base, new Map());
  if (!open.get(base).has(key)) open.get(base).set(key, { ...base, ground: ground ?? HOLE });
  const found = scene.icon?.[counted ? 0 : 1] ?? posesOf(name, { joint, question, counted })[0], pose = found[joint] ?? found;
  const draw = (pen, scale, x, y) => {
    const one = (person, more) => drawPerson(pen, { who: costume(person, name), pose, size: 100, colours: open.get(base).get(key), ...more });
    pen.setTransform(scale, 0, 0, scale, x, y);
    if (scene.pairs && counted) one(cast()[PARTNER], { x: APART, facing: "left" });
    one(who);
  };
  const trial = new SvgPen(size, size);
  draw(trial, 1, 0, 0);
  const [l, t, r, b] = trial.bounds, scale = (size * 0.96) / Math.max(r - l, b - t), pen = new SvgPen(size, size, { digits: 2, label });
  draw(pen, scale, size / 2 - ((l + r) / 2) * scale, size * 0.98 - b * scale);
  return pen.toString();
}
