// How it works, below the first screen: its pictures say what its words say, and its links lead somewhere.

import assert from "node:assert/strict";
import test from "node:test";
import { faultsOf } from "../helpers/looks.mjs";
import { CLUB, CODE } from "../helpers/sites.mjs";
import { openPage } from "../helpers/window.mjs";

/** Past every part of the page once, so that each has drawn its picture. */
async function wander(page) {
  for (const place of await page.locator("#how [data-draw]").all()) {
    await place.scrollIntoViewIfNeeded();
    await place.locator("canvas, img").first().waitFor();
  }
}

/** Reads all of the page as carefully as one can, in one window after the other. */
async function read(page, windows) {
  await wander(page);
  await page.evaluate(() => {
    document.getElementById("how").id = "below";
  }); // the first screen's own test passes over what has this name
  for (const [width, height] of windows) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(120);
    assert.deepEqual(await faultsOf(page), [], `at ${width} by ${height}`);
  }
}

/** The names of all pictures on which there is nothing. */
const emptyIn = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("#how [data-draw]")]
      .filter((place) => {
        const canvas = place.querySelector("canvas");
        if (!canvas) return [...place.querySelectorAll("img")].some((image) => !image.naturalWidth);
        return (
          !canvas.height ||
          !canvas
            .getContext("2d")
            .getImageData(0, 0, canvas.width, canvas.height)
            .data.some((part) => part)
        );
      })
      .map((place) => place.dataset.draw),
  );

export function how(world) {
  test("every part has its picture, and none is empty", async (t) => {
    const page = await openPage(t, world.sites);
    await wander(page);
    assert.deepEqual(await emptyIn(page), []);
  });

  test("pictures survive a window that is one pixel large for a moment", { timeout: 30_000 }, async (t) => {
    const page = await openPage(t, world.sites);
    await wander(page);
    await page.emulateMedia({ media: "print" }); // a drawing is then as high as its width allows
    await page.setViewportSize({ width: 1, height: 1 });
    await page.waitForTimeout(200);
    await page.setViewportSize({ width: 718, height: 1000 });
    await page.waitForTimeout(200);
    assert.deepEqual(await emptyIn(page), []);
  });

  test("on paper every part has its picture, also when nobody has gone down to it", async (t) => {
    const page = await openPage(t, world.sites);
    await page.locator("#how canvas, #how img").first().waitFor();
    await page.evaluate(() => dispatchEvent(new Event("beforeprint")));
    assert.deepEqual(
      await page.evaluate(() =>
        [...document.querySelectorAll("#how [data-draw]")]
          .filter((place) => !place.querySelector("canvas, img"))
          .map((place) => place.dataset.draw),
      ),
      [],
    );
  });

  test("whoever the words call blank is cut out of the three photographs", async (t) => {
    const page = await openPage(t, world.sites);
    await wander(page);
    const photos = await page.evaluate(() =>
      [...document.querySelectorAll('#how [data-draw="photo"]')].map((place) => {
        const canvas = place.querySelector("canvas"),
          { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
        let paper = 0;
        for (let at = 3; at < data.length; at += 4) if (data[at] === 0) paper++;
        return {
          says: parseInt(place.parentElement.querySelector("[data-fact]").textContent, 10),
          paper: paper / (data.length / 4),
        };
      }),
    );
    assert.deepEqual(
      photos.map(({ says }) => says),
      [100, 34, 4],
    );
    // People differ in size and stand before each other, so this is no exact count.
    const all = photos[0].paper;
    assert.ok(all > 0.4, `where everybody is blank, ${all} of the picture is paper`);
    for (const { says, paper } of photos)
      assert.ok(
        Math.abs(paper / all - says / 100) < 0.08,
        `${says} of 100 are blank, but ${Math.round((100 * paper) / all)} are cut out`,
      );
  });

  test("in every window its words are whole and clear, and its buttons easy to hit", async (t) => {
    const page = await openPage(t, world.sites);
    await read(page, [
      [260, 563],
      [320, 568],
      [390, 844],
      [641, 700],
      [768, 1024],
      [844, 390],
      [1000, 800],
      [1240, 800],
      [1440, 900],
      [1920, 1080],
      [2560, 1300],
    ]);
  });

  test("so are they for somebody whose browser writes twice as large, also on a phone", async (t) => {
    const page = await openPage(t, world.sites),
      browser = await page.context().newCDPSession(page);
    await browser.send("Page.setFontSizes", { fontSizes: { standard: 32 } });
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize), "32px");
    await read(page, [
      [320, 568],
      [390, 844],
      [768, 1024],
      [1440, 900],
    ]);
  });

  test("its links lead to our other websites and to the garden club that asks us, wherever these are, and none to a site without an address", async (t) => {
    const { origins } = world.sites,
      page = await openPage(t, world.sites),
      link = (name) => page.locator(`#how [data-site="${name}"]`);
    await link("garden-club").waitFor();
    for (const [name, address] of Object.entries({
      evidence: origins.evidence,
      recovery: origins.recovery,
      "garden-club": CLUB,
    }))
      assert.equal(await link(name).evaluate(({ href }) => new URL(href).origin), address, name);
    assert.equal(await link("source").evaluate((one) => one.checkVisibility() && one.href), CODE);
    const beside = await page
      .getByRole("link", { name: "How to ask us" })
      .evaluate((one) => one.nextElementSibling.textContent);
    assert.equal(beside, "See a made-up garden club do it");
  });

  test("from its end one tap leads back to the question", async (t) => {
    const page = await openPage(t, world.sites);
    await page.getByRole("link", { name: "Meet your hundred" }).click();
    await page.waitForFunction(() => {
      const { top, bottom } = document.getElementById("say").getBoundingClientRect();
      return top >= 0 && bottom <= innerHeight;
    });
    await page.keyboard.type("sleep");
    assert.equal(await page.locator("#say").inputValue(), "sleep");
  });
}
