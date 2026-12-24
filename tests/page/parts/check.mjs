// From the answer to "Check our work" by the link beside the number: the figure on stage is counted again there,
// from NHS England's files alone. Nothing but this tab's memory takes it along.

import assert from "node:assert/strict";
import test from "node:test";
import { openPage, ready, textOf, titleOf } from "../helpers/window.mjs";
import { facts, questions, visitWith } from "../helpers/visits.mjs";
import { answered } from "./walk.mjs";

const EXAMPLE = { kept: visitWith(["knee-kneel", "knee-night"], { taps: { sex: "woman", disability: "yes" } }), place: { scene: "answer", question: "knee-kneel" } };
const NAME = questions.get("knee-kneel").name;
const said = (page) => textOf(page, "#count [data-status]");

/** Goes on to the check page by the link beside the number, and returns what it says before anything is counted. */
async function goOn(page) {
  await page.locator("#answer").getByRole("link", { name: "Check it yourself" }).click();
  return arrived(page);
}
/** The same for somebody who has no number before them. */
async function goThere(page) {
  await page.goto(new URL("/check/#count", page.url()).href);
  return arrived(page);
}
async function arrived(page) {
  await page.waitForSelector("#count [data-choose]:not(.soon)");
  return said(page);
}
async function count(page) {
  await page.click("#count [data-choose]");
  await page.waitForFunction(() => document.querySelector("#count [data-aloud]").textContent, null, { timeout: 60_000 });
  return said(page);
}
/** "12 of 100", the figure on stage. */
const onStage = async (page) => /^\d+ of 100/.exec(await titleOf(page))[0];

export function checkPart(world) {
  test("the figure on stage, like the visitor or for everyone, comes out of the files again", async (t) => {
    const page = await openPage(t, world.sites, EXAMPLE);
    await answered(page);
    const [hers, everyones] = [facts.example.text, facts["knee-kneel-everyone"].text];
    assert.equal(await onStage(page), hers);
    assert.ok((await goOn(page)).startsWith(`You saw ${hers} for "${NAME}". Is that right?`));
    assert.doesNotMatch(page.url(), /kneel|woman|yes/, "the address says nothing about her");
    const words = await count(page);
    assert.ok(words.startsWith(`${hers}, the same again. These files have ${facts["example-people"].text} women with a disability who could not kneel`), words);

    await page.goBack();
    await ready(page);
    await answered(page);
    await page.getByRole("button", { name: /^Everyone/ }).click();
    assert.equal(await onStage(page), everyones);
    assert.ok((await goOn(page)).startsWith(`You saw ${everyones} for "${NAME}".`));
    assert.ok((await count(page)).startsWith(`${everyones}, the same again. These files have ${facts["knee-kneel-people"].text} people who had a new knee`));
  });

  test("a figure without a region is counted again without it, and no figure is none there either", async (t) => {
    const { desks } = world.sites.origins;
    const page = await openPage(t, world.sites, { ...EXAMPLE, expected: /ERR_FAILED/, before: (page) => page.route(`${desks.london}/bundles/knee-kneel.bin`, (route) => route.abort()) });
    await answered(page);
    const figure = await onStage(page);
    await goOn(page);
    const words = await count(page);
    assert.ok(words.startsWith(`${figure}, the same again.`), words);
    assert.match(words, /The figure you saw was counted without London, and so is this one\./);

    await page.route("**/bundles/knee-kneel.bin", (route) => route.abort());
    await page.goBack();
    await page.getByRole("button", { name: "Ask them again" }).waitFor();
    assert.match(await goThere(page), /^One press counts NHS England's files for /);
  });

  test("whoever starts again leaves nothing of their visit on the check page", async (t) => {
    const page = await openPage(t, world.sites, EXAMPLE);
    await answered(page);
    assert.match(await goOn(page), /^You saw /);
    await page.goto(`${world.sites.origins.main}/`);
    await ready(page);
    await page.getByRole("button", { name: "Start again" }).click();
    await Promise.all([page.waitForEvent("load"), page.getByRole("button", { name: "Clear it" }).click()]);
    await ready(page);
    assert.match(await goThere(page), /^One press counts NHS England's files for /);
    assert.ok(await page.locator("#count [data-known]").isHidden());
  });
}
