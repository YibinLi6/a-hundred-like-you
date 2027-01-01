// What stands below "Why 256 hospitals?" (many.js): how few people like the visitor there are at one, and what their answers
// alone could tell. Every one of them is drawn, the few beside the many, all of them equally large.

import { ofHundred } from "../../kit/lib/answer.js";
import { cast, drawPerson, SCENES } from "../../crowd/draw.js";
import { random } from "../../crowd/people.js";
import { el, fill, onResize } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { scale } from "./scale.js";
import { forWhom } from "./wording.js";

/** More people than this are not drawn one by one: each figure stands for ten of them. */
const MOST = 15000;
/** The hundred of the first screen, over and over. So many of them are enough to look like a crowd. */
const FACES = 25;
/** How high somebody is, how far the rows are apart, and how far somebody may stand beside their place, in steps from one person to the next. */
const TALL = 5.5,
  ROW = 1.6,
  STRAY = 0.5;
/** Nobody looks quite like the one beside them, or they would run together: so much fainter some of them are. */
const FAINTER = 0.35;
/** The line around somebody: how thick it is, as a share of their height, and where it is drawn. */
const LINE = 0.05,
  AROUND = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [-0.7, -0.7],
    [0.7, -0.7],
  ];
/** The most that two people stand apart, in pixels. */
const STEP = 9;
/** The room that somebody takes in the first row, and the lines around them. */
const ROOM = TALL * 1.08 + STRAY;
/** The hospital's few have so much more room beside each other that they can be counted, in rows of so many. */
const LOOSE = 2.2,
  FEW = 20;

/**
 * From how many to how many of `people` chance alone makes of a share, 19 times in 20: the few at one hospital, if it went for
 * them as it went for everybody like them.
 */
export function byChance(share, people) {
  if (share <= 0 || share >= 1) return [share * people, share * people];
  let log = people * Math.log(1 - share),
    below = 0,
    low = null;
  for (let k = 0; k < people; k += 1) {
    below += Math.exp(log);
    if (below >= 0.025) low ??= k;
    if (below >= 0.975) return [low, k];
    log += Math.log(((people - k) * share) / ((k + 1) * (1 - share)));
  }
  return [low ?? people, people];
}

/** Everybody once, `size` pixels high and all in one colour, to be stamped as often as needed. A thin line of ground sets them off from those behind them. */
const stamps = (colour, ground, size) =>
  Array.from({ length: FACES }, (_, i) => {
    const one = document.createElement("canvas"),
      pen = one.getContext("2d");
    one.width = Math.ceil(size * 0.7);
    one.height = Math.ceil(size * 1.08);
    const draw = (quiet) =>
      drawPerson(pen, {
        who: cast()[i * 4],
        x: one.width / 2,
        y: size * 1.04,
        size,
        quiet: true,
        colours: { ...SCENES.arrive, shade: null, quiet },
      });
    for (const [x, y] of AROUND) {
      pen.setTransform(1, 0, 0, 1, x * LINE * size, y * LINE * size);
      draw(ground);
    }
    pen.resetTransform();
    draw(colour);
    return one;
  });

/** From one row to the next, in whole pixels of the screen. Otherwise some rows would look closer than others. */
const pitch = (step) => Math.floor(step * ROW * devicePixelRatio);

/**
 * Stands `count` people on the lower edge of a canvas, `apart` pixels from each other, those in front last. Every row is full
 * but the one at the back, where those who are left have more room. `step` is what their size and the rows go by.
 */
function stand(canvas, { count, step, faces, apart = step, most = Infinity }) {
  const { clientWidth: width } = canvas,
    dots = devicePixelRatio,
    across = Math.max(1, Math.min(count, most, Math.floor(width / apart - 1))),
    rows = Math.ceil(count / across),
    rnd = random(count);
  // Where the two stand below each other, the few get as much room as they need (answer.css).
  canvas.style.setProperty("--need", `${Math.ceil(((rows - 1) * pitch(step)) / dots + ROOM * step)}px`);
  const { clientHeight: height } = canvas;
  canvas.width = width * dots;
  canvas.height = height * dots;
  const pen = canvas.getContext("2d");
  for (let row = rows - 1; row >= 0; row -= 1) {
    const here = Math.min(across, count - row * across);
    for (let i = 0; i < here; i += 1) {
      const face = faces[Math.floor(rnd() * faces.length)],
        x = 0.4 + (row % 2) / 2 + ((i + 0.5) * across) / here + (rnd() - 0.5) * STRAY,
        y = row * pitch(step) + rnd() * STRAY * step * dots;
      pen.globalAlpha = 1 - rnd() * FAINTER;
      pen.drawImage(face, x * apart * dots - face.width / 2, canvas.height - face.height - y);
    }
  }
}

/** How far apart so many may stand for all of them to have room. */
function stepFor({ clientWidth: width, clientHeight: height }, count) {
  const isRoom = (step) =>
    (Math.ceil(count / Math.floor(width / step - 1)) - 1) * pitch(step) + ROOM * step * devicePixelRatio <=
    height * devicePixelRatio;
  let step = STEP;
  while (step > 1 && !isRoom(step)) step *= 0.98;
  return step;
}

/** How many people like the visitor one hospital has, and how many of another group. */
const alike = (few) =>
  few < 1 ? t`mostly nobody like you` : few === 1 ? t`about one person like you` : t`about ${few} people like you`;
const others = (few) =>
  few < 1 ? t`mostly nobody like them` : few === 1 ? t`about one person` : t`about ${few} people`;

/** Puts it into `part`, below its title. `proof` is the address of the page that adds up the hidden tables. */
export function manyPeople(page, { part, proof }) {
  const place = () => {
    const [name, who, says] = [el("h3", { class: "t-head" }), el("p", { class: "t-label" }), el("p")];
    const canvas = el("canvas", { "aria-hidden": "true" }),
      range = scale();
    return { name, who, says, canvas, range, element: el("div", {}, name, who, canvas, range.element, says) };
  };
  const [one, all] = [place(), place()];
  const therefore = el("p", { class: "t-label" }),
    ten = el("p", { class: "t-small" }),
    yourself = el("p", { class: "t-lead" });
  part.append(
    therefore,
    el("div", { class: "beside" }, one.element, all.element),
    ten,
    el(
      "p",
      { class: "t-lead" },
      t`Some lines in a hospital's own table have very few people, and somebody could be recognised. So our website for each hospital hides its table, and only the sum of a whole region can be read.`,
    ),
    yourself,
  );

  let now = null; // { scene, few, people } to be drawn once somebody comes near
  function picture() {
    if (!now || !all.canvas.clientWidth) return;
    const each = now.people > MOST ? 10 : 1,
      count = Math.round(now.people / each),
      step = stepFor(all.canvas, count),
      { ink, ground } = SCENES[now.scene],
      faces = stamps(ink, ground, TALL * step * devicePixelRatio);
    stand(all.canvas, { count, step, faces });
    stand(one.canvas, { count: Math.round(now.few / each), step, faces, apart: LOOSE * step, most: FEW });
    fill(ten, each > 1 && t`Each figure stands for ${each} people.`);
  }
  let isNear = false;
  new IntersectionObserver(
    (changes) => {
      const was = isNear;
      isNear = changes.at(-1).isIntersecting;
      if (isNear && !was) picture();
    },
    { rootMargin: "50%" },
  ).observe(part);
  onResize(all.canvas, () => isNear && picture());
  // Paper shows them also to whoever has not come near, and to whoever has left them folded on a phone.
  addEventListener("beforeprint", () => {
    if (isNear) return;
    const isFolded = part.classList.contains("folded");
    part.classList.remove("folded"); // only to measure: no screen shows it before the class is back
    picture();
    part.classList.toggle("folded", isFolded);
  });

  return {
    draw({ question, answer: { desks }, counted: { people, share, low, high }, chosen }) {
      const few = Math.round(people / desks),
        isLike = typeof chosen === "number"; // and not everyone, nor another group that somebody asked about
      const said = (words) => forWhom(words, page.whose);
      fill(
        therefore,
        isLike
          ? said(t`Most hospitals have too few people like you to tell. Added up, they are enough.`)
          : t`One hospital alone leaves more to chance than all of them together.`,
      );
      fill(yourself, t`You can add up all ${desks} yourself on ${el("a", { href: proof }, t`Check our work`)}.`);
      fill(one.name, t`At one hospital, on average`);
      fill(all.name, t`All ${desks} together`);
      fill(all.who, isLike ? said(t`${people} people like you`) : t`${people} people`);
      fill(one.who, isLike ? said(alike(few)) : others(few));
      const [least, most] = byChance(share, few).map((count) => ofHundred(count / Math.max(1, few)));
      one.range.element.hidden = one.says.hidden = few < 1 || least === most;
      fill(one.says, t`Chance could make it ${least} of 100, or ${most}.`);
      one.range.show([least, most]);
      const together = [Math.floor(low * 100), Math.ceil(high * 100)];
      fill(all.says, t`Added up, it is ${together[0]} to ${together[1]} of 100.`);
      all.range.show(together);
      now = { scene: question.scene, few, people };
      if (isNear) picture();
    },
  };
}
