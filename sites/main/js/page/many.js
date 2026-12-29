// "Why 256 hospitals?": how few people like the visitor there are at one, and what their answers alone could tell. Every one
// of them is drawn, the few beside the many, all of them equally large.

import { ofHundred } from "../../kit/lib/answer.js";
import { cast, drawPerson, SCENES } from "../../crowd/draw.js";
import { el, fill, onResize } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { forWhom } from "./wording.js";

/** More people than this are not drawn one by one: each figure stands for ten of them. */
const MOST = 15000;
/** The hundred of the first screen, over and over. So many of them are enough to look like a crowd. */
const FACES = 25;
/** How high somebody is and how far the rows are apart, in steps from one person to the next. */
const TALL = 2.2,
  ROW = 2.1;
/** The most that two people stand apart, in pixels. */
const STEP = 9;
/** The hospital's few stand in rows of so many. */
const IN_A_ROW = 10;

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

/** Everybody once, `size` pixels high and all in one colour, to be stamped as often as needed. */
const stamps = (colour, size) =>
  Array.from({ length: FACES }, (_, i) => {
    const one = document.createElement("canvas"),
      pen = one.getContext("2d");
    one.width = Math.ceil(size * 0.7);
    one.height = Math.ceil(size * 1.08);
    drawPerson(pen, {
      who: cast()[i * 4],
      x: one.width / 2,
      y: size * 1.04,
      size,
      quiet: true,
      colours: { ...SCENES.arrive, shade: null, quiet: colour },
    });
    return one;
  });

/** From one row to the next, in whole pixels of the screen. Otherwise some rows would look closer than others. */
const pitch = (step) => Math.floor(step * ROW * devicePixelRatio);

/** Stands `count` people on a canvas, `step` pixels apart and `most` in a row, those in front last. */
function stand(canvas, { count, step, faces, most = Infinity }) {
  const { clientWidth: width, clientHeight: height } = canvas,
    dots = devicePixelRatio,
    across = Math.max(1, Math.min(most, Math.floor(width / step - 1)));
  canvas.width = width * dots;
  canvas.height = height * dots;
  const pen = canvas.getContext("2d");
  for (let i = 0; i < count; i += 1) {
    const row = Math.floor(i / across),
      face = faces[(i * 7 + row * 3) % faces.length];
    const x = 0.75 + (i % across) + (row % 2) / 2;
    pen.drawImage(face, x * step * dots - face.width / 2, row * pitch(step));
  }
}

/** How far apart so many may stand for all of them to have room. */
function stepFor({ clientWidth: width, clientHeight: height }, count) {
  const isRoom = (step) =>
    (Math.ceil(count / Math.floor(width / step - 1)) - 1) * pitch(step) + TALL * step * devicePixelRatio * 1.08 <=
    height * devicePixelRatio;
  let step = STEP;
  while (step > 1 && !isRoom(step)) step *= 0.98;
  return step;
}

/** Where a figure would lie between 0 and 100. */
function drawRange(place, [low, high]) {
  place.style.setProperty("--low", low);
  place.style.setProperty("--high", Math.max(high, low + 1));
}

export function many(page) {
  const place = () => {
    const [name, who, says] = [el("h3", { class: "t-head" }), el("p", { class: "t-label" }), el("p")];
    const canvas = el("canvas", { "aria-hidden": "true" }),
      bar = el("i"),
      range = el("div", { class: "range", "aria-hidden": "true" }, "0", el("span", {}, bar), "100");
    return { name, who, says, canvas, range, element: el("div", {}, name, who, canvas, range, says) };
  };
  const [one, all] = [place(), place()];
  const title = el("h2", { class: "t-title", tabindex: "-1" }),
    therefore = el("p", { class: "t-label" }),
    ten = el("p", { class: "t-small" });
  const element = el(
    "section",
    { class: "part many", id: "many" },
    title,
    therefore,
    el("div", { class: "beside" }, one.element, all.element),
    ten,
    el(
      "p",
      { class: "t-lead" },
      t`Some lines in a hospital's own table have very few people, and somebody could be recognised. So our website for each hospital hides its table, and only the sum of a whole region can be read.`,
    ),
  );
  const link = el("button", { class: "words", type: "button" });

  let now = null; // { scene, few, people } to be drawn once somebody comes near
  function picture() {
    if (!now || !all.canvas.clientWidth) return;
    const each = now.people > MOST ? 10 : 1,
      count = Math.round(now.people / each),
      step = stepFor(all.canvas, count),
      faces = stamps(SCENES[now.scene].ink, TALL * step * devicePixelRatio);
    stand(all.canvas, { count, step, faces });
    stand(one.canvas, { count: Math.round(now.few / each), step, faces, most: IN_A_ROW });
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
  ).observe(element);
  onResize(all.canvas, () => isNear && picture());

  return {
    element,
    /** The link to it, for the row below the figure. */
    linkFor({ answer: { desks } }, open) {
      fill(link, el("span", {}, t`Why ${desks} hospitals?`));
      link.onclick = open;
      return desks > 1 && link;
    },
    draw({ question, answer: { desks }, counted: { people, share, low, high }, chosen }) {
      const few = Math.round(people / desks),
        isLike = chosen !== "everyone";
      element.hidden = desks < 2;
      const said = (words) => forWhom(words, page.whose);
      fill(title, t`Why ${desks} hospitals?`);
      fill(
        therefore,
        isLike
          ? said(t`One hospital has too few people like you to tell. Added up, they are enough.`)
          : t`One hospital alone leaves more to chance than all of them together.`,
      );
      fill(one.name, t`At one hospital`);
      fill(all.name, t`All ${desks} together`);
      fill(all.who, isLike ? said(t`${people} people like you`) : t`${people} people`);
      const about = isLike
        ? few === 1
          ? t`about one person like you`
          : t`about ${few} people like you`
        : t`about ${few} people`;
      fill(one.who, few < 1 ? said(t`mostly nobody like you`) : said(about));
      const [least, most] = byChance(share, few).map((count) => ofHundred(count / Math.max(1, few)));
      one.range.hidden = one.says.hidden = few < 1 || least === most;
      fill(one.says, t`Chance could make it ${least} of 100, or ${most}.`);
      drawRange(one.range, [least, most]);
      const together = [Math.floor(low * 100), Math.ceil(high * 100)];
      fill(all.says, t`Added up, it is ${together[0]} to ${together[1]} of 100.`);
      drawRange(all.range, together);
      now = { scene: question.scene, few, people };
      if (isNear) picture();
    },
  };
}
