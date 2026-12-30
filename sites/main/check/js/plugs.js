// Experiment 7: four plugs in a wall, and somebody at each of them who pulls. The buttons below are links to the real page
// with that one thing cut off (js/pulled.js), so all that happens here is the drawing.

import { cast, drawPerson } from "../../crowd/draw.js";
import { SvgPen } from "../../crowd/person.js";
import { shape } from "./svg.js";

const COLOURS = {
  ground: "#C3A8EA",
  quiet: "#9F7FD1",
  ink: "#1D1B2E",
  accent: "#F9C22E",
  wear: ["#FFF6E0", "#D7301F", "#1A5595", "#F9C22E"],
};
const PLUG = "#D7301F",
  OTHER = "#F9C22E";
/** The picture, and in it the ground, how high people are, and where the hand is that holds the cable. */
const WIDTH = 240,
  HEIGHT = 264,
  GROUND = 258,
  SIZE = 236,
  HAND = 124;
/** Where the wall ends, how thick its socket is, and how long a plug is without its prongs. */
const WALL = 16,
  SOCKET = 14,
  BODY = 34,
  PRONGS = 20;

/** Who pulls which plug. The hospitals hang on it together, each with a wire of its own. The other AI is in the wall already. */
const PEOPLE = {
  ai: { who: 33 },
  recovery: { who: 41 },
  "north-east": { who: 26, wires: 12 },
  nonsense: { who: 71, isSwapped: true },
};

const line = (d, colour, width) =>
  shape("path", { d, fill: "none", stroke: colour, "stroke-width": width, "stroke-linecap": "butt" });

/** A plug whose prongs point to the left and end at x. One in the wall doesn't show them. */
function plug(x, y, colour, isIn = false) {
  const back = x + PRONGS;
  return shape(
    "g",
    { fill: colour },
    ...(isIn ? [] : [-9, 4]).map((by) => shape("rect", { x, y: y + by, width: PRONGS, height: 5, fill: COLOURS.ink })),
    shape("path", { d: `M${back} ${y - 17}h${BODY - 14}l14 9v16l-14 9h${14 - BODY}z` }),
  );
}

/** From the hand down to the ground and out of the picture: one cable, or many wires that part on their way. */
function cables(y, wires) {
  const spread = wires > 1 ? 3.6 : 0;
  return Array.from({ length: wires }, (_, i) => {
    const down = GROUND - 4 - i * spread;
    return line(
      `M${HAND} ${y}C${HAND + 6} ${y + 60} ${HAND - 20 + i * 4} ${down} ${HAND + 44 + i * 4} ${down}H${WIDTH}`,
      COLOURS.ink,
      wires > 1 ? 1.8 : 5,
    );
  });
}

function draw({ who, wires = 1, isSwapped = false }) {
  const pose = { who: cast()[who], pose: "pull", facing: "left", size: SIZE, colours: COLOURS };
  const { left } = drawPerson(new SvgPen(1, 1), pose),
    y = GROUND + left.y;
  const pen = new SvgPen(WIDTH, HEIGHT);
  drawPerson(pen, { ...pose, x: HAND - left.x, y: GROUND });
  const wall = WALL + SOCKET,
    from = wall + (isSwapped ? 26 : 4), // where the prongs of the plug in the hand end
    end = from + PRONGS + BODY;
  // A cable full of loops, which goes nowhere.
  const scribble = `M${wall + BODY + 2} ${y - 62}c22 0 26 -22 10 -22s-12 28 12 26s22 -34 6 -32s-8 38 18 34s24 -40 8 -40s-10 44 18 40s20 -30 40 -26`;
  return shape(
    "svg",
    { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, preserveAspectRatio: "xMinYMax", "aria-hidden": "true" },
    shape("rect", { x: 0, y: 0, width: WALL, height: HEIGHT, fill: COLOURS.quiet }),
    shape("rect", { x: WALL, y: y - 28, width: SOCKET, height: 56, rx: 3, fill: "#FFF6E0" }),
    isSwapped && shape("rect", { x: WALL, y: y - 90, width: SOCKET, height: 56, rx: 3, fill: "#FFF6E0" }),
    isSwapped && line(scribble, COLOURS.ink, 4),
    isSwapped && plug(wall - PRONGS, y - 62, OTHER, true),
    shape(
      "g",
      { class: "pulled-out" },
      ...cables(y, wires),
      line(`M${end - 2} ${y}H${HAND}`, COLOURS.ink, 5),
      plug(from, y, PLUG),
      shape("image", {
        href: `data:image/svg+xml,${encodeURIComponent(pen.toString())}`,
        width: WIDTH,
        height: HEIGHT,
      }),
    ),
  );
}

/** Draws a picture into every element with data-plug. */
export function plugs(section) {
  for (const place of section.querySelectorAll("[data-plug]")) place.append(draw(PEOPLE[place.dataset.plug]));
}
