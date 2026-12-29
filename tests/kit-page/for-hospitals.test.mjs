// The pages for the people in a hospital who have to say yes. The page has to say what the document
// says, the document has to say what the kit does, and on paper it is three sheets.

import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { FEW, FEWEST_PEOPLE } from "../../kit/lib/answer.js";
import { FEWEST_DESKS } from "../../kit/lib/region.js";
import { ENOUGH } from "../../kit/lib/totals.js";
import buildForHospitals from "../../sites/main/kit/for-hospitals/build.mjs";
import { visibleText } from "../../tools/check-numbers.mjs";
import { inRoot } from "../../tools/files.mjs";
import { addressOf, serveSite } from "../../tools/serve.mjs";
import { atEnd } from "../at-end.mjs";
import { faults, NONE } from "../check/helpers/layout.mjs";
import { openChrome } from "../chrome.mjs";

// This page holds nothing from the NHS records, so its tests don't wait for them.
const browser = await openChrome().catch(() => null);
const skip = browser ? false : "needs Google Chrome";
const ADDRESS = "https://a-hundred.like-you.workers.dev/kit/for-hospitals/";
/** They turn programs away, so we know their pages only from a search engine. A star says so. */
const CLOSED = ["ico.org.uk", "digital.nhs.uk", "www.england.nhs.uk", "qualitynet.cms.gov"];

const read = (...file) => readFile(inRoot(...file), "utf8");
const doc = (await read("docs", "FOR-HOSPITALS.md")).replaceAll("\r\n", "\n"),
  facts = JSON.parse(await read("shared", "catalogue", "facts.json"));
const home = await mkdtemp(path.join(tmpdir(), "for-hospitals-")),
  here = path.join(home, "kit", "for-hospitals");
await cp(inRoot("shared", "ui"), path.join(home, "ui"), { recursive: true });
await cp(inRoot("sites", "main", "kit"), path.join(home, "kit"), { recursive: true });
await buildForHospitals({ out: here, address: ADDRESS });
const html = await readFile(path.join(here, "index.html"), "utf8");
const server = await serveSite(home, 0);

after(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  await browser?.close();
  await rm(home, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
});

/** Opens the page. Nothing on it may fail. */
async function open(t, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options }),
    wrong = [];
  const page = await context.newPage();
  page.on("pageerror", (error) => wrong.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") wrong.push(message.text());
  });
  await page.goto(`${addressOf(server)}/kit/for-hospitals/`);
  await page.evaluate(() => document.fonts.ready);
  atEnd(t, async () => {
    await context.close();
    assert.deepEqual(wrong, []);
  });
  return page;
}

test("the page says what the document says, in the same order", () => {
  const words = (text) => text.split(/[\s|]+/).filter(Boolean);
  const written = doc.replace(/^\|[ |-]+\|$|^#+ |^- |\*\*|\[|\]\([^)]+\)/gm, "").replaceAll("\\*", "*");
  const main = html
    .slice(html.indexOf("<main"), html.indexOf("</main>"))
    .replace(/<button[\s\S]*?<\/button>|<p class="on-paper">[\s\S]*?<\/p>/g, "");
  assert.deepEqual(words(visibleText(main).replaceAll("&#39;", "'").replaceAll("&#34;", '"')), words(written));
});

test("it begins with what we have not done, and uses plain words", () => {
  assert.equal(doc.match(/^## (.*)$/m)[1], "What we have not done");
  assert.match(doc, /Neither the NHS nor the Information Commission \(ICO\) has reviewed or approved any of this\./);
  assert.doesNotMatch(visibleText(html), /[!\u2013\u2014]/);
});

test("what it says about the kit and our figures is so", () => {
  const says = (sentence) => assert.ok(doc.includes(sentence), sentence);
  assert.deepEqual(
    [FEWEST_DESKS, FEWEST_PEOPLE, FEW, ENOUGH],
    [3, 30, 5, 6],
    "docs/FOR-HOSPITALS.md has these numbers, too",
  );
  says("At least three hospitals");
  says("fewer than 30 patients answered, or if five or fewer are on one side");
  says("noise of 7 then protects only like noise of 5");
  assert.equal(facts["noise-7-own-guess"].value, facts["noise-5-guess"].value);
  says("The kit names each question with a group of one to five, or of fewer than the number you give it.");
  says(`We play all ${facts.desks.text} hospitals ourselves`);
  says(
    `finds ${facts["typical-group-hospital-all-goals"].text} such people at their own hospital, and ${facts["typical-group-england-all-goals"].text} in all of England`,
  );
  says(
    `with noise of 10 people, somebody who knows everyone else's answers still guesses right ${facts["noise-10-guess"].text} times`,
  );
});

test("a star stands behind every page that we could not open, and behind no other", () => {
  const links = [...doc.matchAll(/\]\((https:[^)]+)\)(\\\*)?/g)];
  assert.ok(links.length > 15);
  for (const [, address, star] of links) assert.equal(Boolean(star), CLOSED.includes(new URL(address).host), address);
});

test("the page about the kit leads there, and the review comes along", async () => {
  assert.match(
    await read("sites", "main", "kit", "index.html"),
    /<a href="for-hospitals\/">Here are three pages for them\.<\/a>/,
  );
  assert.match(html, /<a href="kit-review\.txt">our report<\/a>/);
  assert.equal(await readFile(path.join(here, "kit-review.txt"), "utf8"), await read("docs", "KIT-REVIEW.md"));
});

for (const width of [1440, 390, 360, 320, 260]) {
  test(
    `everything has its place in a window of ${width} pixels, and every control is large enough for a thumb`,
    { skip },
    async (t) => {
      const page = await open(t, { viewport: { width, height: 844 } });
      assert.deepEqual(await page.evaluate(faults, width), NONE);
      const small = await page.evaluate(() =>
        [...document.querySelectorAll(".top a, .btn:not(.skip)")]
          .filter((control) => control.getBoundingClientRect().height < 44)
          .map(({ textContent }) => textContent),
      );
      assert.deepEqual(small, []);
    },
  );
}

test("on a phone with everything twice as large nothing sticks out or lies on something else", { skip }, async (t) => {
  const page = await open(t, { viewport: { width: 195, height: 422 } });
  const { broken, ...others } = await page.evaluate(faults, 195),
    { broken: none, ...right } = NONE; // a date is longer than such a line
  assert.deepEqual(others, right);
});

test("on a phone each cell about a danger says what it is", { skip }, async (t) => {
  const page = await open(t, { viewport: { width: 390, height: 844 } });
  const names = await page
    .locator(".questions tbody tr")
    .evaluateAll((rows) =>
      rows.map((row) => [...row.querySelectorAll("td")].map((cell) => getComputedStyle(cell, "::before").content)),
    );
  assert.equal(names.length, 4);
  for (const row of names)
    assert.deepEqual(
      row,
      ["What helps", "What is left"].map((name) => `"${name}: "`),
    );
});

test("it prints on three sheets, dark on white, in letters that can be read", { skip }, async (t) => {
  const page = await open(t);
  // The same words take a little more room on one computer than on another. So it has to be three sheets also
  // with three lines more on the first one, or on the last.
  for (const longer of [null, ".first", "main"]) {
    const lines =
      longer &&
      (await page.addStyleTag({
        content: `${longer} { border-bottom: calc(3 * 1.26 * var(--t-lead)) solid transparent; }`,
      }));
    for (const format of ["A4", "Letter"]) {
      const pdf = await page.pdf({ format });
      assert.equal(
        pdf.toString("latin1").match(/\/Type\s*\/Page\b(?!s)/g).length,
        3,
        `${format}, more lines in ${longer}`,
      );
    }
    await lines?.evaluate((style) => style.remove());
  }
  await page.emulateMedia({ media: "print" });
  const { smallest, pale, dark } = await page.evaluate(() => {
    const light = (colour) =>
      Math.max(
        ...colour
          .match(/[\d.]+/g)
          .slice(0, 3)
          .map(Number),
      );
    const seen = [...document.querySelectorAll("main *")].filter((node) => node.checkVisibility()),
      said = seen.filter((node) =>
        [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE && child.data.trim()),
      );
    return {
      smallest: Math.min(...said.map((node) => parseFloat(getComputedStyle(node).fontSize) * 0.75)),
      pale: said.filter((node) => light(getComputedStyle(node).color) > 110).map(({ textContent }) => textContent),
      dark: seen
        .map((node) => getComputedStyle(node).backgroundColor)
        .filter((ground) => ground !== "rgba(0, 0, 0, 0)" && light(ground) < 255),
    };
  });
  assert.ok(smallest >= 9, `${smallest} points`);
  assert.deepEqual({ pale, dark }, { pale: [], dark: [] });
  assert.ok(
    (await page.locator("main").innerText()).includes(ADDRESS),
    "a sheet of paper has no links, so it says where they are",
  );
});

test("the button prints the page, and is only there when it can", { skip }, async (t) => {
  const page = await open(t);
  await page.evaluate(() => {
    window.print = () => {
      document.body.dataset.printed = "yes";
    };
  });
  await page.getByRole("button", { name: "Print this on three pages" }).click();
  assert.equal(await page.locator("body").getAttribute("data-printed"), "yes");
  const plain = await open(t, { javaScriptEnabled: false });
  assert.equal(await plain.locator("[data-print]").isVisible(), false);
});
