// Nothing moves by itself beside a text for more than five seconds, and it stays quiet until somebody
// does something on the page.

import assert from "node:assert/strict";
import test from "node:test";
import { openPage } from "../helpers/window.mjs";

/** Remembers when the crowd paints. It begins every picture with its ground. */
const watchPaints = (page) => page.addInitScript(() => {
  window.paints = [];
  const real = CanvasRenderingContext2D.prototype.fillRect;
  CanvasRenderingContext2D.prototype.fillRect = function (x, y, ...size) {
    if (x === 0 && y === 0 && this.canvas.isConnected) window.paints.push(performance.now());
    return real.call(this, x, y, ...size);
  };
});

/** The stretches of time in which the crowd moved since the last call: { from, to }, in milliseconds. */
const movements = (page) => page.evaluate(() => {
  const spans = [];
  for (const at of window.paints.splice(0)) {
    if (at - spans.at(-1)?.to < 1000) spans.at(-1).to = at;
    else spans.push({ from: at, to: at });
  }
  return spans;
});

export function movement(world) {
  test("people come in within five seconds, then stand still until somebody does something", async (t) => {
    const page = await openPage(t, world.sites, { still: false, before: watchPaints });
    await page.waitForTimeout(12_000);
    const comingIn = await movements(page);
    assert.equal(comingIn.length, 1, "they moved again without a reason");
    assert.ok(comingIn[0].to - comingIn[0].from > 1000, "nobody came in");
    assert.ok(comingIn[0].to - comingIn[0].from <= 5000, `they moved for ${Math.round(comingIn[0].to - comingIn[0].from)} ms`);

    await page.mouse.click(700, 60);
    await page.waitForTimeout(12_000);
    const after = await movements(page);
    assert.equal(after.length, 1, "one click brings one gesture");
    assert.ok(after[0].to - after[0].from <= 5000);
  });

  test("with less movement asked for, people are simply there", async (t) => {
    const page = await openPage(t, world.sites, { before: watchPaints });
    await page.waitForTimeout(3000);
    for (const { from, to } of await movements(page)) assert.ok(to - from < 1500, `they moved for ${Math.round(to - from)} ms`);
    await page.mouse.click(700, 60);
    await page.waitForTimeout(7000);
    assert.deepEqual(await movements(page), []);
  });

  test("the line that says who is working stops moving too", async (t) => {
    const words = "Please never answer me";
    let letGo;
    world.sites.model.when(words, () => new Promise((resolve) => { letGo = resolve; }));
    const page = await openPage(t, world.sites, { still: false });
    await page.getByRole("button", { name: "My knee" }).click();
    await page.locator("#guide-box").fill(words);
    await page.keyboard.press("Enter");
    await page.locator("#guide .along").waitFor();
    const running = () => page.locator("#guide").evaluate((bar) => bar.getAnimations({ subtree: true }).filter(({ playState }) => playState === "running").length);
    assert.ok(await running() > 0);
    await page.waitForTimeout(5000);
    assert.equal(await running(), 0);
    letGo({ text: "" });
  });
}
