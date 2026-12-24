// "What was it at my age?", a small part of "How sure is this?".

import assert from "node:assert/strict";
import test from "node:test";
import { inRoot, readJson } from "../../../tools/files.mjs";
import { openPage, textOf } from "../helpers/window.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { remember } from "./languages.mjs";
import { print } from "./paper.mjs";
import { answered } from "./walk.mjs";

const at = (kept, question = "knee-kneel") => ({ kept, place: { scene: "answer", question } });
const EXAMPLE = at(visitWith(["knee-kneel"], { taps: { sex: "woman", disability: "yes" } }));
const NAMES = ["Under 60", "60 to 69", "70 to 79", "80 or over"];

/** What the part should say about a group, from the count that shares no code with ours. */
const { "every group at each age": counted } = await readJson(inRoot("research", "recount", "results", "age.json"));
const linesFor = (question, group) => counted[question][group].map((age, i) => (age ? `${NAMES[i]} ${Math.round((100 * age[1]) / age[0])} of 100 ${age[0].toLocaleString("en-GB")} people` : `${NAMES[i]} Fewer than 100 people`));

const lines = (page) => page.locator("#ages .ages > div").allInnerTexts().then((all) => all.map((text) => text.replace(/\s+/g, " ").trim()));
/** Scrolls there, and unfolds it where it waits behind a line. */
async function comeNear(page) {
  await page.locator("#ages").scrollIntoViewIfNeeded();
  const line = page.locator("#ages summary");
  if (await line.count()) await line.click();
}
const told = (page, sign = "NHS England") => page.locator("#ages p", { hasText: sign }).waitFor();

export function agesPart(world) {
  test("the group on stage stands there at four ages, only for whoever comes near, and changes with the stage", async (t) => {
    let asked = 0;
    const page = await openPage(t, world.sites, { ...EXAMPLE, before: async (page) => page.on("request", (request) => { asked += request.url().endsWith("/ages.json"); }) });
    await answered(page);
    assert.equal(asked, 0, "nobody has come near yet");
    await comeNear(page);
    await told(page);
    assert.deepEqual(await lines(page), linesFor("knee-kneel", "0 yes woman"));
    assert.equal(await textOf(page, "#ages h3"), "What was it at my age?");
    assert.equal(await textOf(page, "#ages p"), "These four are counted from NHS England's files, not by the desks. For 12 of 100 people with a new knee, the files don't tell the age.");
    await page.locator("#limits .groups button").last().click(); // everyone
    const everyone = linesFor("knee-kneel", "any any any");
    await page.waitForFunction((first) => document.querySelector("#ages .ages > div").innerText.replace(/\s+/g, " ").trim() === first, everyone[0]);
    assert.deepEqual(await lines(page), everyone);
    assert.equal(asked, 1, "one file for all of it");
  });

  test("on a phone it is one line, and its file comes only when somebody unfolds it", async (t) => {
    let asked = 0;
    const page = await openPage(t, world.sites, { ...EXAMPLE, width: 390, height: 844, before: async (page) => page.on("request", (request) => { asked += request.url().endsWith("/ages.json"); }) });
    await answered(page);
    await page.locator("#ages").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    assert.equal(await textOf(page, "#ages"), "What was it at my age?");
    assert.equal(asked, 0, "nobody has unfolded it yet");
    await comeNear(page);
    await told(page);
    assert.deepEqual(await lines(page), linesFor("knee-kneel", "0 yes woman"));
    // In a wider window it stands there as it is, with the same figures.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator("#ages h3").waitFor();
    assert.deepEqual(await lines(page), linesFor("knee-kneel", "0 yes woman"));
    assert.equal(asked, 1);
  });

  test("on paper the four ages have their title and their figures, or they are not there", async (t) => {
    for (const width of [390, 1440]) {
      const page = await openPage(t, world.sites, { ...EXAMPLE, width, height: 844 });
      await answered(page);
      await print(page);
      assert.equal(await page.locator("#ages").isVisible(), false, `${width}: nobody has come near, so there are no figures yet`);
      await page.evaluate(() => dispatchEvent(new Event("afterprint")));
      await page.emulateMedia({ media: null });
      await comeNear(page);
      await told(page);
      await print(page);
      const said = (await textOf(page, "#ages")).replace(/\s+/g, " ");
      assert.ok(said.startsWith(`What was it at my age? ${linesFor("knee-kneel", "0 yes woman").join(" ")} These four`), `${width}: ${said}`);
    }
  });

  test("an age with fewer than 100 people says so, and gives no figure", async (t) => {
    const page = await openPage(t, world.sites, at(visitWith(["knee-kneel"], { start: 3, taps: { sex: "woman", disability: "no" } })));
    await answered(page);
    await comeNear(page);
    await told(page);
    const few = linesFor("knee-kneel", "3 no woman");
    assert.equal(few.filter((line) => line.endsWith("Fewer than 100 people")).length, 2);
    assert.deepEqual(await lines(page), few);
  });

  for (const [code, width] of [["en", 360], ["en", 1024], ["en", 1440], ["es", 360], ["es", 1440], ["zh", 360], ["zh", 1440]]) {
    test(`${code}, ${width} pixels wide: the four look alike, and neither an age nor its figure breaks in two`, async (t) => {
      const page = await openPage(t, world.sites, { ...EXAMPLE, width, height: 800, before: (page) => remember(page, code) });
      await answered(page);
      await comeNear(page);
      await told(page);
      // As many lines as its text has: the large number stands on the line of the small words beside it.
      const broken = await page.locator("#ages :is(dt, dd)").evaluateAll((all) => all.filter((node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        const boxes = [...range.getClientRects()].filter(({ width }) => width > 0);
        return Math.max(...boxes.map(({ top }) => top)) >= Math.min(...boxes.map(({ bottom }) => bottom));
      }).map((node) => node.innerText));
      assert.deepEqual(broken, []);
      assert.equal(new Set(await page.locator("#ages .ages > div").evaluateAll((all) => all.map((node) => Math.round(node.getBoundingClientRect().height)))).size, 1);
    });
  }

  // Somebody at one of the controls below would find it under the guide's bar.
  for (const [code, width] of [["en", 390], ["en", 1440], ["es", 1440], ["zh", 1440]]) {
    test(`${code}, ${width} pixels wide: when the figures come late, nothing below them moves`, async (t) => {
      let letCome;
      const late = new Promise((resolve) => { letCome = resolve; });
      const page = await openPage(t, world.sites, { ...EXAMPLE, width, height: 844, before: async (page) => {
        await remember(page, code);
        await page.route("**/ages.json", async (route) => { await late; await route.continue(); });
      } });
      await answered(page);
      await comeNear(page);
      assert.equal(await page.locator("#ages p").isVisible(), false, "nothing is said about figures that aren't there");
      const high = () => page.locator("#ages").evaluate((part) => Math.round(part.getBoundingClientRect().height));
      const before = await high();
      letCome();
      await told(page);
      assert.equal(await high(), before);
    });
  }

  test("when the file doesn't come, the part says so, and one tap asks again", async (t) => {
    const page = await openPage(t, world.sites, { ...EXAMPLE, expected: /Failed to load resource/, before: (page) => page.route("**/ages.json", (route) => route.abort()) });
    await answered(page);
    await comeNear(page);
    await told(page, "These figures can't be loaded right now. Check your connection.");
    assert.equal(await page.locator("#ages .ages").isVisible(), false);
    await page.unroute("**/ages.json");
    await page.locator("#ages").getByRole("button", { name: "Try again" }).click();
    await told(page);
    assert.deepEqual(await lines(page), linesFor("knee-kneel", "0 yes woman"));
  });
}
