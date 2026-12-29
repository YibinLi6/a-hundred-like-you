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
      // Some buttons hold a figure, and pictures and answers are what the page shows.
      press: seen
        .filter(
          (one) =>
            one.matches("button, .btn, input, textarea, select") &&
            !one.closest(".switch, .pain, .groups, .sets, .ballot, .tile"),
        )
        .map((one) => one.textContent.trim() || one.id),
    };
  });
}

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
    const { share, colours } = await page.locator("#answer .stand canvas").evaluate((picture) => {
      const copy = new OffscreenCanvas(picture.width, picture.height),
        pen = copy.getContext("2d");
      pen.drawImage(picture, 0, 0);
      const { data } = pen.getImageData(0, 0, copy.width, copy.height),
        found = new Set();
      for (let i = 0; i < data.length; i += 40) found.add(data.slice(i, i + 3).join());
      return { share: picture.getBoundingClientRect().width / document.body.clientWidth, colours: found.size };
    });
    assert.ok(share > 0.99, `the picture has ${Math.round(100 * share)} per cent of the width`);
    // Shapes of people who are not counted have a few colours of the ground, and clothes have many.
    assert.ok(colours > 50, `the picture has ${colours} colours, so nobody is in it`);
    assert.match(
      await textOf(page, "main"),
      /^\d+ of 100 people like you had no knee pain in bed at night, or only on one or two nights/,
    );
    // The picture goes when the printer has it.
    await page.evaluate(() => dispatchEvent(new Event("afterprint")));
    assert.equal(await page.locator(".stand canvas").count(), 0);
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
      new RegExp(`^Who was asked Who did what .* ${facts.desks.text} websites, one for each hospital`),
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
