// A hundred people in a line, the counted ones in colour and doing it. The line is a scale too:
// the thirtieth person stands at 30 of 100, so another figure can be marked above the heads. Where
// there is little room the hundred stand in four rows, and the front row counts first.

import { cast, drawPerson, SCENES } from "../../crowd/draw.js";
import { costume } from "../../crowd/stage.js";

const PAPER = {
  ground: "#F4EBD8", quiet: "#DCCFB4", accent: "#D7301F", ink: "#1D1B2E", dark: "#1D1B2E",
  wear: ["#D7301F", "#F9C22E", "#1F5FA8", "#1D1B2E"], seat: "#B9A27C", leaf: "#1F7A4D", bloom: ["#D7301F", "#F9C22E", "#1F5FA8"],
};
/** People from all of England wear blue, so that nobody takes them for the people of this hospital. */
const ENGLAND = { ...PAPER, accent: "#1F5FA8", wear: ["#1F5FA8", "#8FB9E3", "#16224E", "#4E8FD0"], bloom: ["#1F5FA8", "#4E8FD0", "#16224E"] };

/** Who lies or sits takes more room than a place has. So every second, third or fourth is a step further back. */
const STEPS_BACK = { kneel: 2, ease: 3, windows: 4, socks: 2, chair: 2, work: 2 };
/** Whose figure it is decides what they wear. */
const WORLDS = { here: PAPER, england: ENGLAND, yours: SCENES.arrive };
/** How far behind the next row stands, in heights. */
const BEHIND = .62;
/** Hands, tools and beds reach over the ends of the line. */
const OVER = 40;

/** Draws the line into its element, or draws it again after the width has changed. */
export function drawLine(element) {
  const { scene, joint, count, of = 100, whose } = element.dataset;
  const width = element.clientWidth, height = element.clientHeight;
  const style = getComputedStyle(element), given = (name) => Number(style.getPropertyValue(name));
  const inRow = Math.ceil(of / given("--rows")), place = width / inRow, size = place * given("--tall");
  const canvas = element.querySelector("canvas") ?? element.appendChild(document.createElement("canvas"));
  const sharp = Math.min(3, devicePixelRatio);
  canvas.width = (width + OVER * 2) * sharp;
  canvas.height = height * sharp;
  canvas.style.width = `${width + OVER * 2}px`;
  canvas.style.height = `${height}px`;
  const pen = canvas.getContext("2d");
  pen.scale(sharp, sharp);

  const does = SCENES[scene].can[joint] ?? SCENES[scene].can, steps = STEPS_BACK[scene] ?? 1;
  const people = cast().slice(0, of).map((who, i) => {
    const row = Math.floor(i / inRow), counted = i < Number(count), back = counted ? i % steps : 0;
    const doing = counted ? does[i % does.length] : "about", pose = doing === "about" ? who.habit : doing;
    return {
      who: counted ? costume(who, scene) : who, counted, row, back, place: i % inRow,
      x: OVER + (i % inRow + .5) * place,
      y: height - 2 - row * size * BEHIND - back * size * .2,
      pose,
      facing: pose === who.habit && who.left ? "left" : "right",
    };
  });
  // The back comes first. In a row everyone covers the next, but sleepers lie the other way round.
  const next = scene === "windows" ? 1 : -1;
  people.sort((a, b) => b.row - a.row || a.counted - b.counted || b.back - a.back || (a.place - b.place) * (a.counted ? next : -1));
  for (const { who, x, y, pose, facing, counted } of people) drawPerson(pen, { who, x, y, pose, facing, size, colours: WORLDS[whose], quiet: !counted, edge: true });
  element.classList.add("drawn");
}
