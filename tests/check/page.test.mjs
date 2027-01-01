// What holds for "Check our work" as a whole: it fits every screen, everything can be reached by
// keyboard, it is quiet until somebody does something, and no figure is typed into it.

import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { test } from "node:test";
import { isDeepStrictEqual } from "node:util";
import { FULL } from "../../sites/main/check/js/scale.js";
import { visibleText } from "../../tools/check-numbers.mjs";
import { inRoot, readJson } from "../../tools/files.mjs";
import { faults, NONE, picture, WHOLE } from "./helpers/layout.mjs";
import { firstTable, holdBack, openPage, settled, sites, skip, textOf, untilText } from "./helpers/page.mjs";

const world = sites();
const shared = (name) => readJson(inRoot("shared", "catalogue", `${name}.json`));
const [facts, catalogue] = await Promise.all(["facts", "catalogue"].map(shared));
const cards = await readJson(inRoot("sites", "evidence", "cards.json"));
const PHONE = { width: 390, height: 844, hasTouch: true, isMobile: true };
const SECTIONS = ["together", "change", "count", "hospital", "lie", "tap", "plug"];
/** The seven experiments, and the pictures of what a public file has to leave out. */
const POSTERS = SECTIONS.length + 1;

/** Opens the page and waits until all seven experiments and the reading part are there. */
async function open(t, options) {
  const page = await openPage(t, world.site, options);
  await page.waitForFunction(() =>
    [
      "#together [data-next]:not(.soon)",
      "#blank [data-give]:not(.soon)",
      "#change [data-change]:not(.soon)",
      "#count [data-choose]:not(.soon)",
      "#hospital [data-lie]:not(.soon)",
      "#lie [data-counted]:not([hidden])",
      "#tap [data-ask]:not(.soon)",
      "#plug svg",
      "[data-faults] dt",
      "[data-five] *",
    ].every((selector) => document.querySelector(selector)),
  );
  return page;
}

test("for all nine regions the page has the same range as the main page", { skip }, async (t) => {
  const page = await open(t);
  await untilText(
    page,
    "[data-sure]",
    new RegExp(`, and all nine between ${facts["example-low"].value} and ${facts["example-high"].value}\\.$`),
  );
});

test("no figure is typed into the page", async () => {
  let text = visibleText(await readFile(inRoot("sites", "main", "check", "index.html"), "utf8")).replace(/\s+/g, " ");
  const typed = [
    ...SECTIONS.map((_, i) => `Step ${i + 1} of ${SECTIONS.length}`),
    "from 0 to 65,535",
    "after 65,535 comes 0", // what fits into the two bytes of a square, see below
    "A dot stands for fewer than 8 people.", // isFew() in shared/ui/few.js
    "3 people,",
    "5 people,", // the example with one square, see js/two.js
    "Skip to step 1",
    "step 3",
    "step 3",
    "step 4",
    "noise of 5 people moves a figure from 100 to 299 people by",
    "one from 3,000 or more by", // the names of the two facts
    "About 95% of women like you can kneel afterwards.", // made up, and crossed out
    "[E99]", // no such card, see below
    "We tried 117 made-up sentences",
    "It caught 90 of them, and all 20 with a made-up figure", // tests/guard/unseen.test.mjs
    "between April 2024 and March 2025", // whom the AIs were asked about, research/ai-alone.md
    "Granite 4.0 H Micro", // its name
    "What came true, of 100",
    "What we would have told them, of 100", // axes
    "is at least 10 points away", // people_10_points_apart in against_model.json
    "0 is no closer. 100 would be knowing", // what the score means
    "75 of 100 people felt much better after a new knee in 2020/21", // tools/other-numbers.json has the source
  ];
  for (const words of typed) {
    assert.ok(text.includes(words), `"${words}" is not on the page any more`);
    text = text.replace(words, " ");
  }
  assert.deepEqual(text.replace(/\bof 100\b/gi, "").match(/.{0,40}\d.{0,40}/g) ?? [], []);

  assert.equal(FULL - 1, 65_535);
  assert.ok(facts["noise-5-off-100-to-299"] && facts["noise-5-off-3000-or-more"]);
  assert.equal(
    cards.some(({ ref }) => ref === "E99"),
    false,
  );
  assert.ok(
    catalogue.questions.every(({ traits }) => traits.length <= 3),
    'the page says "up to three questions"',
  );
});

test("while the page opens nothing speaks by itself", { skip }, async (t) => {
  const page = await open(t);
  await firstTable(page);
  await page.waitForTimeout(1500); // longer than any pause before something is said
  const spoken = await page
    .locator(":is(output, [role=status], [role=alert], [aria-live]):not([aria-live=off])")
    .evaluateAll((nodes) => nodes.filter((node) => node.textContent).map((node) => node.closest("section").id));
  assert.deepEqual(spoken, []);
});

/** Uses every experiment that has something to use on this page, so that everything they can show is on the page. */
async function useEverything(page) {
  await page.click("#together [data-more]");
  await untilText(page, "#together [data-aloud]", "11 of 12 tables");
  await page.click("#together [data-next]");
  await untilText(page, "#together [data-aloud]", "The last table is in");
  await page.click("#blank [data-give]");
  await untilText(page, "#blank [data-aloud]", "With a desk of its own");
  await page.click("#change [data-change]");
  await untilText(page, "#change [data-aloud]", "A missing desk does the same.");
  const name = "A-very-long-name-for-a-file-that-somebody-has-given-to-it-without-any-space.csv";
  await page.setInputFiles("#count [data-files]", { name, mimeType: "text/csv", buffer: Buffer.from("a,b\n1,2\n") });
  await untilText(page, "#count [data-aloud]", name);
  await page.click("#hospital [data-lie]");
  await untilText(page, "#hospital [data-aloud]", "So the page leaves the North East out, and says so.");
  await page.fill("#lie [data-said]", `95% ${"kneel".repeat(60)}`);
  await untilText(page, "#lie [data-aloud]", "A visitor sees:");
  await page.click('#tap [data-answer="now 0"]');
  await page.click("#tap [data-ask]");
  await untilText(page, "#tap [data-aloud]", "One message has left this page.");
  await page.locator("[data-faults] summary").evaluateAll((all) => all.forEach((summary) => summary.click()));
}

/** Gives experiment 3 all the files, one of them cut short. Then it has the most to show. */
async function countFiles(page) {
  const { files: sources } = await readJson(inRoot("tools", "sources.json"));
  const files = await Promise.all(
    sources.map(async ({ file }) => ({
      name: file,
      mimeType: "text/csv",
      buffer: await readFile(inRoot("data", "raw", file)),
    })),
  );
  files[0].buffer = files[0].buffer.subarray(0, files[0].buffer.indexOf("\n", 1_000_000) + 1);
  await page.setInputFiles("#count [data-files]", files);
  await untilText(page, "#count [data-aloud]", "equal.", 60_000);
}

/** Gives the window another size, and waits until what `look` finds in the page is as it should be. The page follows in a few steps. */
async function resize(page, [width, height], look, expected, about = "") {
  await page.setViewportSize({ width, height });
  let found;
  for (let tries = 0; tries < 30 && !isDeepStrictEqual(found, expected); tries += 1) {
    await page.waitForTimeout(tries === 0 ? 300 : 100);
    found = await page.evaluate(look, width);
  }
  assert.deepEqual(found, expected, `${about}at ${width} pixels`);
}

test("at any width nothing sticks out, no word is cut off and no text lies on other text", { skip }, async (t) => {
  const page = await open(t);
  for (const [when, use] of [
    ["at the start", async () => {}],
    ["after everything was used", useEverything],
    ["with the files counted", countFiles],
  ]) {
    await use(page);
    for (const size of [
      [1920, 1080],
      [1440, 810],
      [1280, 720],
      [1024, 768],
      [820, 1180],
      [744, 1133],
      [390, 844],
      [360, 740],
      [320, 568],
    ]) {
      await resize(page, size, faults, NONE, `${when}, `);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  }
});

test("the words over the table never run into its numbers", { skip }, async (t) => {
  const page = await open(t);
  for (const size of [
    [1920, 1080],
    [1440, 810],
    [1366, 768],
    [1280, 720],
    [1024, 768],
    [820, 1180],
    [744, 1133],
    [600, 900],
    [390, 844],
    [360, 740],
    [320, 568],
  ]) {
    await resize(page, size, picture, WHOLE);
  }
});

for (const [name, size] of [
  ["a phone", PHONE],
  ["a tablet", { width: 820, height: 1180, hasTouch: true, isMobile: true }],
  ["a large screen", {}],
]) {
  test(`with letters half as large again nothing gets lost on ${name}`, { skip }, async (t) => {
    const page = await open(t, { ...size, letters: 24 });
    assert.deepEqual(await page.evaluate(picture), WHOLE);
    await useEverything(page);
    assert.deepEqual(await page.evaluate(faults, size.width ?? 1440), NONE);
  });
}

test("on the size we film, every experiment and the pictures are one full screen", { skip }, async (t) => {
  const page = await open(t, { height: 810 });
  const heights = () =>
    page.locator(".try").evaluateAll((all) => all.map((section) => Math.round(section.getBoundingClientRect().height)));
  assert.deepEqual(await heights(), Array(POSTERS).fill(810));
  for (const name of ["The same in Spanish", "Advice", "A vague promise", "Done right"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await untilText(page, "#lie [data-aloud]", "A visitor sees:");
    assert.deepEqual(await heights(), Array(POSTERS).fill(810), name);
  }
});

test("a press before the scripts are there counts, in every experiment with a button", { skip }, async (t) => {
  const { before, letGo } = holdBack("**/check/js/main.js");
  const page = await openPage(t, world.site, { before, until: "commit" });
  const buttons = [
    "#together [data-next]",
    "#blank [data-give]",
    "#change [data-change]",
    "#count [data-choose]",
    "#hospital [data-lie]",
    "#tap [data-ask]",
  ];
  for (const button of buttons) await page.locator(button).click({ force: true });
  assert.equal(await page.locator(".kept").count(), buttons.length, "each of them shows that it counts");
  letGo();
  await untilText(page, "#together [data-aloud]", "2 of 12 tables");
  await untilText(page, "#blank [data-give]", "Back to the public file");
  await untilText(page, "#change [data-change]", "Put it back");
  await untilText(
    page,
    "#count [data-aloud]",
    `${facts["cells-compared"].text} compared, ${facts["cells-compared"].text} equal.`,
    60_000,
  );
  await untilText(page, "#hospital [data-lie]", "Now a smaller lie");
  await untilText(page, "#tap [data-aloud]", "One message has left this page.");
  assert.equal(await page.locator(".soon, .kept").count(), 0);
});

test("without one of its scripts nothing works, and every experiment says so", { skip }, async (t) => {
  const { before, letGo } = holdBack("**/check/js/main.js");
  const page = await openPage(t, world.site, {
    until: "commit",
    expected: /ERR_FAILED/,
    before: async (window) => {
      await before(window);
      await window.route("**/check/js/grid.js", (route) => route.abort());
    },
  });
  await page.locator("#together [data-next]").click({ force: true });
  letGo();
  const words = "This page could not load all of its parts. Check your connection and load the page again.";
  await untilText(page, "#together [data-aloud]", words);
  for (const place of [
    "#together [data-status]",
    "#blank [data-file]",
    "#change [data-status]",
    "#count [data-status]",
    "#hospital [data-status]",
    "#tap [data-status]",
  ])
    assert.equal(await textOf(page, place), words, place);
  assert.equal(await page.locator(".kept, .soon:enabled").count(), 0, "no button promises anything");
});

for (const [name, size] of [
  ["a large screen", {}],
  ["a phone", PHONE],
]) {
  test(`a link to one part leads there on ${name}, although the parts above it still grow`, { skip }, async (t) => {
    for (const id of ["blank", "change", "count", "hospital", "lie", "tap", "plug", "read", "left-out"]) {
      const page = await open(t, { hash: `#${id}`, folded: true, ...size });
      await page.waitForTimeout(500);
      assert.ok(Math.abs(await page.locator(`#${id}`).evaluate((part) => part.getBoundingClientRect().top)) <= 1, id);
      await page.close();
    }
  });
}

test("the links to our source code appear as soon as its address is published", { skip }, async (t) => {
  const { faults, origins } = world.site;
  const epoch = `${origins.main}/epoch.json`;
  t.after(() => faults.delete(epoch));
  const linksWith = async (source) => {
    faults.set(epoch, (bytes) => Buffer.from(JSON.stringify({ ...JSON.parse(bytes), source })));
    return (await open(t))
      .locator("[data-source]")
      .evaluateAll((all) => all.map((link) => (link.checkVisibility() ? link.href : "hidden")));
  };
  const files = [
    "blob/HEAD/docs/KIT-REVIEW.md",
    "blob/HEAD/review/attack.md",
    "tree/HEAD/research/recount",
    "blob/HEAD/review/statistician.md",
    "blob/HEAD/tests/kit/python.test.mjs",
    ...["unseen-year.md", "unseen_year.py", "results/unseen_year.json"].map((file) => `commits/HEAD/research/${file}`),
    "tree/HEAD/research",
    "blob/HEAD/docs/ARCHITECTURE.md#what-can-fail",
  ];
  for (const file of files)
    await assert.doesNotReject(
      stat(inRoot(...file.split("#")[0].split("/").slice(2))),
      `${file} is not in our source code`,
    );
  assert.deepEqual(await linksWith(undefined), Array(files.length + 1).fill("hidden"));
  const source = "https://example.org/somebody/a-hundred-like-you";
  assert.deepEqual(
    (await linksWith(source)).toSorted(),
    [source, ...files.map((file) => `${source}/${file}`)].toSorted(),
  );
});

test("with letters twice as large nobody has to push a phone's page sideways", { skip }, async (t) => {
  const page = await open(t, { ...PHONE, letters: 32 });
  assert.equal(await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth), 0);
});

/** The least room between two of the five pictures side by side, and between the words below them, in pixels. */
const betweenPictures = (page) =>
  page.locator(".sizes li").evaluateAll((all) => {
    const words = document.createRange();
    const least = (boxes) => Math.min(...boxes.slice(1).map(({ left }, i) => left - boxes[i].right));
    return {
      pictures: least(all.map((one) => one.querySelector(".photo").getBoundingClientRect())),
      words: least(
        all.map((one) => {
          words.selectNodeContents(one.querySelector(".blanks").lastChild);
          const { right } = words.getBoundingClientRect();
          words.selectNodeContents(one.querySelector(".blanks b"));
          return { left: words.getBoundingClientRect().left, right };
        }),
      ),
    };
  });

test(
  "on every laptop the five pictures of those who are cut out, and the words below them, stand clear of each other",
  { skip },
  async (t) => {
    const page = await open(t);
    for (const [width, height] of [
      [1024, 768],
      [1185, 800],
      [1280, 800],
      [1344, 900],
      [1346, 1200],
      [1366, 768],
      [1440, 900],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width, height });
      const { pictures, words } = await betweenPictures(page);
      assert.ok(pictures > 11 && words > 11, `at ${width} by ${height}: ${pictures} and ${words} pixels`);
    }
  },
);

test(
  "with the wide spacing that some readers need the people who are cut out can still be seen, no words run into each other, and no button sticks out",
  { skip },
  async (t) => {
    const page = await open(t, { bypassCSP: true, width: 1280, height: 800 });
    await page.addStyleTag({
      content: "* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; }",
    }); // as WCAG 1.4.12 has it
    for (const [width, height] of [
      [1280, 800],
      [1024, 768],
      [720, 900],
    ]) {
      await page.setViewportSize({ width, height });
      assert.ok(
        (await page
          .locator(".photo")
          .first()
          .evaluate((one) => one.offsetHeight)) > 90,
        `at ${width} by ${height}`,
      );
      assert.ok((await betweenPictures(page)).words > 0, `at ${width} by ${height}`);
      assert.equal(
        await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth),
        0,
        `at ${width} by ${height}`,
      );
    }
  },
);

test("whoever goes from link to link hears where each one leads", { skip }, async (t) => {
  const page = await open(t);
  const links = await page
    .locator("a")
    .evaluateAll((all) =>
      all
        .filter((one) => one.checkVisibility())
        .map((one) => ({ name: one.ariaLabel ?? one.textContent.trim(), href: one.href })),
    );
  const places = Map.groupBy(links, ({ name }) => name);
  assert.deepEqual(
    [...places].filter(([, same]) => new Set(same.map(({ href }) => href)).size > 1).map(([name]) => name),
    [],
  );
});

test(
  "in the colours of the system the words over the table wait until it is whole, and don't lie on the legend",
  { skip },
  async (t) => {
    const page = await open(t);
    await page.emulateMedia({ forcedColors: "active" });
    const shows = () => page.locator("#together .heads").evaluate((heads) => getComputedStyle(heads).opacity);
    assert.equal(await shows(), "0");
    await page.click("#together [data-more]");
    await untilText(page, "#together [data-aloud]", "11 of 12 tables");
    await page.click("#together [data-next]");
    await untilText(page, "#together [data-aloud]", "The last table is in");
    assert.equal(await shows(), "1");
  },
);

test("each of the two formulas has a button that says what it copies", { skip }, async (t) => {
  const page = await open(t);
  for (const who of ["who could not kneel before", "who could afterwards"])
    assert.equal(await page.getByRole("button", { name: `Copy the formula for ${who}`, exact: true }).count(), 1);
});

test("whoever asked for less movement sees none", { skip }, async (t) => {
  const page = await open(t, { still: true });
  await page.evaluate(() => {
    globalThis.long = new Set();
    document.addEventListener(
      "transitionrun",
      ({ target, propertyName }) => {
        const { duration } =
          target
            .getAnimations()
            .find((one) => one.transitionProperty === propertyName)
            ?.effect.getTiming() ?? {};
        if (duration > 1) globalThis.long.add(`${target.className} ${propertyName}`);
      },
      true,
    );
    document.addEventListener(
      "animationstart",
      ({ target, animationName }) => {
        const { duration } =
          target
            .getAnimations()
            .find((one) => one.animationName === animationName)
            ?.effect.getTiming() ?? {};
        if (duration > 1) globalThis.long.add(`${target.className} ${animationName}`);
      },
      true,
    );
  });
  await useEverything(page);
  assert.deepEqual(await page.evaluate(() => [...globalThis.long]), []);
});

for (const [name, size] of [
  ["a large screen", {}],
  ["a low window", { width: 1366, height: 600 }],
  ["a phone", PHONE],
  ["a screen at 400 percent", { width: 320, height: 256 }],
]) {
  test(`by keyboard every stop can be seen and is not covered, on ${name}`, { skip }, async (t) => {
    const page = await open(t, size);
    await useEverything(page);
    await page.locator(".skip").focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab"); // now the browser knows that it is a keyboard
    const stops = [];
    for (let i = 0; i < 250; i += 1) {
      await settled(page);
      const stop = await page.evaluate(() => {
        const node = document.activeElement;
        if (node === document.body) return null;
        const { left, top, right, bottom } = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        // A square has its ring as a shadow, around it or around the row it belongs to.
        const frame =
          node.getAttribute("role") === "gridcell" ? [node, node.closest("[role=grid]").nextElementSibling] : [];
        const inside = (x, y) => {
          const on = document.elementFromPoint(x, y);
          return on !== null && (node.contains(on) || on.contains(node) || on.getRootNode() !== document);
        };
        const points = [0.1, 0.5, 0.9].flatMap((x) =>
          [0.15, 0.5, 0.85].map((y) => [left + (right - left) * x, top + (bottom - top) * y]),
        );
        return {
          name: `${node.closest("[id]")?.id ?? ""}: ${node.tagName.toLowerCase()} "${(node.getAttribute("aria-label") ?? node.textContent).trim().slice(0, 40)}"`,
          ring:
            (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2) ||
            frame.some((one) => !one.hidden && getComputedStyle(one).boxShadow !== "none"),
          seen: points.filter(([x, y]) => inside(x, y)).length,
          enough: bottom - top > innerHeight ? 3 : 5,
        };
      });
      if (!stop) break;
      stops.push(stop);
      await page.keyboard.press("Tab");
    }
    assert.ok(stops.length > 60, `${stops.length} stops`);
    assert.deepEqual(
      stops.filter(({ ring }) => !ring).map((stop) => stop.name),
      [],
      "no ring",
    );
    assert.deepEqual(
      stops.filter(({ seen, enough }) => seen < enough).map((stop) => `${stop.name} ${stop.seen} of 9`),
      [],
      "covered or outside",
    );
  });
}

test("on a phone everything to press is large enough for a finger", { skip }, async (t) => {
  const page = await open(t, PHONE);
  await useEverything(page);
  const small = await page.locator("button, select, summary, textarea, .btn, .top a").evaluateAll((all) =>
    all
      .filter((node) => node.getClientRects().length > 0)
      .map((node) => {
        const { width, height } = node.getBoundingClientRect();
        return {
          name: `${node.closest("[id]")?.id}: ${node.textContent.trim().slice(0, 30)}`,
          width: Math.round(width),
          height: Math.round(height),
        };
      })
      .filter(({ width, height }) => width < 44 || height < 44),
  );
  assert.deepEqual(small, []);
});
