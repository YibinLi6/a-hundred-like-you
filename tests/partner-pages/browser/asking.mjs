// Somebody writes to a desk on its own page.

import assert from "node:assert/strict";
import { test } from "node:test";
import { ask, FROM_RECORDS, goWithoutAi, isBuilt, isRegions, PHONE, sites, visit, when, WIDE } from "../helpers/browser.mjs";

test("without an AI the guide finds what the words are about", when, async () => {
  for (const [name, words, title, says] of [
    ["the evidence desk", "Does anything help me to kneel after a new knee?", /kneel/i, "No AI is on"],
    ["the recovery desk", "When may I drive again?", /^Driving again/, "No AI is on"],
    ["a large hospital's desk", "How many could kneel after a new knee?", /^Kneel down/, /\d+ of 100 people operated on here could kneel down/],
  ].filter(([name]) => isBuilt(name))) {
    await visit(name, WIDE, async (page) => {
      if (!isRegions(name)) await goWithoutAi(page);
      await ask(page, words);
      await page.locator(".caption", { hasText: says }).waitFor();
      // The evidence desk shows only what it found. The other two mark it.
      const found = await page.waitForFunction(() => {
        const all = [...document.querySelectorAll(".card")], shown = all.filter((card) => card.checkVisibility());
        const one = document.querySelector(":target") ?? (shown.length < all.length && shown[0]), top = one && one.getBoundingClientRect().top;
        return one && top > -2 && top < innerHeight / 2 && (one.querySelector(".name") ?? one.querySelector("h2, h3")).textContent;
      });
      assert.match(await found.jsonValue(), title);
      assert.equal(await page.evaluate(() => document.activeElement.id), "guide-box", `${name}: the focus is not where they were writing`);
    });
  }
});

test("a desk without an AI shows the way to a free one. The hospital goes along, and no word of the visitor", FROM_RECORDS, async () => {
  for (const [viewport, label] of [[WIDE, "Ask on A Hundred Like You instead: an AI is on there"], [PHONE, "On A Hundred Like You"]]) await visit("a large hospital's desk", viewport, async (page) => {
    const there = `${sites.addresses.main}/#hospital=rvr`, words = "Ask on A Hundred Like You instead: an AI is on there";
    await ask(page, "How many could kneel after a new knee?");
    const way = page.locator(".caption a", { hasText: "A Hundred Like You" });
    await way.waitFor();
    assert.deepEqual([await way.textContent(), await way.getAttribute("href")], [label, there]);
    // The settings are the longer way. They stand at the head of the page, and name the shorter one, too.
    assert.equal(await page.locator(".caption button", { hasText: "AI guide" }).count(), 0);
    await page.click("#ai");
    const beside = page.locator(".setup .now a");
    assert.deepEqual([await beside.textContent(), await beside.getAttribute("href")], [words, there]);
  });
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

test("somebody who writes of wanting to die sees who will talk with them, and no alarm", when, async () => {
  for (const name of ["the evidence desk", "the recovery desk", "a large hospital's desk"].filter(isBuilt)) {
    await visit(name, PHONE, async (page) => {
      await ask(page, "I can't go on like this. I want to die.");
      await page.getByRole("heading", { name: "Please talk to someone now" }).waitFor();
      const numbers = (where) => page.locator(`${where} a[href^='tel:']`).evaluateAll((all) => all.filter((one) => one.checkVisibility()).map(({ href }) => href));
      assert.deepEqual(await numbers("dialog[open]"), ["tel:116123", "tel:111", "tel:999"]);
      await page.keyboard.press("Escape");
      assert.deepEqual(await numbers("#guide"), ["tel:116123", "tel:111", "tel:999"], "once it is closed, they stand in the guide's bar");
    });
  }
});
