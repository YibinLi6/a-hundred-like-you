// Experiment 2: one number in one desk's table is changed on its way to the page, and the page has to
// notice. Each of the nine regions gets its turn.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { inRoot, readJson } from "../../tools/files.mjs";
import { REGIONS } from "../../tools/regions.mjs";
import { openPage, sites, skip, textOf, untilText } from "./helpers/page.mjs";

const world = sites();
const hospitals = await readJson(inRoot("data", "desks.json"));
const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const peopleIn = (sentence) => Number(/from ([\d,]+) people/.exec(sentence)[1].replaceAll(",", ""));

const AS_PUBLISHED = /The number is as published\./;
const says = (page, words) => untilText(page, "#change [data-aloud]", words);
async function open(t, options) {
  const page = await openPage(t, world.site, { hash: "#change", ...options });
  await page.waitForSelector("#change [data-change]:not([disabled])");
  return page;
}
/** Whether the second count, which is not shown while nothing is changed, came to the same as the first. */
const sameAgain = (page) => page.evaluate(() => document.querySelector("#change [data-now]").textContent === document.querySelector("#change [data-before]").textContent);
const isOut = (page) => page.locator("#change [data-nine] .out b").allInnerTexts();

test("a changed number is noticed in every one of the nine regions, and the others still count", { skip }, async (t) => {
  const page = await open(t);
  const before = await textOf(page, "#change [data-before]");
  assert.ok(before.startsWith(facts.example.text), before);
  assert.equal(peopleIn(before), facts["example-people"].value);
  const left = [];
  for (const { id, name } of REGIONS) {
    const desk = hospitals.find(({ region }) => region === id);
    await page.selectOption("#change [data-desk]", desk.code);
    await says(page, new RegExp(`${name} is in, with the other eight regions\\.$`));
    assert.deepEqual(await isOut(page), []);
    assert.ok(await sameAgain(page), "nothing is changed yet");
    await page.click("#change [data-change]");
    await says(page, /The other eight still count\. A missing desk does the same\.$/);
    assert.deepEqual(await isOut(page), [name]);
    assert.match(await textOf(page, "#change [data-status]"), new RegExp(name));
    const now = await textOf(page, "#change [data-now]");
    assert.match(now, /in eight regions$/);
    left.push(facts["example-people"].value - peopleIn(now));
    // The table below, which says what each missing region would cost, says the same as this change.
    assert.equal(await textOf(page, `#prints [data-without] tr:has(th:text-is("${name}"))`), now.replace(/^(\d+ of 100) from ([\d,]+) people in eight regions$/, `${name} $1 $2`));
    await page.click("#change [data-change]");
    await says(page, AS_PUBLISHED);
    assert.ok(await sameAgain(page), "put back, and all is as it was");
  }
  assert.ok(left.every((people) => people > 0), "each region takes its own people with it");
  assert.equal(left.reduce((sum, people) => sum + people, 0), facts["example-people"].value, "and together they are everybody");
});

test("the two fingerprints are the ones of the real file and of the changed one", { skip }, async (t) => {
  const page = await open(t);
  const code = await page.inputValue("#change [data-desk]");
  const { region } = hospitals.find((hospital) => hospital.code === code);
  const file = await readFile(path.join(world.site.desks, region, code.toLowerCase(), "tables", "knee-kneel.bin"));
  assert.equal(await textOf(page, "#prints [data-published]"), sha256(file));
  assert.equal(await textOf(page, "#prints [data-found]"), sha256(file));

  await page.locator("#change [role=gridcell]").nth(30).click();
  await says(page, /still count\./);
  const [, was, is] = /One square said ([\d,]+)\. Now it says ([\d,]+)\./.exec(await page.locator("#change [data-number]").textContent()).map((number) => Number(number.replaceAll(",", "")));
  assert.equal(is, (was + 1) % 65_536);
  // Which square it was does not matter: one of them, changed like this, has the fingerprint shown.
  const found = await textOf(page, "#prints [data-found]");
  const possible = [];
  for (let at = 0; at < file.length; at += 2) if (file.readUInt16LE(at) === was) { const changed = Buffer.from(file); changed.writeUInt16LE(is, at); possible.push(sha256(changed)); }
  assert.ok(possible.includes(found));
  assert.equal(await textOf(page, "#prints [data-published]"), sha256(file), "the list stays as it is");
});

test("nothing is written anywhere: the desk's file is only read", { skip }, async (t) => {
  const page = await open(t);
  const before = world.site.asked.length;
  await page.click("#change [data-change]");
  await says(page, /still count\./);
  await page.click("#change [data-change]");
  await says(page, AS_PUBLISHED);
  assert.deepEqual(world.site.asked.slice(before).filter((line) => !line.startsWith("GET ")), []);
});

test("by keyboard: walk to a square and change it with Enter, then put it back", { skip }, async (t) => {
  const page = await open(t);
  await page.focus("#change [data-desk]");
  await page.keyboard.press("Tab");
  const name = () => page.evaluate(() => document.activeElement.getAttribute("aria-label"));
  assert.match(await name(), /^This square says [\d,]+\. Press it to add one person\.$/);
  const first = await name();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  assert.notEqual(await name(), first);
  await page.keyboard.press("Enter");
  await says(page, /The other eight still count\./);
  assert.match(await name(), /^One square said [\d,]+\. Now it says [\d,]+\.$/);
  assert.equal(await page.locator("#change .marked").count(), 1);
  await page.keyboard.press(" ");
  await says(page, AS_PUBLISHED);
  assert.equal(await page.locator("#change .marked").count(), 0);
});

test("a region that can't be reached is left out, and is back when it answers again", { skip }, async (t) => {
  const { faults, origins } = world.site;
  const address = `${origins.desks["south-west"]}/bundles/knee-kneel.bin`;
  faults.set(address, 503);
  t.after(() => faults.delete(address));
  const page = await open(t, { expected: /503/ });
  const missing = "The South West is left out: it could not be reached.";
  assert.deepEqual(await isOut(page), ["South West"]);
  assert.equal(await textOf(page, "#prints [data-any-missing]"), `${missing} The others still count.`);
  assert.ok(await page.locator("#prints [data-without]").isHidden(), "with a region missing already, there is nothing to imagine");
  assert.equal(await textOf(page, "#change [data-number]"), `Nothing is changed. ${missing}`);
  await page.click("#change [data-change]");
  await says(page, /The other seven still count\./);
  assert.deepEqual(await isOut(page), ["London", "South West"]);
  await page.click("#change [data-change]");
  await says(page, `The number is as published. ${missing}`);

  faults.delete(address);
  await page.click("#change [data-change]");
  await says(page, /The other eight still count\./);
  assert.deepEqual(await isOut(page), ["London"]);
  await page.click("#change [data-change]");
  await says(page, "London is in, with the other eight regions.");
  assert.equal(await textOf(page, "#change [data-number]"), "Nothing is changed. All nine regions are in.");
  assert.match(await textOf(page, "#change [data-before]"), /in nine regions$/);
});

test("on a phone the button does it, and the text points to it first", { skip }, async (t) => {
  const page = await open(t, { width: 390, height: 844, hasTouch: true, isMobile: true });
  assert.match(await textOf(page, "#change [data-status]"), /Press the button, .* Or press a square yourself\.$/);
  await page.locator("#change [data-change]").tap();
  await says(page, /still count\./);
  assert.equal(await textOf(page, "#change [data-change]"), "Put it back");
});

test("the page says in plain words what a wrong or missing desk costs", { skip }, async (t) => {
  const page = await open(t);
  assert.match(await textOf(page, "#change [data-status]"), /^What if a desk is wrong, or missing\?/);
  assert.equal(await page.getByRole("heading", { name: "A missing desk costs its region, not the answer" }).count(), 1);
  const figures = await page.locator("#prints [data-without] b").allInnerTexts();
  assert.equal(figures.length, REGIONS.length);
  const [low, high] = [Math.min, Math.max].map((pick) => pick(...figures.map((figure) => parseInt(figure, 10))));
  assert.ok(high - low <= 1, "the answer hardly moves, as the heading says");
  assert.equal(await textOf(page, "#prints [data-any-missing]"), `Whichever region is missing, the answer to our example is ${low === high ? low : `${low} or ${high}`} of 100.`);
});
