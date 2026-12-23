// What the guide offers to ask by itself: when it speaks up, who can read what before anything goes out,
// and that one tap sends just that.

import assert from "node:assert/strict";
import test from "node:test";
import { ALONE, KNEEL, offering } from "../helpers/offers.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { boxes, caption, openPage, scene, textOf, titleOf } from "../helpers/window.mjs";

const KNEELING = { scene: "answer", question: "knee-kneel" };
const BOTH = /^You wrote “I live alone”\. Shall I ask two of our own websites\?/;
/** What the official checker presses while an answer is on its way, if it can see it. */
const STOPPER = /^(no|cancel|decline|deny|don'?t|do not|not now|keep|back|close|stop|reject|dismiss|never mind)\b/i;

const offer = (page) => page.locator("#guide .offer");
const box = (page) => page.locator("#guide-box");
const sent = (page) => page.evaluate(() => globalThis.sentOffers ?? []);
/** Waits longer than an offer takes to come, so that it would be there. */
const wait = (page) => page.waitForTimeout(4200);

export function offers(world) {
  const open = (t, { offered, goals = ["knee-kneel"], place = KNEELING, ...options } = {}) =>
    openPage(t, world.sites, { kept: visitWith(goals), place, before: (page) => offering(page, world.sites, offered), ...options });

  test("one tap sends just the words that can be read, and nobody is torn away from the number", async (t) => {
    const page = await open(t, { before: async (page) => {
      await page.addInitScript(() => {
        const at = (name, is) => { const look = () => (is() ? (globalThis[name] = performance.now()) : requestAnimationFrame(look)); look(); };
        at("stood", () => document.querySelector("#answer:not(.asking) .t-number")?.textContent === "12");
        at("offered", () => document.querySelector("#guide .offer")?.offsetHeight > 0);
      });
      await offering(page, world.sites, { takes: 900 });
    } });
    await offer(page).waitFor();
    const waited = await page.evaluate(() => offered - stood);
    assert.ok(waited > 2500 && waited < 5000, `it came ${waited} ms after the number`); // three seconds, but a busy computer notices the number late
    assert.match(await textOf(page, "#guide .offer"), BOTH);
    assert.deepEqual(await page.locator(".slips q").allInnerTexts(), [ALONE.request, KNEEL.request]);
    assert.match(await textOf(page, ".slips li:nth-child(1)"), /The recovery desk our own website about the first weeks at home$/);
    assert.match(await textOf(page, ".slips li:nth-child(2)"), /The evidence desk our own website about what research has found$/);
    assert.equal(await box(page).isVisible(), false); // either the guide asks, or it can be asked
    assert.ok((await page.locator("#guide [role='log']").innerText()).includes(`The recovery desk: ${ALONE.request}`), "a screen reader has not heard the words");
    assert.deepEqual(await sent(page), []);

    await page.waitForTimeout(800); // a tap sooner than this was meant for something else
    await page.getByRole("button", { name: "Ask both" }).click();
    assert.equal(await textOf(page, "#guide .doing"), "Asking the recovery desk and the evidence desk.");
    assert.equal(await page.locator("dialog[open]").count(), 0); // nobody asks a second time
    const buttons = await page.locator("button").evaluateAll((all) => all.filter((one) => one.checkVisibility() && !one.closest("dialog")).map((one) => one.textContent.trim()));
    assert.deepEqual(buttons.filter((name) => STOPPER.test(name)), []);
    const { evidence, recovery } = world.sites.origins;
    assert.deepEqual(await sent(page), [{ to: new URL(recovery).host, request: ALONE.request }, { to: new URL(evidence).host, request: KNEEL.request }]);

    await caption(page);
    const [alone, kneel] = await page.locator("#guide .sub a").allInnerTexts();
    assert.equal(await textOf(page, "#guide .sub"), `The recovery desk says: ${alone}. The evidence desk says: ${kneel}.`);
    await scene(page, "answer"); // still the number
    assert.equal(await textOf(page, "#asked"), "256 desks, 2 websites");
    await page.getByRole("button", { name: "See the 4 cards" }).click();
    await scene(page, "found");
    assert.equal(await titleOf(page), "From the recovery desk and the evidence desk"); // as they stood in the offer
    assert.equal(await page.locator("#found .card").count(), 4);
    assert.equal(await textOf(page, "#found .card h2"), alone);
    const asks = await page.locator("#found .card p").evaluateAll((all) => all.map((one) => /^Ask: (.*)/.exec(one.textContent)?.[1]).filter(Boolean));
    await page.getByRole("button", { name: "Go back" }).click();
    await scene(page, "answer");
    await page.locator("#answer .next .btn").click();
    await scene(page, "sheet");
    const sheet = await page.locator("#sheet .paper").first().innerText();
    assert.ok(asks.length >= 2 && asks.some((ask) => /alone|with me|help me/i.test(ask)), asks.join(" | "));
    assert.ok(asks.filter((ask) => sheet.includes(ask)).length >= 2, `on the sheet: ${sheet}\nin the cards: ${asks.join(" | ")}`);
  });

  test("an offer waits for an answer from goal to goal, and doesn't come back after a no", async (t) => {
    const page = await open(t, { goals: ["knee-kneel", "knee-stairs"] });
    await offer(page).waitFor();
    await page.locator("#answer .next .btn").click();
    await page.waitForFunction(() => /stairs/.test(document.querySelector("#answer:not(.asking) h1")?.textContent));
    assert.match(await textOf(page, "#guide .offer"), BOTH);
    await page.waitForTimeout(800);
    await page.getByRole("button", { name: "No", exact: true }).click();
    await box(page).waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.id), "guide"); // the button with the focus is gone
    await page.locator("#answer .next .btn").click();
    await scene(page, "sheet");
    await wait(page);
    assert.equal(await offer(page).isVisible(), false);
    assert.deepEqual(await sent(page), []);
  });

  test("nothing is offered beside something else, or to somebody who is writing", async (t) => {
    const page = await open(t, { offered: { offers: [KNEEL] } });
    await box(page).fill("And what about");
    await wait(page);
    assert.equal(await offer(page).isVisible(), false);
    await box(page).fill("");
    assert.equal(await offer(page).isVisible(), false); // the cursor is still there
    await page.locator("#answer .pain button").click();
    await scene(page, "pain");
    await offer(page).waitFor();
    assert.match(await textOf(page, "#guide .offer"), /^Shall I ask the evidence desk\?/); // she wrote nothing that it could quote
    await page.waitForTimeout(800);
    await page.getByRole("button", { name: "Something else" }).click();
    assert.equal(await page.evaluate(() => document.activeElement.id), "guide-box");
    await page.keyboard.type("My dog");
    await page.keyboard.press("Control+A");
    await page.keyboard.press("Delete");
    await page.locator("#pain h1").click(); // she leaves the box
    assert.equal(await offer(page).isVisible(), false);
    await page.goBack();
    await scene(page, "answer");
    await offer(page).waitFor();
  });

  test("the hundred stay in sight beside an offer", async (t) => {
    for (const [width, height, short] of [[1440, 900], [1024, 768], [768, 1024], [390, 844], [390, 664, true]]) {
      const page = await open(t, { width, height });
      await offer(page).waitFor();
      const [[bar], [stand]] = [await boxes(page, "#guide"), await boxes(page, "#answer .stand")];
      assert.ok(bar.top - stand.top >= 88, `${width}x${height}: ${bar.top - stand.top} px are left for the people`);
      assert.equal(await page.locator(".slips").isVisible(), !short, `${width}x${height}`);
      assert.equal(await page.getByRole("button", { name: "Ask both" }).isVisible(), !short, `${width}x${height}: nobody says yes to words they have not seen`);
      if (!short) continue;
      await page.waitForTimeout(800);
      await page.getByRole("button", { name: "What exactly?" }).click();
      assert.deepEqual(await page.locator(".slips q").allInnerTexts(), [ALONE.request, KNEEL.request]);
      await page.waitForTimeout(800);
      await page.getByRole("button", { name: "Ask both" }).click();
      assert.equal((await sent(page)).length, 2);
    }
  });

  test("when nobody answers, the guide says so and can try again", async (t) => {
    const page = await open(t, { offered: { offers: [ALONE], fails: true, takes: 50 } });
    await offer(page).waitFor();
    await page.waitForTimeout(800);
    await page.keyboard.press("Tab");
    await page.getByRole("button", { name: "Ask", exact: true }).focus();
    await page.keyboard.press("Enter");
    assert.match(await caption(page), /^The AI could not be reached\. Try again/);
    await page.getByRole("button", { name: "Try again" }).click();
    await page.waitForFunction(() => sentOffers.length === 2);
    await caption(page);
    await page.getByRole("button", { name: "Hide" }).click();
    await offer(page).waitFor(); // it was not answered
  });
}
