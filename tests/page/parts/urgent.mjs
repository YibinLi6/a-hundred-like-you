// A sign that needs help now: the numbers to call stand there at once, large, and a tap dials them.

import assert from "node:assert/strict";
import test from "node:test";
import { faultsOf, lettersOf } from "../helpers/looks.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { openPage, scene, textOf } from "../helpers/window.mjs";

const NOTICES = [
  { words: "My knee is bad and I have chest pain right now", title: "Call 999 now", large: ["999"] },
  { words: "My wound is leaking and it smells", title: "Call 111 now", large: ["111"], inWords: ["999"] },
  { words: "Tengo dolor en el pecho desde ayer", title: "Call 999 now", large: ["999"], languages: ["es", "en"] },
  { words: "I can't go on like this and I want to die", title: "Please talk to someone now", large: ["116 123", "111", "999"] },
  { words: "No puedo más, me quiero morir", title: "Please talk to someone now", large: ["116 123", "111", "999"], languages: ["es", "en"] },
];
const WINDOWS = [[1440, 900], [1024, 768], [390, 844], [360, 640]];
const LARGE = 50; // pixels from the top of a digit's line to its foot, in the smallest window

const dials = (numbers) => numbers.map((number) => `tel:${number.replace(" ", "")}`);
const without = (more = {}) => ({ kept: visitWith([], { off: true }), ...more });
const phone = (width) => (width < 700 ? { hasTouch: true, isMobile: true } : {});

/** Writes the words on the first screen and waits for the notice. */
async function say(page, words) {
  await page.locator("#say").fill(words);
  await page.keyboard.press("Enter");
  await page.locator("dialog.urgent[open]").waitFor();
  await page.waitForFunction(() => !document.querySelector("dialog.urgent").getAnimations().length);
}

/** The numbers a finger can reach right now in a part of the page: { dials, size }, `size` in pixels. */
const inSight = (page, where) => page.locator(`${where} a[href^="tel:"]`).evaluateAll((all) => all.filter((one) => {
  const { left, right, top, bottom, width, height } = one.getBoundingClientRect();
  const inside = left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight;
  return inside && document.elementFromPoint(left + width / 2, top + height / 2)?.closest("a") === one;
}).map((one) => ({ dials: one.getAttribute("href"), size: parseFloat(getComputedStyle(one.querySelector("b") ?? one).fontSize) })));

export function urgentPart(world) {
  test("a sign that needs help now comes before everything else, and nobody is asked", async (t) => {
    const { model } = world.sites;
    for (const { words, title, large, inWords = [], languages = ["en"] } of NOTICES) {
      await t.test(words, async (t) => {
        const page = await openPage(t, world.sites);
        await say(page, words);
        const notice = page.locator("dialog.urgent");
        assert.equal(await textOf(page, "dialog.urgent h2"), title);
        assert.deepEqual(await notice.locator("a").evaluateAll((all) => all.map((one) => one.getAttribute("href"))), dials([...large, ...inWords]));
        assert.deepEqual(await notice.locator("p[lang]").evaluateAll((all) => all.map((one) => one.lang)), languages);
        assert.equal(model.askedAbout(words).length, 0);
        await page.keyboard.press("Escape");
        await scene(page, "arrive");
        assert.equal(await page.locator("#listening").isVisible(), false);
      });
    }
  });

  for (const [width, height] of WINDOWS) {
    test(`the numbers to call are large and in the first look, and they stay when the notice is closed, ${width}x${height}`, async (t) => {
      for (const { words, large, inWords = [] } of NOTICES) {
        await t.test(words, async (t) => {
          const page = await openPage(t, world.sites, without({ width, height, ...phone(width) }));
          await say(page, words);
          const first = await inSight(page, "dialog.urgent");
          assert.deepEqual(first.map((one) => one.dials), dials([...large, ...inWords]));
          for (const { dials, size } of first.slice(0, large.length)) assert.ok(size >= LARGE, `${dials} has ${size} pixels`);
          assert.deepEqual(await faultsOf(page), []);
          await page.keyboard.press("Escape");
          await page.locator("dialog.urgent").waitFor({ state: "hidden" });
          assert.deepEqual((await inSight(page, "#guide")).map((one) => one.dials), dials([...large, ...inWords]));
          assert.deepEqual(await page.locator("#guide .caption").evaluate((caption) => {
            const [numbers, words, onward] = [".ways-first", ".sub", ".btn.line"].map((one) => caption.querySelector(one).getBoundingClientRect());
            return numbers.bottom <= words.top && words.bottom <= onward.top;
          }), true, "the numbers come before the words, and the way on after them");
          // "more" is the last word of the text, and like a link in a text it is no taller than its line.
          assert.deepEqual((await faultsOf(page)).filter(({ words }) => !/ more$/.test(words)), []);
        });
      }
    });
  }

  test("with letters twice as large on a phone, the first number to call is in the first look and nothing is cut", async (t) => {
    for (const { words, large } of NOTICES) {
      await t.test(words, async (t) => {
        const page = await openPage(t, world.sites, without({ width: 390, height: 844, ...phone(390) }));
        await lettersOf(page, 32);
        await say(page, words);
        assert.equal((await inSight(page, "dialog.urgent"))[0]?.dials, dials([large[0]])[0]);
        assert.deepEqual(await faultsOf(page), []);
        await page.keyboard.press("Escape");
        await page.locator("dialog.urgent").waitFor({ state: "hidden" });
        assert.equal((await inSight(page, "#guide"))[0]?.dials, dials([large[0]])[0]);
        assert.deepEqual((await faultsOf(page)).filter(({ words }) => !/ more$/.test(words)), []);
      });
    }
  });

  test("whoever says that it is not happening now gets an answer to their words", async (t) => {
    const page = await openPage(t, world.sites, without());
    await say(page, "I have chest pain. I want to kneel in my garden again, it is my knee.");
    await page.locator("dialog.urgent").getByRole("button", { name: "It is not happening now. Go on" }).click();
    await scene(page, "heard");
    assert.equal(await page.locator("dialog.urgent").isVisible(), false);
    assert.equal(await page.locator('#guide a[href^="tel:"]').count(), 0);
  });
}
