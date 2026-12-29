// The cards below an answer. In a single column each shows only its head, because a phone would have
// sixteen screens of them otherwise.

import assert from "node:assert/strict";
import test from "node:test";
import { inRoot, readJson } from "../../../tools/files.mjs";
import { openSlips } from "../helpers/offers.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { boxes, openPage, scene, textOf } from "../helpers/window.mjs";
import { answered, wholeAnswer } from "./walk.mjs";

const PHONE = { width: 390, height: 844 };
const cardsOf = async (desk) =>
  new Map((await readJson(inRoot("sites", desk, "cards.json"))).map((card) => [card.ref, card]));
const RESEARCH = await cardsOf("evidence"),
  ADVICE = await cardsOf("recovery");
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** The answer on this question, after both desks were asked about it. */
const at = (question, more) => ({
  kept: visitWith([question], { asked: [question], ...more }),
  place: { scene: "answer", question },
});
/** Waits for the answer and for all below it that needs no question to anybody. */
async function withCalls(page) {
  await answered(page);
  await page.locator("#weeks .calls").waitFor();
}
/** Waits for the cards that the desks have sent, too. */
export async function withCards(page) {
  await withCalls(page);
  await page.locator("#help article").first().waitFor();
}
/** The ids of the cards in a part of the page, in order. */
const idsIn = (page, part) =>
  page.locator(`${part} article[id]:not(.signs)`).evaluateAll((all) => all.map((one) => one.id.replace("card-", "")));
const isOpen = (page, id) => page.locator(`#card-${id} details`).evaluate((one) => one.open);

export function cards(world) {
  test("on a phone a card shows its head, and a tap anywhere on it unfolds the rest in place", async (t) => {
    const page = await openPage(t, world.sites, { ...PHONE, ...at("hip-socks") });
    await withCards(page);
    const research = await idsIn(page, "#help"),
      advice = await idsIn(page, "#weeks");
    assert.ok(research.length >= 2 && advice.length >= 2);
    for (const id of research) {
      const { title, strength, people, ask } = RESEARCH.get(id);
      assert.equal(
        await textOf(page, `#card-${id}`),
        `${title} ${capital(strength)}${people ? `, ${people.toLocaleString("en-GB")} people` : ""} Ask: ${ask} Read more : ${title}`,
      ); // the last words are for a screen reader
    }
    for (const id of advice)
      assert.equal(await textOf(page, `#card-${id}`), `${capital(ADVICE.get(id).when)} ${ADVICE.get(id).title}`);

    for (const [id, { says, limits }] of [
      [research[1], RESEARCH.get(research[1])],
      [advice[0], ADVICE.get(advice[0])],
    ]) {
      const title = `#card-${id} h3`;
      await page.locator(title).evaluate((one) => one.scrollIntoView({ block: "center", behavior: "instant" })); // clear of the guide's bar
      const [before] = await boxes(page, title);
      await page.waitForTimeout(600); // sooner, a second click in the same place would count as one with the first (once.js)
      await page.mouse.click(before.right - 4, before.top + 4);
      assert.equal(await isOpen(page, id), true, id);
      const text = await textOf(page, `#card-${id}`),
        [after] = await boxes(page, title);
      assert.ok(text.includes(says) && text.includes(limits), text);
      assert.equal(after.top, before.top, "what was there stays where it is");
    }

    // With the width for two columns nothing is folded, whatever was open before.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator("#help .card").first().waitFor();
    for (const id of research) assert.ok((await textOf(page, `#card-${id}`)).includes(RESEARCH.get(id).says), id);
    assert.equal(await page.locator("#help details, #weeks .weeks details, #limits .groups:not(:visible)").count(), 0);
    await page.setViewportSize(PHONE);
    await page.locator("#help .folds").first().waitFor();
    assert.deepEqual(
      [await isOpen(page, research[0]), await isOpen(page, research[1])],
      [false, true],
      "what somebody had open is open again",
    );
  });

  test("on a phone what somebody has unfolded stays so when more cards come", async (t) => {
    const page = await openPage(t, world.sites, {
      ...PHONE,
      ...at("knee-kneel", { off: true, told: [["upstairs", "my bed is upstairs"]] }),
    });
    await withCards(page);
    const research = await idsIn(page, "#help"),
      advice = await idsIn(page, "#weeks");
    await page.locator(`#card-${research[1]} summary`).click();
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await openSlips(page);
    await page.getByRole("button", { name: "Ask", exact: true }).click();
    await scene(page, "found");
    await page.goBack();
    await scene(page, "answer");
    assert.ok((await idsIn(page, "#weeks")).length > advice.length, "the advice on stairs is here now");
    for (const id of research) assert.equal(await isOpen(page, id), id === research[1], id);
  });

  test("the calls to make after the operation wait behind one line, until somebody writes of a sign that can't wait", async (t) => {
    for (const size of [PHONE, { width: 1440, height: 900 }]) {
      const page = await openPage(t, world.sites, { ...size, ...at("knee-kneel", { asked: [] }) });
      await withCalls(page);
      assert.equal(
        await textOf(page, "#weeks"),
        "After the operation: when to call 999 or 111",
        "nobody has to ask for them, and nothing else is there",
      );
      await page.locator("#weeks .calls summary").click();
      assert.match(await textOf(page, "#weeks .calls"), /signs that need a call at once Call 999 /);
      await page.locator("#weeks .calls summary").click();
      assert.equal(await page.locator("#weeks .signs").isVisible(), false);

      await page.locator("#guide-box").fill("My chest hurts and I can't breathe");
      await page.keyboard.press("Enter");
      await page.locator("dialog.urgent[open]").waitFor();
      await page.keyboard.press("Escape");
      assert.equal(await page.locator("#weeks .signs").isVisible(), true);
      await page.reload();
      await withCalls(page);
      assert.equal(
        await page.locator("#weeks .signs").isVisible(),
        true,
        "after a reload the numbers are behind a line again",
      );
    }
  });

  // What the people who are missing could change is not folded away, because it is part of an honest number. So it is nine,
  // and a little more where the fonts are drawn taller, as on GitHub's Windows computers.
  test("on a phone nobody has more than nine screens to go", async (t) => {
    for (const id of ["knee-work", "knee-pain", "knee-kneel"]) {
      // the longest ones, the last with the question about sowing
      const page = await openPage(t, world.sites, { ...PHONE, ...at(id) });
      await withCards(page);
      await wholeAnswer(page);
      await page.locator("#wrong").waitFor();
      if (id === "knee-kneel") await page.locator("#weeks .sowing").waitFor();
      const screens = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
      t.diagnostic(`${id}: ${screens.toFixed(1)} screens`);
      assert.ok(screens <= 9.2, `${id}: ${screens.toFixed(1)} screens`); // GitHub's Windows computers draw the letters a little taller
    }
  });
}
