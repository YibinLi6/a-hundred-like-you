// Nothing moves by itself beside a text for more than five seconds, and it stays quiet until somebody
// does something on the page.

import assert from "node:assert/strict";
import test from "node:test";
import { offer } from "../helpers/offers.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { boxes, openPage, titleOf } from "../helpers/window.mjs";
import { answered } from "./walk.mjs";

const HER = { sex: "woman", disability: "yes" };
const EXAMPLE = { kept: visitWith(["knee-kneel"], { taps: HER }), place: { scene: "answer", question: "knee-kneel" } };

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

/** How much of the crowd's picture is light. Those who do it wear light colours, the others are dark. */
const lightIn = (page) => page.evaluate(() => {
  const people = document.querySelector("#stage canvas"), copy = new OffscreenCanvas(people.width, people.height).getContext("2d");
  copy.drawImage(people, 0, 0);
  const dots = copy.getImageData(0, 0, people.width, people.height).data;
  let light = 0;
  for (let i = 0; i < dots.length; i += 4) if (dots[i] > 200) light += 1;
  return light;
});

/** Waits until nobody has moved for a second. */
const untilStill = (page) => page.waitForFunction(() => window.paints.length > 0 && performance.now() - window.paints.at(-1) > 1000);

export function movement(world) {
  test("people come in within five seconds, then stand still until somebody does something", async (t) => {
    const page = await openPage(t, world.sites, { still: false, before: watchPaints });
    await page.waitForTimeout(12_000);
    const comingIn = await movements(page);
    assert.equal(comingIn.length, 1, "they moved again without a reason");
    assert.ok(comingIn[0].to - comingIn[0].from > 1000, "nobody came in");
    assert.ok(comingIn[0].to - comingIn[0].from <= 5000, `they moved for ${Math.round(comingIn[0].to - comingIn[0].from)} ms`);

    await page.mouse.click(700, 60); // beside them
    await page.waitForTimeout(2000);
    assert.deepEqual(await movements(page), []);
    await page.mouse.click(700, 700); // they look up, and one of them waves
    await page.waitForTimeout(8000);
    const after = await movements(page);
    assert.ok(after.length > 0, "nobody looked up");
    assert.ok(after.at(-1).to - after[0].from <= 5000);
  });

  test("people turn to the box in which somebody writes, and to a finger, and the page stays where it is", async (t) => {
    const page = await openPage(t, world.sites, { width: 390, height: 844, hasTouch: true, still: false, before: watchPaints });
    await page.waitForTimeout(6000);
    await movements(page);
    const crowd = await page.locator("#arrive .stand").boundingBox();
    for (const act of [() => page.locator("#say").pressSequentially("My"), () => page.touchscreen.tap(crowd.x + 200, crowd.y + crowd.height / 2)]) {
      await act();
      const at = await page.evaluate(() => scrollY);
      await page.waitForTimeout(5000);
      const seen = await movements(page);
      assert.ok(seen.length > 0 && seen.at(-1).to - seen[0].from <= 5000, JSON.stringify(seen));
      assert.equal(await page.evaluate(() => scrollY), at);
    }
  });

  test("with less movement asked for, people are simply there", async (t) => {
    const page = await openPage(t, world.sites, { before: watchPaints });
    await page.waitForTimeout(3000);
    for (const { from, to } of await movements(page)) assert.ok(to - from < 1500, `they moved for ${Math.round(to - from)} ms`);
    await page.mouse.click(700, 700);
    await page.mouse.move(400, 650);
    await page.waitForTimeout(3000);
    assert.deepEqual(await movements(page), []);
  });

  // A key or a tap starts a frame in which nobody moves, and the new picture must not get lost in it.
  test("with less movement asked for, the crowd still shows what the number says", async (t) => {
    const page = await openPage(t, world.sites, EXAMPLE);
    await answered(page);
    const everyone = page.locator("#answer .switch button").last(), mine = page.locator("#answer .switch button").first();
    const settledLight = async () => { await page.waitForTimeout(500); return lightIn(page); };
    const few = await settledLight();
    await everyone.focus();
    await page.keyboard.press("Enter");
    const many = await settledLight();
    assert.ok(few > 0 && many > 1.5 * few, `${few} light points for the smaller number, ${many} for the larger one`);
    await mine.click();
    assert.equal(await settledLight(), few);
    await everyone.click();
    assert.equal(await settledLight(), many);
  });

  test("with less movement asked for, people like the visitor step forward all the same", async (t) => {
    const kept = visitWith(["knee-kneel"]);
    kept.visit.taps = [];
    const page = await openPage(t, world.sites, { kept, place: { scene: "about", question: "knee-kneel" } });
    const answer = page.getByRole("button", { name: "No, not at all" });
    await answer.waitFor();
    await page.waitForTimeout(500);
    const nobody = await lightIn(page);
    await answer.focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(400);
    assert.ok(await lightIn(page) > nobody + 1000, "nobody has stepped forward");
  });

  test("whoever switches between people like them and everyone need not wait, and nothing else moves", async (t) => {
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      const page = await openPage(t, world.sites, { ...EXAMPLE, kept: visitWith(["knee-kneel"], { taps: HER, told: [] }), width, height, still: false, before: watchPaints });
      await answered(page);
      await offer(page).waitFor(); // it takes room from the page, and on a phone the switch may be half behind it
      await page.locator("#answer .switch").scrollIntoViewIfNeeded();
      await untilStill(page);
      const places = () => Promise.all(["#answer .switch", "#answer .stand"].map((part) => boxes(page, part)));
      const before = await places(), title = await titleOf(page);
      for (const button of [page.locator("#answer .switch button").last(), page.locator("#answer .switch button").first()]) {
        await page.evaluate(() => { window.paints.length = 0; });
        await button.click();
        await untilStill(page);
        const [{ from, to }] = await movements(page);
        assert.ok(to - from <= 3000, `they moved for ${Math.round(to - from)} ms at ${width} by ${height}`);
        assert.deepEqual(await places(), before);
      }
      assert.equal(await titleOf(page), title);
      await page.close();
    }
  });

  test("when an offer of the guide takes room from people who still kneel down, nobody gets up for it", async (t) => {
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      const page = await openPage(t, world.sites, { ...EXAMPLE, kept: visitWith(["knee-kneel"], { taps: HER, told: [] }), width, height, still: false, before: watchPaints });
      await answered(page);
      await page.evaluate(() => { window.paints.length = 0; });
      await offer(page).waitFor();
      await untilStill(page);
      const [{ from, to }, ...more] = await movements(page);
      assert.ok(to - from <= 5000 && more.length === 0, `they moved for ${Math.round(to - from)} ms at ${width} by ${height}, and ${more.length} more times`);
      await page.close();
    }
  });

  test("while people walk to a new place, the answers above it stay clear", async (t) => {
    const kept = visitWith(["hip-socks"]);
    kept.visit.taps = [];
    const page = await openPage(t, world.sites, { width: 390, height: 844, still: false, kept, place: { scene: "about" }, before: watchPaints });
    const answers = page.locator("#about .ballot");
    for (const nth of ["2 of 3", "3 of 3"]) {
      await untilStill(page);
      await answers.locator("button").first().click();
      await page.waitForFunction((nth) => document.querySelector("#about .nth").textContent === nth, nth);
      const looks = [];
      for (let i = 0; i < 4; i += 1) {
        looks.push(await answers.screenshot());
        await page.waitForTimeout(250);
      }
      await untilStill(page);
      const last = await answers.screenshot();
      looks.forEach((look, i) => assert.ok(look.equals(last), `question ${nth}, picture ${i + 1}`));
    }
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
    // It begins anew when the next one starts to work. So this judges how long one run is, and then waits for the last.
    const runs = await page.locator("#guide").evaluate((bar) => bar.getAnimations({ subtree: true }).map(({ effect }) => effect.getComputedTiming().endTime));
    assert.ok(runs.length > 0 && Math.max(...runs) <= 5000, `it runs for ${runs} ms`);
    await page.waitForFunction(() => document.getElementById("guide").getAnimations({ subtree: true }).every(({ playState }) => playState !== "running"));
    letGo({ text: "" });
  });
}
