// The drawing itself: every pose with every thing, single figures, whole pictures, and black and white.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import {
  cast,
  drawPeople,
  drawPerson,
  HATCH,
  icon,
  picture,
  POSES,
  posesOf,
  row,
  SCENES,
  SvgPen,
} from "../../shared/crowd/draw.js";
import { GESTURES } from "../../shared/crowd/motion.js";
import { costume } from "../../shared/crowd/stage.js";
import { lights } from "./lights.mjs";

const names = Object.keys(SCENES);

/** Fails for a picture that a browser could not read. */
function sound(svg, about) {
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" /, about);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity|null/, about);
  const open = [];
  for (const [, end, name, self] of svg.matchAll(/<(\/?)([a-z]+)[^>]*?(\/?)>/g)) {
    if (end) assert.equal(open.pop(), name, about);
    else if (!self) open.push(name);
  }
  assert.deepEqual(open, [], about);
}

test("every pose can be drawn, both ways round, by people of all sorts", () => {
  const people = [0, 7, 21, 33, 48, 60, 81, 95].map((i) => cast()[i]);
  for (const pose of Object.keys(POSES))
    for (const facing of ["right", "left"])
      for (const who of [...people, costume(people[1], "windows"), costume(people[4], "wash")])
        for (const quiet of [false, true]) {
          const pen = new SvgPen(300, 300),
            hands = drawPerson(pen, {
              who,
              pose,
              facing,
              x: 150,
              y: 290,
              size: 200,
              colours: SCENES.kneel,
              quiet,
              edge: true,
            });
          sound(pen.toString(), `${pose}, ${facing}`);
          for (const { x, y } of Object.values(hands)) assert.ok(Number.isFinite(x) && Number.isFinite(y));
        }
});

test("every small gesture that a pose asks for exists", () => {
  for (const [name, { idle }] of Object.entries(POSES))
    assert.ok(!idle || GESTURES[idle], `${name} asks for "${idle}"`);
});

test("one figure says each scene, for both joints, with and without colour, inside its square", () => {
  for (const name of names)
    for (const joint of ["knee", "hip"])
      for (const counted of [true, false])
        for (const mono of [false, true]) {
          const svg = icon(name, { joint, counted, mono, size: 96 }),
            about = `${name}, ${joint}, ${counted}`;
          sound(svg, about);
          assert.match(svg, /viewBox="0 0 96 96"/);
          const [x, y] = /M(-?[\d.]+) (-?[\d.]+)/
            .exec(svg.replace(/<mask.*?<\/mask>/g, "").replace(/([\d.])-/g, "$1 -"))
            .slice(1)
            .map(Number);
          assert.ok(x > -2 && x < 98 && y > -2 && y < 98, `${about} starts at ${x}, ${y}`);
          if (mono)
            for (const [, r, g, b] of svg.matchAll(/(?:fill|stroke)="#(..)(..)(..)"/g))
              assert.ok(r === g && g === b, `${about}: #${r}${g}${b} is not a grey`);
        }
  assert.notEqual(icon("stairs", { joint: "knee" }), icon("stairs", { joint: "hip" }));
  assert.throws(() => icon("swim"), /There is no scene "swim"\. There are: arrive, kneel,/);
});

test("a question may have a figure of its own, and every other question takes the scene's", async () => {
  const options = { joint: "hip", ground: "#F68A5A" },
    scene = icon("ease", options),
    own = icon("ease", { ...options, question: "hip-sudden" });
  sound(own, "hip-sudden");
  assert.notEqual(own, scene);
  assert.equal(icon("ease", { ...options, question: "hip-pain" }), scene);
  assert.equal(icon("ease", { ...options, question: "no such question" }), scene);
  assert.ok(posesOf("ease", { joint: "hip", question: "hip-sudden" }).includes("read"));
  assert.deepEqual(posesOf("ease", { joint: "hip", question: "hip-sudden", counted: false }), ["holdHip"]);
  assert.deepEqual(posesOf("ease", { joint: "hip" }), ["deckChair"]);
  assert.match(
    picture({ scene: "ease", joint: "hip", question: "hip-sudden", counted: 92 }),
    /aria-label="A hundred people\. 92 sit at ease in armchairs with the newspaper\. 8 stand/,
  );
  const { questions } = JSON.parse(
    await readFile(new URL("../../shared/catalogue/catalogue.json", import.meta.url), "utf8"),
  );
  for (const [name, { own }] of Object.entries(SCENES))
    for (const id in own)
      assert.equal(questions.find((one) => one.id === id)?.scene, name, `${id} is a question of the scene ${name}`);
});

test("a line of small figures is as long as the people in it, and nobody is cut off", () => {
  const questions = names.flatMap((name) => [[name], ...Object.keys(SCENES[name].own ?? {}).map((id) => [name, id])]);
  const groups = [{ counted: true }, { partly: true }, { partly: true, mono: true }, { counted: false }];
  for (const [name, question] of questions)
    for (const joint of ["knee", "hip"])
      for (const [size, pitch] of [
        [62, 17],
        [50, 4],
      ])
        for (const count of [1, 13, 57])
          for (const group of groups) {
            const { svg, width, height } = row(name, { joint, question, from: 60, count, ...group, size, pitch }),
              about = `${count} in a line, ${question ?? name}, ${joint}, ${size}/${pitch}, ${JSON.stringify(group)}`;
            sound(svg, about);
            const [left, top, w, h] = /viewBox="(-?\d+) (-?\d+) (\d+) (\d+)" width="(\d+)" height="(\d+)"/
              .exec(svg)
              .slice(1)
              .map(Number);
            assert.deepEqual([w, h], [width, height], about);
            assert.ok(width >= (count - 3) * pitch && width <= count * pitch + 1.2 * size, `${about}: ${width} wide`);
            assert.ok(height <= size * 1.4, `${about}: ${height} high`);
            for (const [, x, y] of svg.replace(/([\d.])-/g, "$1 -").matchAll(/M(-?[\d.]+) (-?[\d.]+)/g))
              assert.ok(
                x > left - 2 && x < left + w + 2 && y > top - 2 && y < top + h + 2,
                `${about}: a form starts at ${x}, ${y}`,
              );
          }
});

test("a line of the middle group has one light tone, or slanting lines on paper, and its own way to do it", () => {
  for (const name of names)
    for (const joint of ["knee", "hip"]) {
      const line = (options) => row(name, { joint, count: 8, ...options }).svg,
        about = `${name}, ${joint}`,
        light = line({ partly: true });
      assert.ok(
        light.includes(`fill="${SCENES[name].pale}"`) && !light.includes(`fill="${SCENES[name].quiet}"`),
        about,
      );
      assert.equal(line({ partly: true, counted: false }), light, `${about}: "partly" decides`);
      assert.ok(line({ partly: true, mono: true }).includes('<clipPath id="crowd-hatch-'), about);
      if (name !== "arrive")
        assert.notDeepEqual(posesOf(name, { joint, partly: true }), posesOf(name, { joint }), about);
    }
});

test("in a line of sleepers every face shows, and where there is no room for beds the same people stand", () => {
  const size = 62,
    pitch = 17,
    bed = SCENES.windows.beds * pitch; // from one bed to the next at the same height
  for (const who of cast()) {
    const pen = new SvgPen(0, 0),
      { head } = drawPerson(pen, { who: costume(who, "windows"), pose: "sleep", size, colours: SCENES.windows });
    assert.ok(head.x + 0.08 * size < pen.bounds[0] + bed, `the next bed covers ${head.x} at ${pen.bounds[0] + bed}`);
  }
  const high = (options) => row("windows", { count: 30, size, ...options }).height,
    standing = high({ counted: false });
  assert.notEqual(high({ pitch }), standing);
  assert.equal(high({ pitch: 3 }), standing);
});

test("a picture shows as many people as it says: in their own colours, in half light, and in the shade", () => {
  for (const scene of names.filter((name) => SCENES[name].partly[0] !== "about" && !SCENES[name].joined))
    for (const [counted, partly] of [
      [0, 0],
      [13, 0],
      [12, 30],
      [30, 70],
      [100, 0],
    ]) {
      const svg = picture({ scene, counted, partly, width: 700, height: 160 }),
        about = `${scene}, ${counted} and ${partly}`;
      sound(svg, about);
      assert.deepEqual(
        lights(svg, SCENES[scene]),
        { own: counted, half: partly, shade: 100 - counted - partly },
        about,
      );
      assert.ok(svg.includes(`aria-label="A hundred people. ${counted} `), about);
    }
});

test("whoever is not counted keeps their face, their hair and the cut of their clothes, all in the tones of the shade", () => {
  for (const scene of names)
    for (const [i, one] of cast().entries()) {
      const pen = new SvgPen(200, 200),
        who = costume(one, scene),
        { ground, quiet, shade } = SCENES[scene];
      drawPerson(pen, { who, pose: "stand", x: 100, y: 190, colours: SCENES[scene], quiet: true, edge: true });
      const tones = new Set([...pen.toString().matchAll(/(?:fill|stroke)="(#\w+)"/g)].map(([, tone]) => tone)),
        about = `${scene}, person ${i}`;
      assert.deepEqual(
        [...tones].filter((tone) => ![ground, quiet, ...shade].includes(tone)),
        [],
        about,
      );
      assert.equal([shade[0], shade[3], shade[6]].filter((face) => tones.has(face)).length, 1, `${about}: one face`);
      assert.ok(
        who.hat || ["bald", "none"].includes(who.hair.style) || shade.slice(9).some((hair) => tones.has(hair)),
        `${about}: no hair`,
      );
    }
  const looks = new Set(
    cast().map((who) => {
      const pen = new SvgPen(200, 200);
      drawPerson(pen, { who, pose: "stand", x: 100, y: 190, colours: SCENES.kneel, quiet: true });
      return pen.toString();
    }),
  );
  assert.ok(looks.size > 95, `only ${looks.size} of a hundred look different`);
});

test("without a shade of its own whoever is quiet is a flat shape", () => {
  const pen = new SvgPen(200, 200);
  drawPerson(pen, { who: 3, x: 100, y: 190, colours: { ...SCENES.kneel, shade: null }, quiet: true, edge: true });
  assert.deepEqual(
    [...pen.toString().matchAll(/fill="(#\w+)"/g)].map(([, tone]) => tone),
    [SCENES.kneel.quiet],
  );
});

test("on paper without colour people are black, hatched, or an empty outline", () => {
  for (const scene of names.filter((name) => name !== "arrive"))
    for (const [counted, partly] of [
      [12, 30],
      [30, 0],
      [40, 60],
      [0, 100],
    ]) {
      const svg = picture({ scene, counted, partly, width: 700, height: 160, mono: true }),
        about = `${scene}, ${counted} and ${partly}`;
      sound(svg, about);
      for (const [, r, g, b] of svg.matchAll(/(?:fill|stroke)="#(..)(..)(..)"/g))
        assert.ok(r === g && g === b, `${about}: #${r}${g}${b} is not a grey`);
      assert.equal(svg.split('fill="#FFFFFF" stroke="#333333"').length - 1, 100 - counted - partly, about);
      const hatched = svg.split('<clipPath id="crowd-hatch-').length - 1;
      if (partly) assert.ok(hatched >= partly, `${about}: ${hatched} hatched forms`);
      else assert.equal(hatched, 0, about);
      assert.ok(!svg.includes("<pattern"), "browsers print a pattern as a coarse picture");
    }
});

test("single figures for counting on paper can be black, hatched or empty, too", () => {
  const pen = new SvgPen(60, 40);
  ["#000000", HATCH, "#FFFFFF"].forEach((quiet, i) =>
    drawPerson(pen, {
      who: i,
      x: 10 + i * 20,
      y: 38,
      size: 33,
      quiet: true,
      edge: true,
      colours: { ...SCENES.arrive, shade: null, ground: "#000000", quiet },
    }),
  );
  const svg = pen.toString();
  sound(svg, "three figures");
  assert.equal(svg.split('stroke="#000000" stroke-width="0.95"').length - 1, 1, "one of them has slanting lines");
  assert.deepEqual(
    [...svg.matchAll(/paint-order="stroke" fill="(.*?)"/g)].map(([, fill]) => fill),
    ["#000000", "#FFFFFF"],
  );
});

test("the print in a newspaper and the seats in a bus stay visible on paper", () => {
  for (const [name, question] of [["ease", "hip-sudden"], ["bus"]])
    assert.ok(icon(name, { joint: "hip", question, mono: true }).includes('fill="#CDCDCD"'), name);
});

test("a hundred people as SVG stay small enough to put into a page", () => {
  const size = (options) => picture({ scene: "kneel", counted: 13, width: 700, height: 160, ...options }).length;
  for (const counted of [0, 13, 100])
    assert.ok(size({ counted }) < 750_000, `${counted}: ${size({ counted })} characters`);
  for (const scene of names) {
    const most = size({ scene, partly: 87, mono: true });
    assert.ok(most < 1_000_000, `${scene} on paper: ${most} characters`);
  }
});

test("a few people can be drawn beside a text, and other things with them", () => {
  const pen = new SvgPen(820, 300);
  drawPeople(pen, {
    count: 60,
    doing: 30,
    pose: ["kneel", "kneelOne"],
    width: 820,
    height: 300,
    rows: 3,
    colours: SCENES.kneel,
  });
  pen.fillStyle = "#123456";
  pen.fillRect(10, 20, 30, 40);
  const svg = pen.toString();
  sound(svg, "sixty people");
  assert.deepEqual(lights(svg, SCENES.kneel), { own: 30, half: 0, shade: 30 });
  assert.ok(svg.includes('<path fill="#123456" d="M10 20l30 0l0 40l-30 0l0-40"/>'));
});

test("the same seed gives the same people, another seed others", () => {
  assert.equal(picture({ seed: 3, scene: "shop", counted: 5 }), picture({ seed: 3, scene: "shop", counted: 5 }));
  assert.notEqual(picture({ seed: 3, scene: "shop", counted: 5 }), picture({ seed: 4, scene: "shop", counted: 5 }));
});

test("a wrong name says which names there are", () => {
  assert.throws(() => drawPerson(new SvgPen(10, 10), { pose: "jump" }), /There is no pose "jump"\. There are: stand,/);
});
