// What an unsure hand does twice: a double click where one was enough, two taps of a shaking finger,
// a key that is held down. It has to count once.

import assert from "node:assert/strict";
import test from "node:test";
import { gate } from "../helpers/model.mjs";
import { questions, visitWith } from "../helpers/visits.mjs";
import { caption, openPage, scene, titleOf } from "../helpers/window.mjs";
import { answered } from "./walk.mjs";

/** Twice in the same place, whatever stands there by the second time. */
const HANDS = {
  "a mouse": { options: {}, twice: (page, target) => target.dblclick({ delay: 60 }) },
  "a finger": {
    options: { isMobile: true, hasTouch: true, width: 390, height: 844 },
    async twice(page, target) {
      await page.waitForTimeout(500); // to read what is there now
      await target.scrollIntoViewIfNeeded();
      const { x, y, width, height } = await target.boundingBox();
      for (const wait of [150, 0]) {
        await page.touchscreen.tap(x + width / 2, y + height / 2);
        await page.waitForTimeout(wait);
      }
    },
  },
};

export function twice(world) {
  for (const [hand, { options, twice }] of Object.entries(HANDS)) {
    test(`somebody who does everything twice with ${hand} still gets what they chose`, async (t) => {
      const page = await openPage(t, world.sites, { ...options, before: (page) => page.addInitScript(() => { window.printed = 0; window.print = () => { window.printed += 1; }; }) });
      const button = (name) => page.getByRole("button", { name, exact: true }).first();
      await twice(page, button("My knee"));
      await scene(page, "pictures");
      await twice(page, page.locator('.tile[data-id="knee-kneel"]'));
      assert.equal(await page.locator('.tile[aria-pressed="true"]').count(), 1);
      await twice(page, button("Go on"));
      await scene(page, "about");
      const asked = [];
      while (await page.locator("#about:not([hidden])").count()) {
        asked.push(await titleOf(page));
        await twice(page, page.locator("#about .ballot button").first());
        await page.waitForFunction((title) => document.getElementById("about").hidden || document.querySelector("#about h1").innerText.replace(/\s+/g, " ").trim() !== title, asked.at(-1));
      }
      assert.deepEqual(asked, [questions.get("knee-kneel").nowQuestion, "Do you consider yourself to have a disability?", "Are you a woman or a man?"]);
      await answered(page);
      await twice(page, button("Make a page for my appointment"));
      await scene(page, "sheet");
      assert.equal(await page.evaluate(() => window.printed), 0);
    });
  }

  test("words that go to the guide twice get their answer", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: { scene: "answer", question: "knee-kneel" } });
    await answered(page);
    const ways = {
      "a double click on Send": () => page.getByRole("button", { name: "Send", exact: true }).dblclick(),
      "Enter pressed twice": async () => { for (let i = 0; i < 2; i++) await page.keyboard.press("Enter"); },
      "Enter held down": async () => { for (let i = 0; i < 5; i++) await page.keyboard.down("Enter"); await page.keyboard.up("Enter"); },
    };
    for (const [way, send] of Object.entries(ways)) {
      const words = `Is kneeling hard for others too? (${way})`, said = "Kneeling is hard for many people.";
      const { open, step } = gate({ text: said });
      world.sites.model.when(words, step);
      await page.locator("#guide-box").fill(words);
      await send();
      open();
      assert.match(await caption(page), new RegExp(`^${said}`), way);
    }
  });

  test("on our other websites a double click on Send counts once too", async (t) => {
    const page = await openPage(t, world.sites);
    await page.goto(`${world.sites.origins.evidence}/`);
    await page.locator('[data-agent-check="input"]').fill("kneeling");
    await page.evaluate(() => { window.sent = 0; document.addEventListener("submit", () => { window.sent += 1; }); });
    await page.locator('[data-agent-check="send"]').dblclick();
    assert.equal(await page.evaluate(() => window.sent), 1);
  });
}
