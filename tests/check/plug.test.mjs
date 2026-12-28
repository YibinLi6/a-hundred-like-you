// Experiment 7: four links to the real page with one thing cut off. What that page does then is tested in
// tests/page/parts/pulled.mjs. Here is only the way there.

import assert from "node:assert/strict";
import { test } from "node:test";
import { openPage, sites, skip } from "./helpers/page.mjs";

const world = sites();
const PLUGS = [
  ["Unplug the AI", "ai"],
  ["Unplug a website", "recovery"],
  ["Unplug twelve hospitals", "north-east"],
  ["Plug in a bad AI", "nonsense"],
];

for (const [name, size] of [
  ["a large screen", {}],
  ["a phone", { width: 390, height: 844, hasTouch: true, isMobile: true }],
])
  test(
    `each plug has a picture and a link that opens the real page without that one thing, on ${name}`,
    { skip },
    async (t) => {
      const page = await openPage(t, world.site, { hash: "#plug", ...size });
      await page
        .locator("#plug svg")
        .nth(PLUGS.length - 1)
        .waitFor();
      const links = await page.locator("#plug .plugs a").evaluateAll((all) => all.map((a) => [a.innerText, a.href]));
      assert.deepEqual(
        links,
        PLUGS.map(([words, plug]) => [words, `${world.site.origins.main}/?pulled=${plug}`]),
      );
      for (const [words, plug] of PLUGS) {
        // Whoever taps the person who pulls means the button, too.
        const hit = await page.locator(`[data-plug="${plug}"] svg`).evaluate((picture) => {
          picture.scrollIntoView({ block: "center" });
          const { x, y, width, height } = picture.getBoundingClientRect();
          return document.elementFromPoint(x + width / 2, y + height * 0.7)?.innerText;
        });
        assert.equal(hit, words);
      }
      await page.route("**/?pulled=*", (route) =>
        route.fulfill({ contentType: "text/html", body: '<link rel="icon" href="data:,">The real page' }),
      );
      await page.locator('[data-plug="recovery"] svg').click({ force: true });
      await page.waitForURL(`${world.site.origins.main}/?pulled=recovery`);
    },
  );

test("by keyboard one gets from plug to plug, and the one in hand comes further out", { skip }, async (t) => {
  const page = await openPage(t, world.site, { hash: "#plug" });
  await page.locator("#plug svg").first().waitFor();
  const isAt = (plug) =>
    page
      .locator(`[data-plug="${plug}"] .pulled-out`)
      .evaluate((part) => new DOMMatrix(getComputedStyle(part).transform).e);
  await page.locator("#plug .plugs a").first().focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  for (const [words, plug] of PLUGS) {
    assert.equal(await page.evaluate(() => document.activeElement.innerText), words);
    assert.ok((await isAt(plug)) > 10, plug);
    await page.keyboard.press("Tab");
    assert.equal(await isAt(plug), 0, plug);
  }
});
