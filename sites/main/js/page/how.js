// The drawings of "How it works", below the first screen. They are made when the visitor comes near,
// so that the first screen never waits for them. The words are in index.html.

import { drawPerson, SCENES, SvgPen } from "../../crowd/draw.js";
import { el, fill, label, onResize } from "../../ui/dom.js";
import { FLOOR, giver, picture, taker } from "../../ui/handover.js";
import { t } from "../../ui/translate.js";
import { cutOut } from "../../check/js/cut-out.js";
import { report } from "../early.js";

const { windows: NIGHT, walk: ORANGE, kneel: GREEN, stride: LILAC, hands: SCHOOL } = SCENES;
const TOSSING = 8,
  GUIDE = 33,
  ELSEWHERE = 57;

/** A canvas as large as its place, drawn again when the place changes. */
function canvas(place, draw) {
  const surface = el("canvas"),
    pen = surface.getContext("2d");
  fill(place, surface);
  let drawn = 0;
  const paint = () => {
    const width = place.clientWidth,
      height = place.clientHeight,
      fine = Math.min(2, devicePixelRatio || 1);
    if (!width || !height || drawn === width * fine) return;
    drawn = width * fine;
    surface.width = Math.round(width * fine);
    surface.height = Math.round(height * fine);
    pen.scale(fine, fine);
    draw(pen, width, height, fine);
  };
  paint();
  onResize(place, paint);
}

/** The same person in the same bed, on two nights. */
function bed(place, pose, words) {
  const pen = new SvgPen(620, 370);
  drawPerson(pen, { who: TOSSING, pose, x: 310, y: 366, size: 500, colours: NIGHT });
  const image = picture(pen, "bed");
  label(image, "alt", words);
  place.append(image);
}

/** Always the same irregularity, between 0 and 1, so that people don't stand in ranks. */
const scatter = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

/** So many people are drawn for all rows of about the same size, a third apart at most. The others in them look like one of these. */
const DRAWN = 23,
  APART = 1.5;

/** As many people as the sentence says, up to the horizon. In front, at the only desk, those from one hospital. */
function field(place) {
  const says = (fact) =>
    Number(place.closest(".plate").querySelector(`[data-fact="${fact}"]`).textContent.replace(/\D/g, ""));
  const here = says("typical-group-hospital-all-goals"),
    all = says("typical-group-england-all-goals");
  const stamps = el("canvas"),
    draft = stamps.getContext("2d");
  canvas(place, (pen, width, height, fine) => {
    const near = Math.min(150, height * 0.36, width * 0.25),
      step = near * 0.36,
      ground = height - near * 0.62,
      horizon = height * 0.06 + near * 0.12;
    // Each row is a little further away, so its people are smaller and there are more of them.
    const rows = [];
    for (let left = all - here, away = 1; left > 0; away += 0.235) {
      const fits = Math.ceil(width / (step / away)) + 1,
        count = Math.min(fits, left);
      rows.push({ away, count, gap: count < fits ? width / count : step / away });
      left -= count;
    }
    let level, wide, tall, feet;
    rows.reverse().forEach(({ away, count, gap }, row) => {
      const y = horizon + (ground - horizon) / away,
        shift = scatter(row),
        next = Math.floor(Math.log(away) / Math.log(APART));
      if (next !== level) {
        // Whoever is further away fades into the ground a little more.
        Object.assign(pen, {
          globalCompositeOperation: "source-atop",
          globalAlpha: 0.12,
          fillStyle: ORANGE.ground,
        }).fillRect(0, 0, width, height);
        Object.assign(pen, { globalCompositeOperation: "source-over", globalAlpha: 1 });
        // Each is drawn once, beside the canvas, and then put wherever somebody like that stands.
        level = next;
        const size = ((near * 0.92) / APART ** level) * fine;
        [wide, tall] = [Math.ceil(size * 0.7), Math.ceil(size * 1.3)];
        feet = Math.floor(tall * 0.95);
        [stamps.width, stamps.height] = [wide * DRAWN, tall];
        for (let i = 0; i < DRAWN; i++)
          drawPerson(draft, {
            who: (level * 37 + i * 17) % 100,
            pose: "stand",
            x: (i + 0.5) * wide,
            y: feet,
            size,
            colours: ORANGE,
            quiet: true,
            edge: true,
          });
      }
      const share = APART ** level / away;
      for (let i = 0; i < count; i++) {
        const x = (i + shift + scatter(row * 100 + i) * 0.3) * gap,
          look = (i * ((row % 9) + 5) + row) % DRAWN; // never the same two side by side
        pen.drawImage(
          stamps,
          look * wide,
          0,
          wide,
          tall,
          Math.round(x * fine - (wide * share) / 2) / fine,
          Math.round(y * fine - feet * share) / fine,
          (wide * share) / fine,
          (tall * share) / fine,
        );
      }
    });
    queue(pen, { width, height, here, size: near * 1.12 });
  });
}

const WAITING = ["profile", "three", "stand", "bag", "stick", "behind", "folded", "profile", "look", "clasped"];

function queue(pen, { width, height, here, size }) {
  const desk = size * 0.95,
    side = Math.max(20, width * 0.0444),
    room = width - 2 * side - desk * 1.25,
    lines = room / here < size * 0.2 ? 2 : 1,
    each = Math.ceil(here / lines);
  const ground = height - 4;
  for (let line = lines - 1; line >= 0; line--) {
    for (let i = 0; i < Math.min(each, here - line * each); i++) {
      const who = ((line * each + i) * 7) % 100;
      drawPerson(pen, {
        who,
        pose: WAITING[(line * 3 + i) % WAITING.length],
        x: side + size * 0.18 + (i + line / 2) * (room / each),
        y: ground - line * size * 0.16,
        size,
        colours: ORANGE,
        edge: true,
      });
    }
  }
  const x = width - side - desk;
  drawPerson(pen, { who: 26, pose: "stand", x: x + desk * 0.55, y: ground, size, colours: ORANGE, edge: true });
  const box = (left, top, wide, tall, colour) => {
    pen.fillStyle = colour;
    pen.fillRect(left, top, wide, tall);
  };
  box(x - 4, ground - size * 0.48 - 4, desk + 8, size * 0.48 + 8, ORANGE.ground);
  box(x, ground - size * 0.48, desk, size * 0.06, ORANGE.ink);
  box(x + size * 0.06, ground - size * 0.4, desk - size * 0.12, size * 0.4 + 4, ORANGE.ink);
}

/** A hundred people from hospitals of one size. Whoever is blanked out in the public list is cut out of the picture. */
function photo(place) {
  // "34 of 100". Some languages say the hundred first.
  const figure = place.closest("figure"),
    blank = Math.min(...figure.querySelector("[data-fact]").textContent.match(/\d+/g));
  canvas(place, ({ canvas: surface }) =>
    cutOut(surface, [blank], { seed: [...figure.parentElement.children].indexOf(figure) }),
  );
}

const party = (name, about) => el("p", {}, el("b", { class: "t-label" }, name), " ", about);

/** One guide, three desks, and between them what the guide is allowed to say. */
function notes(place) {
  const desk = (name, about, words, who) =>
    el(
      "li",
      {},
      el("blockquote", { class: "t-sub" }, words),
      taker({ who, colours: GREEN, desk: GREEN.accent }),
      party(name, about),
    );
  fill(
    place,
    el("div", { class: "from" }, party(t`The guide`, t`on this page`), giver({ who: GUIDE, colours: GREEN })),
    el(
      "ul",
      {},
      desk(t`The evidence desk`, t`knows the research`, t`What helps with kneeling after a new knee?`, 26),
      desk(
        t`The recovery desk`,
        t`knows the first weeks at home`,
        t`When can someone drive again after a new knee?`,
        41,
      ),
      desk(t`A hospital's desk`, t`speaks for one hospital`, t`How did it go for people operated on at Epsom?`, 14),
    ),
  );
}

/** The other way round: somebody else asks, and our guide sits at the desk. */
function back(place) {
  place.querySelector(".who").append(giver({ who: ELSEWHERE, colours: GREEN }));
  place.querySelector(".desk").before(taker({ who: GUIDE, colours: GREEN, desk: GREEN.accent }));
}

function home(place) {
  const pen = new SvgPen(424, 420);
  drawPerson(pen, { who: 14, pose: "read", x: 170, y: 416, size: 520, colours: { ...LILAC, seat: "#7B52C2" } });
  fill(place, picture(pen, "chair"));
}

const PUPILS = [
  [54, "handUp"],
  [3, "handUp"],
  [82, "handHalf"],
  [62, "handUp"],
  [36, "handUp"],
  [30, "handHalf"],
  [72, "handUp"],
  [68, "handUp"],
  [20, "handHalf"],
  [31, "handUp"],
  [6, "handUp"],
  [45, "handHalf"],
  [86, "handUp"],
];
const TEACHERS = [
  [65, "paper"],
  [48, "chat"],
];

/** Everybody knows it, and two teachers stand in front. */
function lesson(place) {
  canvas(place, (pen, width, height) => {
    const size = height * 0.74,
      step = size * 0.36,
      apart = size * 0.72,
      side = Math.max(20, width * 0.0444),
      last = width - side - size * 0.27;
    const stand = (who, pose, x, more) =>
      drawPerson(pen, { who, pose, x, y: height - 3, size, colours: SCHOOL, edge: true, ...more });
    PUPILS.forEach(([who, pose], i) => {
      const x = side + (i + 0.5) * step;
      if (x < last - apart * 2) stand(who, pose, x);
    });
    TEACHERS.forEach(([who, pose], i) => stand(who, pose, last - apart * i, { facing: "left", size: size * 1.2 }));
  });
}

const OFF = ["walk", "walkDog", "walkScarf", "walk", "walkStick", "walkDog", "walk"];

/** On they go. A dog walks ahead, so there is more room before the next person. */
function leaving(place) {
  canvas(place, (pen, width, height) => {
    const size = height * 0.92,
      step = size * 0.62;
    for (let i = 0, x = 0; x < width + step; i++) {
      const pose = OFF[i % OFF.length];
      drawPerson(pen, { who: (i * 13 + 5) % 100, pose, x, y: height - 3, size, colours: FLOOR, edge: true });
      x += pose === "walkDog" ? step * 1.45 : step;
    }
  });
}

const DRAW = {
  before: (place) => bed(place, "awake", t`Someone sits up in bed, awake.`),
  after: (place) => bed(place, "sleep", t`The same person is asleep.`),
  field,
  photo,
  notes,
  back,
  home,
  lesson,
  leaving,
};

/** Our other sites, as the list says that pins what they publish, and the garden club that asks us. A site without an address stays out. */
async function links(root) {
  const { cards, source, examples } = await (await fetch("epoch.json")).json();
  const at = {
    ...examples,
    evidence: new URL("/", cards.evidence.url),
    recovery: new URL("/", cards.recovery.url),
    source,
  };
  for (const link of root.querySelectorAll("[data-site]"))
    if (at[link.dataset.site]) {
      link.href = at[link.dataset.site];
      (link.closest("li") ?? link).hidden = false;
    }
}

/** Draws whatever comes near, one drawing in a frame, and everything that is still missing when the page is printed or gone through with the keys. */
export function how(root) {
  links(root).catch(report);
  const empty = new Set(root.querySelectorAll("[data-draw]")),
    near = [];
  const draw = (place) => {
    if (empty.delete(place)) DRAW[place.dataset.draw](place);
  };
  const next = () => {
    draw(near.shift());
    if (near.length) requestAnimationFrame(next);
  };
  const watch = new IntersectionObserver(
    (seen) => {
      const waiting = near.length;
      for (const { target, isIntersecting } of seen)
        if (isIntersecting) {
          watch.unobserve(target);
          near.push(target);
        }
      if (!waiting && near.length) requestAnimationFrame(next);
    },
    { rootMargin: "60% 0%" },
  );
  for (const place of empty) watch.observe(place);
  addEventListener("beforeprint", () => empty.forEach(draw));
  // Whoever goes by keys can be faster than that, and a drawing that comes later pushes away what has the focus.
  const drawAll = () => {
    const at = document.activeElement;
    if (!empty.size || !root.contains(at) || !at.matches(":focus-visible")) return;
    empty.forEach(draw);
    at.scrollIntoView({ block: "nearest" });
  };
  root.addEventListener("focusin", drawAll);
  drawAll();
}
