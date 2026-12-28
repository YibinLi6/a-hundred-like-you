// When regions can't be reached: none of the nine, or all but one. Every part of the page that counts has to say
// so in plain words, and none may show what a computer makes of nothing.

import assert from "node:assert/strict";
import { test } from "node:test";
import { inRoot, readJson } from "../../tools/files.mjs";
import { REGIONS } from "../../tools/regions.mjs";
import { openPage, press, sites, skip, textOf, untilText } from "./helpers/page.mjs";

const world = sites();
const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));
const NOBODY = "None of the regions can be reached right now. Check your connection and load the page again.";

/** Takes the tables of some regions away until the test is over, or until what it returns is called. */
function without(t, regions) {
  const { faults, origins } = world.site;
  const tables = regions.flatMap((region) =>
    catalogue.questions.map(({ id }) => `${origins.desks[region]}/bundles/${id}.bin`),
  );
  const bringBack = () => tables.forEach((address) => faults.delete(address));
  for (const address of tables) faults.set(address, 503);
  t.after(bringBack);
  return bringBack;
}
const open = (t) => openPage(t, world.site, { expected: /503/ });

/** Nothing that somebody can read or hear on the page may look like this. */
async function isPlain(page) {
  const all = await page.evaluate(() =>
    [
      document.querySelector("main").innerText,
      ...[...document.querySelectorAll("[data-aloud]")].map((node) => node.textContent),
    ]
      .join(" ")
      .replace(/\s+/g, " "),
  );
  assert.deepEqual(
    all.match(
      /.{0,60}(?:\bNaN\b|undefined|\bnull\b|Infinity|\[object|none regions|\bone regions|\b0 (?:compared|checked|equal)).{0,30}/g,
    ) ?? [],
    [],
  );
}

async function count(page) {
  await page.evaluate(() => {
    document.querySelector("#count [data-aloud]").textContent = "";
  });
  await page.click("#count [data-choose]:not(.soon)");
  await untilText(page, "#count [data-aloud]", /./, 60_000);
  await page.waitForSelector('#count [data-choose]:not([aria-disabled="true"])');
  return textOf(page, "#count [data-status]");
}

test("without any region no part of the page counts with nothing", { skip }, async (t) => {
  const bringBack = without(
    t,
    REGIONS.map(({ id }) => id),
  );
  const page = await open(t);
  for (const place of [
    "[data-five]",
    "#change [data-status]",
    "#change [data-aloud]",
    "[data-any-missing]",
    "#hospital [data-status]",
    "#hospital [data-aloud]",
    "#tap [data-status]",
    "#tap [data-aloud]",
  ]) {
    await untilText(page, place, NOBODY);
    assert.equal(await page.locator(place).textContent(), NOBODY, place);
  }
  await untilText(
    page,
    "#together [data-status]",
    /bundles\/knee-kneel\.bin is not there\. .* Another region may work\.$/,
  );
  for (const button of ["#together [data-next]", "#change [data-change]", "#hospital [data-lie]", "#tap [data-ask]"])
    assert.ok(await page.locator(button).isDisabled(), `${button} promises something`);
  // What would stand there with nothing in it is gone.
  for (const empty of [
    "[data-without]",
    "#change .bench",
    "#prints [data-published]",
    "#prints [data-found]",
    "#hospital .court",
    "#tap .press",
    "#tap .you",
    "#tap .floor",
  ])
    assert.ok(await page.locator(empty).isHidden(), empty);
  assert.equal(await textOf(page, "[data-sure]"), "");
  await isPlain(page);

  // The AI that keeps to the rules leaves the number to the page, and the page has none.
  await page.getByRole("button", { name: "Done right" }).click();
  await untilText(page, "#lie [data-aloud]", "A visitor sees:");
  assert.equal(
    await textOf(page, "#lie [data-verdict]"),
    `The figure that belongs there is missing. ${NOBODY} The card exists, so its title stands here.`,
  );
  assert.ok(await page.locator("#lie [data-counted]").isHidden());

  // The files can be counted all the same, but there is nothing to compare them with.
  assert.match(
    await count(page),
    new RegExp(
      `^Counted in your browser in \\d+\\.\\d seconds\\. Nothing could be compared with the desks' tables\\. ${NOBODY}$`,
    ),
  );
  assert.equal(await textOf(page, "#count [data-choose]"), "Count the files");
  await isPlain(page);

  bringBack();
  const all = facts["cells-compared"].text;
  assert.match(
    await count(page),
    new RegExp(`^${all} compared, ${all} equal\\.`),
    "the next press asks the regions again",
  );
  assert.equal(await textOf(page, "#count [data-choose]"), "Choose a file");
});

test("with a single region left, it is the only one that is spoken of", { skip }, async (t) => {
  without(
    t,
    REGIONS.slice(1).map(({ id }) => id),
  );
  const [{ name }] = REGIONS;
  const page = await open(t);
  await untilText(page, "[data-any-missing]", /The other one still counts\.$/);
  await untilText(page, "#change [data-before]", /from [\d,]+ people in one region$/);
  assert.equal(
    await page.locator("#change [data-desk] :checked").evaluate((option) => option.parentElement.label),
    name,
    "the experiment begins with a region that is there",
  );
  await page.click("#change [data-change]:not(.soon)");
  await untilText(page, "#change [data-aloud]", /Now there is none left to count\. A missing desk does the same\.$/);
  assert.equal(await textOf(page, "#change [data-now]"), "No answer without any region");
  await press(page, "#change [data-change]");
  await untilText(page, "#change [data-aloud]", /The number is as published\./);
  assert.match(await count(page), /^([\d,]+) compared, \1 equal\./);
  await isPlain(page);
});
