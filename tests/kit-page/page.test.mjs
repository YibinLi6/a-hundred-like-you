// The page in a real browser, on the sites as they will be online.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { parseCsv } from "../../kit/lib/csv.js";
import { inTheirWords, parseWords } from "../../kit/lib/words.js";
import { AGAIN } from "../../sites/main/kit/js/ask/json.js";
import { answerFrom, layoutOf, rowsToCount, tally } from "../../sites/main/kit/js/kit.js";
import { atEnd } from "../at-end.mjs";
import { tellLoops } from "../loops.mjs";
import { browser, openWorld, skip } from "./world.mjs";

let world, opening;
/**
 * The first test builds and serves the sites. In a `before` that would also be done when a name pattern
 * leaves out every test here. Node then runs `after` too early, and the servers would never be closed.
 */
const ready = async () => {
  world = await (opening ??= openWorld());
};
after(async () => {
  await browser?.close();
  await world?.close();
});

/** Opens the page in a window of its own. Anything it logs as an error fails the test, unless it is expected. */
async function open(t, { width = 1440, height = 900, still = true, expected = /$^/, ...options } = {}) {
  await ready();
  const context = await browser.newContext({
    viewport: { width, height },
    reducedMotion: still ? "reduce" : "no-preference",
    ...options,
  });
  const page = await context.newPage(),
    errors = [];
  page.on("console", (message) => {
    if (message.type() === "error" && !expected.test(message.text())) errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.stack));
  atEnd(t, async () => {
    await context.close();
    assert.deepEqual(errors, []);
  });
  await tellLoops(page);
  await page.goto(`${world.origins.main}/kit/`);
  await page.waitForSelector("#whom option", { state: "attached" });
  await page.waitForSelector(".door");
  return page;
}

/** Goes to the part for a file of one's own. All fonts come then, whatever a file will hold. */
async function everyFont(page) {
  await page.locator("#your-file").scrollIntoViewIfNeeded();
  await page.waitForFunction(() => [...document.fonts].every(({ status }) => /^(?:loaded|error)$/.test(status)));
  await page.waitForLoadState("networkidle");
}

const text = (page, name) => page.locator(`[data-${name}]`).first().innerText();
const until = (page, name, words) =>
  page.waitForFunction(
    ([name, words]) => document.querySelector(`[data-${name}]`).textContent.includes(words),
    [name, words],
  );
const REFUSED = /Content Security Policy/; // what the browser logs each time the lock holds

test("by keyboard alone: three presses, and the third brings the answer", { skip }, async (t) => {
  const page = await open(t, { still: false });
  const doors = page.locator(".door");
  await doors.first().focus();
  for (const words of ["On its own it says nothing", "Still nothing to read", "The answer is exact all the same"]) {
    assert.equal((await text(page, "number")).trim(), "?");
    await page.keyboard.press("Enter");
    await until(page, "status", words);
    await page.keyboard.press("Tab");
  }
  assert.equal(await text(page, "number"), "76");
  assert.match(await text(page, "detail"), /That is 217 of 285 patients/);
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Now with your own file");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  assert.equal(await text(page, "number"), "?", "started again");
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Publish at North Clinic");
});

test("each part leads on to the next, and the last one doesn't", { skip }, async (t) => {
  const page = await open(t);
  const parts = await page
    .locator(".top > span")
    .evaluateAll((all) =>
      all.map((one) => [
        one.innerText.trim(),
        one.querySelector("a")?.getAttribute("href") ?? null,
        one.querySelector("a")?.textContent ?? null,
      ]),
    );
  for (const [says, to, name] of parts) {
    assert.equal(to, { 1: "#life", 2: "#ask", 3: null }[says[0]], `${says} leads to ${to}`);
    const heading = to && (await page.locator(`${to} h2`).first().innerText());
    assert.equal(name, to && `Next: ${heading}`, "whoever listens hears where it leads");
  }
  assert.deepEqual(new Set(parts.map(([says]) => says[0])), new Set(["1", "2", "3"]));
  await page.getByRole("link", { name: "Next" }).first().click();
  await page.waitForFunction(() => Math.abs(document.getElementById("life").getBoundingClientRect().top) < 2);
});

test(
  "the head of a part lies on nothing, however narrow the window is and however large the letters are",
  { skip },
  async (t) => {
    const page = await open(t);
    for (const isOlder of [false, true]) {
      if (isOlder) {
        // Before Chrome 130 "text-wrap" didn't undo a "white-space". So the same once more without it.
        await page.route("**/*.css", async (route) => {
          const response = await route.fetch();
          await route.fulfill({ response, body: (await response.text()).replace(/text-wrap:[^;}]*/g, "") });
        });
        await page.reload();
      }
      for (const width of [1440, 900, 600, 414, 390, 360, 320, 260, 195, 180, 160]) {
        await page.setViewportSize({ width, height: 844 });
        const faults = await page.evaluate(() => {
          const wordsIn = (node) => {
            const all = [],
              texts = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
            while (texts.nextNode()) {
              const { currentNode: text } = texts,
                range = document.createRange();
              if (text.parentElement.closest(".ears")) continue;
              range.selectNodeContents(text);
              // The letters fill about the middle half of the height that a line has here.
              for (const { left, right, top, bottom, height } of range.getClientRects())
                all.push({ says: text.data.trim(), left, right, top: top + height / 4, bottom: bottom - height / 4 });
            }
            return all;
          };
          const meet = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          return [...document.querySelectorAll(".top")].flatMap((head) => {
            const heading = head.parentElement.querySelector("h2"),
              near = [heading, heading.nextElementSibling].flatMap(wordsIn);
            return wordsIn(head).flatMap((one) => [
              ...near.filter((other) => meet(one, other)).map(({ says }) => `${one.says} on ${says}`),
              ...(one.right > innerWidth ? [`${one.says} is outside`] : []),
            ]);
          });
        });
        assert.deepEqual(faults, [], `${width} wide${isOlder ? ", in an older browser" : ""}`);
      }
    }
  },
);

test("of a clinic's file each field stands under its heading, whole, on every screen", { skip }, async (t) => {
  const page = await open(t);
  for (const [width, height] of [
    [1440, 900],
    [1366, 650],
    [1290, 720],
    [1024, 768],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    const lines = await page
      .locator(".room .file > span")
      .evaluateAll((all) =>
        all
          .filter((line) => line.checkVisibility())
          .map((line) => ({
            text: line.innerText,
            rows: Math.round(line.offsetHeight / parseFloat(getComputedStyle(line).lineHeight)),
            isWhole: line.scrollWidth <= line.clientWidth,
          })),
      );
    assert.ok(lines.length >= 6);
    const lengths = new Set(lines.map(({ text }) => text.split(",").length));
    assert.equal(lengths.size, 1, `${width}: as many fields in each line`);
    for (const { text, rows, isWhole } of lines) {
      assert.match(text, /^(?:[^,]+,){2,3}…$/);
      assert.ok(isWhole && rows === 1, `${width}: ${text} takes ${rows} rows`);
    }
  }
});

// A browser reports an error if a page begins to watch the size of an element while others hear of theirs, and
// the new one lies further out. The drawings here begin whenever their files have come.
test("a drawing can begin at any moment without an error in the console", { skip }, async (t) => {
  const page = await open(t, { expected: /^ResizeObserver loop/ }); // once, on purpose
  const { atOnce, inAFrame, drawn } = await page.evaluate(async () => {
    const { Frames } = await import("/kit/js/frames.js");
    const box = (around) => Object.assign(around.appendChild(document.createElement("div")), { textContent: "" });
    const outer = box(document.body),
      inner = box(box(outer));
    for (const one of [outer, inner]) one.style.height = "10px";
    const whileOthersHear = async (begin) => {
      const said = [],
        hear = (event) => {
          said.push(event.message);
          event.preventDefault();
        };
      addEventListener("error", hear);
      const first = new ResizeObserver(() => {
        first.disconnect();
        begin();
      });
      first.observe(inner);
      await new Promise((done) => {
        setTimeout(done, 200);
      });
      removeEventListener("error", hear);
      return said.length;
    };
    let drawn = 0;
    const atOnce = await whileOthersHear(() => new ResizeObserver(() => {}).observe(outer));
    const inAFrame = await whileOthersHear(() =>
      new Frames(() => {
        drawn += 1;
      }).watch(outer),
    );
    return { atOnce, inAFrame, drawn };
  });
  assert.equal(atOnce, 1, "without a frame the browser complains");
  assert.equal(inAFrame, 0);
  assert.equal(drawn, 1);
});

test("a file is counted in the page, and from then on no request leaves it", { skip }, async (t) => {
  const page = await open(t, { expected: REFUSED });
  await everyFont(page);
  const before = world.asked.length;
  await page.setInputFiles("[data-picker]", {
    name: "клиника.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("Пол,Вес до,Вес после\nж,много,мало\nм,много,много\nж,мало,мало\nм,мало,мало\n"),
  });
  await until(page, "opened", "4 people, 3 columns");
  await page.selectOption('[aria-label="Afterwards"]', { label: "Вес после (2 answers)" });
  await page.getByRole("button", { name: "мало 3" }).click();
  await until(page, "mine", "of 4 people gave an answer that counts");
  await page.waitForTimeout(500);
  assert.match(await text(page, "proof"), /^No request went out since you opened the file\./);
  assert.match(await text(page, "proof"), /Your browser refused \(connect-src\)/);
  assert.deepEqual(world.asked.slice(before), [], "and none reached our servers");
});

test("the messy sample comes with everything that had to be put right", { skip }, async (t) => {
  const page = await open(t, { expected: REFUSED });
  await page.click("[data-messy]");
  await until(page, "opened", "214 people, 9 columns");
  assert.equal(await page.locator("[data-notes] li").count(), 5);
  assert.match(
    await text(page, "mine"),
    /^\d+ of 100\s+\d+ of 191 people gave an answer that counts\. Only you see this\./,
  );
  assert.match(await text(page, "leaves"), /^One table with 80 squares/);

  const files = {};
  for (const name of ["catalogue.json", "desk.public.json", "desk.private.json", "answers.csv"]) {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: `Save ${name}` }).click(),
    ]);
    assert.equal(download.suggestedFilename(), name);
    files[name] = await readFile(await download.path(), "utf8");
  }
  assert.deepEqual(JSON.parse(files["catalogue.json"]).questions[0].after, "Put on a coat, after");
  const { agree, sign, noise } = JSON.parse(files["desk.private.json"]);
  for (const secret of [agree.private, sign.private, noise])
    assert.ok(secret.length > 40 && !files["desk.public.json"].includes(secret), "the public file holds no secret");
  assert.equal(
    files["answers.csv"].trim().split(/\r?\n/).length,
    215,
    "a line for each of 214 people, and the names of the columns",
  );
  assert.match(await text(page, "proof"), /^No request went out/, "saving a file is not a request");

  const [zip] = await Promise.all([page.waitForEvent("download"), page.click('a[href="outcome-desk-kit.zip"]')]);
  assert.equal(zip.suggestedFilename(), "outcome-desk-kit.zip");
  assert.ok(
    (await text(page, "proof"))
      .replace(/\s+/g, " ")
      .startsWith(`1 request went out since you opened the file. ${world.origins.main}/kit/outcome-desk-kit.zip`),
    "but following a link is",
  );
  await page.click("text=Let it try again");
  await until(page, "proof", "This page tried twice");
  assert.match(await text(page, "proof"), /^1 request went out/);
});

test(
  "what people only said before can be chosen as well, and the page says how far a scale goes",
  { skip },
  async (t) => {
    const page = await open(t, { expected: REFUSED });
    await page.setInputFiles("[data-picker]", {
      name: "a.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        `Help before,Help after,Pain after\n${"none,none,7\na little,none,3\na lot,a lot,4\n".repeat(20)}`,
      ),
    });
    await until(page, "opened", "60 people, 3 columns");
    const counted = async () => {
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: "Save catalogue.json" }).click(),
      ]);
      return JSON.parse(await readFile(await download.path(), "utf8")).questions[0].counted;
    };
    await page.selectOption('[aria-label="Afterwards"]', { label: "Help after (2 answers)" });
    await page.selectOption('[aria-label="Before"]', { label: "Help before (3 answers)" });
    await page.getByRole("button", { name: "none 40" }).click();
    await page.getByRole("button", { name: "a little 0" }).click();
    await until(page, "mine", "40 of 60 people");
    assert.deepEqual(await counted(), ["none", "a little"], "nobody says it here, but somebody at another clinic may");
    await page.selectOption('[aria-label="Before"]', { label: "Nobody asked" });
    assert.equal(await page.getByRole("button", { name: "a little" }).count(), 0);
    assert.deepEqual(await counted(), ["none"]);
    await page.selectOption('[aria-label="Afterwards"]', { label: "Pain after (3 answers)" });
    await until(
      page,
      "choices",
      "The catalogue will have the numbers from 3 to 7. If the scale is longer, add the rest there.",
    );
  },
);

/** Presses "Save" for a file and reads it. */
async function saved(page, name) {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: `Save ${name}` }).click(),
  ]);
  return readFile(await download.path(), "utf8");
}
const fileOf = (name, content) => ({
  name,
  mimeType: name.endsWith(".json") ? "application/json" : "text/csv",
  buffer: Buffer.from(content, "latin1"),
});

test("no figure is shown before the page has asked about a slip and about a 9", { skip }, async (t) => {
  const page = await open(t, { expected: REFUSED });
  const people = [
    ...Array(30).fill("0;no trouble"),
    ...Array(20).fill("2;no trouble"),
    ...Array(19).fill("3;a lot of trouble"),
    "3;a lot of truoble",
    ...Array(10).fill("9;a lot of trouble"),
  ];
  await page.setInputFiles(
    "[data-picker]",
    fileOf("own.csv", `Pain before;Stairs after\n${people.join("\n")}\nTotal;80\n`),
  );
  await until(page, "opened", "80 people, 2 columns");
  await until(page, "notes", 'Line 82 begins with "Total"');
  await page.selectOption('[aria-label="Afterwards"]', { label: "Pain before (4 answers)" });
  await page.selectOption('[aria-label="First thing that makes people alike"]', { label: "Stairs after (3 answers)" });
  await page.getByRole("button", { name: "0 30" }).click();
  await until(
    page,
    "leaves",
    "2 questions about your file are still open. Answer them first, or the figure may be wrong.",
  );
  assert.deepEqual(
    [await page.locator("[data-mine]").textContent(), await page.locator("[data-give]").textContent()],
    ["", ""],
  );

  const about = (text) => page.getByRole("group", { name: text });
  await about('10 people have "9", far away from the other numbers. Does it mean that somebody did not answer?')
    .getByRole("button", { name: "Yes, no answer" })
    .click();
  await until(page, "leaves", "One question about your file is still open. Answer it first");
  await about('"a lot of truoble" looks like a slip of "a lot of trouble". Is it the same?')
    .getByRole("button", { name: "Yes, the same" })
    .click();
  await until(page, "mine", "30 of 70 people gave an answer that counts");
  assert.deepEqual(JSON.parse(await saved(page, "words.json")), {
    columns: {},
    answers: { "Pain before": { 9: "" }, "Stairs after": { "a lot of truoble": "a lot of trouble" } },
  });
  const catalogue = JSON.parse(await saved(page, "catalogue.json"));
  assert.ok(!catalogue.noAnswer.includes("9"), "a 9 can be a good number at another clinic, or in the next column");
  assert.deepEqual(catalogue.traits["stairs-after"].bins, ["no trouble", "a lot of trouble", "?"]);

  await about("far away").getByRole("button", { name: "No, it is a number like the others" }).click();
  await until(page, "mine", "30 of 80 people");
});

test(
  "a hospital with other words works with its group's catalogue, and the kit counts the same with the page's file",
  { skip },
  async (t) => {
    const page = await open(t, { expected: REFUSED });
    const question = {
      id: "stairs",
      name: "Stairs",
      after: "Stairs after",
      before: "Stairs before",
      levels: ["no trouble", "some trouble", "cannot do it"],
      counted: ["no trouble"],
      traits: ["now", "age"],
    };
    const catalogue = {
      traits: {
        now: { bins: ["no trouble", "some trouble", "cannot do it", "?"] },
        age: {
          bins: ["69 or less", "70 or more", "?"],
          column: "Age",
          map: { "69 or less": ["61", "65"], "70 or more": ["72", "80"] },
        },
      },
      questions: [question],
    };
    const people = [
      "61;geht nicht;kein Problem",
      "65;etwas M\u00fche;kein Problem",
      "72;geht nicht;etwas M\u00fche",
      "80;geht nicht;geht nicht",
      "72;k.A.;kein Problem",
      "61;geht nicht;kien Problem",
      "65;etwas M\u00fche;",
    ];
    const own = `Age;Treppe vorher;Treppe nachher\n${people.join("\n")}\n`;

    // It may come before the own file, and one that is broken is no harm to a file that is open.
    await page.setInputFiles("[data-picker]", fileOf("catalogue.json", JSON.stringify(catalogue)));
    await until(page, "problem", "catalogue.json is your group's catalogue. Now drop your own file here.");
    await page.setInputFiles("[data-picker]", fileOf("klinik.csv", own));
    await until(page, "opened", "7 people, 3 columns");
    await until(page, "group", "catalogue.json is your group's catalogue.");
    await page.setInputFiles("[data-picker]", fileOf("desk.public.json", JSON.stringify({ code: "NORTH" })));
    await until(
      page,
      "group",
      "desk.public.json is no catalogue that the kit can use. The catalogue has no questions.",
    );
    await until(page, "leaves", "2 questions about your file are still open."); // the ages have the same name in both

    await page.selectOption('[aria-label="Your column for Stairs before"]', { label: "Treppe nachher" });
    await page.selectOption('[aria-label="Your column for Stairs after"]', { label: "Treppe nachher" });
    await until(
      page,
      "choices",
      'You also chose "Treppe nachher" for "Stairs before". Each column can stand for one only.',
    );
    await page.selectOption('[aria-label="Your column for Stairs before"]', { label: "Treppe vorher" });
    const means = async (own, theirs) =>
      page.getByLabel(`What "${own}" means`, { exact: true }).first().selectOption({ label: theirs });
    await means("kein Problem", "no trouble");
    await means("etwas M\u00fche", "some trouble");
    await means("geht nicht", "cannot do it");
    await until(page, "leaves", "One question about your file is still open."); // a word in both columns is asked about once
    await means("kien Problem", "no trouble");
    await until(page, "mine", "of 6 people gave an answer that counts");
    assert.equal(await page.getByRole("button", { name: "Save catalogue.json" }).count(), 0, "the group has it");

    const answers = parseCsv(await saved(page, "answers.csv"));
    assert.deepEqual(
      [[...answers.columns.keys()], answers.rows[0]],
      [
        ["Stairs after", "Stairs before", "Age"],
        ["no trouble", "cannot do it", "61"],
      ],
      "any desk can read this file, with the catalogue's words",
    );
    const words = parseWords(await saved(page, "words.json"), catalogue);
    assert.deepEqual(words.columns, { "Stairs after": "Treppe nachher", "Stairs before": "Treppe vorher" });
    assert.equal(words.answers["Stairs before"]["k.A."], "", "no catalogue has every word for no answer");
    const sheet = inTheirWords({ name: "klinik.csv", ...parseCsv(own) }, words),
      counts = tally(catalogue, question, [rowsToCount(catalogue, sheet, "KLINIK")]);
    const { can, people: answered } = answerFrom(layoutOf(catalogue, question), counts).everyone;
    assert.deepEqual([can, answered], [4, 6]);
    assert.match(await text(page, "mine"), /^4\s+of 6 people/);

    await page.getByRole("button", { name: "Work without it" }).click();
    await until(page, "group", "Does your group have a catalogue already?");
    assert.equal(await page.locator('[aria-label="Afterwards"]').count(), 1);
  },
);

test("numbers and capital letters are no proof that two hospitals mean the same", { skip }, async (t) => {
  const page = await open(t, { expected: REFUSED });
  const scale = (id, after, levels, counted) => ({ id, after, levels, counted, traits: [] });
  const catalogue = {
    questions: [
      scale("pain", "Pain after", ["0", "1", "2", "3"], ["0", "1"]),
      scale("stairs", "Stairs after", ["no trouble", "some trouble"], ["no trouble"]),
    ],
  };
  const own = `Pain after,Stairs after\n${"3,No trouble\n3,No Trouble\n2,Some trouble\n0,Some trouble\n1,no trouble\n".repeat(10)}`;
  await page.setInputFiles("[data-picker]", [
    fileOf("catalogue.json", JSON.stringify(catalogue)),
    fileOf("own.csv", own),
  ]);
  await until(page, "opened", "50 people, 2 columns");
  await until(page, "leaves", "4 questions about your file are still open."); // the scale, and three spellings
  await page
    .getByRole("group", { name: "3 answers differ from the catalogue's only in capital letters" })
    .getByRole("button", { name: "Yes, all the same" })
    .click();
  const numbers = page.getByRole("group", {
    name: "The catalogue has the numbers from 0 to 3 here, and 0 and 1 count. Does each number mean the same in your file?",
  });
  await numbers.getByRole("button", { name: "Yes, the same" }).click();
  await until(page, "leaves", "2 tables, one for each question. This one has 4 squares");
  assert.match(await text(page, "mine"), /^40 of 100\s+20 of 50 people/);

  await numbers.getByRole("button", { name: "No, they mean something else" }).click();
  await until(page, "leaves", "4 questions about your file are still open.");
  assert.equal(
    await page.locator("[data-mine]").textContent(),
    "",
    "no figure as long as the scale may run the other way",
  );
  for (const number of [0, 1, 2, 3])
    await page.getByLabel(`What "${number}" means`, { exact: true }).selectOption({ label: String(3 - number) });
  await until(page, "mine", "30 of 50 people");
  await until(page, "choices", "In your group's words: 0 20, 1 10, 2 10, 3 10.");
  await page.selectOption('[aria-label="Question"]', { label: "Stairs after" });
  await until(page, "mine", "30 of 50 people");
  assert.deepEqual(JSON.parse(await saved(page, "words.json")).answers["Pain after"], {
    0: "3",
    1: "2",
    2: "1",
    3: "0",
  });
});

test(
  "a file with a row for each survey is counted by patients, and the page writes down what the kit has to know",
  { skip },
  async (t) => {
    const page = await open(t, { expected: REFUSED }),
      us = (name) => readFile(new URL(`../../kit/examples/knees-us/${name}`, import.meta.url), "utf8");
    await page.setInputFiles("[data-picker]", fileOf("midwest.csv", await us("made-up-midwest.csv")));
    await until(page, "opened", "420 people in 703 rows");
    await until(
      page,
      "visits",
      '283 of 420 patients in "MRN" have more than one row, and "Survey" tells them apart. So we put the rows of each patient together.',
    );
    assert.match(await text(page, "notes"), /We made a column "Age" from "DOB" and "Surgery Date"\./);
    const [then, now] = ["Rows from before", "Rows from after"].map((name) => page.getByLabel(name, { exact: true }));
    const chosen = async () => Promise.all([then, now].map((list) => list.locator("option:checked").innerText()));
    assert.deepEqual(await chosen(), ["Pre-op (420 rows)", "Post-op 1 year (283 rows)"]);
    await then.selectOption({ label: "Post-op 1 year (283 rows)" });
    assert.deepEqual(
      await chosen(),
      ["Post-op 1 year (283 rows)", "Pre-op (420 rows)"],
      "no time can be before and after",
    );
    await then.selectOption({ label: "Pre-op (420 rows)" });
    await page.getByRole("button", { name: "No, each row is one person" }).click();
    await until(page, "opened", "703 people, ");
    await page.getByRole("button", { name: "Put the rows of each patient together" }).click();
    await until(page, "opened", "420 people in 703 rows");

    await page.setInputFiles("[data-picker]", fileOf("catalogue.json", await us("catalogue.json")));
    for (const topic of ["Chair", "Stairs", "Floor"]) {
      await page.selectOption(`[aria-label="Your column for ${topic}, after"]`, { label: `Knee ${topic}, after` });
      assert.equal(
        await page
          .getByLabel(`Your column for ${topic}, before`, { exact: true })
          .locator("option:checked")
          .innerText(),
        `Knee ${topic}, before`,
        "the other one comes by itself",
      );
    }
    for (const missing of await page.getByLabel('What "9999" means', { exact: true }).all())
      await missing.selectOption({ label: "No answer" });
    for (const same of await page.getByRole("button", { name: "Yes, the same" }).all()) await same.click();
    await until(page, "mine", "people gave an answer that counts");
    assert.deepEqual(
      JSON.parse(await saved(page, "words.json")),
      JSON.parse(await us("words-midwest.json")),
      "the example's own file",
    );
    assert.equal(parseCsv(await saved(page, "answers.csv")).rows.length, 420);
  },
);

test("the answers can be put in order, from best to worst", { skip }, async (t) => {
  const page = await open(t, { expected: REFUSED });
  await page.setInputFiles(
    "[data-picker]",
    fileOf(
      "own.csv",
      `Sex,Stairs after\n${"f,some trouble\nm,some trouble\nf,some trouble\nm,cannot do it\nf,cannot do it\nm,no trouble\n".repeat(10)}`,
    ),
  );
  await until(page, "opened", "60 people");
  await page.selectOption('[aria-label="Afterwards"]', { label: "Stairs after (3 answers)" });
  await page.getByRole("button", { name: "no trouble 10" }).click();
  assert.deepEqual(
    JSON.parse(await saved(page, "catalogue.json")).questions[0].levels,
    ["some trouble", "cannot do it", "no trouble"],
    "the most frequent one first",
  );
  await page.getByRole("button", { name: "Put them in order" }).click();
  await until(page, "choices", "Press the best answer first");
  await page.getByRole("button", { name: "no trouble", exact: true }).click();
  await page.getByRole("button", { name: "some trouble", exact: true }).click();
  await until(page, "choices", "From best to worst.");
  const { levels, counted } = JSON.parse(await saved(page, "catalogue.json")).questions[0];
  assert.deepEqual([levels, counted], [["no trouble", "some trouble", "cannot do it"], ["no trouble"]]);
});

test(
  "a file with too many people in one square gets a sentence, and another choice brings the table back",
  { skip },
  async (t) => {
    const page = await open(t, { expected: REFUSED });
    await page.setInputFiles("[data-picker]", {
      name: "large.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(`Pain after,Sex\n${"low,f\nlow,m\nlow,m\n".repeat(12_000)}high,f\n`),
    });
    await until(page, "opened", "36,001 people, 2 columns");
    await page.getByRole("button", { name: "low 36,000" }).click();
    await until(
      page,
      "leaves",
      '36,000 people here are alike in everything that "pain-after" compares. A table has room for 32,767 such people. Compare people by one more trait',
    );
    assert.deepEqual(
      [await page.locator("[data-give]").textContent(), await page.locator("[data-mine]").textContent()],
      ["", ""],
      "no files that the kit would refuse",
    );
    await page.selectOption('[aria-label="First thing that makes people alike"]', { label: "Sex (2 answers)" });
    await until(
      page,
      "leaves",
      '24,000 people here are alike in everything that "pain-after" compares. The total of a region has room for 49,151',
    );
    await page.setInputFiles("[data-picker]", {
      name: "half.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(`Pain after,Sex\n${"low,f\nlow,m\nlow,m\n".repeat(6000)}high,f\n`),
    });
    await until(page, "opened", "18,001 people, 2 columns");
    await page.getByRole("button", { name: "low 18,000" }).click();
    await page.selectOption('[aria-label="First thing that makes people alike"]', { label: "Sex (2 answers)" });
    await until(page, "leaves", "One table with 6 squares");
  },
);

test("a count that takes longer doesn't overwrite what was chosen after it", { skip }, async (t) => {
  const page = await open(t, { expected: REFUSED });
  await page.setInputFiles("[data-picker]", {
    name: "a.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(`Pain after,Age\n${"low,61\nlow,62\nlow,63\nhigh,64\n".repeat(25)}`),
  });
  await until(page, "opened", "100 people, 2 columns");
  await page.selectOption('[aria-label="Afterwards"]', { label: "Pain after (2 answers)" });
  const low = page.getByRole("button", { name: "low 75" }),
    high = page.getByRole("button", { name: "high 25" });
  await low.click();
  await until(page, "mine", "75 of 100 people");

  await page.evaluate(() => {
    // the next count stops in the middle until it is let go
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    crypto.subtle.digest = async (...bytes) => {
      if (window.hold)
        await new Promise((resolve) => {
          window.hold = false;
          window.letGo = resolve;
        });
      return digest(...bytes);
    };
  });
  const clickSlowly = async (button) => {
    await page.evaluate(() => {
      window.hold = true;
    });
    await button.click();
    await page.waitForFunction(() => window.letGo);
  };
  const letGo = async () => {
    await page.evaluate(() => {
      window.letGo();
      window.letGo = null;
    });
    await page.waitForTimeout(300);
  };
  await clickSlowly(high); // now both count
  await low.click(); // and now only the high ones
  await until(page, "mine", "25 of 100 people");
  await letGo();
  assert.match(await text(page, "mine"), /25 of 100 people/);

  await clickSlowly(low);
  await page.setInputFiles("[data-picker]", { name: "b.csv", mimeType: "text/csv", buffer: Buffer.from("just words") });
  await until(page, "problem", "We found only one column.");
  await letGo();
  assert.deepEqual([await text(page, "leaves"), await page.locator("[data-mine]").textContent()], ["Nothing yet.", ""]);
});

test("a file can be dropped anywhere, and what is no table is named for what it is", { skip }, async (t) => {
  const page = await open(t, { expected: REFUSED });
  const drop = (files) =>
    page.evaluate((files) => {
      const dataTransfer = new DataTransfer();
      for (const { name, content } of files) dataTransfer.items.add(new File([content], name));
      for (const kind of ["dragover", "drop"])
        document
          .querySelector("h1")
          .dispatchEvent(new DragEvent(kind, { dataTransfer, bubbles: true, cancelable: true }));
    }, files);
  const isSaid = () => page.locator("[data-leaves]").evaluate((one) => one.ariaLive !== "off");
  assert.equal(await isSaid(), true);
  await drop([
    { name: "a.csv", content: "A,B\n1,2\n" },
    { name: "b.csv", content: "A,B\n1,2\n" },
  ]);
  await until(
    page,
    "problem",
    "Please drop one file at a time, or your file together with your group's catalogue. Are before and after in two files?",
  );
  assert.equal(await isSaid(), false, "whoever listens hears what is wrong, and not Nothing yet before it");
  await drop([{ name: "report.csv", content: "%PDF-1.7" }]);
  await until(page, "problem", "This is a PDF.");
  assert.equal(await page.evaluate(() => document.activeElement.dataset.problem), "", "the sentence has the focus");
  await drop([{ name: "answers.csv", content: `Age,Pain after\n${"61,low\n62,high\n".repeat(40)}` }]);
  await until(page, "opened", "80 people, 2 columns");
  assert.equal(await isSaid(), true);
  assert.equal(
    await page.locator('[aria-label="Afterwards"]').evaluate((select) => select.selectedOptions[0].textContent),
    "Pain after (2 answers)",
  );
  await drop([{ name: "nonsense.csv", content: "just words" }]);
  await until(page, "problem", "We found only one column.");
  assert.equal(await text(page, "leaves"), "Nothing yet.");
});

test("everything but the call works without a connection", { skip }, async (t) => {
  const page = await open(t, { expected: /Content Security Policy|ERR_INTERNET_DISCONNECTED|Failed to load resource/ });
  await everyFont(page);
  await page.context().setOffline(true);
  for (const door of await page.locator(".door").all()) await door.click();
  await until(page, "number", "76");
  await page.click("[data-messy]");
  await until(page, "leaves", "One table with 80 squares");
  await page.getByRole("tab", { name: "Add up" }).click();
  await until(page, "output", "76 of 100");
  await page.click("[data-ask-now]");
  await until(page, "answer", "You opened a file, so your browser lets this page call nobody any more.");
});

test("the seven steps are tabs that work with the arrow keys", { skip }, async (t) => {
  const page = await open(t);
  await page.getByRole("tab", { name: "Keys" }).focus();
  const seen = new Set(),
    safe = [];
  for (let step = 0; step < 7; step += 1) {
    seen.add(await text(page, "command"));
    if (await text(page, "safe")) safe.push(await page.evaluate(() => document.activeElement.textContent));
    assert.equal(
      await page.getByRole("tabpanel").getAttribute("aria-labelledby"),
      await page.evaluate(() => document.activeElement.id),
    );
    await page.keyboard.press("ArrowRight");
  }
  assert.equal(seen.size, 7);
  assert.deepEqual(safe, ["Publish"], "there it says what a clinic can show, and what not");
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Keys", "back at the start");
});

test("the calculator shows what noise costs", { skip }, async (t) => {
  const page = await open(t);
  const width = async () => {
    const [low, high] = (await text(page, "range")).split("to").map(Number);
    return high - low;
  };
  await page.getByRole("button", { name: "None" }).click();
  const without = await width();
  assert.equal(await text(page, "worth"), "The answer is as sharp as it can be.");
  assert.match(await text(page, "own"), /only if all agree/);
  await page.getByRole("button", { name: "20", exact: true }).click();
  assert.ok((await width()) > without);
  assert.match(await text(page, "hides"), /off by about 20 people/);
  assert.match(await text(page, "own"), /For its patients it is then \d+ of 100 times\.$/);
});

test(
  "a real call goes to a hospital's desk on another site, and both messages are shown word for word",
  { skip },
  async (t) => {
    const page = await open(t);
    const before = world.asked.length;
    await page.click("[data-ask-now]");
    await until(page, "about-answer", "The desk sends a reference, never a number.");
    const [request, reply] = [JSON.parse(await text(page, "request")), JSON.parse(await text(page, "reply"))];
    assert.deepEqual([request.type, request.name, reply.id, reply.ok], ["execute", "how_did_it_go", request.id, true]);
    assert.match(reply.value.report, /^\[[A-Z0-9]+:[a-z0-9-]+\]/);
    assert.doesNotMatch(reply.value.report, /\d+ of 100/, "a desk never sends a number");
    assert.match(await text(page, "answer"), /\d+ of 100 people operated on at /);
    const [, from, to] = (await text(page, "from")).match(/^From (\S+) to (\S+)$/);
    assert.equal(`http://${from}`, world.origins.main);
    assert.ok(Object.values(world.origins.desks).includes(`http://${to}`), to);
    assert.ok(
      world.asked
        .slice(before)
        .some((line) => line.includes("/bridge/action-bridge.html") && !line.includes(world.origins.main)),
      "the other site was asked for its bridge",
    );
  },
);

/** Lets every hospital's desk answer with `told.value` instead of what its own page would say. */
const answerWith = (page, told) =>
  page.context().route(
    ({ origin, pathname }) => origin !== world.origins.main && pathname === "/bridge/bridge-actions.js",
    (route) =>
      route.fulfill({
        contentType: "text/javascript",
        body: `export const registerActions = ({ register }) => register({
    name: "how_did_it_go", description: "Looks something up.", effect: "read", availability: "bridge", callerOrigins: ["*"],
    inputSchema: { type: "object", properties: { joint: { type: "string" }, about: { type: "string" } }, required: ["about"], additionalProperties: false },
    execute: async () => (${JSON.stringify(told.value)}),
  });`,
      }),
  );

test("a desk can only speak for itself: a reference to anything else has no effect", { skip }, async (t) => {
  const page = await open(t),
    told = {};
  await answerWith(page, told);
  const [code, other] = await page.$$eval("#whom optgroup", (regions) =>
    regions.slice(0, 2).map((region) => region.querySelector("option").value),
  );
  await page.selectOption("#whom", code);
  await page.selectOption("#what", "knee-kneel");
  const ask = async (value, words) => {
    told.value = value;
    await page.click("[data-ask-now]");
    await until(page, "answer", words);
  };
  const report = (reference) => ({
    found: true,
    report: `[${reference}] shows how "Kneel down" went for people operated on here.`,
  });
  for (const value of [
    report(`${other}:knee-kneel`),
    report(`${code}:knee-stairs`),
    report("NOPE:knee-kneel"),
    { found: false, report: "Nobody was asked about this." },
    { found: true },
    { report: 5 },
    "yes",
    null,
  ]) {
    await ask(value, "The desk could not answer.");
    assert.match(
      await text(page, "about-answer"),
      /^It sent something else than a reference to its own figure for this question\./,
      JSON.stringify(value),
    );
  }
  await ask(report(`${code}:knee-kneel`), "of 100 people operated on at");
});

test("an answer that comes too late does not stand under another question", { skip }, async (t) => {
  const page = await open(t);
  // The desk's page reads own.json to find the reference. Then this page reads it, for the figure.
  for (const isLate of [(frame) => frame !== page.mainFrame(), (frame) => frame === page.mainFrame()]) {
    let letGo, hold;
    const free = new Promise((resolve) => {
        letGo = resolve;
      }),
      held = new Promise((resolve) => {
        hold = resolve;
      });
    await page.route("**/own.json", async (route) => {
      if (isLate(route.request().frame())) {
        hold();
        await free;
      }
      await route.continue();
    });
    await page.selectOption("#what", "knee-kneel");
    await page.click("[data-ask-now]");
    await held;
    await page.selectOption("#what", "hip-stairs");
    const came = page.waitForResponse("**/own.json");
    letGo();
    await came;
    await page.waitForTimeout(300);
    assert.equal(await text(page, "answer"), "Nothing yet. Press Ask.");
    assert.equal(await text(page, "reply"), "");
    await page.unroute("**/own.json");
  }
});

test("all of England is asked in the visitor's own words, and they stay in the browser", { skip }, async (t) => {
  const page = await open(t);
  await page.getByRole("button", { name: "All of England", exact: true }).click();
  assert.ok((await page.locator("#what").isHidden()) && (await page.locator("#words").isVisible()));
  assert.equal(JSON.parse(await text(page, "request")).args.request, await page.inputValue("#words"));
  const before = world.asked.length;
  await page.click("[data-ask-now]");
  await until(page, "about-answer", "finished sentences");
  const { value } = JSON.parse((await text(page, "reply")).replace(AGAIN, '""'));
  assert.match(
    value.reply,
    /\d+ of 100 women with a disability/,
    "the figure is for people like the one in the question",
  );
  assert.ok(value.reply.startsWith(await text(page, "answer")));

  await page.fill("#words", "Zebedee asks about a shoulder.");
  assert.equal(await text(page, "reply"), "", "an old reply does not stand under a new question");
  assert.equal(JSON.parse(await text(page, "request")).args.request, "Zebedee asks about a shoulder.");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await until(page, "about-answer", "finished sentences");
  assert.match(
    await text(page, "answer"),
    /^(?!.*of 100).*\bknee\b/,
    "nothing was counted for a shoulder, and it says so",
  );
  const asked = world.asked.slice(before);
  assert.ok(
    asked.length > 0 && asked.every((line) => line.startsWith("GET ") && !/mother|zebedee|shoulder/i.test(line)),
    asked.join("\n"),
  );

  await page.fill("#words", "  ");
  await page.click("[data-ask-now]");
  assert.equal(await text(page, "answer"), "Please write a question first.");
  assert.equal(await page.evaluate(() => document.activeElement.id), "words");

  await page.getByRole("button", { name: "One hospital" }).click();
  assert.equal(JSON.parse(await text(page, "request")).name, "how_did_it_go", "and back to the hospital");
});

test(
  "whoever wants to add our agent can see a made-up garden club do it first, at the address where that is",
  { skip },
  async (t) => {
    const page = await open(t),
      club = page.locator("#add").getByRole("link", { name: "See a made-up garden club do it" });
    await club.waitFor();
    assert.equal(await club.evaluate(({ href }) => new URL(href).origin), world.stranger);
  },
);

test("a stranger's site gets the same answers from the addresses that the page gives to copy", { skip }, async (t) => {
  const page = await open(t, { permissions: ["clipboard-read", "clipboard-write"] });
  const copied = async (whose) => {
    await page.getByRole("button", { name: `Copy ${whose}`, exact: true }).click();
    await page.getByRole("button", { name: `Copied ${whose}`, exact: true }).waitFor();
    return page.evaluate(() => navigator.clipboard.readText());
  };
  const england = await copied("the address for all of England"),
    desk = await copied("the address of this hospital's desk");
  // Windows keeps line ends of its own on the clipboard.
  assert.equal(
    (await copied("what to tell your agent")).replaceAll("\r\n", "\n"),
    await page.locator("[data-tell]").textContent(),
  );
  assert.equal(england, `${world.origins.main}/people_like`);
  assert.match(desk, /^http:\/\/localhost:\d+\/[a-z0-9]+\/desk$/);
  for (const address of [england, desk]) {
    const { networks } = await (await fetch(new URL("agent-manifest.json", address))).json();
    assert.ok(
      networks.some(({ name }) => name === address.split("/").at(-1)),
      `${address} is in its site's list of agents`,
    );
  }
  const stranger = await page.context().newPage();
  await stranger.goto(world.stranger);
  const ask = (address, name, args) =>
    stranger.evaluate(
      async ([address, name, args]) => {
        const { ActionBridgeClient } = await import("/runtime/action-transport.js");
        const client = new ActionBridgeClient(new URL("bridge/action-bridge.html", address).href);
        await client.connect();
        const value = await client.request("execute", { name, args, requestId: crypto.randomUUID(), slyData: {} });
        client.dispose();
        return value;
      },
      [address, name, args],
    );
  assert.match(
    (await ask(england, "count_people_like", { request: "How many people can kneel after a new knee?" })).reply,
    /\d+ of 100 people/,
  );
  const { report } = await ask(desk, "how_did_it_go", { joint: "knee", about: "kneel" });
  assert.match(
    report,
    /\]\(http:\/\/localhost:\d+\/[a-z0-9]+\/#knee-kneel\)/,
    "a desk sends a link to that place on its own page",
  );
  assert.doesNotMatch(report, /\d+ of 100/, "and no figure without what is usual");
});

test(
  "when the page opens it says nothing by itself, and after a press it says what has changed",
  { skip },
  async (t) => {
    const page = await open(t);
    await until(page, "hides", "people");
    const speaking = () =>
      page
        .locator("[role=status]:not([aria-live=off])")
        .evaluateAll((all) => all.map((one) => one.textContent.trim()).filter(Boolean));
    assert.deepEqual(await speaking(), ["Drop it here.", "Nothing yet."]); // they are in the page before any script runs, so nobody hears them come
    await page.getByRole("button", { name: "None", exact: true }).click();
    const said = await speaking();
    assert.ok(said.length > 2);
    assert.ok(
      said.some((words) => /^Totals are exact\..*only if all agree/s.test(words)),
      "both sentences about the noise are heard together",
    );
  },
);

test("a part that can't load says so, and the others go on", { skip }, async (t) => {
  await ready();
  const context = await browser.newContext({ reducedMotion: "reduce" });
  atEnd(t, () => context.close());
  const page = await context.newPage();
  await page.route("**/catalogue/facts.json", (route) => route.fulfill({ status: 404 }));
  await page.route("**/epoch.json", (route) => route.abort());
  await page.goto(`${world.origins.main}/kit/`);
  await until(page, "hides", "This part did not load. Please load the page again.");
  await page.waitForFunction(() => document.querySelector("[data-answer]").textContent !== "");
  assert.match(
    await text(page, "answer"),
    /^The list of desks can't be loaded.* load the page again\.$/,
    "the sentence comes from the part that knows what is missing",
  );
  for (const door of await page.locator(".door").all()) await door.click();
  await until(page, "number", "76");
});

for (const width of [390, 320, 260, 195]) {
  // the last one is a phone with everything twice as large
  test(
    `nothing is wider than a window of ${width} pixels, and every control is large enough for a thumb`,
    { skip },
    async (t) => {
      const page = await open(t, { width, height: 844, expected: REFUSED, hasTouch: true });
      const over = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      for (const door of await page.locator(".door").all()) await door.tap();
      await until(page, "number", "76");
      await page.click("[data-ask-now]");
      await until(page, "about-answer", "The desk sends a reference");
      assert.equal(await over(), 0);
      await page.click("[data-messy]");
      await until(page, "leaves", "One table");
      for (const tab of await page.getByRole("tab").all()) {
        await tab.click();
        assert.equal(await over(), 0, await tab.innerText());
      }
      const small = await page.evaluate(() =>
        [...document.querySelectorAll("button, select, input, a.btn, a.words")]
          .filter((control) => control.checkVisibility() && control.getBoundingClientRect().height < 44)
          .map(
            (control) =>
              `${control.textContent.trim().slice(0, 30)} ${Math.round(control.getBoundingClientRect().height)}`,
          ),
      );
      assert.deepEqual(small, []);
    },
  );
}

test("on paper there are only words, and all of them can be read without a background", { skip }, async (t) => {
  const page = await open(t, { expected: REFUSED });
  for (const door of await page.locator(".door").all()) await door.click();
  await until(page, "number", "76");
  await page.click("[data-messy]");
  await until(page, "leaves", "One table");
  await page.emulateMedia({ media: "print" });
  const { words, drawn, pale, crossed } = await page.evaluate(() => {
    const seen = [...document.querySelectorAll("body *")].filter(
      (node) => node.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !node.closest(".ears"),
    );
    const lines = seen
      .flatMap((node) =>
        [...node.childNodes]
          .filter((child) => child.nodeType === Node.TEXT_NODE && child.data.trim())
          .map((child) => {
            const range = document.createRange();
            range.selectNodeContents(child);
            return {
              node,
              words: child.data.trim().slice(0, 40),
              boxes: [...range.getClientRects()].filter(({ width }) => width > 0),
            };
          }),
      )
      .filter(({ boxes }) => boxes.length > 0);
    const isPale = ({ node }) =>
      Math.max(
        ...getComputedStyle(node)
          .color.match(/[\d.]+/g)
          .slice(0, 3),
      ) > 110;
    // The letters fill about the middle half of the height that a line has here.
    const meet = (a, b) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
      Math.abs(a.top + a.bottom - b.top - b.bottom) < (a.height + b.height) / 2;
    return {
      words: lines.length,
      drawn: seen.filter((node) => node.matches("canvas, svg, img")).map((node) => node.outerHTML.slice(0, 60)),
      pale: lines.filter(isPale).map(({ words }) => words),
      crossed: lines.flatMap((one, i) =>
        lines
          .slice(i + 1)
          .filter((other) => one.boxes.some((a) => other.boxes.some((b) => meet(a, b))))
          .map((other) => `${one.words} / ${other.words}`),
      ),
    };
  });
  assert.ok(words > 100, `only ${words} pieces of text are printed`);
  assert.deepEqual(drawn, [], "the pictures are placed for the window, so on paper they would lie across the words");
  assert.deepEqual(pale, []);
  assert.deepEqual(crossed, [], "words lie on top of each other");
});

test("a desk that is down is a sentence, not a broken page", { skip }, async (t) => {
  const page = await open(t, { expected: /ERR_CONNECTION_REFUSED|Failed to load resource|chrome-error/ });
  await world.turnOff(await text(page, "desk"));
  await page.click("[data-ask-now]");
  await page.waitForFunction(
    () => /No reply|could not answer/.test(document.querySelector("[data-answer]").textContent),
    null,
    { timeout: 15_000 },
  );
  assert.match(await text(page, "about-answer"), /Try again in a minute, or ask another one/);
});
