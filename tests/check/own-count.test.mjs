// Experiment 3: the reader's own copies of the four files are counted in the browser and compared
// with what the hidden tables add up to. Also with files that are wrong, cut short or changed.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { before, test } from "node:test";
import { inRoot, readJson } from "../../tools/files.mjs";
import { openPage, sites, skip, textOf, untilText } from "./helpers/page.mjs";

const world = sites();
const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));
const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
const ALL = facts["cells-compared"].text; // "54,900"
const pathOf = (name) => inRoot("data", "raw", `${name}.csv`);
const FOUR = ["knee2223", "knee2324", "hip2223", "hip2324"].map(pathOf);
const file = (name, content) => ({ name, mimeType: "text/csv", buffer: Buffer.from(content) });
let knee; // the text of the second knee file
let first; // the first one, to be chosen together with a changed second

before(async () => {
  if (skip) return;
  knee = await readFile(pathOf("knee2324"), "utf8");
  first = file("knee2223.csv", await readFile(pathOf("knee2223")));
});
const said = (page) => textOf(page, "#count [data-status]");
async function open(t, options) {
  const page = await openPage(t, world.site, { hash: "#count", ...options });
  await page.waitForSelector("#count [data-choose]:not([disabled])");
  return page;
}

/** Chooses files and waits until the page says how it went. */
async function choose(page, files) {
  await page.evaluate(() => { document.querySelector("#count [data-aloud]").textContent = ""; });
  await page.setInputFiles("#count [data-files]", files);
  await untilText(page, "#count [data-aloud]", /./, 60_000);
  return said(page);
}
const states = (page) => page.locator("#count [data-sources] li").allInnerTexts().then((all) => all.map((text) => text.replace(/\s+/g, " ")));

test("the four files give every number of all the desks", { skip }, async (t) => {
  const page = await open(t);
  await page.waitForLoadState("networkidle");
  const before = world.site.asked.length;
  assert.match(await choose(page, FOUR), new RegExp(`^Counted here in \\d+\\.\\d seconds, .* ${ALL} compared, ${ALL} equal\\.$`));
  const all = await states(page);
  assert.equal(all.length, 4);
  for (const state of all) assert.match(state, /operations as published$/);
  assert.ok(await page.locator("#count [data-differences]").isHidden());
  // Whatever was fetched while counting came in. Nothing of the files went out.
  const asked = world.site.asked.slice(before);
  assert.deepEqual(asked.filter((line) => !/^GET http:\/\/localhost:\d+\/(?:region\.json|bundles\/[a-z-]+\.bin|desks\.json|check\/js\/[a-z-]+\.js)$/.test(line)), []);
});

test("the files can be dropped anywhere on the page", { skip }, async (t) => {
  const page = await open(t);
  const move = (kind) => page.evaluate(([kind, text]) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File([text], "knee.csv"));
    document.querySelector("#lie-title").dispatchEvent(new DragEvent(kind, { dataTransfer, bubbles: true, cancelable: true }));
    return document.querySelector("#count").classList.contains("over");
  }, [kind, knee]);
  assert.equal(await move("dragover"), true, "the place to drop them lights up");
  assert.equal(await move("drop"), false);
  await untilText(page, "#count [data-aloud]", "checked, none larger.");
});

test("nobody is asked to drop a file with a finger", { skip }, async (t) => {
  const start = async (options) => textOf(await open(t, options), "#count [data-status]");
  assert.match(await start({}), /^Get the four files from NHS England and drop them on this page\. It counts them/);
  assert.match(await start({ width: 390, height: 844, isMobile: true, hasTouch: true }), /^Get the four files from NHS England and choose them here\. It counts them/);
});

test("with one year of two the page checks what can be checked, and says what is missing", { skip }, async (t) => {
  const page = await open(t);
  const one = await choose(page, [pathOf("knee2324")]);
  assert.match(one, /Of the knee, only one year of two is here\. So the numbers can't be equal yet, but none may be larger than ours\. Still missing: knee 2022\/23, hip 2022\/23 and hip 2023\/24\. [\d,]+ checked, none larger\.$/);
  const both = await choose(page, [pathOf("knee2223")]);
  assert.match(both, /^Counted here in .* Still missing: hip 2022\/23 and hip 2023\/24\. ([\d,]+) compared, \1 equal\.$/, "the first file is still there");
});

test("one changed answer is found, and named", { skip }, async (t) => {
  const page = await open(t);
  const lines = knee.split("\r\n");
  const after = lines[0].split(",").indexOf(catalogue.questions.find(({ id }) => id === "knee-kneel").after);
  const before = lines[0].split(",").indexOf(catalogue.questions.find(({ id }) => id === "knee-kneel").before);
  const kept = lines[0].split(",").indexOf(catalogue.rows.column);
  const at = lines.findIndex((line, i) => { const values = line.split(","); return i > 3000 && catalogue.rows.keep.includes(values[kept]) && values[after] === "1" && values[before] === "0"; });
  lines[at] = lines[at].split(",").with(after, "4").join(",");
  const words = await choose(page, [first, file("knee.csv", lines.join("\r\n"))]);
  const [, compared, equal] = /([\d,]+) compared, ([\d,]+) equal\.$/.exec(words).map((number) => Number(number.replaceAll(",", "")));
  assert.equal(compared - equal, 2, "one person fewer in one square, and one more in another");
  const differences = (await page.locator("#count [data-differences] li").allInnerTexts()).map((text) => text.replace(/\s+/g, " "));
  assert.equal(differences.length, 2);
  for (const line of differences) assert.match(line, /^[A-Z][A-Za-z ]+: [\d,]+ in your file, [\d,]+ in ours .* who could not kneel down and get up again before the operation, and .* after it\.$/);
  const [one, other] = differences.map((line) => /: ([\d,]+) in your file, ([\d,]+) in ours/.exec(line).slice(1).map((number) => Number(number.replaceAll(",", ""))));
  assert.deepEqual([one[0] - one[1], other[0] - other[1]].sort(), [-1, 1]);
  assert.match((await states(page))[1], /not as published$/);
  assert.match(await choose(page, [pathOf("knee2324")]), /([\d,]+) compared, \1 equal\.$/, "the right file takes its place");
});

test("a file that was cut short is noticed, wherever the cut is", { skip }, async (t) => {
  const page = await open(t);
  const middle = Math.floor(knee.length * 0.6);
  assert.match(await choose(page, [file("cut.csv", knee.slice(0, middle))]), /"cut\.csv" stops in the middle of its last line, so it was cut short\. Get it again\./);
  const end = knee.indexOf("\r\n", middle) + 2;
  const words = await choose(page, [first, file("cut.csv", knee.slice(0, end))]);
  const [, compared, equal] = /([\d,]+) compared, ([\d,]+) equal\.$/.exec(words).map((number) => Number(number.replaceAll(",", "")));
  assert.ok(equal < compared);
  assert.match((await states(page))[1], /shorter than published$/);
  assert.match((await page.locator("#count [data-differences] li").last().innerText()), /^And [\d,]+ more\.$/);
});

test("other files are refused in plain words, and do no harm", { skip }, async (t) => {
  const page = await open(t);
  assert.match(await choose(page, [file("holiday.csv", "Place,Days\r\nRome,4\r\n")]), /^"holiday\.csv" is not one of the four files, or a column was taken out\./);
  assert.match(await choose(page, [file("empty.csv", "")]), /^"empty\.csv" is empty\. Get it again\./);
  assert.match(await choose(page, [{ name: "photo.png", mimeType: "image/png", buffer: Buffer.from(Array.from({ length: 5000 }, (_, i) => (i * 7919) % 256)) }]), /^"photo\.png" is not one of the four files/);
  assert.match(await choose(page, [file("huge.csv", Buffer.alloc(25_000_001, "1"))]), /^"huge\.csv" is much larger than any of the four files/);
  assert.match(await choose(page, [file("<img src=x onerror=alert(1)>.csv", "a,b\n1,2\n")]), /^"<img src=x onerror=alert\(1\)>\.csv" is not one/, "a name is text and nothing else");
  assert.match(await choose(page, [file("old.csv", knee.replaceAll("2023/24", "2015/16"))]), /^"old\.csv" is about other operations than our numbers: knee, 2015\/16\. Use one of the four files\./);
  assert.match(await choose(page, FOUR), new RegExp(`${ALL} compared, ${ALL} equal\\.$`));
});

test("it works by keyboard, and every block of the cloth can be read", { skip }, async (t) => {
  const page = await open(t);
  const opened = page.waitForEvent("filechooser");
  await page.focus("#count [data-choose]");
  await page.keyboard.press("Enter");
  const chooser = await opened;
  assert.ok(chooser.isMultiple());
  await chooser.setFiles(FOUR);
  await untilText(page, "#count [data-aloud]", `${ALL} equal.`, 60_000);
  assert.equal(await textOf(page, "#count [data-choose]"), "Choose files again");
  await page.locator('#count [role=gridcell][tabindex="0"]').focus();
  const name = () => page.evaluate(() => document.activeElement.getAttribute("aria-label"));
  assert.match(await name(), /^North East Kneel down and get up again: [\d,]+ numbers, all equal\.$/);
  await page.keyboard.press("ArrowDown");
  assert.match(await name(), /^North West Kneel down and get up again: /);
  await page.keyboard.press("End");
  assert.match(await name(), /^North West .*, all equal\.$/);
});

test("without our list of the files the count works all the same", { skip }, async (t) => {
  const address = `${world.site.url}/check/numbers.json`;
  world.site.faults.set(address, 404);
  t.after(() => world.site.faults.delete(address));
  const page = await open(t, { expected: /404/ });
  assert.match(await said(page), /can't be loaded right now\. The count works without them\. .* at NHS England\. Then choose them here\.$/);
  assert.match(await textOf(page, "[data-no-recipe]"), /^The formulas can't be loaded right now\./);
  assert.match(await choose(page, FOUR), new RegExp(`${ALL} compared, ${ALL} equal\\.$`));
});

test("a region that can't be reached is named, and the other eight are compared", { skip }, async (t) => {
  const { faults, origins } = world.site;
  const tables = catalogue.questions.map(({ id }) => `${origins.desks.london}/bundles/${id}.bin`);
  for (const address of tables) faults.set(address, 503);
  t.after(() => tables.forEach((address) => faults.delete(address)));
  const page = await open(t, { expected: /503/ });
  const words = await choose(page, FOUR);
  const eight = (facts["cells-compared"].value * 8 / 9).toLocaleString("en-GB");
  assert.ok(words.endsWith(`${eight} compared, ${eight} equal.`), words);
  assert.match(words, /London/);
});
