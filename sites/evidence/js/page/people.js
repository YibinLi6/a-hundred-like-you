// Draws everyone who took part in a study. All of a crowd fit into the room their card gives them, as
// large as that allows. Those who were to get what was tested stand on the left, doing it.

import { cast, drawPerson, SCENES } from "../../crowd/person.js";
import { random } from "../../crowd/people.js";

const COLOURS = {
  ground: "#FA7F46",
  quiet: "#E2642A",
  accent: "#FFF6E0",
  ink: "#14121F",
  dark: "#14121F",
  wear: ["#1D1B2E", "#F9C22E", "#FFF6E0", "#1F5FA8"],
  leaf: "#1F7A4D",
  bloom: ["#FFF6E0", "#F9C22E", "#1F5FA8"],
};
/** In heights of a person: how close people may stand side by side, and how close rows may come. */
const BESIDE = 0.32,
  BEHIND = 0.42,
  FAR = 1.08;
/** The tallest are a little taller than the average the heights are given in. */
const TALLEST = 1.12;
/** Free places between those who were to get what was tested and the others. */
const GAP = 2;
/** Knees, hands and flowers reach over the ends of a row. */
const OVER = 40;
/** So long a frame may take, in milliseconds. A large crowd comes in over a few frames. */
const FRAME = 10;

const running = new WeakMap();

/**
 * Draws the crowd of a card, large ones over a few frames.
 *
 * :param onPaper: draws everyone at once, and as one picture. Browsers would otherwise print every
 *   single line of a drawing, which makes a hundred megabytes of all cards.
 */
export function drawCrowd(element, { onPaper = false } = {}) {
  const { figures, treated = 0, poses = "", scene } = element.dataset,
    colours = SCENES[scene] ?? COLOURS;
  const width = element.clientWidth,
    height = element.clientHeight,
    sharp = onPaper ? 2 : Math.min(2, devicePixelRatio);
  const canvas = element.querySelector("canvas") ?? element.appendChild(document.createElement("canvas"));
  canvas.width = (width + OVER * 2) * sharp;
  canvas.height = height * sharp;
  // In shares of the crowd's width, so that people keep their size in it on paper, too.
  const share = (length) => `${(length / width) * 100}%`;
  canvas.style.width = share(width + OVER * 2);
  canvas.style.marginInline = share(-OVER);
  const sheet = onPaper ? new OffscreenCanvas(canvas.width, canvas.height) : canvas,
    pen = sheet.getContext("2d");
  pen.setTransform(sharp, 0, 0, sharp, OVER * sharp, 0);

  const people = placesOf({ all: Number(figures), treated: Number(treated), poses: poses.split(" "), width, height });
  cancelAnimationFrame(running.get(element));
  let next = 0;
  const draw = () => {
    const end = onPaper ? Infinity : performance.now() + FRAME;
    while (next < people.length && (next % 20 > 0 || performance.now() < end))
      drawPerson(pen, { ...people[next++], colours, edge: true });
    if (next < people.length) running.set(element, requestAnimationFrame(draw));
  };
  draw();
  if (onPaper) canvas.getContext("2d").drawImage(sheet, 0, 0);
}

/** Where each person stands, those at the back first. */
function placesOf({ all, treated, poses, width, height }) {
  const parts = [{ count: treated, poses }, { count: all - treated }].filter(({ count }) => count > 0);
  const { rows, place, size, behind } = fitting(parts, width, height);
  const chance = random(all),
    cards = cast(),
    found = [];
  let from = 0;
  for (const { count, poses } of parts) {
    const columns = Math.ceil(count / rows);
    for (let i = 0; i < count; i += 1) {
      const row = Math.floor(i / columns),
        who = cards[Math.floor(chance() * cards.length)];
      const pose = poses ? poses[Math.floor(chance() * poses.length)] : who.habit;
      const aside = rows > 1 ? (row % 2 ? 0.25 : -0.25) + (chance() - 0.5) * 0.3 : 0;
      found.push({
        who,
        pose,
        size,
        facing: !poses && who.left ? "left" : "right",
        x: (from + (i % columns) + 0.5 + aside) * place,
        y: height - 3 - row * behind * size,
        row,
      });
    }
    from += columns + GAP;
  }
  return found.sort((a, b) => b.row - a.row || b.x - a.x);
}

/** In how many rows people are largest. The rows then spread over the height that is left. */
function fitting(parts, width, height) {
  const most = parseFloat(getComputedStyle(document.documentElement).fontSize) * 6.25;
  let best = { size: 0 };
  for (let rows = 1; rows <= 200; rows += 1) {
    const columns = parts.reduce((sum, { count }) => sum + Math.ceil(count / rows), (parts.length - 1) * GAP),
      place = width / columns;
    const size = Math.min(most, place / BESIDE, height / (TALLEST + (rows - 1) * BEHIND));
    if (size > best.size * 1.001) best = { rows, place: Math.min(place, size * 0.5), size };
  }
  return { ...best, behind: Math.min(FAR, (height / best.size - TALLEST) / Math.max(1, best.rows - 1)) };
}
