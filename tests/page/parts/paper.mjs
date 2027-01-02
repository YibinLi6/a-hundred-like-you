// What comes out of the printer. Browsers leave out what is behind the words, so every word has to be
// dark enough for white paper by itself. Whoever ticks "Background graphics" gets what is behind them
// too, and has to be able to read them on that.

import assert from "node:assert/strict";
import test from "node:test";
import { answerWith, openPage, scene, textOf, titleOf } from "../helpers/window.mjs";
import { facts, visitWith } from "../helpers/visits.mjs";

const NIGHT = { scene: "answer", question: "knee-night" };
/** What `print` returns when nothing is wrong. */
const CLEAN = { blank: false, pale: [], lost: [], press: [] };

/**
 * Goes to print the way a browser does. Returns whether hardly a word is left of the scene, the words that
 * are too pale for paper, those that can't be read on what is behind them, and what looks like it could be
 * pressed.
 */
export async function print(page) {
  // People are drawn in the frame after the words.
  await page.evaluate(
    () =>
      new Promise((drawn) => {
        requestAnimationFrame(() => requestAnimationFrame(drawn));
      }),
  );
  await page.evaluate(() => dispatchEvent(new Event("beforeprint")));
  await page.emulateMedia({ media: "print" });
  return page.evaluate(() => {
    const light = (colour) => {
      const [r, g, b] = colour
        .match(/[\d.]+/g)
        .map((part) => (part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (one, other) => (Math.max(one, other) + 0.05) / (Math.min(one, other) + 0.05);
    const behind = (one) => {
      const ground = one && getComputedStyle(one).backgroundColor;
      return !one ? 1 : /^rgba.*, 0\)$/.test(ground) ? behind(one.parentElement) : light(ground);
    };
    const seen = [...document.querySelectorAll("body :not(script, style, .ears)")].filter((one) =>
      one.checkVisibility({ visibilityProperty: true }),
    );
    const told = seen.filter((one) =>
      [...one.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim()),
    );
    return {
      blank: told.filter((one) => one.closest("main > section, dialog[open]")).length < 5,
      pale: told
        .filter((one) => contrast(1, light(getComputedStyle(one).color)) < 7)
        .map((one) => one.textContent.trim()),
      lost: told
        .filter((one) => contrast(behind(one), light(getComputedStyle(one).color)) < 7)
        .map((one) => one.textContent.trim()),
      // Some buttons hold a figure, one is the end of "Advice from: NHS, Arthritis UK and 2 more", and pictures and answers
      // are what the page shows.
      press: seen
        .filter(
          (one) =>
            one.matches("button, .btn, input, textarea, select") &&
            !one.closest(".switch, .pain, .groups, .sets, .ballot, .tile, .leaf-foot > :first-child"),
        )
        .map((one) => one.textContent.trim() || one.id),
    };
  });
}

/** For `before`: a browser like Safari before 16.4. */
const withoutOffscreen = (page) =>
  page.addInitScript(() => {
    delete globalThis.OffscreenCanvas;
  });
/** How many colours a canvas has. Shapes of people have a few, and clothes have many. */
const coloursOf = (picture) => {
  const copy = document.createElement("canvas"),
    pen = copy.getContext("2d");
  Object.assign(copy, { width: picture.width, height: picture.height });
  pen.drawImage(picture, 0, 0);
  const { data } = pen.getImageData(0, 0, copy.width, copy.height),
    found = new Set();
  for (let i = 0; i < data.length; i += 40) if (data[i + 3]) found.add(data.slice(i, i + 3).join());
  return found.size;
};

export function paper(world) {
  const kept = visitWith(["knee-kneel", "knee-night"], { taps: { sex: "woman", disability: "yes" } });

  test("every scene can be printed: dark words on white, and nothing to press", async (t) => {
    for (const [place, visit] of [
      [null, null],
      [{ scene: "heard", view: "pictures" }, kept],
      [{ scene: "heard" }, kept],
      [NIGHT, kept],
      [{ ...NIGHT, view: "pain" }, kept],
      [{ scene: "sheet" }, kept],
    ]) {
      const page = await openPage(t, world.sites, { kept: visit, place });
      const id = place?.view ?? place?.scene ?? "arrive";
      await scene(page, id);
      if (place?.question) await page.locator(`#${id} .whom:not(:empty)`).waitFor();
      assert.deepEqual(await print(page), CLEAN, JSON.stringify(place));
    }
    // A question about the visitor, and the same one again when they come back to their answer.
    const page = await openPage(t, world.sites, {
      kept: { ...kept, visit: { ...kept.visit, taps: [] } },
      place: { scene: "about", question: "knee-kneel" },
    });
    await scene(page, "about");
    assert.deepEqual(await print(page), CLEAN, "a question");
    await page.emulateMedia({ media: "screen" });
    const first = await titleOf(page);
    await answerWith(page);
    await page.waitForFunction((first) => document.querySelector("#about h1").textContent !== first, first);
    await page.goBack();
    await page.locator('#about .ballot [aria-pressed="true"]').waitFor();
    assert.deepEqual(await print(page), CLEAN, "a question that has its answer");
  });

  test("a printed answer shows the hundred just as they stand on the screen", async (t) => {
    const page = await openPage(t, world.sites, { kept, place: NIGHT });
    await page.locator("#answer .whom:not(:empty)").waitFor();
    await print(page);
    const picture = page.locator("#answer .stand canvas"),
      colours = await picture.evaluate(coloursOf);
    const share = await picture.evaluate((one) => one.getBoundingClientRect().width / document.body.clientWidth);
    assert.ok(share > 0.99, `the picture has ${Math.round(100 * share)} per cent of the width`);
    assert.ok(colours > 50, `the picture has ${colours} colours, so nobody is in it`);
    assert.match(
      await textOf(page, "main"),
      /^\d+ of 100 people like you had no knee pain in bed at night, or only on one or two nights/,
    );
    // The picture goes when the printer has it.
    await page.evaluate(() => dispatchEvent(new Event("afterprint")));
    assert.equal(await page.locator(".stand canvas").count(), 0);
  });

  test("whoever prints while the hundred are still on their way gets them once, and where they are going", async (t) => {
    const page = await openPage(t, world.sites, { still: false, kept, place: NIGHT });
    await page.locator("#answer:not(.asking) .whom:not(:empty)").waitFor();
    await page.waitForTimeout(6000);
    /** What stands on paper: every tenth dot of the picture. */
    const printed = () =>
      page.evaluate(() => {
        for (let i = 0; i < 2; i += 1) dispatchEvent(new Event("beforeprint")); // the second time before the first one is through
        const [picture, ...more] = document.querySelectorAll("#answer .stand canvas"),
          copy = Object.assign(document.createElement("canvas"), { width: picture.width, height: picture.height }),
          pen = copy.getContext("2d");
        pen.drawImage(picture, 0, 0);
        dispatchEvent(new Event("afterprint"));
        const { data } = pen.getImageData(0, 0, copy.width, copy.height);
        return { more: more.length, dots: [...data].filter((_, i) => i % 40 < 4) };
      });
    await page.evaluate(() => {
      document.querySelector("#answer .switch button:last-child").click(); // to everyone, of whom more could do it
      return new Promise((soon) => setTimeout(soon, 400));
    });
    const early = await printed();
    await page.waitForTimeout(4000);
    const late = await printed();
    const other = early.dots.filter((dot, i) => Math.abs(dot - late.dots[i]) > 40).length / late.dots.length;
    assert.deepEqual([early.more, late.more], [0, 0], "they stand there twice");
    assert.ok(other < 0.01, `${Math.round(100 * other)} of 100 dots are others once everybody is there`);
  });

  test("a browser that says it twice, the second time when the page has changed into its paper, prints the same", async (t) => {
    const page = await openPage(t, world.sites, { kept, place: NIGHT, width: 390, height: 844 });
    await page.locator("#answer:not(.asking) .whom:not(:empty)").waitFor();
    const printed = () =>
      page.evaluate(() => {
        dispatchEvent(new Event("beforeprint"));
        return [
          document.querySelectorAll("#answer details:not([open])").length,
          ...[...document.querySelectorAll("#answer .stand canvas")].flatMap(({ width, height }) => [width, height]),
        ];
      });
    const unfolded = () => page.locator("#answer details[open]").count();
    const before = await unfolded(),
      first = await printed();
    assert.equal(first.length, 3, `one picture: ${first}`);
    assert.ok((await unfolded()) > before);
    await page.emulateMedia({ media: "print" });
    await page.waitForFunction(() => document.getElementById("stage").offsetHeight === 0);
    await page.waitForTimeout(100); // the page has measured itself again
    assert.deepEqual(await printed(), first);
    await page.evaluate(() => dispatchEvent(new Event("afterprint")));
    assert.equal(await unfolded(), before, "afterwards the page is as it was");
  });

  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ])
    test(`the people of one hospital and of all are on paper, too, when nobody has gone down to them, at ${width}x${height}`, async (t) => {
      const page = await openPage(t, world.sites, { kept, place: NIGHT, width, height });
      await page.locator("#many .beside").waitFor({ state: "attached" });
      await page.locator("#answer:not(.asking) .whom:not(:empty)").waitFor();
      const people = page.locator("#many canvas"),
        colours = () =>
          people.evaluateAll((all, count) => all.map(new Function(`return ${count}`)()), String(coloursOf));
      const isFolded = () => page.locator("#many").evaluate((part) => part.classList.contains("folded"));
      const [folded, before] = [await isFolded(), await colours()];
      assert.deepEqual(before, [0, 0], "they are drawn once somebody comes near");
      assert.deepEqual(await print(page), CLEAN);
      for (const count of await colours()) assert.ok(count > 20, `${count} colours`);
      assert.equal(await isFolded(), folded);
    });

  test("a browser without OffscreenCanvas prints the people, too, here and beside the studies", async (t) => {
    const page = await openPage(t, world.sites, { kept, place: NIGHT, before: withoutOffscreen });
    await page.locator("#answer .whom:not(:empty)").waitFor();
    await print(page);
    const hundred = await page.locator("#answer .stand canvas").evaluate(coloursOf);
    assert.ok(hundred > 50, `the hundred have ${hundred} colours`);
    await page.emulateMedia({ media: "screen" });
    await page.goto(`${world.sites.origins.evidence}/`);
    // Cards nobody has unfolded or come near have no people yet, so what is on them is what paper got.
    await page.locator("[data-figures]").last().waitFor({ state: "attached" });
    await page.evaluate(() => dispatchEvent(new Event("beforeprint")));
    const studies = await page.locator("[data-figures] canvas").last().evaluate(coloursOf);
    assert.ok(studies > 20, `the people of a study have ${studies} colours`);
  });

  test("an open panel is printed, and only that", async (t) => {
    const page = await openPage(t, world.sites, { kept, place: NIGHT });
    await page.locator("#answer .whom:not(:empty)").waitFor();
    await page.locator("#asked").click();
    await page.locator("dialog.asked[open]").waitFor();
    assert.deepEqual(await print(page), CLEAN);
    assert.equal(await page.locator("main").isVisible(), false);
    assert.match(
      await textOf(page, "dialog.asked"),
      new RegExp(
        `^Who did what (?:You write, tap and allow|No AI took part)\\. .* ${facts.desks.text} websites that we run`,
      ),
    );
  });

  test("of the sheet nothing is printed but the paper", async (t) => {
    const page = await openPage(t, world.sites, { kept, place: { scene: "sheet" } });
    await page.locator("#sheet .table .paper img.deep").first().waitFor({ state: "attached" });
    await print(page);
    const beside = await page.evaluate(() => {
      const paper = document.querySelector("#sheet .table .paper");
      return [...document.querySelectorAll("body *")]
        .filter(
          (one) =>
            !one.contains(paper) &&
            !paper.contains(one) &&
            one.checkVisibility() &&
            one.getBoundingClientRect().height > 0 &&
            one.textContent.trim(),
        )
        .map((one) => one.id || one.className);
    });
    assert.deepEqual(beside, []);
  });
}
