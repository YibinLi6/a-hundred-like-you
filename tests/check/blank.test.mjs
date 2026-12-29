// "What the public file has to leave out": the people without an age and a sex are counted here once
// more, straight from NHS England's files, and the pictures have to leave out exactly as many.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { inRoot, readJson } from "../../tools/files.mjs";
import { NEEDS_DATA } from "../needs.mjs";
import { holdBack, openPage, press, sites, skip, textOf, untilText } from "./helpers/page.mjs";

const world = sites();
const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));
/** The five sizes of hospital: the first number of people in each. */
const SIZES = [1, 30, 100, 300, 1000];
const EXPECTED = [
  "blanked-under-30",
  "blanked-30-to-99",
  "blanked-100-to-299",
  "blanked-300-to-999",
  "blanked-1000-or-more",
].map((id) => facts[id].value);
const NOBODY = SIZES.map(() => 0);

async function open(t, options) {
  const page = await openPage(t, world.site, { hash: "#blank", ...options });
  await page.waitForSelector("#blank [data-give]:not(.soon)");
  return page;
}
/** Waits until the five numbers are these. They follow the pictures, and those follow the press. */
const untilNumbers = (page, expected) =>
  page.waitForFunction(
    (expected) =>
      [...document.querySelectorAll("#blank .blanks b")].map((node) => node.textContent).join() === expected,
    expected.join(),
    { timeout: 5000 },
  );

test(
  "NHS England's files have as many people without an age and a sex as the page says",
  { skip: NEEDS_DATA },
  async () => {
    const { files } = await readJson(inRoot("tools", "sources.json"));
    const hospitals = new Map();
    for (const { file } of files) {
      const [heading, ...rows] = (await readFile(inRoot("data", "raw", file), "utf8"))
        .replace("\uFEFF", "")
        .trimEnd()
        .split(/\r?\n/)
        .map((line) => line.split(","));
      const [code, again, age, sex] = ["Provider Code", "Revision Flag", "Age Band", "Gender"].map((name) =>
        heading.indexOf(name),
      );
      for (const row of rows) {
        assert.equal(row.length, heading.length, "no comma stands inside a field");
        assert.equal(row[age] === "*", row[sex] === "*", "both are blank or neither is");
        if (row[again] !== "0") continue;
        const hospital = hospitals.get(row[code]) ?? { people: 0, blank: 0 };
        hospital.people += 1;
        hospital.blank += row[age] === "*" ? 1 : 0;
        hospitals.set(row[code], hospital);
      }
    }
    const all = [...hospitals.values()];
    const sum = (list, what) => list.reduce((total, hospital) => total + hospital[what], 0);
    const ofHundred = SIZES.map((from, i) =>
      all.filter(({ people }) => people >= from && people < (SIZES[i + 1] ?? Infinity)),
    ).map((list) => Math.round((100 * sum(list, "blank")) / sum(list, "people")));
    assert.deepEqual(ofHundred, EXPECTED);
    assert.equal(sum(all, "blank"), facts.blanked.value);
    assert.equal(sum(all, "people"), facts.operations.value);
    assert.equal(all.filter(({ people, blank }) => blank * 2 > people).length, facts["blanked-half"].value);
  },
);

test("each picture leaves out as many of its hundred people as the number under it says", { skip }, async (t) => {
  const page = await open(t);
  await untilNumbers(page, EXPECTED);
  assert.match(await textOf(page, "#blank .sizes li"), /^100 of 100 blank Hospitals with fewer than 30 people$/);
  // How much of a picture is neither wall nor paper: the people who are still there.
  const inColour = () =>
    page.locator("#blank .photo canvas:first-child").evaluateAll((all) =>
      all.map((canvas) => {
        const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
        let coloured = 0;
        // Of the wall's green, red is the smallest part, and a hole has no colour. In clothes and skin red is the largest.
        for (let i = 0; i < data.length; i += 4)
          if (data[i] > data[i + 1] + 12 && data[i] > data[i + 2] + 12) coloured += 1;
        return (4 * coloured) / data.length;
      }),
    );
  await page.waitForTimeout(500); // the pictures are painted one after the other
  const shares = await inColour();
  assert.equal(shares[0], 0, "nobody is left of a hospital with fewer than 30 people");
  assert.deepEqual(
    shares,
    shares.toSorted((a, b) => a - b),
    "the larger the hospital, the more people can be seen",
  );
  assert.ok(shares.at(-1) > 0.3, `${shares}`);
});

test("one press gives everybody back, the next one shows the public file again", { skip }, async (t) => {
  const page = await open(t);
  assert.match(await textOf(page, "#blank .do"), /^These records are public\..* Give each hospital a desk$/);
  await page.click("#blank [data-give]");
  await untilText(
    page,
    "#blank [data-aloud]",
    /With a desk of its own, a hospital could count everyone.*Our 256 websites can't show that yet/,
  );
  await untilNumbers(page, NOBODY);
  assert.match(await textOf(page, "#blank .do"), /^With a desk of its own,.* Back to the public file$/);
  await press(page, "#blank [data-give]");
  await untilText(page, "#blank [data-aloud]", /^These records are public/);
  await untilNumbers(page, EXPECTED);
});

test(
  "a press moves nothing but the people: the words, the pictures and the button stay where they are",
  { skip },
  async (t) => {
    for (const [width, height] of [
      [1440, 900],
      [1366, 650],
      [1024, 768],
    ]) {
      const page = await open(t, { width, height });
      const places = () =>
        page.evaluate(() =>
          [".either", "[data-sizes]", "[data-give]"].map((one) => {
            const { x, y, width, height } = document.querySelector(`#blank ${one}`).getBoundingClientRect();
            return [x, y, width, height].map(Math.round);
          }),
        );
      const before = await places();
      await page.click("#blank [data-give]");
      await untilText(page, "#blank [data-aloud]", /^With a desk of its own/);
      assert.deepEqual(await places(), before, `${width} x ${height}`);
    }
  },
);

/** The five numbers from frame to frame, from the moment they are there until nobody is blank any more. */
const numbersOnTheWay = (page) =>
  page.evaluate(
    () =>
      new Promise((done) => {
        const seen = [];
        const look = () => {
          const now = [...document.querySelectorAll("#blank .blanks b")].map((node) => Number(node.textContent));
          if (now.length > 0) seen.push(now);
          if ((now.length === 0 || now.some((blank) => blank > 0)) && seen.length < 2000) requestAnimationFrame(look);
          else done(seen);
        };
        look();
      }),
  );
const onlyFall = (seen) =>
  assert.ok(
    seen.every((now, i) => i === 0 || now.every((blank, size) => blank <= seen[i - 1][size])),
    "no number ever rises",
  );

test("on the way the numbers only fall, and only one picture after the other", { skip }, async (t) => {
  const page = await open(t, { still: false });
  const [seen] = await Promise.all([numbersOnTheWay(page), page.locator("#blank [data-give]").dispatchEvent("click")]);
  assert.deepEqual(seen[0], EXPECTED);
  assert.deepEqual(seen.at(-1), NOBODY);
  onlyFall(seen);
  const over = SIZES.map((_, size) => seen.findIndex((now) => now[size] === 0));
  assert.deepEqual(
    over,
    over.toSorted((a, b) => a - b),
  );
});

test("they only fall as well if the press comes before the pictures", { skip }, async (t) => {
  const { before, letGo } = holdBack("**/catalogue/facts.json");
  const page = await openPage(t, world.site, { hash: "#blank", still: false, before });
  await page.locator("#blank [data-give]").click({ force: true });
  const [seen] = await Promise.all([numbersOnTheWay(page), letGo()]);
  assert.ok(
    seen[0].every((blank, size) => blank > EXPECTED[size] * 0.9),
    `it begins with everybody who is blank: ${seen[0]}`,
  );
  assert.deepEqual(seen.at(-1), NOBODY);
  assert.ok(
    new Set(seen.map(String)).size > 2,
    "there is a way, and no jump. How many steps one sees depends on the computer",
  );
  onlyFall(seen);
});

test("by keyboard: the button works with Enter and with the space bar, and keeps the focus", { skip }, async (t) => {
  const page = await open(t);
  await page.focus("#blank .top a");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await untilText(page, "#blank [data-aloud]", /^With a desk of its own/);
  await page.keyboard.press("Space");
  await untilText(page, "#blank [data-aloud]", /^These records are public/);
  assert.equal(await page.evaluate(() => document.activeElement.matches("#blank [data-give]")), true);
});

test(
  "the front page can use the drawing: one canvas, three numbers, and the holes show its ground",
  { skip },
  async (t) => {
    const page = await open(t);
    const pictures = await page.evaluate(async () => {
      const { cutOut } = await import("/check/js/cut-out.js");
      const canvas = document.createElement("canvas");
      canvas.style = "position: fixed; inset: 0; width: 900px; height: 300px";
      document.body.append(canvas);
      const places = cutOut(canvas, [100, 34, 4], { gap: 30 });
      const pen = canvas.getContext("2d");
      const seenAt = (x, y) =>
        pen.getImageData(Math.round(x * devicePixelRatio), Math.round(y * devicePixelRatio), 1, 1).data[3] > 0;
      const wide = (900 - 2 * 30) / 3;
      return places.map((people, i) => ({
        blank: people.filter(({ blank }) => blank).length,
        // Nobody stands in front of the first ten. Is there something where their bodies are?
        asDrawn: people
          .slice(0, 10)
          .every(({ x, y, size, blank }) => seenAt(i * (wide + 30) + x, y - size / 2) !== blank),
        gapAfter: i < 2 && seenAt((i + 1) * (wide + 30) - 15, 150),
      }));
    });
    assert.deepEqual(
      pictures,
      [100, 34, 4].map((blank) => ({ blank, asDrawn: true, gapAfter: false })),
    );
  },
);

test("without the numbers there are no pictures, and the page says so", { skip }, async (t) => {
  const { faults, origins } = world.site;
  const address = `${origins.main}/catalogue/facts.json`;
  faults.set(address, 404);
  t.after(() => faults.delete(address));
  const page = await openPage(t, world.site, { hash: "#blank", expected: /404/ });
  await untilText(page, "#blank [data-file]", /can't be loaded right now/);
  assert.equal(await page.locator("#blank .sizes li").count(), 0);
  assert.equal(await page.locator("#blank [data-give]").isDisabled(), true);
});
