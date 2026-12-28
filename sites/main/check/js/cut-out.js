// Pictures of a hundred people each, with some of them cut out: the ground of the page shows where they
// stood. This page and the front page use it to show who is blanked out in a public file.
//
//   cutOut(canvas, [100, 34, 4], { gap: 12 });

import { cast, drawPerson } from "../../crowd/draw.js";
import { random, shuffle } from "../../crowd/people.js";

const WALL = {
  ground: "#17807E",
  quiet: "#17807E",
  ink: "#1D1B2E",
  accent: "#F9C22E",
  wear: ["#F9C22E", "#D7301F", "#F4A9BC", "#1D1B2E"],
};
/** The ways a hundred people can stand: how many in a row, and how many rows. */
const SHAPES = [
  [10, 10],
  [20, 5],
  [25, 4],
];
/** Room for one person, against their height: to the side, up to the row behind, and for the last row. */
const ROOM = { side: 0.27, deep: 0.45, head: 1.07 };

/**
 * Paints the pictures next to each other. They fill the canvas, in the size its style gives it.
 *
 * :param blanks: how many of a hundred people are cut out, one number for each picture
 * :param gap: the room between two pictures, in pixels
 * :param seed: the same seed gives the same people. The pictures after the first have the next ones.
 * :param everybody: whether to paint those who would be cut out as well
 * :return: for each picture where its hundred people stand: { x, y, size, share, blank }. `share` is how
 *   far that is from the picture's left edge, 0 to 1.
 */
export function cutOut(canvas, blanks, { gap = 0, seed = 0, everybody = false } = {}) {
  const { width, height } = canvas.getBoundingClientRect();
  canvas.width = Math.round(width * devicePixelRatio);
  canvas.height = Math.round(height * devicePixelRatio);
  // What Chrome draws while it prints stays shapes, and no preview gets through hundreds of cuts inside each other.
  // So they are drawn apart, and arrive as a picture.
  const apart = Object.assign(document.createElement("canvas"), { width: canvas.width, height: canvas.height });
  const pen = apart.getContext("2d");
  pen.scale(canvas.width / width, canvas.height / height);
  const wide = (width - gap * (blanks.length - 1)) / blanks.length;
  const places = blanks.map((blank, i) => {
    pen.save();
    pen.translate(i * (wide + gap), 0);
    pen.beginPath();
    pen.rect(0, 0, wide, height);
    pen.clip();
    const own = paint(pen, wide, height, { blank, seed: seed + i, everybody });
    pen.restore();
    return own;
  });
  canvas.getContext("2d").drawImage(apart, 0, 0);
  return places;
}

function paint(pen, width, height, { blank, seed, everybody }) {
  const people = cast(11 + seed);
  const out = new Set(shuffle([...people.keys()], random(30 + seed)).slice(0, blank));
  const places = stand(width, height).map((place, i) => ({ ...place, blank: out.has(i) }));
  pen.fillStyle = WALL.ground;
  pen.fillRect(0, 0, width, height);
  for (let i = people.length - 1; i >= 0; i -= 1) {
    // those at the back first
    const who = people[i];
    const { x, y, size } = places[i];
    const at = { who, pose: who.habit, facing: who.left ? "left" : "right", x, y, size, colours: WALL };
    if (everybody || !out.has(i)) drawPerson(pen, { ...at, edge: true });
    else {
      drawPerson(pen, { ...at, edge: true, quiet: true }); // a line around them, as around everybody
      pen.globalCompositeOperation = "destination-out";
      drawPerson(pen, { ...at, quiet: true });
      pen.globalCompositeOperation = "source-over";
    }
  }
  return places;
}

/** Where a hundred people stand, in the shape in which they are largest. */
function stand(width, height) {
  const tries = SHAPES.map(([columns, rows]) => {
    const pitch = width / (columns + 0.9);
    return { columns, rows, pitch, size: Math.min(pitch / ROOM.side, height / (ROOM.head + (rows - 1) * ROOM.deep)) };
  });
  const { columns, rows, pitch, size } = tries.reduce((best, next) => (next.size > best.size ? next : best));
  const deep = (height - size * ROOM.head) / (rows - 1);
  return Array.from({ length: columns * rows }, (_, i) => {
    const row = Math.floor(i / columns);
    const x = ((i % columns) + (row % 2 ? 1.15 : 0.75)) * pitch;
    return { x, y: height - size * 0.03 - row * deep, size, share: x / width };
  });
}
