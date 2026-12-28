// A hundred people in a line, the counted ones in colour and doing it. Those who could do it, too, but
// with more trouble, come next, in a light tone. The line is a scale, too: the thirtieth person stands
// at 30 of 100, so other figures can be marked along it. Where there is little room they stand four
// deep. They are counted from the left there as well, one file after the other, so the scale stays the
// same.

import { cast, drawPerson, sceneOf, SCENES } from "../../crowd/person.js";
import { costume } from "../../crowd/stage.js";

const PAPER = {
  ground: "#F4EBD8",
  quiet: "#DCCFB4",
  accent: "#D7301F",
  ink: "#1D1B2E",
  dark: "#1D1B2E",
  wear: ["#D7301F", "#F9C22E", "#1F5FA8", "#1D1B2E"],
  seat: "#B9A27C",
  leaf: "#1F7A4D",
  bloom: ["#D7301F", "#F9C22E", "#1F5FA8"],
};
/** People from all of England wear blue, so that nobody takes them for the people of this hospital. */
const ENGLAND = {
  ...PAPER,
  pale: "#9CC3E6",
  accent: "#1F5FA8",
  wear: ["#1F5FA8", "#8FB9E3", "#16224E", "#4E8FD0"],
  bloom: ["#1F5FA8", "#4E8FD0", "#16224E"],
};

/** The range that is usual is a yellow field. Whatever of the pale people lies in it is a darker yellow. */
const FIELD = { ground: "#F9C22E", quiet: "#E3A81C" };

/** Who lies or sits takes more room than a place has. So every second, third or fourth is a step further back. */
const STEPS_BACK = { kneel: 2, ease: 3, windows: 4, socks: 2, chair: 2, work: 2 };
/** Whose figure it is decides what they wear. */
const WORLDS = { here: PAPER, england: ENGLAND, yours: { ...SCENES.arrive, shade: null } };
/** How far behind the next row stands, in heights. */
const BEHIND = 0.62;
/** Hands, tools and beds reach over the ends of the line. */
const OVER = 40;
/** Around somebody who is left blank: the eight directions in which a line is drawn. */
const AROUND = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
];

/** Draws the line into its element, or draws it again after the width has changed. */
export function drawLine(element) {
  const { scene, question, joint, count, partly = 0, of = 100, blank = 0, whose } = element.dataset;
  const width = element.clientWidth,
    height = element.clientHeight;
  const style = getComputedStyle(element),
    given = (name) => Number(style.getPropertyValue(name));
  const deep = given("--rows"),
    place = width / Math.ceil(of / deep),
    size = place * given("--tall");
  const canvas = element.querySelector("canvas") ?? element.appendChild(document.createElement("canvas"));
  const sharp = Math.min(3, devicePixelRatio);
  canvas.width = (width + OVER * 2) * sharp;
  canvas.height = height * sharp;
  canvas.style.width = `${width + OVER * 2}px`;
  canvas.style.height = `${height}px`;
  const pen = canvas.getContext("2d");
  pen.scale(sharp, sharp);

  const field = new Path2D();
  field.rect(OVER + (width * given("--from")) / 100, 0, (width * (given("--to") - given("--from"))) / 100, height);

  const { can, partly: almost } = sceneOf(scene, question),
    steps = STEPS_BACK[scene] ?? 1;
  const first = Number(count),
    last = first + Number(partly);
  const people = cast()
    .slice(0, of)
    .map((who, i) => {
      const row = i % deep,
        file = Math.floor(i / deep),
        counted = i < last,
        pale = i >= first && counted,
        back = counted ? file % steps : 0;
      const poses = pale ? almost : can,
        does = poses[joint] ?? poses;
      const doing = counted ? does[i % does.length] : "about",
        pose = doing === "about" ? who.habit : doing;
      return {
        who: counted ? costume(who, scene) : who,
        counted,
        pale,
        row,
        back,
        file,
        blank: isBlank(i, of, blank),
        x: OVER + (file + 0.5) * place,
        y: height - 2 - row * size * BEHIND - back * size * 0.2,
        pose,
        facing: pose === who.habit && who.left ? "left" : "right",
      };
    });
  // The back comes first. In a row everyone covers the next, but sleepers lie the other way round.
  const next = scene === "windows" ? 1 : -1;
  people.sort(
    (a, b) => b.row - a.row || a.counted - b.counted || b.back - a.back || (a.file - b.file) * (a.counted ? next : -1),
  );
  for (const { who, x, y, pose, facing, counted, pale, blank } of people) {
    const person = { who, x, y, pose, facing, size, colours: WORLDS[whose], quiet: !counted, pale, edge: true };
    if (blank) drawBlank(pen, person);
    else drawPerson(pen, person);
    if (counted) continue;
    pen.save();
    pen.clip(field);
    drawPerson(pen, { ...person, colours: { ...person.colours, ...FIELD } });
    pen.restore();
  }
  element.classList.add("drawn");
}

/** Those who are left blank are spread over the line, each somewhere in a stretch of their own. */
function isBlank(i, of, blank) {
  const stretch = of / blank,
    own = Math.floor(i / stretch);
  return i === Math.floor((own + 0.2 + 0.6 * ((own * 0.618) % 1)) * stretch) || Number(blank) === Number(of);
}

/** An empty outline of a person, with nothing in it to know them by. */
function drawBlank(pen, person) {
  const outline = Math.max(1, person.size / 60);
  for (const [x, y] of AROUND)
    drawPerson(pen, {
      ...person,
      x: person.x + x * outline,
      y: person.y + y * outline,
      colours: { ...person.colours, quiet: person.colours.ink },
      quiet: true,
      edge: false,
    });
  drawPerson(pen, { ...person, colours: { ...person.colours, quiet: "#FFFFFF" }, quiet: true, edge: false });
}
