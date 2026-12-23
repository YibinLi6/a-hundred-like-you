// Somebody writes to a desk on its own page.

import assert from "node:assert/strict";
import { test } from "node:test";
import { ask, isBuilt, PHONE, visit, when, WIDE } from "../helpers/browser.mjs";

test("without an AI the guide finds what the words are about", when, async () => {
  for (const [name, words, title] of [
    ["the evidence desk", "Does anything help me to kneel after a new knee?", /kneel/i],
    ["the recovery desk", "When may I drive again?", /^Driving again/],
    ["a large hospital's desk", "How many could kneel after a new knee?", /^Kneel down/],
  ].filter(([name]) => isBuilt(name))) {
    await visit(name, WIDE, async (page) => {
      await ask(page, words);
      await page.locator(".caption", { hasText: "No AI is set up" }).waitFor();
      // The evidence desk shows only what it found. The other two mark it.
      const found = await page.waitForFunction(() => {
        const all = [...document.querySelectorAll(".card")], shown = all.filter((card) => card.checkVisibility());
        const one = document.querySelector(":target") ?? (shown.length < all.length && shown[0]), top = one && one.getBoundingClientRect().top;
        return one && top > -2 && top < innerHeight / 2 && one.querySelector("h2, h3").textContent;
      });
      assert.match(await found.jsonValue(), title);
    });
  }
});

test("a sign that needs help now is answered before anything else", when, async () => {
  for (const name of ["the evidence desk", "the recovery desk", "a large hospital's desk"].filter(isBuilt)) {
    await visit(name, PHONE, async (page) => {
      await ask(page, "My calf is swollen and it hurts");
      await page.getByRole("heading", { name: "Call 111 now" }).waitFor();
      assert.equal(await page.locator("dialog[open] a[href='tel:111'], .panel a[href='tel:111']").first().isVisible(), true);
    });
  }
});
