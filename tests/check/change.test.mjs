// Experiment 2: one number in one desk's table is changed on its way to the page, and the page has to
// notice. Each of the nine regions gets its turn.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { inRoot, readJson } from "../../tools/files.mjs";
import { REGIONS } from "../../tools/regions.mjs";
import { holdBack, openPage, press, sites, skip, textOf, untilText } from "./helpers/page.mjs";

const world = sites();
const hospitals = await readJson(inRoot("data", "desks.json"));
const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const peopleIn = (sentence) => Number(/from ([\d,]+) people/.exec(sentence)[1].replaceAll(",", ""));

const AS_PUBLISHED = /The number is as published\./;
const says = (page, words) => untilText(page, "#change [data-aloud]", words);
async function open(t, options) {
  const page = await openPage(t, world.site, { hash: "#change", ...options });
  await page.waitForSelector("#change [data-change]:not(.soon)");
  return page;
}
/** Whether the second count, which is not shown while nothing is changed, came to the same as the first. */
const sameAgain = (page) =>
  page.evaluate(
    () =>
      document.querySelector("#change [data-now]").textContent ===
      document.querySelector("#change [data-before]").textContent,
  );
const isOut = (page) => page.locator("#change [data-nine] .out b").allInnerTexts();
/** The first hospital of a region, and the fingerprint of the table that its desk has published. */
async function firstIn(id) {
  const { code, name } = hospitals.find(({ region }) => region === id);
  return {
    code,
    name,
    print: sha256(await readFile(path.join(world.site.desks, id, code.toLowerCase(), "tables", "knee-kneel.bin"))),
  };
}
/** The list of a region's hospitals. Without it none of their tables can be read. */
const listOf = (region) => `${world.site.origins.desks[region]}/region.json`;
const isShown = (page) =>
  page.locator("#change [data-grid]").evaluate((grid) => grid.checkVisibility({ visibilityProperty: true }));

test(
  "a changed number is noticed in every one of the nine regions, and the others still count",
  { skip },
  async (t) => {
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
      await press(page, "#change [data-change]");
      await says(page, /The other eight still count\. A missing desk does the same\.$/);
      assert.deepEqual(await isOut(page), [name]);
      assert.match(await textOf(page, "#change [data-status]"), new RegExp(name));
      const now = await textOf(page, "#change [data-now]");
      assert.match(now, /in eight regions$/);
      left.push(facts["example-people"].value - peopleIn(now));
      // The table below, which says what each missing region would cost, says the same as this change.
      assert.equal(
        await textOf(page, `#prints [data-without] tr:has(th:text-is("${name}"))`),
        now.replace(/^(\d+ of 100) from ([\d,]+) people in eight regions$/, `${name} $1 $2`),
      );
      await press(page, "#change [data-change]");
      await says(page, AS_PUBLISHED);
      assert.ok(await sameAgain(page), "put back, and all is as it was");
    }
    assert.ok(
      left.every((people) => people > 0),
      "each region takes its own people with it",
    );
    assert.equal(
      left.reduce((sum, people) => sum + people, 0),
      facts["example-people"].value,
      "and together they are everybody",
    );
  },
);

test("the two fingerprints are the ones of the real file and of the changed one", { skip }, async (t) => {
  const page = await open(t);
  const code = await page.inputValue("#change [data-desk]");
  const { region } = hospitals.find((hospital) => hospital.code === code);
  const file = await readFile(path.join(world.site.desks, region, code.toLowerCase(), "tables", "knee-kneel.bin"));
  assert.equal(await textOf(page, "#prints [data-published]"), sha256(file));
  assert.equal(await textOf(page, "#prints [data-found]"), sha256(file));

  await page.locator("#change [role=gridcell]").nth(30).click();
  await says(page, /still count\./);
  const [, was, is] = /One square said ([\d,]+)\. Now it says ([\d,]+)\./
    .exec(await page.locator("#change [data-number]").textContent())
    .map((number) => Number(number.replaceAll(",", "")));
  assert.equal(is, (was + 1) % 65_536);
  // Which square it was does not matter: one of them, changed like this, has the fingerprint shown.
  const found = await textOf(page, "#prints [data-found]");
  const possible = [];
  for (let at = 0; at < file.length; at += 2)
    if (file.readUInt16LE(at) === was) {
      const changed = Buffer.from(file);
      changed.writeUInt16LE(is, at);
      possible.push(sha256(changed));
    }
  assert.ok(possible.includes(found));
  assert.equal(await textOf(page, "#prints [data-published]"), sha256(file), "the list stays as it is");
});

test("nothing is written anywhere: the desk's file is only read", { skip }, async (t) => {
  const page = await open(t);
  const before = world.site.asked.length;
  await press(page, "#change [data-change]");
  await says(page, /still count\./);
  await press(page, "#change [data-change]");
  await says(page, AS_PUBLISHED);
  assert.deepEqual(
    world.site.asked.slice(before).filter((line) => !line.startsWith("GET ")),
    [],
  );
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
  assert.equal(await textOf(page, "#prints [data-any-missing]"), `${missing} The other eight still count.`);
  assert.ok(
    await page.locator("#prints [data-without]").isHidden(),
    "with a region missing already, there is nothing to imagine",
  );
  assert.equal(await textOf(page, "#change [data-number]"), `Nothing is changed. ${missing}`);
  await press(page, "#change [data-change]");
  await says(page, /The other seven still count\./);
  assert.deepEqual(await isOut(page), ["London", "South West"]);
  await press(page, "#change [data-change]");
  await says(page, `The number is as published. ${missing}`);

  faults.delete(address);
  await press(page, "#change [data-change]");
  await says(page, /The other eight still count\./);
  assert.deepEqual(await isOut(page), ["London"]);
  await press(page, "#change [data-change]");
  await says(page, "London is in, with the other eight regions.");
  assert.equal(await textOf(page, "#change [data-number]"), "Nothing is changed. All nine regions are in.");
  assert.match(await textOf(page, "#change [data-before]"), /in nine regions$/);
});

test(
  "whoever chooses twice on a slow line gets the last hospital, and never one hospital's table under another's name",
  { skip },
  async (t) => {
    const [slow, quick] = await Promise.all(["north-west", "south-west"].map(firstIn));
    const { before, letGo } = holdBack(listOf("north-west"));
    const page = await open(t, { before });
    const first = await textOf(page, "#prints [data-published]");
    const late = page.waitForResponse(listOf("north-west"));
    await page.selectOption("#change [data-desk]", slow.code);
    await untilText(page, "#change [data-number]", `The table of ${slow.name} is on its way.`);
    assert.equal(await isShown(page), false, "the table of the one before is gone");
    for (const print of ["published", "found"])
      assert.equal(await textOf(page, `#prints [data-${print}]`), "", "and so are its fingerprints");

    await page.selectOption("#change [data-desk]", quick.code);
    await says(page, "The South West is in, with the other eight regions.");
    const isQuick = async () => {
      assert.equal(await page.inputValue("#change [data-desk]"), quick.code);
      assert.equal(await textOf(page, "#prints [data-published]"), quick.print);
      assert.notEqual(quick.print, first);
      assert.ok(await isShown(page));
    };
    await isQuick();
    letGo();
    await (await late).finished();
    await page.waitForTimeout(500); // so long an answer that is late has to do harm
    await isQuick();
    await page.click("#change [data-change]");
    await says(page, /still count\./);
    assert.deepEqual(await isOut(page), ["South West"], "the change is made at the hospital that is named");
  },
);

test("a press while a table is on its way counts for that table", { skip }, async (t) => {
  const slow = await firstIn("north-west");
  const { before, letGo } = holdBack(listOf("north-west"));
  const page = await open(t, { before });
  await page.selectOption("#change [data-desk]", slow.code);
  await page.locator("#change [data-change]").click({ force: true });
  assert.deepEqual(await isOut(page), [], "nothing is changed yet");
  letGo();
  await says(page, /still count\./);
  assert.deepEqual(await isOut(page), ["North West"]);
  assert.equal(await textOf(page, "#prints [data-published]"), slow.print);
  assert.notEqual(await textOf(page, "#prints [data-found]"), slow.print);
});

test("a table that can't be had is named, and the one before stays", { skip }, async (t) => {
  const { faults } = world.site;
  const page = await open(t, { expected: /503/ });
  const wanted = await firstIn("north-west");
  const [stays, name, print] = [
    await page.inputValue("#change [data-desk]"),
    await page.locator("#change [data-desk] :checked").textContent(),
    await textOf(page, "#prints [data-published]"),
  ];
  await press(page, "#change [data-change]");
  await says(page, /still count\./);
  faults.set(listOf("north-west"), 503);
  t.after(() => faults.delete(listOf("north-west")));
  await page.selectOption("#change [data-desk]", wanted.code);
  await says(
    page,
    `The table of ${wanted.name} can't be loaded right now, so this is still the one of ${name}. Choose another hospital, or try again in a minute.`,
  );
  assert.equal(
    await textOf(page, "#change [data-status]"),
    await textOf(page, "#change [data-aloud]"),
    "it can be read, too",
  );
  assert.equal(await page.inputValue("#change [data-desk]"), stays);
  assert.equal(await textOf(page, "#prints [data-published]"), print);
  assert.ok(await isShown(page));
  assert.deepEqual(await isOut(page), [], "it is there as it was published");
  await press(page, "#change [data-change]");
  await says(page, /still count\./);
  await press(page, "#change [data-change]");
  await says(page, AS_PUBLISHED);

  faults.delete(listOf("north-west"));
  await page.selectOption("#change [data-desk]", wanted.code);
  await says(page, "The North West is in, with the other eight regions.");
  assert.equal(await textOf(page, "#prints [data-published]"), wanted.print);
});

test("if the first table can't be had, any other can be chosen", { skip }, async (t) => {
  const { faults } = world.site;
  const [first, other] = await Promise.all(["london", "north-west"].map(firstIn));
  faults.set(listOf("london"), 503);
  t.after(() => faults.delete(listOf("london")));
  const page = await openPage(t, world.site, { hash: "#change", expected: /503/ });
  await says(
    page,
    `The table of ${first.name} can't be loaded right now. Choose another hospital, or try again in a minute.`,
  );
  assert.ok(await page.locator("#change [data-change]").isDisabled(), "there is nothing to change yet");
  await page.selectOption("#change [data-desk]", other.code);
  await says(page, "The North West is in, with the other eight regions.");
  await page.click("#change [data-change]");
  await says(page, /still count\./);
  assert.deepEqual(await isOut(page), ["North West"]);
});

test("in a low window the figure after the change is in sight, too", { skip }, async (t) => {
  for (const [width, height] of [
    [1366, 650],
    [1280, 650],
    [1024, 768],
  ]) {
    const page = await open(t, { width, height });
    await page.click("#change [data-change]");
    await says(page, /still count\./);
    const below = await page
      .locator("#change [data-now]")
      .evaluate((figure) => figure.getBoundingClientRect().bottom - innerHeight);
    assert.ok(below <= 0, `${width} x ${height}: ${below} pixels are below the edge`);
  }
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
  assert.equal(
    await textOf(page, "#prints [data-any-missing]"),
    `Whichever region is missing, the answer to our example is ${low === high ? low : `${low} or ${high}`} of 100.`,
  );
});
