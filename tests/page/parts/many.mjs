// "Why 256 hospitals?", the part below the figure: how few people like the visitor one hospital has, and what so few could tell.

import assert from "node:assert/strict";
import test from "node:test";
import { inRoot, readJson } from "../../../tools/files.mjs";
import { load } from "../../agents/helpers/source.mjs";
import { faultsByEar } from "../helpers/ears.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { boxes, openPage, textOf, titleOf, write } from "../helpers/window.mjs";
import { answered } from "./walk.mjs";

const { byChance } = await load("sites/main/js/page/many-people.js");
const HERS = {
  kept: visitWith(["knee-kneel"], { taps: { sex: "woman", disability: "yes" } }),
  place: { scene: "answer", question: "knee-kneel" },
};
/** From the count that shares no code with ours. */
const [people, could] = (await readJson(inRoot("research", "recount", "results", "groups.json")))["knee-kneel"][
  "0 yes woman"
];

/** The range again, from every way it could go, added up one by one. */
function slowly(share, count) {
  const ways = [1];
  for (let person = 0; person < count; person += 1)
    for (let k = person + 1; k >= 0; k -= 1) ways[k] = (ways[k] ?? 0) * (1 - share) + (ways[k - 1] ?? 0) * share;
  const upTo = (part) => {
    let sum = 0;
    return ways.findIndex((one) => (sum += one) >= part);
  };
  return [upTo(0.025), upTo(0.975)];
}

/** Keeps where each figure was put on a canvas, and how large, since it was last drawn afresh. */
const keepFigures = (page) =>
  page.addInitScript(() => {
    const { getContext } = HTMLCanvasElement.prototype,
      { drawImage } = CanvasRenderingContext2D.prototype;
    HTMLCanvasElement.prototype.getContext = function (...options) {
      this.figures = [];
      return getContext.apply(this, options);
    };
    CanvasRenderingContext2D.prototype.drawImage = function (picture, x, y, ...more) {
      this.canvas.figures?.push({ x, y, size: picture.height });
      return drawImage.call(this, picture, x, y, ...more);
    };
  });

export function manyPart(world) {
  const open = async (t, options) => {
    const page = await openPage(t, world.sites, { ...HERS, ...options });
    await answered(page);
    await page.locator("#asked").click(); // the line on top. The way to this part is in the window behind it
    await page.locator("dialog.asked[open]").getByRole("button", { name: "Why 256 hospitals?" }).press("Enter");
    await page.waitForFunction(() => document.activeElement?.matches("#many h2"));
    return page;
  };

  test("what chance alone does is the binomial range, for few people and for many, for rare things and for usual ones", () => {
    for (const count of [1, 5, 39, 400])
      for (const share of [0.01, 0.12, 0.5, 0.88, 0.99])
        assert.deepEqual(byChance(share, count), slowly(share, count), `${share} of ${count}`);
    assert.deepEqual(
      [byChance(0, 39), byChance(1, 39)],
      [
        [0, 0],
        [39, 39],
      ],
    );
  });

  test("it says how many like the visitor one hospital has, and what they and all together could tell", async (t) => {
    const page = await open(t),
      few = Math.round(people / 256),
      [low, high] = slowly(could / people, few).map((count) => Math.round((100 * count) / few));
    const [one, all] = await Promise.all([1, 2].map((nth) => textOf(page, `#many .beside > :nth-child(${nth})`)));
    assert.equal(
      one,
      `At one hospital, on average about ${few} people like you 0 100 Chance could make it ${low} of 100, or ${high}.`,
    );
    const [, from, to] = /Give or take a few: (\d+) to (\d+)/.exec(await textOf(page, "#answer"));
    assert.equal(
      all,
      `All 256 together ${people.toLocaleString("en-GB")} people like you 0 100 Added up, it is ${from} to ${to} of 100.`,
    );
    const faults = await faultsByEar(page);
    assert.deepEqual(
      faults.filter(({ fault }) => fault !== "order"),
      [],
      "what stands above what is a question of phones only",
    );
  });

  for (const [width, height] of [
    [1366, 650],
    [1440, 900],
  ])
    test(`at ${width} by ${height} the few stand level with the many, in one look`, async (t) => {
      const page = await open(t, { viewport: { width, height }, before: keepFigures });
      await page.waitForFunction(() =>
        [...document.querySelectorAll("#many canvas")].every(({ figures }) => figures?.length),
      );
      const [few, many] = await boxes(page, "#many canvas"),
        [bar] = await boxes(page, "#guide");
      assert.ok(Math.abs(few.top - many.top) < 1);
      assert.ok(many.bottom <= bar.top, `${many.bottom} is behind the bar at ${bar.top}`);
      const drawn = await page.locator("#many canvas").evaluateAll((all) =>
        all.map((canvas) => {
          const { width, height, figures } = canvas,
            { data } = canvas.getContext("2d").getImageData(0, 0, width, height),
            isDrawn = (x, y) => data[4 * (y * width + x) + 3] > 0;
          let count = 0;
          const tops = Array.from({ length: width }, (_, x) => {
            let top = height;
            for (let y = height - 1; y >= 0; y -= 1)
              if (isDrawn(x, y)) {
                count += 1;
                top = y;
              }
            return top;
          });
          const feet = Array.from({ length: height }, (_, y) => y).findLast((y) =>
            Array.from({ length: width }, (__, x) => x).some((x) => isDrawn(x, y)),
          );
          return { figures, share: count / (width * height), tops, feet, height };
        }),
      );
      const [alone, crowd] = drawn;
      // Everybody is there once and equally large. The few stand apart from each other, and the many fill their ground.
      assert.deepEqual([alone.figures.length, crowd.figures.length], [Math.round(people / 256), people]);
      assert.equal(new Set([...alone.figures, ...crowd.figures].map(({ size }) => size)).size, 1);
      const [{ size }] = alone.figures,
        ways = alone.figures.flatMap((a, i) => alone.figures.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y)));
      assert.ok(Math.min(...ways) > 0.15 * size, `two of the few are ${Math.min(...ways)} pixels apart`);
      assert.ok(crowd.share > 0.85, `the many cover ${crowd.share} of their ground`);
      // Both stand on the ground, right above their bars, and in the crowd nobody is missing in a corner.
      for (const { feet, height: deep } of drawn) assert.ok(deep - feet <= 4, `${feet} of ${deep}`);
      const whole = crowd.tops.slice(12, -12),
        parts = Array.from({ length: 12 }, (_, i) =>
          Math.min(...whole.slice((i * whole.length) / 12, ((i + 1) * whole.length) / 12)),
        );
      assert.ok(Math.max(...parts) - Math.min(...parts) < 12, `it is as high everywhere: ${parts}`);
    });

  test("on a phone it comes when somebody taps the link, and until then nobody has to pass it", async (t) => {
    const phone = { width: 390, height: 844 };
    const page = await openPage(t, world.sites, { ...HERS, ...phone });
    await answered(page);
    assert.equal(await page.locator("#many").isVisible(), false);
    const tapped = await open(t, phone);
    assert.equal(await tapped.locator("#many .beside").isVisible(), true);
  });

  test("on a phone nobody loses their head, however few they are and however large that makes them", async (t) => {
    const men = visitWith(["knee-kneel"], { start: 4, taps: { sex: "man", disability: "yes" } }); // who can still kneel easily
    const page = await open(t, { kept: men, width: 390, height: 844, before: keepFigures });
    await page.waitForFunction(() => {
      const both = [...document.querySelectorAll("#many .beside canvas")];
      return both.length === 2 && both.every(({ figures }) => figures?.length);
    });
    const cut = await page
      .locator("#many canvas")
      .evaluateAll((all) => all.map(({ figures }) => Math.round(Math.min(...figures.map(({ y }) => y)))));
    assert.ok(Math.min(...cut) >= 0, `above the edge of their picture stand ${cut}`);
  });

  test("in a window that has become smaller it fits, too", async (t) => {
    const page = await open(t, { width: 1920, height: 1080 });
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForFunction(() => document.documentElement.scrollWidth === innerWidth);
    const [few, many] = await boxes(page, "#many canvas");
    assert.ok(many.left > few.right, "still beside each other");
  });

  test("for a group that somebody asked about it doesn't say that these are people like the visitor", async (t) => {
    const page = await openPage(t, world.sites, HERS);
    await answered(page);
    await write(page, "And for men?");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => /\bmen\b/.test(document.querySelector("#answer h1").textContent));
    await page.waitForFunction(() =>
      /\d people\b/.test(document.querySelector("#many .beside > :last-child")?.textContent),
    );
    await page.waitForTimeout(500);
    assert.doesNotMatch(await textOf(page, "#many"), /like you/);
  });

  test("for everyone it speaks of everyone, and claims less", async (t) => {
    const page = await openPage(t, world.sites, HERS);
    await answered(page);
    await page.locator("#answer .switch button").last().click();
    await page.waitForFunction(() =>
      document.querySelector("#many .t-label").textContent.startsWith("One hospital alone"),
    );
    assert.doesNotMatch(await textOf(page, "#many .beside"), /like you/);
    assert.match(await titleOf(page), /^\d+ of 100 people could kneel/);
  });
}
