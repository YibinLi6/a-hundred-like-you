// The colours of the desks on the page with what other websites sent back, and our drawing of who asks whom.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { SCENES } from "../../shared/crowd/scenes.js";
import { DESKS, NEAR } from "../../shared/ui/handover.js";
import { load } from "../agents/helpers/source.mjs";

const { questionIn } = await load("sites/main/js/written-question.js");
const COLOURS = { lilac: DESKS.recovery, orange: DESKS.evidence };
const textOf = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), "utf8");

/** How far two colours lie apart for an eye (CIE 1976). From about 30 on they are two colours, also side by side. */
function apart(one, other) {
  const lab = (hex) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92));
    const [x, y, z] = [
      (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047,
      0.2126 * r + 0.7152 * g + 0.0722 * b,
      (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883,
    ].map((t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116));
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  const [from, to] = [lab(one), lab(other)];
  return Math.hypot(...from.map((value, i) => value - to[i]));
}

test("each of our two other websites has its colour wherever that stands out from the ground", () => {
  for (const [colour, hex] of Object.entries(COLOURS))
    assert.deepEqual(
      Object.keys(SCENES).filter((scene) => apart(hex, SCENES[scene].ground) < 30),
      NEAR[colour],
      colour,
    );
});

test("the page, the small desks and our drawing have the same two colours", () => {
  const css = textOf("sites/main/css/scenes.css"),
    drawing = textOf("tools/pictures/who-asks-whom.html");
  for (const kind of ["recovery", "evidence"]) {
    assert.ok(css.includes(`[data-kind="${kind}"] { --desk: ${DESKS[kind]};`), kind);
    assert.ok(drawing.includes(`"${DESKS[kind]}"`), kind);
  }
});

test("our drawing of who asks whom has the questions word for word as the page sends them", () => {
  const drawing = textOf("tools/pictures/who-asks-whom.html"),
    wordsIn = (pattern) => [...drawing.matchAll(pattern)].map(([, lines]) => JSON.parse(lines).join(" "));
  const page = [
    textOf("sites/main/js/offers.js").replaceAll("${joint}", "a new knee").replaceAll("`", '"'),
    textOf("sites/main/neighbours.json").replaceAll("{word}", "sunflowers"),
  ].join("\n");
  const asked = wordsIn(/ request: (\[.*?\])/g);
  assert.equal(asked.length, 3);
  for (const words of asked) assert.ok(page.includes(`"${words}"`), words);

  const [next, ...rest] = wordsIn(/slip\((\["When .*?\])/g);
  assert.deepEqual(rest, []);
  assert.equal(
    questionIn(`NEEDS: kneel\nASK: recovery\nQUESTION: ${next}`, { joint: "knee", name: "Sow Clock" })?.question,
    next,
    "and our go-between may ask this",
  );
});
