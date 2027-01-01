// Experiment 1: the desks' hidden tables are added up one by one. What the page shows is held
// against the files of the desks and of NHS England, read and added up here.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { before, test } from "node:test";
import { countAnswers, readRecords } from "../../sites/main/check/js/records.js";
import { inRoot, readJson, sha256 } from "../../tools/files.mjs";
import { REGIONS } from "../../tools/regions.mjs";
import { canPause, firstTable, holdBack, openPage, sites, skip, textOf, untilText } from "./helpers/page.mjs";

const QUESTION = "knee-kneel";
const REGION = "north-east";
const world = sites();
const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
const hospitals = await readJson(inRoot("data", "desks.json"));
/** How many people of each kind gave each answer, by region, straight from the files of NHS England. */
let people;

before(async () => {
  if (skip) return;
  const { files: sources } = await readJson(inRoot("tools", "sources.json"));
  const files = await Promise.all(
    sources
      .filter(({ joint }) => joint === "knee")
      .map(async ({ file }) => readRecords(await readFile(inRoot("data", "raw", file), "utf8"), file)),
  );
  people = countAnswers(
    catalogue.questions.find(({ id }) => id === QUESTION),
    catalogue,
    files,
    Object.fromEntries(hospitals.map(({ code, region }) => [code, region])),
  );
});

/** The hidden tables of a region as they lie on the disk: one list of numbers for each desk. */
async function tablesOf(region) {
  const folder = path.join(world.site.desks, region);
  const [{ desks }, bundle] = await Promise.all([
    readJson(path.join(folder, "region.json")),
    readFile(path.join(folder, "bundles", `${QUESTION}.bin`)),
  ]);
  const size = bundle.length / 2 / desks.length;
  return desks.map((_, desk) =>
    Array.from({ length: size }, (__, cell) => bundle.readUInt16LE((desk * size + cell) * 2)),
  );
}
const sumOf = (tables) => tables[0].map((_, cell) => tables.reduce((sum, table) => sum + table[cell], 0) % 65_536);

/** What the square of so many people shows: nothing, a dot for fewer than 8, or the number. */
const shown = (count) => (count > 7 ? count.toLocaleString("en-GB") : count ? "·" : "");

const pressed = (page, name) => page.click(`#together [data-${name}]`);
/** Waits until nothing moves any more and the page has said so. */
const says = (page, words) => untilText(page, "#together [data-aloud]", words);
const open = async (t, options) => {
  const page = await openPage(t, world.site, options);
  await firstTable(page);
  return page;
};

/** Every square, in the order of the table: the words in it, and the colour painted under it. */
const squares = (page) =>
  page.evaluate(async () => {
    const [{ Published }, { Cells }, { colourOf }] = await Promise.all(
      ["published", "cells", "scale"].map((name) => import(`/check/js/${name}.js`)),
    );
    const published = await Published.open();
    const cells = new Cells(published.catalogue, published.question("knee-kneel"));
    const rows = [...document.querySelectorAll("#together [role=row]:not(.heads)")];
    const canvas = document.querySelector("#together canvas");
    const pen = canvas.getContext("2d");
    const from = canvas.getBoundingClientRect();
    const steps = Array.from({ length: 8 }, (_, step) => colourOf(step * 8192).toLowerCase());
    return Array.from({ length: cells.layout.size }, (_, cell) => {
      const { column, row } = cells.place(cell);
      const node = rows[row].children[column];
      const { x, y, width, height } = node.getBoundingClientRect();
      const [r, g, b] = pen.getImageData(
        (x + width / 2 - from.x) * devicePixelRatio,
        (y + height / 2 - from.y) * devicePixelRatio,
        1,
        1,
      ).data;
      return {
        text: node.textContent,
        step: steps.indexOf(`#${[r, g, b].map((one) => one.toString(16).padStart(2, "0")).join("")}`),
      };
    });
  });
const stepOf = (value) => Math.floor(value / 8192);

test(
  "each picture is the true sum of the desks that are in, and the last one gives the counts",
  { skip },
  async (t) => {
    const page = await open(t);
    const tables = await tablesOf(REGION);
    for (let desks = 1; desks <= tables.length; desks += 1) {
      if (desks > 1) {
        await pressed(page, "next");
        await says(
          page,
          desks === tables.length
            ? "The last table is in"
            : desks === tables.length - 1
              ? `${desks} of ${tables.length} tables are in. One is missing`
              : `${desks} of ${tables.length} tables`,
        );
      }
      const shown = await squares(page);
      const sum = sumOf(tables.slice(0, desks));
      assert.deepEqual(
        shown.map(({ step }) => step),
        sum.map(stepOf),
        `with ${desks} desks`,
      );
      if (desks < tables.length)
        assert.ok(
          shown.every(({ text }) => text === ""),
          "noise has no numbers in it",
        );
      else {
        assert.deepEqual(sum, people[REGION], "the sum is what NHS England's files say");
        assert.deepEqual(
          shown.map(({ text }) => text),
          sum.map((people) => (people === 0 ? "" : people < 8 ? "·" : people.toLocaleString("en-GB"))),
        );
        assert.ok(
          shown.some(({ text }) => text === "·"),
          "some are too few to show",
        );
        assert.match(await textOf(page, "#together .note"), /^A dot stands for fewer than 8 people\. Small numbers/);
      }
    }
  },
);

test("the sentence at the end is counted from the same squares, and says of whom it is", { skip }, async (t) => {
  const page = await open(t);
  await pressed(page, "more");
  await says(page, "One is missing, and the sum is still noise.");
  await pressed(page, "next");
  await says(page, "The last table is in and the noise is gone.");
  const all = people[REGION].reduce((sum, count) => sum + count, 0);
  const could = people[REGION].filter((_, cell) => cell % 5 >= 3).reduce((sum, count) => sum + count, 0);
  // Whoever comes from the main page has another figure in mind, the one for people like them.
  assert.equal(
    await textOf(page, "#together [data-status]"),
    `The last table is in and the noise is gone. Yellow columns: ${could.toLocaleString("en-GB")} of ${all.toLocaleString("en-GB")} people. Of everyone in the North East, ${Math.round((100 * could) / all)} of 100 could kneel down and get up again with little or no difficulty.`,
  );
});

test("nobody hears or reads how many people are in a square with fewer than 8", { skip }, async (t) => {
  const page = await open(t);
  await pressed(page, "more");
  await says(page, "One is missing");
  await pressed(page, "next");
  await says(page, "The last table is in");
  const cells = page.locator("#together [role=gridcell]");
  const shown = await cells.allTextContents();
  const groups = shown.flatMap((text, cell) => (text === "·" ? [cell] : [])).filter((_, i) => i % 6 === 0);
  for (const cell of groups) {
    assert.match(await cells.nth(cell).getAttribute("aria-label"), /^fewer than 8/i);
    await cells.nth(cell).focus();
    const name = await textOf(page, "#together .tag");
    assert.match(name, /^Fewer than 8 (women|men|people)\b.* who /);
    for (const [, people] of name.matchAll(/(?:^|Only |Of the |that, )(\d[\d,]*)\b/g))
      assert.ok(Number(people.replace(",", "")) >= 8, name);
  }
  assert.ok(groups.length > 5);
});

test("any desk can be taken out, and the noise is back until it returns", { skip }, async (t) => {
  const page = await open(t);
  const tables = await tablesOf(REGION);
  await pressed(page, "more");
  await says(page, "One is missing");
  await pressed(page, "next");
  await says(page, "The last table is in");
  await page.locator("#together [data-desks] button").nth(4).click();
  await says(page, "One table is out, and the sum is noise again.");
  assert.deepEqual(
    (await squares(page)).map(({ step }) => step),
    sumOf(tables.toSpliced(4, 1)).map(stepOf),
  );
  assert.equal(await textOf(page, "#together [data-next]"), "Put it back");
  await pressed(page, "next");
  await says(page, "The last table is in");
  await pressed(page, "next");
  await says(page, "One table is out");
  await pressed(page, "more");
  await says(page, "Here is the first hospital's hidden table.");
});

test("by keyboard: every desk in, a square read as a sentence, and a desk out again", { skip }, async (t) => {
  const page = await open(t);
  const focused = () =>
    page.evaluate(() => ({
      data: { ...document.activeElement.dataset },
      role: document.activeElement.getAttribute("role"),
      name: document.activeElement.getAttribute("aria-label"),
      pressed: document.activeElement.getAttribute("aria-pressed"),
    }));
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Skip to step 1");
  let steps = 0;
  while ((await focused()).data.next === undefined) {
    await page.keyboard.press("Tab");
    assert.ok((steps += 1) < 6, "the button comes soon");
  }
  for (let desk = 2; desk <= 12; desk += 1) {
    await page.keyboard.press("Enter");
    await says(page, desk === 12 ? "The last table is in" : `${desk} of 12 tables`);
  }
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const first = await focused();
  assert.equal(first.role, "gridcell");
  assert.match(
    first.name,
    /^(\d+|No|Fewer than 8) (women|men|people|woman|man|person)\b.* who .* before the operation, and .* after it\. Of the [\d,]+ who started out like that, (\d+ could .*: \d+ of 100|fewer than 8 could .*)\./,
  );
  const tag = () =>
    page
      .locator("#together .tag")
      .evaluate((node) => (node.hidden ? "" : [...node.children].map((line) => line.textContent).join(" ")));
  assert.equal(await tag(), first.name, "whoever sees it reads the same sentence");
  await page.keyboard.press("ArrowRight");
  const second = await focused();
  assert.notEqual(second.name, first.name);
  assert.equal(await tag(), second.name);
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowRight");
  assert.equal((await focused()).role, "gridcell", "the walk ends at the edge");
  await page.keyboard.press("Tab");
  const person = await focused();
  assert.ok(
    hospitals.some(({ name, region }) => region === REGION && name === person.name),
    person.name,
  );
  assert.match(await tag(), /In the sum\. Press to take it out\./);
  await page.keyboard.press("Enter");
  await says(page, "One table is out");
  assert.equal((await focused()).pressed, "false");
});

test(
  'by keyboard: when "All but the last" is gone, the focus is on the button for the last one',
  { skip },
  async (t) => {
    const page = await open(t);
    await page.locator("#together [data-more]").press("Enter");
    await says(page, "One is missing");
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "Add the last one");
  },
);

// The first table comes by itself. Whoever listens is still at the title then, or in the middle of another sentence.
test("nothing is said until somebody presses, and then what has come of it, once", { skip }, async (t) => {
  for (const still of [true, false]) {
    const page = await openPage(t, world.site, {
      still,
      before: (window) =>
        window.addInitScript(() => {
          globalThis.heard = [];
          document.addEventListener("DOMContentLoaded", () => {
            const aloud = document.querySelector("#together [data-aloud]");
            new MutationObserver(() => globalThis.heard.push(aloud.textContent)).observe(aloud, {
              childList: true,
              characterData: true,
              subtree: true,
            });
          });
        }),
    });
    const heard = () => page.evaluate(() => globalThis.heard);
    await firstTable(page);
    await page.waitForTimeout(500);
    assert.deepEqual(await heard(), []);
    await page.locator("#together [data-next]").press("Enter");
    await says(page, "2 of 12 tables");
    assert.equal((await heard()).length, 1);
  }
});

test("a window that gets another size says nothing once more", { skip }, async (t) => {
  const page = await open(t);
  await page.evaluate(() => {
    globalThis.times = 0;
    new MutationObserver(() => {
      globalThis.times += 1;
    }).observe(document.querySelector("#together [data-aloud]"), {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });
  for (const width of [1100, 700]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(300);
  }
  assert.equal(await page.evaluate(() => globalThis.times), 0);
});

test("no hospital is named until somebody points at its person", { skip }, async (t) => {
  const page = await open(t);
  await pressed(page, "more");
  await says(page, "One is missing");
  const names = hospitals.filter(({ region }) => region === REGION).map(({ name }) => name);
  const seen = await page.locator("#together").innerText();
  assert.deepEqual(
    names.filter((name) => seen.includes(name)),
    [],
  );
  await page.locator("#together [data-desks] button").first().hover();
  assert.ok(names.includes(await page.locator("#together .tag b").textContent()));
});

/** Which button looks as if its press counts, although it can't do anything yet. */
const kept = (page) => page.locator(".kept").evaluateAll((buttons) => buttons.map((button) => button.textContent));

for (const [what, file] of [
  ["the page has its scripts", "**/check/js/main.js"],
  ["the tables are there", `**/bundles/${QUESTION}.bin`],
]) {
  test(`a press before ${what} counts, and of several the last one`, { skip }, async (t) => {
    const { before, letGo } = holdBack(file);
    const page = await openPage(t, world.site, { before, until: "commit" });
    const opacity = (name) =>
      page.locator(`#together [data-${name}]`).evaluate((button) => getComputedStyle(button).opacity);
    assert.equal(await opacity("next"), "0.45", "it can't do anything yet, and looks like that");
    await page.locator("#together [data-next]").click({ force: true });
    assert.deepEqual(await kept(page), ["Add a table"]);
    assert.equal(await opacity("next"), "1", "one can see that the press counts");
    await page.locator("#together [data-more]").focus();
    await page.keyboard.press("Enter");
    assert.deepEqual(await kept(page), ["All but the last"]);
    letGo();
    await says(page, "One is missing, and the sum is still noise.");
    assert.deepEqual(await kept(page), []);
    assert.equal(await textOf(page, "#together [data-next]"), "Add the last one");
  });
}

for (const [what, act] of [
  ["fails", (route) => route.abort()],
  ["never comes", () => {}],
]) {
  test(`a font that ${what} doesn't stop the experiment`, { skip }, async (t) => {
    const page = await openPage(t, world.site, {
      until: "commit",
      expected: /ERR_FAILED/,
      before: (window) => window.route("**/fonts/jost-latin.woff2", act),
    });
    await page.locator("#together [data-more]").click({ force: true });
    await says(page, "One is missing, and the sum is still noise.");
  });
}

// If they stood further up until the tables come, they would jump away from under a finger.
test("on a phone the buttons are from the start where they will stay", { skip }, async (t) => {
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [390, 844],
    [430, 932],
  ]) {
    const { before, letGo } = holdBack(`**/bundles/${QUESTION}.bin`);
    const page = await openPage(t, world.site, { width, height, hasTouch: true, isMobile: true, before });
    const places = () =>
      page.locator("#together .press button").evaluateAll((buttons) =>
        buttons.map((button) => {
          const { x, y } = button.getBoundingClientRect();
          return [x, y].map(Math.round);
        }),
      );
    const early = await places();
    letGo();
    await firstTable(page);
    assert.deepEqual(await places(), early, `${width} x ${height}`);
    await page.close();
  }
});

/** The page with all desks in but the last, and everything moves. The others come at once, because their turn is not what is looked at. */
async function withoutTheLast(t, before = async () => {}) {
  const page = await open(t, { still: false, before });
  await page.evaluate(() =>
    [...document.querySelectorAll("#together [data-desks] button")].slice(1, -1).forEach((desk) => desk.click()),
  );
  await says(page, "One is missing");
  return page;
}

test(
  "the counts come as the noise goes, and go as it comes: the field is never empty between the two",
  { skip },
  async (t) => {
    const page = await withoutTheLast(t);
    /**
     * Presses the big button, and looks at every frame until all is still, once it is on the screen: whether the
     * squares are painted at all, whether there is noise in one of them, and how far the counts have come up.
     * As soon as they come, the picture gets this margin, and with it another size.
     */
    const watched = (margin) =>
      page.evaluate(
        (marginRight) =>
          new Promise((resolve) => {
            const section = document.querySelector("#together"),
              canvas = section.querySelector("canvas"),
              from = canvas.getBoundingClientRect();
            const squares = () => [...section.querySelectorAll("[role=gridcell]")];
            const middles = squares()
              .map((square) => square.getBoundingClientRect())
              .map(({ x, y, width, height }) =>
                [x + width / 2 - from.x, y + height / 2 - from.y].map((at) => Math.round(at * devicePixelRatio)),
              );
            const end = section.dataset.counts === "clear" ? "" : "clear",
              frames = [];
            const look = () => {
              const { width, data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height),
                { counts } = section.dataset;
              const reds = middles.map(([x, y]) => data[(y * width + x) * 4]);
              frames.push({
                painted: reds.some((red) => red > 0),
                noise: reds.some((red) => red > 0 && red !== 0x16),
                counts: squares().some(({ textContent }) => textContent !== "")
                  ? Number(section.style.getPropertyValue("--clear"))
                  : 0,
              });
              if (counts === "coming") Object.assign(canvas.parentElement.style, { marginRight });
              if (counts === end) resolve(frames);
              else next();
            };
            const next = () => requestAnimationFrame(() => setTimeout(look));
            section.querySelector("[data-next]").click();
            next();
          }),
        margin,
      );
    const [NOISE, COUNTS] = [
      { painted: true, noise: true, counts: 0 },
      { painted: true, noise: false, counts: 1 },
    ];
    for (const [way, last, margin] of [
      ["the last desk in", COUNTS, ""],
      ["one away", NOISE, ""],
      ["in again, while the window changes its size", COUNTS, "1px"],
    ]) {
      const frames = await watched(margin);
      assert.deepEqual(frames.at(-1), last, way);
      assert.deepEqual(
        frames.filter(({ painted, noise, counts }) => !painted || (!noise && counts < 0.5)),
        [],
        way,
      );
    }
  },
);

// If they need a hair more, the picture gets another size, and is painted anew in the middle of the movement.
test("the last words fit exactly into the room that is kept for them", { skip }, async (t) => {
  for (const width of [1440, 1280, 1200, 1100]) {
    const page = await open(t, { width });
    const room = () => page.locator("#together [data-says]").evaluate((words) => words.getBoundingClientRect().height);
    await pressed(page, "more");
    await says(page, "One is missing");
    const kept = await room();
    await pressed(page, "next");
    await says(page, "The last table is in");
    assert.equal(await room(), kept, `${width} pixels wide`);
    await page.close();
  }
});

/** How long it takes from the last press until the counts are there, on a screen with few or many frames. */
async function lengthOf(t, waitBetweenFrames) {
  const page = await withoutTheLast(t, (window) =>
    window.addInitScript((wait) => {
      const real = globalThis.requestAnimationFrame.bind(globalThis);
      if (wait > 0) globalThis.requestAnimationFrame = (draw) => setTimeout(() => real(draw), wait);
    }, waitBetweenFrames),
  );
  return page.evaluate(
    () =>
      new Promise((resolve) => {
        const section = document.querySelector("#together");
        const start = performance.now();
        let frames = 0;
        const real = globalThis.requestAnimationFrame;
        globalThis.requestAnimationFrame = (draw) =>
          real((now) => {
            frames += 1;
            draw(now);
          });
        new MutationObserver((_, watch) => {
          if (section.dataset.counts !== "clear") return;
          watch.disconnect();
          resolve({ took: performance.now() - start, frames });
        }).observe(section, { attributes: true, attributeFilter: ["data-counts"] });
        section.querySelector("[data-next]").click();
      }),
  );
}

test("the movement follows the clock, so it takes as long on a slow screen", { skip }, async (t) => {
  const fast = await lengthOf(t, 0);
  const slow = await lengthOf(t, 100);
  assert.ok(slow.frames < fast.frames / 2, `${slow.frames} frames against ${fast.frames}`);
  for (const { took } of [fast, slow]) assert.ok(took > 1400 && took < 3400, `${Math.round(took)} ms`);
});

test(
  "the words come although the browser stops drawing, and nothing goes back when it draws again",
  { skip },
  async (t) => {
    const page = await open(t, { still: false, before: canPause });
    const tables = await tablesOf(REGION);
    await page.evaluate(() => globalThis.pause());
    await pressed(page, "more");
    await says(page, "One is missing, and the sum is still noise.");
    await pressed(page, "next");
    await says(page, "The last table is in and the noise is gone.");
    assert.deepEqual(
      (await squares(page)).map(({ text }) => text),
      sumOf(tables).map(shown),
    );
    await page.evaluate(() => globalThis.goOn());
    await page.waitForTimeout(500);
    assert.match(await textOf(page, "#together [data-aloud]"), /^The last table is in/);
    assert.equal(await page.getAttribute("#together", "data-counts"), "clear");
  },
);

test("every press counts, however quickly one follows the other", { skip }, async (t) => {
  const page = await open(t);
  await page.evaluate(() => {
    for (let i = 0; i < 3; i += 1) document.querySelector("#together [data-next]").click();
  });
  await says(page, "4 of 12 tables");
  await page.evaluate(() => {
    const desk = document.querySelectorAll("#together [data-desks] button")[1];
    desk.click();
    desk.click();
    desk.click();
  });
  await says(page, "3 of 12 tables");
});

test("with less movement everything is there at once", { skip }, async (t) => {
  const page = await open(t);
  await pressed(page, "more");
  await says(page, "One is missing");
  const took = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const start = performance.now();
        const look = () =>
          document.querySelector("#together").dataset.counts === "clear"
            ? resolve(performance.now() - start)
            : requestAnimationFrame(look);
        document.querySelector("#together [data-next]").click();
        look();
      }),
  );
  assert.ok(took < 1000, `${Math.round(took)} ms`);
});

// Safari forgets a press if the text it began on is taken away while the button is down. Chrome doesn't, so
// this looks at the texts themselves. tests/browsers/visit.test.mjs presses in Safari's engine.
test("the buttons change their words, but never the piece of text that holds them", { skip }, async (t) => {
  const page = await open(t);
  const texts = await page.evaluateHandle(() =>
    [...document.querySelectorAll("#together .press button")].map((button) => button.firstChild),
  );
  const words = () =>
    page.evaluate(
      (texts) =>
        texts.map((text) => (text.isConnected && text.parentNode.childNodes.length === 1 ? text.data : "taken away")),
      texts,
    );
  assert.deepEqual(await words(), ["Add a table", "All but the last"]);
  await pressed(page, "more");
  await says(page, "One is missing");
  assert.deepEqual(await words(), ["Add the last one", "All but the last"]);
  await pressed(page, "next");
  await says(page, "The last table is in");
  assert.deepEqual(await words(), ["Take one away", "Start again"]);
  await pressed(page, "next");
  await says(page, "One table is out");
  assert.deepEqual(await words(), ["Put it back", "Start again"]);
});

/** Asks for the same question of another region, in the form below. */
async function choose(page, region) {
  await page.selectOption('[data-other-table] [name="region"]', region);
  await page.click('[data-other-table] [type="submit"]');
}

test("it works with every region", { skip }, async (t) => {
  const page = await open(t);
  for (const { id, name } of REGIONS) {
    await choose(page, id);
    await untilText(
      page,
      "#together [data-status]",
      new RegExp(
        `We made a website for each of the \\d+ hospitals in (the )?${name}\\. Here is the first hospital's hidden table\\.`,
      ),
    );
    await pressed(page, "more");
    await says(page, "One is missing");
    await pressed(page, "next");
    await says(page, "The last table is in");
    assert.match(
      await textOf(page, "#together [data-status] b"),
      new RegExp(`^Of everyone in (the )?${name}, \\d+ of 100 could kneel`),
    );
    assert.deepEqual(
      (await squares(page)).map(({ text }) => text),
      people[id].map(shown),
      name,
    );
  }
});

/** The desks' own addresses in the order in which the page has asked them. `before` is meant for openPage. */
function ownAddresses() {
  const asked = [];
  return {
    asked,
    before: (window) =>
      window.on("request", (request) => {
        if (/\/tables\/[a-z-]+\.bin$/.test(request.url()))
          asked.push({ address: request.url(), words: request.postData(), headers: request.headers() });
      }),
  };
}
const foldersOf = async (region) =>
  (await readJson(path.join(world.site.desks, region, "region.json"))).desks.map(({ code, name }) => ({
    name,
    page: `${world.site.origins.desks[region]}/${code.toLowerCase()}/`,
    table: `${world.site.origins.desks[region]}/${code.toLowerCase()}/tables/${QUESTION}.bin`,
  }));
const where = (page) => textOf(page, "#together [data-asked]");
const last = (page) => page.locator("#together [data-asked] a").getAttribute("href");

test(
  "each desk is asked once at its own address, one ahead of those that are in, and the page says where the last table came from",
  { skip },
  async (t) => {
    const { asked, before } = ownAddresses(),
      page = await open(t, { before }),
      desks = await foldersOf(REGION);
    const addresses = () => asked.map(({ address }) => address);
    assert.deepEqual(
      addresses(),
      desks.slice(0, 2).map(({ table }) => table),
    );
    assert.deepEqual([await where(page), await last(page)], ["Open the website it came from", desks[0].page]);
    await pressed(page, "next");
    await says(page, "2 of 12 tables");
    assert.deepEqual(
      addresses(),
      desks.slice(0, 3).map(({ table }) => table),
    );
    assert.deepEqual(
      [await where(page), await last(page)],
      ["Each of the 2 came from our website for its hospital. Open the page of the last one", desks[1].page],
    );
    await pressed(page, "more");
    await says(page, "One is missing");
    assert.deepEqual(addresses().toSorted(), desks.map(({ table }) => table).toSorted());
    await pressed(page, "next");
    await says(page, "The last table is in");
    assert.equal(await page.locator("#together [data-asked]").isVisible(), false, "the last words need its room");
    await pressed(page, "next");
    await pressed(page, "next");
    await says(page, "The last table is in");
    await pressed(page, "next");
    await says(page, "One table is out");
    assert.deepEqual(
      [await where(page), await last(page)],
      ["Each of the 11 came from our website for its hospital. Open the page of the last one", desks[4].page],
      "the one that was put back",
    );
    assert.equal(asked.length, 12, "whoever takes one away and puts it back asks nobody again");
    for (const { words, headers } of asked)
      assert.deepEqual([words, headers.cookie || "", headers.referer || ""], [null, "", ""]);
  },
);

for (const [what, fault, why] of [
  ["doesn't answer", 404, "did not send its table."],
  [
    "sends something else",
    (bytes) => {
      const other = Buffer.from(bytes);
      other[7] ^= 1;
      return other;
    },
    "sent another table than its region has for it, so that one is not used.",
  ],
]) {
  test(`a desk that ${what} is named, the noise stays without it, and it can be asked again`, { skip }, async (t) => {
    const { faults } = world.site,
      desks = await foldersOf(REGION),
      { name, table } = desks[3];
    faults.set(table, fault);
    t.after(() => faults.delete(table));
    const page = await open(t, { expected: /404/ });
    await pressed(page, "more");
    await says(page, `10 of 12 tables are in. The website for ${name} ${why} Without it the noise stays.`);
    await pressed(page, "next");
    await says(page, "11 of 12 tables");
    assert.ok((await textOf(page, "#together [data-status]")).endsWith("Without it the noise stays."));
    assert.equal(await page.getAttribute("#together", "data-counts"), "");
    assert.equal(await textOf(page, "#together [data-next]"), "Ask again");
    assert.equal(await page.locator("#together [data-desks] button").nth(3).getAttribute("aria-pressed"), "false");
    faults.delete(table);
    await pressed(page, "next");
    await says(page, "The last table is in and the noise is gone.");
    assert.equal(await last(page), desks[3].page);
  });
}

test(
  "a slow line holds up no press, and the desks that were asked in advance join in the same rhythm",
  { skip },
  async (t) => {
    const LINE = 1500; // so long each table takes, in milliseconds. Whoever waits for one after the press is later than any slow computer
    let come = 0;
    const page = await open(t, {
      still: false,
      before: async (window) => {
        window.on("requestfinished", (request) => {
          if (/\/tables\/[^/]+\.bin$/.test(request.url())) come += 1;
        });
        await window.route("**/tables/*.bin", async (route) => {
          await new Promise((resolve) => {
            setTimeout(resolve, LINE);
          });
          await route.continue();
        });
      },
    });
    while (come < 2) await page.waitForTimeout(50); // the first desk, and the next one in advance
    const flying = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const start = performance.now();
          new MutationObserver((_, watch) => {
            if (document.querySelector("#together [data-status]").textContent.startsWith("2 of ")) {
              watch.disconnect();
              resolve(performance.now() - start);
            }
          }).observe(document.querySelector("#together [data-status]"), { childList: true, subtree: true });
          document.querySelector("#together [data-next]").click();
        }),
    );
    assert.ok(flying < LINE + 500, `${Math.round(flying)} ms, and the way there takes 860`);
  },
);

test("a file that was changed on its way is not added up, and the page says so", { skip }, async (t) => {
  const { faults, origins } = world.site;
  const address = `${origins.desks[REGION]}/bundles/${QUESTION}.bin`;
  faults.set(address, (bytes) => {
    const changed = Buffer.from(bytes);
    changed[1000] ^= 1;
    return changed;
  });
  t.after(() => faults.delete(address));
  const page = await openPage(t, world.site);
  const refused =
    /knee-kneel\.bin is not the file that was published, so it is not used\. .+ Load the page again in a minute\. Another region may work\.$/;
  await untilText(page, "#together [data-status]", refused);
  assert.ok(await page.locator("#together [data-next]").isDisabled());
  await untilText(page, "#change [data-nine] .out b", "North East");
  assert.match(
    await textOf(page, "#change [data-before]"),
    /in eight regions$/,
    "the count goes on without that region",
  );

  await page.click("#together [data-status] a");
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.name), "region", "the link leads to the choice");
  await choose(page, "london");
  await untilText(
    page,
    "#together [data-status]",
    "27 hospitals in London. Here is the first hospital's hidden table.",
  );
  await choose(page, REGION);
  await untilText(page, "#together [data-status]", refused);
  await pressed(page, "more");
  await says(page, "One is missing"); // London is still there, and goes on
});

test("a file that nobody can check is not used, and the page says which one", { skip }, async (t) => {
  const { faults, origins, desks } = world.site;
  const [epoch, list] = [`${origins.main}/epoch.json`, `${origins.desks[REGION]}/region.json`];
  t.after(() => [epoch, list].forEach((address) => faults.delete(address)));
  const change = (edit) => (bytes) => {
    const file = JSON.parse(bytes);
    edit(file);
    return Buffer.from(JSON.stringify(file));
  };
  const changeRegion = (edit) => change(({ regions }) => edit(regions.find(({ id }) => id === REGION)));
  const refuses = async (words) => {
    const page = await openPage(t, world.site);
    await untilText(page, "#together [data-status]", words);
    assert.ok(await page.locator("#together [data-next]").isDisabled());
  };

  faults.set(
    epoch,
    changeRegion((region) => {
      delete region.bundles[QUESTION];
    }),
  );
  await refuses(/^No fingerprint was published for .+knee-kneel\.bin, so it is not used\./);
  faults.set(
    epoch,
    changeRegion((region) => {
      region.sha256 = "not a fingerprint";
    }),
  );
  await refuses("The list of desks can't be loaded.");

  // This one is exactly the file that was published. But behind its noise stands a sign that nobody can see.
  const strange = change((region) => {
    region.noise = "0\u200b";
  })(await readFile(path.join(desks, REGION, "region.json")));
  faults.set(list, strange);
  faults.set(
    epoch,
    changeRegion((region) => {
      region.sha256 = sha256(strange);
    }),
  );
  await refuses(/^region\.json says "noise": .+ That has to be a number/);
});

test(
  "on a phone all twelve people are whole, above the buttons, and on a tall one the squares are, too",
  { skip },
  async (t) => {
    for (const [width, height] of [
      [390, 844],
      [390, 664],
      [360, 640],
    ]) {
      const page = await open(t, { width, height, hasTouch: true, isMobile: true });
      const seen = await page.evaluate(() => {
        const edges = (selector) => {
          const all = [...document.querySelectorAll(selector)].map((one) => one.getBoundingClientRect());
          return [Math.min(...all.map(({ top }) => top)), Math.max(...all.map(({ bottom }) => bottom)), all.length];
        };
        return {
          people: edges("#together [data-desks] li"),
          squares: edges("#together [role=gridcell]"),
          foot: edges("#together .do"),
        };
      });
      const [, feet, count] = seen.people,
        [first, last] = seen.squares,
        [foot] = seen.foot,
        at = `${width}x${height}: ${JSON.stringify(seen)}`;
      assert.equal(count, 12);
      assert.ok(feet <= first && feet <= foot, at);
      if (height > 800) assert.ok(last <= foot, at);
    }
  },
);

test("on a phone a finger on a square brings its sentence", { skip }, async (t) => {
  const page = await open(t, { width: 390, height: 844, hasTouch: true, isMobile: true });
  await page.locator("#together [data-more]").tap();
  await says(page, "One is missing");
  await page.locator("#together [data-next]").tap();
  await says(page, "The last table is in");
  await page.locator("#together [role=row]:not(.heads)").nth(2).locator("[role=gridcell]").nth(3).tap();
  assert.match(await textOf(page, "#together .tag"), /who started out like that/);
});
