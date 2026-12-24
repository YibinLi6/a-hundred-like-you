// What the guide offers to ask by itself: when it speaks up, who can read what before anything goes out,
// and that one tap sends just that.

import assert from "node:assert/strict";
import test from "node:test";
import { gate } from "../helpers/model.mjs";
import { offer, openSlips } from "../helpers/offers.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { boxes, caption, openPage, scene, textOf, titleOf } from "../helpers/window.mjs";
import { withCards } from "./cards.mjs";

const KNEELING = { scene: "answer", question: "knee-kneel" };
/** Somebody lives alone and wants to kneel. */
const ALONE = "What should somebody who lives alone get ready before a new knee?", KNEEL = "What helps people kneel after a new knee?", SHOP = "What helps people do their own shopping after a new knee?";
const BOTH = /^You wrote “I live alone”\. Shall I ask two of our own websites\?/;
/** What the official checker presses while an answer is on its way, if it can see it. */
const STOPPER = /^(no|cancel|decline|deny|don'?t|do not|not now|keep|back|close|stop|reject|dismiss|never mind)\b/i;

const box = (page) => page.locator("#guide-box");
/** Waits longer than an offer takes to come, so that it would be there. */
const wait = (page) => page.waitForTimeout(4200);

export function offers(world) {
  const open = (t, { told = [["alone", "I live alone"]], goals = ["knee-kneel"], place = KNEELING, ...options } = {}) =>
    openPage(t, world.sites, { kept: visitWith(goals, { told }), place, ...options });
  /** What the desks' AI was given to read: every message with these words that is not a tool's. */
  const sent = (words) => world.sites.model.askedAbout(words).filter(({ last }) => last.role === "user").map(({ last }) => last.content);

  test("one tap sends just the words that can be read, and nobody is torn away from the number", async (t) => {
    const recovery = gate();
    world.sites.model.when(ALONE, recovery.step);
    t.after(recovery.open);
    const page = await open(t, { goals: ["knee-kneel", "knee-night"], before: (page) => page.addInitScript(() => {
      const at = (name, is) => { const look = () => (is() ? (globalThis[name] = performance.now()) : requestAnimationFrame(look)); look(); };
      at("stood", () => document.querySelector("#answer:not(.asking) .t-number")?.textContent === "12");
      at("offered", () => document.querySelector("#guide .offer")?.offsetHeight > 0);
    }) });
    await offer(page).waitFor();
    const waited = await page.evaluate(() => offered - stood);
    assert.ok(waited > 2500 && waited < 5000, `it came ${waited} ms after the number`); // three seconds, but a busy computer notices the number late
    assert.match(await textOf(page, "#guide .offer"), BOTH);
    assert.deepEqual(await page.locator(".slips q").allInnerTexts(), [ALONE, KNEEL]);
    assert.match(await textOf(page, ".slips li:nth-child(1)"), /The recovery desk our own website about the first weeks at home$/);
    assert.match(await textOf(page, ".slips li:nth-child(2)"), /The evidence desk our own website about what research has found$/);
    assert.equal(await box(page).isVisible(), false); // either the guide asks, or it can be asked
    assert.ok((await page.locator("#guide [role='log']").innerText()).includes(`The recovery desk: ${ALONE}`), "a screen reader has not heard the words");
    assert.deepEqual(sent(ALONE), []);

    await page.waitForTimeout(800); // a tap sooner than this was meant for something else
    await page.getByRole("button", { name: "Ask both" }).click();
    assert.equal(await page.locator("dialog[open]").count(), 0); // nobody asks a second time
    await page.waitForFunction(() => /^The recovery desk is/.test(document.querySelector("#guide .doing").textContent)); // the other one is done
    const buttons = await page.locator("button").evaluateAll((all) => all.filter((one) => one.checkVisibility() && !one.closest("dialog")).map((one) => one.textContent.trim()));
    assert.deepEqual(buttons.filter((name) => STOPPER.test(name)), []);
    recovery.open();

    await caption(page);
    const [alone, kneel] = await page.locator("#guide .sub a").allInnerTexts();
    assert.equal(await textOf(page, "#guide .sub"), `The recovery desk says: ${alone}. The evidence desk says: ${kneel}.`);
    assert.deepEqual([...new Set([...sent(ALONE), ...sent(KNEEL)])], [ALONE, KNEEL], "word for word, and nothing else");
    await scene(page, "answer"); // still the number
    assert.equal(await textOf(page, "#asked"), "256 desks, 2 websites");
    const see = page.getByRole("button", { name: /^See the \d cards$/ }), many = Number(/\d/.exec(await see.innerText()));
    await see.click();
    await scene(page, "found");
    assert.equal(await titleOf(page), "From the recovery desk and the evidence desk"); // as they stood in the offer
    assert.equal(await page.locator("#found .card").count(), many);
    assert.equal(await textOf(page, "#found .card h2"), alone);
    const asks = await page.locator("#found .card p").evaluateAll((all) => all.map((one) => /^Ask: (.*)/.exec(one.textContent)?.[1]).filter(Boolean));
    assert.ok(asks.some((ask) => /alone|with me|help me/i.test(ask)), asks.join(" | "));

    // Below the last card it goes on to the next number, and what the cards said to ask is on the sheet.
    await page.locator("#found").getByRole("button", { name: "Next: sleep" }).click();
    await page.waitForFunction(() => /at night/.test(document.querySelector("#answer:not([hidden], .asking) h1")?.textContent));
    await page.locator("#answer .next .btn").click();
    await scene(page, "sheet");
    const sheet = await page.locator("#sheet .paper").first().innerText();
    assert.ok(asks.filter((ask) => sheet.includes(ask)).length >= 2, `on the sheet: ${sheet}\nin the cards: ${asks.join(" | ")}`);
  });

  test("while they are asked the words stay in sight, and nothing jumps", async (t) => {
    for (const [width, height] of [[1440, 900], [768, 1024], [390, 844]]) {
      const desk = gate(), asked = "What helps people with stairs after a new knee?";
      world.sites.model.when(asked, desk.step);
      t.after(desk.open);
      // In other words than the test above, which runs at the same time and looks at what went out.
      const page = await open(t, { width, height, told: [["upstairs", "our bathroom is upstairs"]], goals: ["knee-stairs", "knee-kneel"], place: { scene: "answer", question: "knee-stairs" } });
      await openSlips(page);
      const places = async () => (await boxes(page, "#guide, #answer .stand, #answer .next .btn")).map(({ top, height }) => [Math.round(top), Math.round(height)]);
      const before = await places();
      await page.getByRole("button", { name: "Ask both" }).click();
      await page.waitForFunction(() => /^The evidence desk is/.test(document.querySelector("#guide .doing").textContent));
      await page.waitForTimeout(200);
      assert.deepEqual(await places(), before, `${width}x${height}`);
      assert.deepEqual(await page.locator(".slips q").evaluateAll((all) => all.map((one) => one.checkVisibility())), [true, true]);
      assert.equal(await page.getByRole("button", { name: "Please stop" }).isVisible(), true);

      // Whoever goes on meanwhile takes just one line along.
      await page.locator("#answer .next .btn").click();
      await page.waitForFunction(() => /kneel/.test(document.querySelector("#answer:not(.asking) h1")?.textContent));
      desk.open();
      assert.match(await caption(page), /^The recovery desk says: .* The evidence desk says: /);
      assert.equal(await page.locator(".slips").isVisible(), false);
    }
  });

  test("an offer waits for an answer from goal to goal, and doesn't come back after a no", async (t) => {
    const page = await open(t, { goals: ["knee-kneel", "knee-shop"] });
    await offer(page).waitFor();
    await page.locator("#answer .next .btn").click();
    await page.waitForFunction(() => /shop/.test(document.querySelector("#answer:not(.asking) h1")?.textContent));
    assert.match(await textOf(page, "#guide .offer"), BOTH);
    assert.deepEqual(await page.locator(".slips q").allInnerTexts(), [ALONE, SHOP]); // what is on stage now
    await page.waitForTimeout(800);
    await page.getByRole("button", { name: "No", exact: true }).click();
    await box(page).waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.id), "guide"); // the button with the focus is gone
    await page.locator("#answer .next .btn").click();
    await scene(page, "sheet");
    await wait(page);
    assert.equal(await offer(page).isVisible(), false);
    await page.reload();
    await wait(page);
    assert.equal(await offer(page).isVisible(), false);
    assert.deepEqual(sent(SHOP), []);
  });

  test("nothing is offered beside something else, or to somebody who is writing", async (t) => {
    const page = await open(t, { told: [] });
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

  // The slips stand there at once only where the people keep more than half of their place.
  test("the hundred stay large beside an offer, however long the words are", async (t) => {
    const LONG = [["alone", "I have lived on my own for eleven years, since my husband died, and I manage"], ["upstairs", "the only bathroom we have is up a very steep flight of fourteen stairs at the back"]];
    const people = async (page) => {
      const [[bar], [stand]] = [await boxes(page, "#guide"), await boxes(page, "#answer .stand")];
      return { room: Math.min(bar.top, stand.bottom) - stand.top, bar: Math.round(bar.height) };
    };
    const [before, short, long] = await Promise.all([null, [["alone", "I live alone"]], LONG].map((told) => open(t, { told })));
    for (const page of [short, long]) await offer(page).waitFor();
    for (const [width, height, looks] of [[1920, 950, "slips slips"], [1440, 900, "slips"], [1366, 641, "line line"], [1024, 768, "slips slips"], [768, 1024, "line line"], [390, 844, "line line"], [390, 664, "line row"], [360, 640, "row row"], [320, 568, "row row"]]) {
      for (const page of [before, short, long]) await page.setViewportSize({ width, height });
      await short.waitForTimeout(500);
      const had = await people(before);
      for (const [i, page] of [short, long].entries()) {
        const at = `${i ? "long" : "short"} words at ${width}x${height}`, { room, bar } = await people(page), look = looks.split(" ")[i];
        assert.ok(room >= Math.max(88, .55 * had.room), `${at}: people have ${room} of ${had.room} pixels`);
        const slips = await page.locator(".slips").isVisible();
        if (look) assert.equal(slips ? "slips" : await offer(page).locator(".sub").isVisible() ? "line" : "row", look, at);
        if (look === "row") assert.ok(Math.abs(bar - had.bar) <= 2, `${at}: the bar went from ${had.bar} to ${bar}`);
        assert.equal(await page.getByRole("button", { name: "Ask both" }).isVisible(), slips, `${at}: nobody says yes to words they have not seen`);
      }
    }
    // One row: the question itself is what opens the slips.
    await long.waitForTimeout(800);
    await long.getByRole("button", { name: "Shall I ask two of our own websites?" }).click();
    assert.match(await textOf(long, "#guide .offer .sub"), /^You wrote “I have lived on my own for eleven years, since…”\. Shall I ask/); // enough to know which sentence is meant
    const words = await long.locator(".slips q").allInnerTexts();
    assert.equal(words.length, 2);
    await long.waitForTimeout(800);
    await long.getByRole("button", { name: "Ask both" }).click();
    await caption(long);
    assert.deepEqual(sent(words[0]).slice(0, 1), [words[0]]);
  });

  test("whoever reads at the foot of the page stays there when an offer comes, and when the window changes", async (t) => {
    const page = await open(t);
    await withCards(page); // from now on the page doesn't grow any more
    const foot = () => page.evaluate(() => { scrollTo(0, document.documentElement.scrollHeight); return Math.round(scrollY); });
    const read = await foot();
    await offer(page).waitFor();
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => Math.round(scrollY)), read);
    const last = await foot();
    assert.ok(last > read, "the page has no room for the offer at its foot");
    await page.evaluate(() => dispatchEvent(new Event("resize")));
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => Math.round(scrollY)), last);
  });

  test("when nobody answers, the guide says so and can try again", async (t) => {
    const asked = "What helps people walk further after a new knee?";
    world.sites.model.when(asked, () => ({ status: 500 }));
    const page = await open(t, { told: [], goals: ["knee-walk"], place: { scene: "answer", question: "knee-walk" } });
    await offer(page).waitFor();
    await page.waitForTimeout(800);
    await page.keyboard.press("Tab");
    await page.getByRole("button", { name: "Ask", exact: true }).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Try again" }).waitFor();
    assert.match(await caption(page), /^Our free AI is not working just now\. .*Try again/);
    const before = sent(asked).length;
    await page.getByRole("button", { name: "Try again" }).click();
    for (let i = 0; sent(asked).length === before && i < 100; i++) await page.waitForTimeout(100);
    assert.ok(sent(asked).length > before);
    await caption(page);
    await page.getByRole("button", { name: "Hide" }).click();
    await offer(page).waitFor(); // it was not answered
  });
}
