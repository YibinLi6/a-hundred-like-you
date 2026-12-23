// The drawings of "How it works", below the first screen. They are made when the visitor comes near,
// so that the first screen never waits for them. The words are in index.html.

import { drawPerson, SCENES, SvgPen } from "../../crowd/draw.js";
import { el, fill } from "../../ui/dom.js";
import { FLOOR, giver, picture, taker } from "../../ui/handover.js";

const { windows: NIGHT, walk: ORANGE, kneel: GREEN, stride: LILAC } = SCENES;
const TOSSING = 8;

/** A canvas as large as its place, drawn again when the place changes. */
function canvas(place, draw) {
  const surface = el("canvas"), pen = surface.getContext("2d");
  fill(place, surface);
  let drawn = 0;
  new ResizeObserver(() => {
    const width = place.clientWidth, height = place.clientHeight, fine = Math.min(2, devicePixelRatio || 1);
    if (!width || drawn === width * fine) return;
    drawn = width * fine;
    surface.width = Math.round(width * fine);
    surface.height = Math.round(height * fine);
    pen.scale(fine, fine);
    draw(pen, width, height);
  }).observe(place);
}

/** The same person in the same bed, on two nights. */
function bed(place, pose, words) {
  const pen = new SvgPen(620, 370);
  drawPerson(pen, { who: TOSSING, pose, x: 310, y: 366, size: 500, colours: NIGHT });
  const image = picture(pen, "bed");
  image.alt = words;
  place.append(image);
}

/** Always the same irregularity, between 0 and 1, so that people don't stand in ranks. */
const scatter = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

/** As many people as the sentence says, up to the horizon. In front, at the only desk, those from one hospital. */
function field(place) {
  const says = (fact) => Number(place.closest(".plate").querySelector(`[data-fact="${fact}"]`).textContent.replace(/\D/g, ""));
  const here = says("typical-group-hospital-all-goals"), all = says("typical-group-england-all-goals");
  canvas(place, (pen, width, height) => {
    const near = Math.min(150, height * .36, width * .25), step = near * .36, ground = height - near * .62, horizon = height * .06 + near * .12;
    // Each row is a little further away, so its people are smaller and there are more of them.
    const rows = [];
    for (let left = all - here, away = 1; left > 0; away += .235) {
      const fits = Math.ceil(width / (step / away)) + 1, count = Math.min(fits, left);
      rows.push({ away, count, gap: count < fits ? width / count : step / away });
      left -= count;
    }
    rows.reverse().forEach(({ away, count, gap }, row) => {
      const y = horizon + (ground - horizon) / away, shift = scatter(row);
      for (let i = 0; i < count; i++) {
        const who = (row * 37 + i * 17) % 100, x = (i + shift + scatter(row * 100 + i) * .3) * gap;
        drawPerson(pen, { who, pose: "stand", x, y, size: near * .92 / away, colours: ORANGE, quiet: true, edge: true });
      }
    });
    queue(pen, { width, height, here, size: near * 1.12 });
  });
}

const WAITING = ["profile", "three", "stand", "bag", "stick", "behind", "folded", "profile", "look", "clasped"];

function queue(pen, { width, height, here, size }) {
  const desk = size * .95, side = Math.max(20, width * .0444), room = width - 2 * side - desk * 1.25, lines = room / here < size * .2 ? 2 : 1, each = Math.ceil(here / lines);
  const ground = height - 4;
  for (let line = lines - 1; line >= 0; line--) {
    for (let i = 0; i < Math.min(each, here - line * each); i++) {
      const who = (line * each + i) * 7 % 100;
      drawPerson(pen, { who, pose: WAITING[(line * 3 + i) % WAITING.length], x: side + size * .18 + (i + line / 2) * (room / each), y: ground - line * size * .16, size, colours: ORANGE, edge: true });
    }
  }
  const x = width - side - desk;
  drawPerson(pen, { who: 26, pose: "stand", x: x + desk * .55, y: ground, size, colours: ORANGE, edge: true });
  const box = (left, top, wide, tall, colour) => { pen.fillStyle = colour; pen.fillRect(left, top, wide, tall); };
  box(x - 4, ground - size * .48 - 4, desk + 8, size * .48 + 8, ORANGE.ground);
  box(x, ground - size * .48, desk, size * .06, ORANGE.ink);
  box(x + size * .06, ground - size * .4, desk - size * .12, size * .4 + 4, ORANGE.ink);
}

const party = (name, about) => el("p", {}, el("b", { class: "t-label" }, name), " ", about);

/** One guide, three desks, and between them what the guide is allowed to say. */
function notes(place) {
  const desk = (name, about, words, who) => el("li", {},
    el("blockquote", { class: "t-sub" }, words), taker({ who, colours: GREEN, desk: GREEN.accent }), party(name, about));
  fill(place, el("div", { class: "from" }, party("The guide", "on this page"), giver({ colours: GREEN })), el("ul", {},
    desk("The evidence desk", "knows the research", "What helps with kneeling after a new knee?", 26),
    desk("The recovery desk", "knows the first weeks at home", "When can someone drive again after a new knee?", 41),
    desk("A hospital's desk", "speaks for one hospital", "How did it go for people operated on at Epsom?", 14)));
}

function home(place) {
  const pen = new SvgPen(424, 420);
  drawPerson(pen, { who: 14, pose: "read", x: 170, y: 416, size: 520, colours: { ...LILAC, seat: "#7B52C2" } });
  fill(place, picture(pen, "chair"));
}

const OFF = ["walk", "walkDog", "walkScarf", "walk", "walkStick", "walkDog", "walk"];

/** On they go. A dog walks ahead, so there is more room before the next person. */
function leaving(place) {
  canvas(place, (pen, width, height) => {
    const size = height * .92, step = size * .62;
    for (let i = 0, x = 0; x < width + step; i++) {
      const pose = OFF[i % OFF.length];
      drawPerson(pen, { who: (i * 13 + 5) % 100, pose, x, y: height - 3, size, colours: FLOOR, edge: true });
      x += pose === "walkDog" ? step * 1.45 : step;
    }
  });
}

const DRAW = { before: (place) => bed(place, "awake", "Someone sits up in bed, awake."), after: (place) => bed(place, "sleep", "The same person is asleep."), field, notes, home, leaving };

/** Our other sites, as the list says that pins what they publish. A site without an address stays out. */
async function links(root) {
  const { cards, source } = await (await fetch("epoch.json")).json();
  const at = { evidence: new URL("/", cards.evidence.url), recovery: new URL("/", cards.recovery.url), source };
  for (const link of root.querySelectorAll("[data-site]")) if (at[link.dataset.site]) {
    link.href = at[link.dataset.site];
    link.closest("li").hidden = false;
  }
}

/** Draws whatever comes near. */
export function how(root) {
  links(root).catch((error) => console.error(error));
  const watch = new IntersectionObserver((seen) => {
    for (const { target, isIntersecting } of seen) if (isIntersecting) {
      watch.unobserve(target);
      DRAW[target.dataset.draw](target);
    }
  }, { rootMargin: "60% 0%" });
  for (const place of root.querySelectorAll("[data-draw]")) watch.observe(place);
}
