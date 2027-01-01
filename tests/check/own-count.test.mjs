// Experiment 3: NHS England's files are counted in the browser and compared with what the hidden
// tables add up to. First our copies of them, then originals of the reader's own, also ones that are
// wrong, cut short or changed. Whoever comes from an answer gets their own figure counted again.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { before, test } from "node:test";
import { ATTACK, GOAL as EXAMPLE } from "../../sites/main/check/js/example.js";
import { inRoot, readJson } from "../../tools/files.mjs";
import { faults as faultsIn, NONE } from "./helpers/layout.mjs";
import { canPause, openPage, sites, skip, textOf, untilText } from "./helpers/page.mjs";

const world = sites();
const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));
const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
const { files: SOURCES } = await readJson(inRoot("tools", "sources.json"));
const ALL = facts["cells-compared"].text;
const pathOf = (name) => inRoot("data", "raw", name);
/** "knee 2022/23" */
const nameOf = ({ joint, year }) => `${joint} ${year.replace("-", "/")}`;
const EVERY = SOURCES.map(({ file }) => pathOf(file));
const file = (name, content) => ({ name, mimeType: "text/csv", buffer: Buffer.from(content) });
const COPIES = /^GET http:\/\/localhost:\d+\/check\/files\//;
const allEqual = (rest) => new RegExp(`^${ALL} compared, ${ALL} equal\\. ${rest}`);
let knee; // the text of a knee file, for changing it

before(async () => {
  if (!skip) knee = await readFile(pathOf("knee2324.csv"), "utf8");
});
const said = (page) => textOf(page, "#count [data-status]");
async function open(t, options) {
  const page = await openPage(t, world.site, { hash: "#count", ...options });
  await page.waitForSelector("#count [data-choose]:not(.soon)");
  return page;
}

/** Does something, and waits until the page says how the count went. */
async function after(page, act) {
  await page.evaluate(() => {
    document.querySelector("#count [data-aloud]").textContent = "";
  });
  await act();
  await untilText(page, "#count [data-aloud]", /./, 60_000);
  await page.waitForSelector('#count [data-choose]:not([aria-disabled="true"])');
  return said(page);
}
const countCopies = (page) => after(page, () => page.click("#count [data-choose]"));
const choose = (page, files) => after(page, () => page.setInputFiles("#count [data-files]", files));
const tiles = (page) =>
  page
    .locator("#count [data-sources] li")
    .allInnerTexts()
    .then((all) => all.map((text) => text.replace(/\s+/g, " ").trim()));
/** "56,925 compared, 56,923 equal" as two numbers. */
const totals = (words) =>
  /^([\d,]+) compared, ([\d,]+) equal\./
    .exec(words)
    .slice(1)
    .map((number) => Number(number.replaceAll(",", "")));
const copyOf = (source) => `${world.site.url}/check/files/${source.file}.gz`;

test("one press counts our copies, and every number of all the desks is equal", { skip }, async (t) => {
  const page = await open(t);
  assert.match(
    await said(page),
    new RegExp(`^One press counts NHS England's files for ${facts.years.text} years, here in your browser`),
  );
  assert.match(await textOf(page, "#count .press small"), /^Our copies, \d\.\d MB\.$/);
  await page.waitForLoadState("networkidle");
  const start = world.site.asked.length;
  assert.match(
    await countCopies(page),
    allEqual(
      "Counted in your browser in \\d+\\.\\d seconds and compared with the desks' tables\\. Our copies could be wrong, though\\. Get any of the originals and drop it on this page\\.$",
    ),
  );
  assert.equal(
    await textOf(page, "#count [data-aloud]"),
    await said(page),
    "a screen reader hears what the others read",
  );
  const all = await tiles(page);
  assert.equal(all.length, SOURCES.length);
  for (const tile of all)
    assert.match(tile, /^(?:Knee|Hip), \d{4}\/\d\d [\d,]+ records Original ?, (?:Knee|Hip), \d{4}\/\d\d \d\.\d MB$/);
  assert.ok(await page.locator("#count [data-differences]").isHidden());
  // Whatever was fetched while counting came in, and nothing went out.
  const asked = world.site.asked.slice(start);
  assert.equal(asked.filter((line) => COPIES.test(line)).length, SOURCES.length);
  assert.deepEqual(
    asked.filter(
      (line) =>
        !COPIES.test(line) &&
        !/^GET http:\/\/localhost:\d+\/(?:region\.json|bundles\/[a-z-]+\.bin|desks\.json|check\/js\/[a-z-]+\.js)$/.test(
          line,
        ),
    ),
    [],
  );
});

test(
  "it counts to the end although the browser has drawn nothing yet, as in a tab that nobody looks at",
  { skip },
  async (t) => {
    const page = await open(t, {
      before: async (window) => {
        await canPause(window);
        await window.addInitScript(() => globalThis.pause());
      },
    });
    assert.match(await countCopies(page), allEqual("Counted in your browser"));
    assert.equal(await textOf(page, "#count [data-choose]"), "Choose a file", "the button works again");
    await page.evaluate(() => globalThis.goOn());
    await page.waitForSelector("#count .bands li"); // now it is drawn, too
  },
);

test("the originals are listed under the addresses our numbers come from", { skip }, async (t) => {
  const page = await open(t);
  const links = await page.locator("#count [data-sources] a").evaluateAll((all) => all.map((link) => link.href));
  assert.deepEqual(links.toSorted(), SOURCES.map(({ url }) => url).toSorted());
  assert.deepEqual(
    (await tiles(page)).map((tile) => tile.split(" ")[0]),
    [...Array(SOURCES.length / 2).fill("Knee,"), ...Array(SOURCES.length / 2).fill("Hip,")],
    "the knee on the left, the hip on the right",
  );
});

test("any one original takes the place of our copy, and is compared with it to the last byte", { skip }, async (t) => {
  const page = await open(t);
  // First without counting ours before. The page fetches our copies of the others by itself.
  const [one, other] = [SOURCES.at(-1), SOURCES[0]];
  assert.match(
    await choose(page, [pathOf(one.file)]),
    allEqual(
      `Your file for ${nameOf(one)} is the same as ours to the last byte\\. Counted in your browser in \\d+\\.\\d seconds and compared with the desks' tables\\.$`,
    ),
  );
  assert.equal((await tiles(page)).filter((tile) => /yours, same as ours$/.test(tile)).length, 1);
  assert.match(
    await choose(page, [pathOf(other.file)]),
    allEqual(
      "Your files for knee \\d{4}/\\d\\d and (?:knee|hip) \\d{4}/\\d\\d are the same as ours to the last byte\\.",
    ),
    "in the order of the list",
  );
});

test("whoever has all the originals needs none of our copies", { skip }, async (t) => {
  const page = await open(t);
  const start = world.site.asked.length;
  assert.match(await choose(page, EVERY), allEqual("All your files are the same as ours to the last byte\\."));
  assert.deepEqual(
    (await tiles(page)).filter((tile) => !/yours, same as ours$/.test(tile)),
    [],
  );
  assert.deepEqual(
    world.site.asked.slice(start).filter((line) => COPIES.test(line)),
    [],
  );
});

test("a file can be dropped anywhere on the page", { skip }, async (t) => {
  const page = await open(t);
  const move = (kind) =>
    page.evaluate(
      ([kind, text]) => {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(new File([text], "knee.csv"));
        document
          .querySelector("#lie-title")
          .dispatchEvent(new DragEvent(kind, { dataTransfer, bubbles: true, cancelable: true }));
        return document.querySelector("#count").classList.contains("over");
      },
      [kind, knee],
    );
  assert.equal(await move("dragover"), true, "the place to drop it lights up");
  assert.equal(await move("drop"), false);
  await untilText(page, "#count [data-aloud]", "Your file for knee 2023/24 is the same as ours", 60_000);
});

test("nobody is asked to drop a file with a finger", { skip }, async (t) => {
  const words = async (options) => countCopies(await open(t, options));
  assert.match(await words({}), /Get any of the originals and drop it on this page\.$/);
  assert.match(
    await words({ width: 390, height: 844, isMobile: true, hasTouch: true }),
    /Get any of the originals and choose it here\.$/,
  );
});

test("one changed answer is found, and named", { skip }, async (t) => {
  const page = await open(t);
  const lines = knee.split("\r\n");
  const { before: asked, after: answered } = catalogue.questions.find(({ id }) => id === "knee-kneel");
  const [now, later, kept] = [asked, answered, catalogue.rows.column].map((name) => lines[0].split(",").indexOf(name));
  const at = lines.findIndex((line, i) => {
    const values = line.split(",");
    return i > 3000 && catalogue.rows.keep.includes(values[kept]) && values[later] === "1" && values[now] === "0";
  });
  lines[at] = lines[at].split(",").with(later, "4").join(",");
  const words = await choose(page, [file("knee.csv", lines.join("\r\n"))]);
  assert.match(words, /Your file for knee 2023\/24 is not the same as ours\./);
  const [compared, equal] = totals(words);
  assert.equal(compared - equal, 2, "one person fewer in one square, and one more in another");
  const differences = (await page.locator("#count [data-differences] li").allInnerTexts()).map((text) =>
    text.replace(/\s+/g, " "),
  );
  assert.equal(differences.length, 2);
  for (const line of differences)
    assert.match(
      line,
      /^[A-Z][A-Za-z ]+: ([\d,]+|fewer than 8) in your files(, ([\d,]+|fewer than 8) in ours| and in ours, but not the same number) .* who could not kneel down and get up again before the operation, and .* after it\.$/,
    );
  const byOne = differences
    .map((line) => /: ([\d,]+) in your files, ([\d,]+) in ours/.exec(line)?.slice(1))
    .map((both) => both && Number(both[0].replaceAll(",", "")) - Number(both[1].replaceAll(",", "")));
  assert.ok(
    byOne.every((step) => step === undefined || Math.abs(step) === 1),
    differences.join("\n"),
  );
  assert.equal((await tiles(page)).filter((tile) => /yours, not the same$/.test(tile)).length, 1);
  assert.match(await choose(page, [pathOf("knee2324.csv")]), allEqual("Your file"), "the right file takes its place");
});

test("a file that was cut short is noticed, wherever the cut is", { skip }, async (t) => {
  const page = await open(t);
  const middle = Math.floor(knee.length * 0.6);
  assert.match(
    await choose(page, [file("cut.csv", knee.slice(0, middle))]),
    /"cut\.csv" stops in the middle of its last line, so it was cut short\. Get it again\./,
  );
  const end = knee.indexOf("\r\n", middle) + 2;
  const [compared, equal] = totals(await choose(page, [file("cut.csv", knee.slice(0, end))]));
  assert.ok(equal < compared);
  assert.equal((await tiles(page)).filter((tile) => /yours, shorter than ours$/.test(tile)).length, 1);
  assert.match(await page.locator("#count [data-differences] li").last().innerText(), /^And [\d,]+ more\.$/);
});

test("other files are refused in plain words, and do no harm", { skip }, async (t) => {
  const page = await open(t);
  const start = world.site.asked.length;
  assert.match(
    await choose(page, [file("holiday.csv", "Place,Days\r\nRome,4\r\n")]),
    /^"holiday\.csv" is not one of the files listed here, or a column was taken out\./,
  );
  assert.match(await choose(page, [file("empty.csv", "")]), /^"empty\.csv" is empty\. Get it again\./);
  assert.match(
    await choose(page, [
      {
        name: "photo.png",
        mimeType: "image/png",
        buffer: Buffer.from(Array.from({ length: 5000 }, (_, i) => (i * 7919) % 256)),
      },
    ]),
    /^"photo\.png" is not one of the files/,
  );
  assert.match(
    await choose(page, [file("huge.csv", Buffer.alloc(30_000_000, "1"))]),
    /^"huge\.csv" is much larger than any of our files/,
  );
  assert.match(
    await choose(page, [file("<img src=x onerror=alert(1)>.csv", "a,b\n1,2\n")]),
    /^"<img src=x onerror=alert\(1\)>\.csv" is not one/,
    "a name is text and nothing else",
  );
  assert.match(
    await choose(page, [file("old.csv", knee.replaceAll("2023/24", "2015/16"))]),
    /^"old\.csv" is about other operations than our numbers: knee, 2015\/16\. Use one of the files listed here\./,
  );
  assert.deepEqual(
    world.site.asked.slice(start).filter((line) => COPIES.test(line)),
    [],
    "for a file that can't be used nothing is fetched",
  );
  assert.equal(await textOf(page, "#count [data-choose]"), "Count the files");
  assert.match(await countCopies(page), allEqual("Counted"));
  assert.match(
    await choose(page, [file("holiday.csv", "Place,Days\r\nRome,4\r\n")]),
    allEqual('"holiday\\.csv" is not one of the files'),
    "what was counted stays",
  );
});

test("it works by keyboard, and every block of the cloth can be read", { skip }, async (t) => {
  const page = await open(t);
  let asked = false;
  const opened = page.waitForEvent("filechooser", { timeout: 60_000 }).then((chooser) => {
    asked = true;
    return chooser;
  });
  await page.focus("#count [data-choose]");
  await after(page, () => page.keyboard.press("Enter"));
  assert.equal(asked, false, "the first press needs no file");
  assert.equal(
    await page.evaluate(() => document.activeElement.textContent),
    "Choose a file",
    "the same button now does the next thing",
  );
  await page.keyboard.press("Enter");
  const chooser = await opened;
  assert.ok(chooser.isMultiple());
  await after(page, () => chooser.setFiles(EVERY));
  assert.match(await said(page), allEqual("All your files"));
  await page.locator('#count [role=gridcell][tabindex="0"]').focus();
  const name = () => page.evaluate(() => document.activeElement.getAttribute("aria-label"));
  assert.match(await name(), /^North East Kneel down and get up again: [\d,]+ numbers, all equal\.$/);
  await page.keyboard.press("ArrowDown");
  assert.match(await name(), /^North West Kneel down and get up again: /);
  await page.keyboard.press("End");
  assert.match(await name(), /^North West .*, all equal\.$/);
});

test("without the list of the files there is nothing to count, and the page says so", { skip }, async (t) => {
  const address = `${world.site.url}/check/numbers.json`;
  world.site.faults.set(address, 404);
  t.after(() => world.site.faults.delete(address));
  const page = await openPage(t, world.site, { hash: "#count", expected: /404/ });
  await untilText(
    page,
    "#count [data-status]",
    "The list of the files can't be loaded right now. Load the page again.",
  );
  assert.equal(await page.locator("#count [data-choose]").isDisabled(), true);
  assert.match(await textOf(page, "[data-no-recipe]"), /^The formulas can't be loaded right now\./);
});

test(
  "a copy of ours that doesn't arrive, or not whole, is named, and the original does as well",
  { skip },
  async (t) => {
    const { faults } = world.site;
    const [gone, damaged] = [
      SOURCES.find(({ file }) => file === "knee2324.csv"),
      SOURCES.find(({ file }) => file === "hip2223.csv"),
    ];
    t.after(() => [gone, damaged].forEach((source) => faults.delete(copyOf(source))));
    faults.set(copyOf(gone), 503);
    const page = await open(t, { expected: /503/ });
    const [half] = totals(await countCopies(page));
    assert.match(
      await said(page),
      /Our copy of knee 2023\/24 can't be loaded right now\. Get the original from NHS England instead\./,
    );
    assert.ok(half < facts["cells-compared"].value, "only the hip can be compared");
    assert.match(await choose(page, [pathOf(gone.file)]), allEqual("Your file for knee 2023/24 is the same as ours"));

    faults.delete(copyOf(gone));
    faults.set(copyOf(damaged), (bytes) => bytes.subarray(0, bytes.length / 2));
    assert.match(await countCopies(await open(t)), /Our copy of hip 2022\/23 can't be loaded right now\./);
    faults.set(
      copyOf(damaged),
      await readFile(pathOf("hip2324.csv")).then((bytes) => {
        bytes[bytes.length - 20] ^= 1;
        return bytes;
      }),
    );
    assert.match(
      await countCopies(await open(t)),
      /Our copy of hip 2022\/23 can't be loaded right now\./,
      "another file in its place",
    );
    faults.set(copyOf(damaged), await readFile(pathOf(damaged.file)));
    assert.match(await countCopies(await open(t)), allEqual("Counted"), "some hosts unpack a file on the way");
  },
);

test("with none of our copies, one original is checked for what it can prove", { skip }, async (t) => {
  const { faults } = world.site;
  for (const source of SOURCES) faults.set(copyOf(source), 503);
  t.after(() => SOURCES.forEach((source) => faults.delete(copyOf(source))));
  const page = await open(t, { expected: /503/ });
  assert.match(
    await countCopies(page),
    /^Our copies of .* and .* can't be loaded right now\. Get the originals from NHS England instead\.$/,
  );
  assert.equal(await textOf(page, "#count [data-choose]"), "Choose a file");
  const words = await choose(page, [pathOf("knee2324.csv")]);
  assert.match(
    words,
    /^([\d,]+) checked, none larger\. Your file for knee 2023\/24 is the same as ours to the last byte\./,
  );
  assert.match(words, /As long as a year is missing, the numbers can't be equal, but none may be larger than ours\.$/);
  assert.match(await choose(page, EVERY), allEqual("All your files"));
});

test("a region that can't be reached is named, and the other eight are compared", { skip }, async (t) => {
  const { faults, origins } = world.site;
  const tables = catalogue.questions.map(({ id }) => `${origins.desks.london}/bundles/${id}.bin`);
  for (const address of tables) faults.set(address, 503);
  t.after(() => tables.forEach((address) => faults.delete(address)));
  const page = await open(t, { expected: /503/ });
  const words = await countCopies(page);
  assert.deepEqual(totals(words), Array(2).fill((facts["cells-compared"].value * 8) / 9));
  assert.match(words, /London/);
});

test(
  "without the list of the hospitals nothing can be counted, the page says so, and the next press tries again",
  { skip },
  async (t) => {
    const { faults, origins } = world.site;
    const address = `${origins.main}/desks.json`;
    faults.set(address, 503);
    t.after(() => faults.delete(address));
    const page = await open(t, { expected: /503/ });
    assert.equal(
      await countCopies(page),
      "The list of hospitals can't be loaded. Check your connection and try again.",
    );
    assert.equal(await textOf(page, "#count [data-aloud]"), await said(page));
    assert.equal(await textOf(page, "#count [data-choose]"), "Count the files");
    faults.delete(address);
    assert.match(await countCopies(page), allEqual("Counted"));
  },
);

// --- The reader's own figure --------------------------------------------------------------------------

const [BEFORE, AFTER, DISABILITY, SEX] = [
  "Knee Replacement Pre-Op Q Kneeling",
  "Knee Replacement Post-Op Q Kneeling",
  "Pre-Op Q Disability",
  "Gender",
];
/** Where the files don't say whether somebody is a woman or a man, NHS England has blanked it out, or nobody wrote it down. */
const [BLANKED, NOT_WRITTEN_DOWN] = [["*"], ["0", "X"]];
const UNKNOWN = [...BLANKED, ...NOT_WRITTEN_DOWN];
/** The example of our main page, the way its answer leaves it in this tab. */
const ABOUT = { now: "0", disability: "yes", sex: "woman" };
const SEEN = {
  question: "knee-kneel",
  about: ABOUT,
  match: ABOUT,
  people: facts["example-people"].value,
  can: facts["example-can"].value,
  leftOut: [],
};
const NAME = catalogue.questions.find(({ id }) => id === SEEN.question).name;

/** Counts lines of the knee files, with nothing of the page's code: how many people have these values, and how many of them could kneel afterwards. */
async function inFiles(values, isIn = () => true) {
  const all = { people: 0, can: 0 };
  for (const { file: name } of SOURCES.filter(({ joint }) => joint === "knee")) {
    const [headings, ...lines] = (await readFile(pathOf(name), "utf8"))
      .trim()
      .split("\r\n")
      .map((line) => line.split(","));
    const at = (heading) => headings.indexOf(heading);
    for (const line of lines) {
      if (line[at("Revision Flag")] !== "0" || !/^[0-4]$/.test(line[at(AFTER)]) || !isIn(line[at("Provider Code")]))
        continue;
      if (!Object.entries(values).every(([heading, wanted]) => wanted.includes(line[at(heading)]))) continue;
      all.people += 1;
      if (["3", "4"].includes(line[at(AFTER)])) all.can += 1;
    }
  }
  return all;
}
const text = (n) => n.toLocaleString("en-GB");
const of100 = ({ people, can }) => `${Math.round((100 * can) / people)} of 100`;

/** Puts what the main page remembers into the tab, once. The page in it can forget it like the real one. */
const remember = (shown) => (window) =>
  window.addInitScript((shown) => {
    if (top !== globalThis || sessionStorage.getItem("test-has-begun")) return;
    sessionStorage.setItem("test-has-begun", "yes");
    sessionStorage.setItem("hundred-shown", shown);
  }, JSON.stringify(shown));
/** What "Start again" on the main page does with it. */
const forget = (page) => page.evaluate(() => import("/js/page/memory.js").then(({ memory }) => memory.forget()));
const isAsk = (words) => assert.match(words, /^One press counts NHS England's files for /);
/** Nothing on the page is about a visit. */
async function isNobodys(page) {
  await page.waitForSelector("#count [data-choose]:not(.soon)");
  isAsk(await said(page));
  assert.ok(await page.locator("#count [data-known]").isHidden());
  assert.doesNotMatch(await countCopies(page), /You saw|the figure you saw|These files have/);
}

test(
  "whoever comes from an answer finds their figure there, and it is counted again from the files alone",
  { skip },
  async (t) => {
    const page = await open(t, { before: remember(SEEN) });
    assert.match(
      await said(page),
      new RegExp(
        `^You saw ${facts.example.text} for "${NAME}"\\. Is that right\\? One press counts NHS England's files for `,
      ),
    );
    assert.ok(await page.locator("#count [data-known]").isVisible(), "the page says where it knows that from");
    const hers = { [BEFORE]: ["0"], [DISABILITY]: ["1"] };
    assert.deepEqual(await inFiles({ ...hers, [SEX]: ["2"] }), { people: SEEN.people, can: SEEN.can });
    const [{ people: unknown }, { people: blanked }] = await Promise.all(
      [UNKNOWN, BLANKED].map((sexes) => inFiles({ ...hers, [SEX]: sexes })),
    );
    assert.ok(blanked > 1000 && blanked < unknown, "this is what the desks are for");
    const words = [
      `${facts.example.text}, the same again\\.`,
      `That is ${text(SEEN.can)} of ${text(SEEN.people)} women with a disability who could not kneel down and get up again before the operation\\.`,
      `${text(unknown)} more started out the same, but the files don't say whether they are women or men\\. For nearly all of them NHS England had to blank it out\\.`,
      `All ${ALL} sums of the desks agree, too\\.`,
    ];
    assert.match(await countCopies(page), new RegExp(`^${words.join(" ")}$`));
    assert.equal(await textOf(page, "#count [data-aloud]"), await said(page));
    assert.equal(
      await textOf(page, "#count .press"),
      "Choose a file An original, if you don't trust our copies. It stays on this device.",
    );
    for (const [width, height] of [
      [1440, 900],
      [820, 1180],
      [390, 844],
      [320, 568],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(400);
      assert.deepEqual(await page.evaluate(faultsIn, width), NONE, `at ${width} pixels`);
    }
    assert.match(
      await choose(page, [pathOf("knee2324.csv")]),
      new RegExp(
        `^${facts.example.text}, the same again\\. .* Your file for knee 2023/24 is the same as ours to the last byte\\. All `,
      ),
    );
  },
);

test("if the files say something else than the figure somebody saw, that comes first", { skip }, async (t) => {
  const others = { ...SEEN, can: SEEN.can + 100 },
    fewer = { ...SEEN, people: SEEN.people - 1 };
  assert.notEqual(of100(others), of100(SEEN));
  assert.equal(of100(fewer), of100(SEEN));
  const differs = (seen) =>
    `You saw ${text(seen.can)} of ${text(seen.people)} people\\. These files give ${text(SEEN.can)} of ${text(SEEN.people)} women with a disability who [^.]+\\. So our page and these files don't agree\\.`;
  assert.match(
    await countCopies(await open(t, { before: remember(others) })),
    new RegExp(`^${of100(SEEN)}, not ${of100(others)}\\. ${differs(others)}`),
  );
  assert.match(
    await countCopies(await open(t, { before: remember(fewer) })),
    new RegExp(`^${of100(SEEN)}, but not the same people\\. ${differs(fewer)}`),
  );
});

test(
  "a region that was missing in the figure somebody saw is missing in the count, too, and named",
  { skip },
  async (t) => {
    const inLondon = new Set(
      (await readJson(inRoot("data", "desks.json")))
        .filter(({ region }) => region === "london")
        .map(({ code }) => code),
    );
    const rest = await inFiles({ [BEFORE]: ["0"], [DISABILITY]: ["1"], [SEX]: ["2"] }, (code) => !inLondon.has(code));
    assert.ok(rest.people < SEEN.people);
    const words = await countCopies(await open(t, { before: remember({ ...SEEN, ...rest, leftOut: ["london"] }) }));
    assert.ok(
      words.startsWith(`${of100(rest)}, the same again. That is ${text(rest.can)} of ${text(rest.people)} women`),
      words,
    );
    assert.match(words, /The figure you saw was counted without London, and so is this one\./);
  },
);

test("the figure for everyone is counted again, too, and nobody is missing in it", { skip }, async (t) => {
  const [people, can] = [facts["knee-kneel-people"], facts["knee-kneel-can"]];
  const words = await countCopies(
    await open(t, { before: remember({ ...SEEN, match: {}, people: people.value, can: can.value }) }),
  );
  assert.ok(
    words.startsWith(
      `${facts["knee-kneel-everyone"].text}, the same again. That is ${can.text} of ${people.text} people who had a new knee and answered this question.`,
    ),
    words,
  );
  assert.doesNotMatch(words, /blank|don't say/);
});

test("how many of the unknown ones NHS England has blanked out is said as it is", { skip }, async (t) => {
  const desks = await readJson(inRoot("data", "desks.json"));
  const only = (region) => [...new Set(desks.map((desk) => desk.region))].filter((other) => other !== region);
  for (const [about, leftOut, said] of [
    [ABOUT, [], "nearly all"],
    [{ ...ABOUT, now: "4", disability: "no" }, [], "all"],
    [{ ...ABOUT, now: "3" }, only("south-west"), null],
  ]) {
    const isIn = new Set(desks.filter(({ region }) => !leftOut.includes(region)).map(({ code }) => code));
    const alike = { [BEFORE]: [about.now], [DISABILITY]: [about.disability === "yes" ? "1" : "2"] };
    const [women, unknown, blanked] = await Promise.all(
      [["2"], UNKNOWN, BLANKED].map((sexes) => inFiles({ ...alike, [SEX]: sexes }, (code) => isIn.has(code))),
    );
    const share = blanked.people / unknown.people;
    assert.equal(
      share === 1 ? "all" : share >= 0.9 ? "nearly all" : null,
      said,
      `${blanked.people} of ${unknown.people}`,
    );
    const words = await countCopies(
      await open(t, { before: remember({ ...SEEN, about, match: about, ...women, leftOut }) }),
    );
    assert.ok(
      words.includes(
        `${text(unknown.people)} more started out the same, but the files don't say whether they are women or men. For ${said ?? blanked.people} of them NHS England had to blank it out.`,
      ),
      words,
    );
  }
});

test(
  "a group that is too small because NHS England had to blank out who is a woman: the page says so",
  { skip },
  async (t) => {
    const hers = { [BEFORE]: ["3"], [DISABILITY]: ["1"] };
    const [all, women, unknown] = await Promise.all(
      [hers, { ...hers, [SEX]: ["2"] }, { ...hers, [SEX]: UNKNOWN }].map((values) => inFiles(values)),
    );
    assert.ok(women.people < 100 && all.people >= 100, "then the main page counts women and men together");
    const words = await countCopies(
      await open(t, {
        before: remember({ ...SEEN, about: { ...ABOUT, now: "3" }, match: { now: "3", disability: "yes" }, ...all }),
      }),
    );
    assert.ok(
      words.startsWith(
        `${of100(all)}, the same again. That is ${text(all.can)} of ${text(all.people)} people with a disability who`,
      ),
      words,
    );
    assert.ok(
      words.includes(
        `Only ${women.people} of them are known to be women, too few for a fair figure. For ${unknown.people} more, the files don't say whether they are women or men. For nearly all of them NHS England had to blank it out.`,
      ),
      words,
    );
  },
);

// The result can be long. At the foot of a small phone it would hide the files it is about.
test(
  "on a small phone the result comes into sight, and nothing hides the links to the originals",
  { skip },
  async (t) => {
    const page = await open(t, { width: 360, height: 640, hasTouch: true, isMobile: true, before: remember(SEEN) });
    const links = page.locator("#count [data-sources] a");
    const inTheMiddle = (link) =>
      link.evaluate((node) => {
        node.scrollIntoView({ block: "center" });
        const { left, top, width, height } = node.getBoundingClientRect();
        return node.contains(document.elementFromPoint(left + width / 2, top + height / 2));
      });
    const covered = async () => {
      const hidden = [];
      for (const link of await links.all()) if (!(await inTheMiddle(link))) hidden.push(await link.innerText());
      return hidden;
    };
    assert.equal(await links.count(), SOURCES.length);
    assert.deepEqual(await covered(), [], "before");
    // Whoever has scrolled down to the files and presses there is taken back to the words that say what comes of it.
    await countCopies(page);
    const [head, foot] = await Promise.all(
      ["#count [data-status] b", "#count .press"].map((place) => page.locator(place).boundingBox()),
    );
    assert.ok(
      head.y >= 0 && head.y + head.height <= foot.y,
      `the figure is from ${head.y} to ${head.y + head.height}, the foot begins at ${foot.y}`,
    );
    assert.deepEqual(await covered(), [], "afterwards");
    const stuck = await page
      .locator("#count *")
      .evaluateAll((all) =>
        all
          .filter((node) => getComputedStyle(node).position === "sticky")
          .reduce((sum, node) => sum + node.getBoundingClientRect().height, 0),
      );
    assert.ok(stuck > 0 && stuck < 640 / 4, `what stays at the foot is ${stuck} pixels high`);
    const lines = await links
      .locator("xpath=../../h3")
      .evaluateAll((all) => all.map((name) => name.getBoundingClientRect().height));
    assert.equal(new Set(lines).size, 1, `the names of the files take one line each: ${lines}`);
  },
);

test(
  "on the size we film, the figure somebody saw and what the files say are one full screen each",
  { skip },
  async (t) => {
    const page = await open(t, { height: 810, before: remember(SEEN) });
    const height = () =>
      page.locator("#count").evaluate((section) => Math.round(section.getBoundingClientRect().height));
    assert.equal(await height(), 810);
    await countCopies(page);
    assert.equal(await height(), 810);
  },
);

test("without one of the files the figure somebody saw has to wait for it", { skip }, async (t) => {
  const { faults } = world.site;
  const gone = copyOf(SOURCES.find(({ file }) => file === "knee2324.csv"));
  faults.set(gone, 503);
  t.after(() => faults.delete(gone));
  const page = await open(t, { before: remember(SEEN), expected: /503/ });
  assert.match(
    await countCopies(page),
    /Our copy of knee 2023\/24 can't be loaded right now\. Get the original from NHS England instead\. Until then, the figure you saw can't be counted again\./,
  );
  assert.match(await choose(page, [pathOf("knee2324.csv")]), new RegExp(`^${facts.example.text}, the same again\\.`));
});

test('in a new tab, after "Start again" and on the way back, nothing of a visit is there', { skip }, async (t) => {
  const page = await open(t, { before: remember(SEEN) });
  assert.match(await said(page), /^You saw /);
  const other = await page.context().newPage();
  await other.goto(`${world.site.url}/check/#count`);
  await isNobodys(other);
  await other.close();

  // The browser's Back button brings a page back as it was. While the visit goes on, that is right.
  const comesBack = () =>
    page.evaluate(() => {
      dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    });
  const counted = await countCopies(page);
  await comesBack();
  await page.waitForTimeout(500);
  assert.equal(await said(page), counted);
  await forget(page);
  const again = page.waitForEvent("load");
  await comesBack();
  await again;
  await isNobodys(page);
  assert.equal(await page.evaluate(() => sessionStorage.getItem("hundred-shown")), null);
});

test("what the page asks for is the same for everybody, whatever figure they come from", { skip }, async (t) => {
  const asked = async (options) => {
    const start = world.site.asked.length,
      soFar = () => world.site.asked.slice(start).toSorted();
    const page = await open(t, options);
    await page.waitForFunction(() => !document.querySelector(".soon")); // every experiment has what it needs
    await page.waitForLoadState("networkidle");
    const before = soFar();
    await countCopies(page);
    await page.close();
    return { before, all: soFar() };
  };
  const nobodys = await asked(),
    tables = (addresses) =>
      new Set(addresses.map((address) => /\/bundles\/(.+)\.bin$/.exec(address)?.[1]).filter(Boolean));
  assert.deepEqual(
    [...tables(nobodys.before)],
    [EXAMPLE, ATTACK.goal],
    "until somebody presses, the page needs its own two examples, and nothing else",
  );
  assert.equal(tables(nobodys.all).size, catalogue.questions.length, "one press compares every question");
  for (const question of [EXAMPLE, "knee-night", "hip-socks"]) {
    const [people, can] = ["people", "can"].map((what) => facts[`${question}-${what}`].value);
    assert.deepEqual(
      await asked({
        before: remember({ question, about: { disability: "yes" }, match: {}, people, can, leftOut: [] }),
      }),
      nobodys,
      question,
    );
  }
});
