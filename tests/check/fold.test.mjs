// Between the seven steps the page has a line for each thing that only some readers want to know. It opens with a press,
// and for everybody who follows a link into it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { openPage, sites, skip, untilText } from "./helpers/page.mjs";

const world = sites();
const PHONE = { width: 390, height: 844, hasTouch: true, isMobile: true };

/** Opens the page as readers find it, and waits until its parts have what they need. */
async function open(t, options) {
  const page = await openPage(t, world.site, { folded: true, ...options });
  await page.waitForFunction(
    () =>
      !document.querySelector(".soon") &&
      ["[data-faults] dt", "[data-five] *", "[data-goals] button"].every((selector) =>
        document.querySelector(selector),
      ),
  );
  return page;
}
const isOpen = (page, id) => page.locator(`#${id}`).evaluate((part) => part.open);
const openParts = (page) =>
  page.locator("details.fold").evaluateAll((all) => all.filter((part) => part.open).map((part) => part.id));
/** How far the top of a part is from the top of the window. */
const topOf = (page, id) => page.locator(`#${id}`).evaluate((part) => part.getBoundingClientRect().top);

for (const [name, size, screens] of [
  ["a laptop", {}, 12],
  ["a phone", PHONE, 17],
]) {
  test(
    `on ${name} the page is hardly longer than its steps, and what is folded says what it is about`,
    { skip },
    async (t) => {
      const page = await open(t, size);
      assert.deepEqual(await openParts(page), []);
      const height = await page.evaluate(() => document.documentElement.scrollHeight),
        window = size.height ?? 900;
      assert.ok(height < screens * window, `${height} pixels are ${(height / window).toFixed(1)} screens`);
      const lines = await page
        .locator("details.fold:not([hidden]) > summary")
        .evaluateAll((all) =>
          all.map((line) => ({
            text: line.innerText.trim(),
            height: line.offsetHeight,
            titles: line.querySelectorAll("h2").length,
          })),
        );
      assert.ok(lines.length > 12, `${lines.length} lines`);
      assert.deepEqual(
        lines.filter(({ text, height, titles }) => text === "" || height < 44 || titles !== 1),
        [],
      );
    },
  );
}

test("a press opens a line, another one closes it, and the keyboard can do the same", { skip }, async (t) => {
  const page = await open(t),
    line = page.locator("#compare > summary");
  await line.click();
  assert.ok(await isOpen(page, "compare"));
  assert.ok(await page.locator("#compare .what").isVisible());
  await line.click();
  assert.equal(await isOpen(page, "compare"), false);
  await line.focus();
  await page.keyboard.press("Enter");
  assert.deepEqual(await openParts(page), ["compare"]);
});

test("whoever comes with the address of a folded part finds it open and in sight", { skip }, async (t) => {
  for (const id of ["unseen", "small", "tap-check"]) {
    const page = await open(t, { hash: `#${id}` });
    await page.waitForTimeout(500);
    assert.deepEqual(await openParts(page), [id]);
    assert.ok(Math.abs(await topOf(page, id)) <= 1, id);
    await page.close();
  }
});

test("an address that can't be read opens nothing, and the page works all the same", { skip }, async (t) => {
  assert.deepEqual(await openParts(await open(t, { hash: "#%" })), []);
});

test("a link into a folded part opens it, also for the second time", { skip }, async (t) => {
  const page = await open(t);
  const targets = await page.locator("a[href^='#']").evaluateAll((all) =>
    all.flatMap((link) => {
      const part = document.getElementById(link.hash.slice(1));
      return part === null ? [`${link.hash} leads nowhere`] : part.closest("details.fold") ? [link.hash.slice(1)] : [];
    }),
  );
  assert.ok(
    ["small", "held", "missing", "left-out"].every((id) => targets.includes(id)),
    String(targets),
  );
  for (const id of new Set(targets)) {
    const link = page.locator(`a[href="#${id}"]`).first();
    for (const time of ["first", "second"]) {
      await link.evaluate((one) => one.click()); // one of them is in sight only when the noise is gone
      assert.ok(await isOpen(page, id), `${id}, the ${time} time`);
      assert.ok(Math.abs(await topOf(page, id)) <= 1, `${id}, the ${time} time`);
      await page.locator(`#${id} > summary`).click();
      assert.equal(await isOpen(page, id), false);
    }
  }
});

test("what is drawn has its size when its part opens", { skip }, async (t) => {
  const page = await open(t);
  await page.locator("#missing > summary").click();
  await page.waitForFunction(() => {
    const canvas = document.querySelector("#missing canvas"),
      pixels = canvas.width > 0 && canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    return pixels && pixels.some((value) => value > 0);
  });
  await page.locator("#held > summary").click();
  assert.ok(
    (await page
      .locator("#held [data-drawing] circle")
      .first()
      .evaluate((dot) => dot.getBoundingClientRect().width)) > 4,
  );
});

test("the way back from a folded part leads to where the reader was", { skip }, async (t) => {
  const page = await open(t);
  await page.locator('.answers a[href="#left-out"]').click();
  assert.ok(await isOpen(page, "left-out"));
  await page.goBack();
  await untilText(page, "#read-title", "How good are the figures?");
  assert.ok(
    await page.locator("#read-title").evaluate((title) => {
      const { top } = title.getBoundingClientRect();
      return top < innerHeight;
    }),
  );
  await page.goForward();
  assert.ok(Math.abs(await topOf(page, "left-out")) <= 1);
});
