// Four pictures for the four things that hiding does not protect against.

import { cast, drawPerson } from "../../../crowd/draw.js";
import { OUTSIDE } from "../colours.js";
import { Frames } from "../frames.js";

const WHITE = "#FFFFFF";
const COUNTS = [12, 9, 4, 0, 7, 3, 8, 2, 5]; // of a small made-up total

export function startLimits(part) {
  const pictures = { lie: aDeskThatLies, others: allTheOthers, one: onePerson, editions: twoEditions };
  for (const [name, picture] of Object.entries(pictures)) {
    const place = part.querySelector(`[data-picture="${name}"]`);
    const canvas = place.appendChild(Object.assign(document.createElement("canvas"), { ariaHidden: "true" }));
    canvas.style.position = "absolute"; // or its standard width would widen the place it is drawn for
    new Frames(() => draw(canvas, place, picture)).watch(place);
  }
}

function draw(canvas, { clientWidth: width, clientHeight: height }, picture) {
  if (!width || !height) return;
  const density = Math.min(3, devicePixelRatio || 1),
    pen = canvas.getContext("2d");
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  canvas.style.cssText = `position: absolute; inset: 0; width: ${width}px; height: ${height}px`;
  pen.setTransform(density, 0, 0, density, 0, 0);
  picture(pen, width, height - 6);
}

const person = (pen, options) => drawPerson(pen, { colours: OUTSIDE, ...options });

/** Everything is fine here, says the board. */
function aDeskThatLies(pen, width, ground) {
  const size = ground * 0.62,
    x = width * 0.38;
  const hands = person(pen, { who: 41, pose: "liftBoard", x, y: ground, size });
  const board = { width: size * 1.7, height: size * 0.52 };
  sheet(pen, { x: x - board.width / 2, y: Math.min(hands.left.y, hands.right.y) - board.height + 3, ...board });
  write(pen, "All is well", x, Math.min(hands.left.y, hands.right.y) - board.height * 0.36, size * 0.3);
}

/** They have put their own tables aside, and one is left that everybody can read. */
function allTheOthers(pen, width, ground) {
  const size = ground * 0.7;
  [27, 14, 8, 66].forEach((who, i) =>
    person(pen, { who, pose: "stand", x: width * (0.09 + i * 0.13), y: ground, size, edge: true }),
  );
  const x = width * 0.79,
    hands = person(pen, { who: 75, pose: "holdBoard", x, y: ground, size });
  const board = size * 0.62,
    y = Math.min(hands.left.y, hands.right.y) - board * 0.55;
  counts(pen, { x: x - board / 2, y, width: board });
}

/** One of them is in a square of their own. */
function onePerson(pen, width, ground) {
  const size = ground * 0.62,
    people = cast(7),
    across = 9;
  for (const row of [1, 0]) {
    for (let i = 0; i < across - row; i += 1) {
      const who = people[(row * across + i * 5) % 100],
        one = row === 0 && i === 4;
      person(pen, {
        who,
        pose: "stand",
        x: (width * (i + 0.5 + row * 0.5)) / across,
        y: ground - row * size * 0.34,
        size,
        quiet: !one,
        edge: true,
      });
    }
  }
}

/** The same total twice, and one square is different. */
function twoEditions(pen, width, ground) {
  const size = ground * 0.48,
    board = size * 0.94;
  [
    [21, 0.24, null],
    [90, 0.72, 4],
  ].forEach(([who, at, changed]) => {
    const x = width * at,
      hands = person(pen, { who, pose: "liftBoard", x, y: ground, size });
    counts(pen, { x: x - board / 2, y: Math.min(hands.left.y, hands.right.y) - board + 3, width: board }, changed);
  });
}

/** A square board with counts of people. One of them can have gone up by one, and shows it. */
function counts(pen, { x, y, width }, changed = null) {
  const cell = width / 3;
  pen.fillStyle = OUTSIDE.ground;
  pen.fillRect(x - 2, y - 2, width + 4, width + 4);
  COUNTS.forEach((count, i) => {
    const [left, top] = [x + (i % 3) * cell, y + Math.floor(i / 3) * cell];
    pen.fillStyle = i === changed ? OUTSIDE.accent : WHITE;
    pen.fillRect(left, top, cell - 1.5, cell - 1.5);
    write(
      pen,
      String(i === changed ? count + 1 : count),
      left + cell / 2,
      top + cell * 0.72,
      cell * 0.62,
      i === changed ? WHITE : OUTSIDE.ink,
    );
  });
}

function sheet(pen, { x, y, width, height }) {
  pen.fillStyle = WHITE;
  pen.fillRect(x, y, width, height);
}

function write(pen, text, x, y, size, colour = OUTSIDE.ink) {
  pen.fillStyle = colour;
  pen.font = `640 ${size}px Jost, sans-serif`;
  pen.textAlign = "center";
  pen.fillText(text, x, y);
}
