// Whoever comes back to the first screen and writes something new can mean somebody else by now, or another joint.

import assert from "node:assert/strict";
import test from "node:test";
import { visitWith } from "../helpers/visits.mjs";
import { openPage, scene, textOf, titleOf, wayOn, write } from "../helpers/window.mjs";

const HUSBAND = "Now for my husband: his hip hurts at night and he can't tie his shoes.";
const CLEARS = "Starting again clears your answers and your sheet.";
/** She can't kneel, she said that she has a disability, and she is back on the first screen. */
const came = (goals = ["knee-kneel"], more = {}) => ({
  kept: { ...visitWith(goals, { off: true, taps: { disability: "yes" } }), ...more },
  place: { scene: "arrive" },
});

async function send(page, words) {
  await page.locator("#say").fill(words);
  await page.keyboard.press("Enter");
}
/** What the page has kept of the visit. */
const visitIn = (page) => page.evaluate(() => JSON.parse(sessionStorage.getItem("hundred-visit")).visit);

export function another(world) {
  test("her husband's hip gets no answer about her knee: the page asks, and starts again with what she wrote", async (t) => {
    const page = await openPage(t, world.sites, came());
    await send(page, HUSBAND);
    await page.locator("#again-says").waitFor();
    assert.equal(await textOf(page, "#again-says"), `Is this still about you and a new knee? ${CLEARS}`);
    assert.equal(await page.evaluate(() => document.activeElement.id), "again-says");
    assert.deepEqual((await visitIn(page)).words, [], "it was sent before she had answered");
    await page.getByRole("button", { name: "No, start again" }).click();
    await scene(page, "heard");
    const { words, joint, taps, goals } = await visitIn(page);
    assert.deepEqual([words, joint, taps], [[HUSBAND], "hip", []]);
    assert.ok(goals.length > 0);
    for (const { question } of goals) assert.match(question ?? "hip-", /^hip-/);
    assert.match(await textOf(page, "#heard"), /his hip hurts at night/);
    assert.doesNotMatch(await textOf(page, "#heard"), /knee/i);
    // He is another person, so the page asks him what it has asked her.
    await wayOn(page).click();
    await scene(page, "about");
    assert.equal(await textOf(page, "#about .theirs"), "Answer for your husband. It's for me");
    await page.reload();
    await scene(page, "about");
    assert.equal(await page.locator("#say").inputValue(), "", "it was sent, and still stands in the box");
  });

  test("whoever has turned the AI off starts again without one, and no AI gets the new words", async (t) => {
    const { model } = world.sites,
      hers = "Now for my wife: her hip hurts at night and she can't tie her shoes.";
    for (const off of [true, false]) {
      const page = await openPage(t, world.sites, {
        kept: visitWith(["knee-kneel"], { off }),
        place: { scene: "arrive" },
      });
      const before = model.askedAbout(hers).length;
      await send(page, hers);
      await page.getByRole("button", { name: "No, start again" }).click();
      await scene(page, "heard");
      await page.reload(); // what they chose holds for the new visit, too
      await scene(page, "heard");
      const button = off ? "Set up the AI guide" : "AI guide: on";
      await page.locator("#ai", { hasText: button }).waitFor();
      assert.equal(model.askedAbout(hers).length > before, !off, button);
      await page.close();
    }
  });

  test("after a yes the new words belong to the same visit", async (t) => {
    const page = await openPage(t, world.sites, came());
    await send(page, "I also want to climb the stairs");
    await page.getByRole("button", { name: "Yes, go on" }).click();
    await scene(page, "heard");
    const { goals, taps } = await visitIn(page);
    assert.deepEqual(goals.map(({ question }) => question).sort(), ["knee-kneel", "knee-stairs"]);
    assert.ok(taps.some(([name, value]) => name === "disability" && value === "yes"));
    await page.goBack();
    await scene(page, "arrive");
    assert.match(
      await textOf(page, "#again"),
      /^You were here before, in this tab\. Go on where you were Start again$/,
    );
    assert.equal(await page.locator("#say").inputValue(), "");
  });

  test("in the guide's box, too, somebody else's knee takes a visit of its own, and one tap leads there", async (t) => {
    const HIS = "Now for my husband: his knee hurts at night",
      kneel = { quote: "kneel in my garden", question: "knee-kneel" };
    const page = await openPage(t, world.sites, {
      ...came([kneel]),
      place: { scene: "answer", question: "knee-kneel" },
    });
    await write(page, HIS);
    await page.keyboard.press("Enter");
    await page.locator("#guide .caption", { hasText: "I can only look at one person at a time." }).waitFor();
    assert.equal((await visitIn(page)).goals.length, 1);
    await page.locator("#guide").getByRole("button", { name: "Start again" }).click();
    await page.locator("#again-says", { hasText: "Is this still about you and a new knee?" }).waitFor();
    assert.equal(await page.locator("#say").inputValue(), HIS);
    // Whoever says that it is about the same one after all is believed.
    await page.getByRole("button", { name: "Yes, go on" }).click();
    await scene(page, "heard");
    assert.deepEqual(
      (await visitIn(page)).goals.map(({ question }) => question),
      ["knee-kneel", "knee-night"],
    );
  });

  test("whoever needs help now waits for no question", async (t) => {
    const page = await openPage(t, world.sites, came());
    await send(page, "I have chest pain and I can't breathe");
    await page.locator("dialog[open]", { hasText: "999" }).waitFor();
    assert.equal(await page.locator("#again-says").count(), 0);
  });

  test("the question says who and which joint it was, and Enter pressed twice clears nothing", async (t) => {
    const cases = [
      [came(["hip-socks"], { forThem: "mum" }), "Is this still about your mum and a new hip?"],
      [came(["hip-socks"]), "Is this still about you and a new hip?"],
      [came(["knee-kneel"], { forThem: "them" }), "Is this still about the same person and a new knee?"],
    ];
    for (const [options, question] of cases) {
      const page = await openPage(t, world.sites, options);
      await send(page, "I want to climb the stairs");
      await page.locator("#again-says").waitFor();
      assert.equal((await textOf(page, "#again-says")).replaceAll("’", "'"), `${question} ${CLEARS}`);
      for (let i = 0; i < 2; i++) await page.keyboard.press("Enter");
      await page.waitForTimeout(300);
      assert.equal(await titleOf(page), "Before you say yes, meet a hundred people like you.");
      assert.equal((await visitIn(page)).goals.length, 1);
      await page.close();
    }
  });
}
