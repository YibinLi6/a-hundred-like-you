// One visit to every kind of page we have, in Safari's engine and in Firefox, on a large screen and on a
// phone. Our other tests in a browser run in Chrome only.
//
//   npx playwright-core install webkit firefox          gets the two browsers
//   node tests/browsers/visit.test.mjs                  visits a copy that it builds and serves
//   node tests/browsers/visit.test.mjs --url https://…  visits the websites at this address, also in Chrome
//
//   --in firefox     in this browser only, or in several: chrome,webkit
//   --pictures out   keeps a picture of every step in this folder
//
// Where the main site has a free AI, it reads the first sentence of each visit, and it asks the other websites.

import assert from "node:assert/strict";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { parseArgs } from "node:util";
import { firefox, webkit } from "playwright-core";
import { inRoot, readJson } from "../../tools/files.mjs";
import { atEnd } from "../at-end.mjs";
import { faults } from "../check/helpers/layout.mjs";
import { openChrome } from "../chrome.mjs";
import { NEEDS_DATA } from "../needs.mjs";
import { tabTo } from "../page/helpers/ears.mjs";
import { openSlips } from "../page/helpers/offers.mjs";
import { openSites } from "../sites.mjs";

const { values: options } = parseArgs({
  options: { url: { type: "string" }, in: { type: "string" }, pictures: { type: "string" } },
});
const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));
/** Two registers of studies. CiteGuard, one of these websites, asks them in the visitor's browser. */
const REGISTERS = ["https://api.openalex.org", "https://api.crossref.org"];
/** Websites of other teams that our page asks by itself after a yes. Whether they work says nothing about ours. */
const { byCode } = await readJson(inRoot("sites", "main", "neighbours.json")),
  STRANGERS = [...byCode.map(({ url }) => new URL(url).origin), ...REGISTERS],
  isTheirs = (address) => STRANGERS.some((origin) => address.startsWith(origin));

const BROWSERS = {
  chrome: { name: "Chrome", launch: () => openChrome({ online: Boolean(options.url) }) },
  webkit: { name: "Safari's engine", launch: () => webkit.launch() },
  firefox: { name: "Firefox", launch: () => firefox.launch() },
};
const SCREENS = {
  wide: { name: "a large screen", width: 1440, height: 900 },
  phone: { name: "a phone", width: 390, height: 844 },
};
/** What a browser remarks although all is as it should be. Before it stand the step and the page. */
const FINE = [
  /: Viewport argument key "interactive-widget" not recognized and ignored\.$/, // Safari doesn't know it. It keeps the message box above the keyboard elsewhere
  /: AES-CBC and AES-CTR do not provide authentication by default/, // Safari's advice for secret messages. The kit makes random numbers with it
  /preloaded with link preload was not used within a few seconds/, // Firefox still has this font from the page before
  /was preloaded using link preload but not used within a few seconds/, // Safari on a busy computer: it had not come to these scripts yet
  /downloadable font: download failed .* status=2152398850 /, // that is Firefox's number for a file it gave up, because the visitor went on
  // A register was asked too often at once, and says so without the header that would let the page read it. Firefox puts that down to the page.
  /Cross-Origin Request Blocked: .* https:\/\/api\.(openalex|crossref)\.org\/.* Status code: (429|5\d\d)\./,
];
/** The most that anything may take. On a busy computer Safari's engine sometimes stands still for half a minute. */
const PATIENCE = 90_000;

/** Starts a browser, or says why that can't be done here. */
async function start(kind) {
  if (!BROWSERS[kind])
    throw new Error(`There is no browser "${kind}". There are: ${Object.keys(BROWSERS).join(", ")}.`);
  const { name, launch } = BROWSERS[kind];
  if (NEEDS_DATA && !options.url) return { kind, name, skip: NEEDS_DATA };
  try {
    const browser = await launch();
    return { kind, name: `${name} ${browser.version()}`, skip: false, browser };
  } catch {
    const install = `npx playwright-core install ${process.platform === "linux" ? "--with-deps " : ""}${kind}`;
    return { kind, name, skip: kind === "chrome" ? "needs Google Chrome" : `needs ${name}: run "${install}" first` };
  }
}
const visitors = await Promise.all(
  (options.in ?? (options.url ? "chrome,webkit,firefox" : "webkit,firefox")).split(",").map(start),
);

const at = {}; // the address of each website
let sites, opening;

before(() => (opening = open()));
after(async () => {
  await opening.catch(() => {}); // Node doesn't wait for `before` when none of these tests is chosen, so this does.
  await Promise.all(visitors.map(({ browser }) => browser?.close()));
  await sites?.close();
});

/** Finds all websites from the main one, as a visitor's browser does. */
async function open() {
  if (visitors.every(({ skip }) => skip)) return;
  if (!options.url) sites = await openSites();
  at.main = new URL(options.url ?? sites.origins.main).origin;
  const { cards, regions } = await (await fetch(`${at.main}/epoch.json`)).json();
  for (const desk of ["evidence", "recovery"]) at[desk] = new URL(cards[desk].url).origin;
  at.hospital = `${regions.find(({ id }) => id === "north-west").origin}/rrf`;
}

/**
 * Opens a window for one test. In the end the browser must have had nothing to complain about.
 *
 * :return: { page, step }. step(name, work) does one thing of the visit, and then nothing may stick out
 *   at the side. Whatever goes wrong in a step bears its name.
 */
async function openWindow(t, { kind, browser }, screen) {
  const { width, height } = SCREENS[screen],
    phone = screen === "phone" && { deviceScaleFactor: 2, hasTouch: true, isMobile: kind !== "firefox" }; // Firefox only knows the first two
  const context = await browser.newContext({ viewport: { width, height }, ...phone }),
    page = await context.newPage(),
    complaints = new Set();
  if (!options.url) for (const origin of STRANGERS) await context.route(`${origin}/**`, (route) => route.abort());
  let now;
  const note = (what) => {
    const complaint = `${now} (${new URL(page.url()).pathname}): ${what}`;
    if (!FINE.some((remark) => remark.test(complaint))) complaints.add(complaint);
  };
  page.setDefaultTimeout(PATIENCE);
  page.on("pageerror", ({ message }) => note(message));
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type()) && !isTheirs(message.location().url)) note(message.text());
  });
  page.on("response", (response) => {
    if (response.status() >= 400 && !isTheirs(response.url())) note(`${response.status()} from ${response.url()}`);
  });
  page.on("requestfailed", (request) => {
    const { errorText } = request.failure();
    if (!/abort|cancel/i.test(errorText) && !isTheirs(request.url())) note(`${errorText} from ${request.url()}`); // those are given up when the visitor goes on
  });
  atEnd(t, async () => {
    const all = [...complaints]; // from here on, files that are still loading are given up
    await context.close();
    assert.deepEqual(all, []);
  });
  const step = async (name, work) => {
    now = name;
    try {
      await work();
      await everythingFits(page, width);
    } catch (error) {
      // With the real AI no two visits are alike, so the reason has to say what stood there.
      const guide = await page
        .locator("#guide")
        .innerText({ timeout: 2000 })
        .catch(() => "nothing");
      throw new Error(`${name}: ${error.message}\nThe guide said: ${guide.replace(/\s+/g, " ")}`, { cause: error });
    } finally {
      if (options.pictures)
        await takePicture(page, `${kind}-${screen}-${name.replace(/[^\p{L}\p{N}]+/gu, "-")}.png`).catch(console.error); // Windows has no ? in the name of a file
    }
  };
  return { page, step };
}

/** Some of our pages can't be scrolled sideways, because they cut off what is too wide. So this looks for words and buttons out there. */
async function everythingFits(page, width) {
  let wrong;
  for (let tries = 0; tries < 20; tries += 1) {
    const { scrolls, beyond, cut } = await page.evaluate(faults, width);
    wrong = [...(scrolls > 0 ? [`the page by ${scrolls} pixels`] : []), ...beyond, ...cut];
    if (wrong.length === 0) return;
    await page.waitForTimeout(250); // something may still be moving
  }
  throw new Error(`too wide: ${wrong.join(", ")}`);
}

async function takePicture(page, name) {
  await page.waitForTimeout(2000); // until nothing moves any more
  await page.screenshot({ path: path.join(options.pictures, name) });
}

/** Waits until an element has these words in it. */
const says = (page, selector, words) =>
  page.locator(selector).filter({ hasText: words }).first().waitFor({ state: "attached" });

/** Goes down to the end of a page. Much of it only loads and is drawn when the reader comes near. */
const readOn = (page) =>
  page.evaluate(async () => {
    for (let top = 0; top < document.documentElement.scrollHeight; top += innerHeight) {
      scrollTo({ top, behavior: "instant" });
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
  });

/** Turns the screen and back again. Safari complains if a part grows while it tells others their new sizes. */
async function turn(page, screen) {
  const { width, height } = SCREENS[screen];
  for (const size of [
    { width: height, height: width },
    { width, height },
  ]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(400);
  }
}

/** Whether people stand on the stage. Without them it has one colour, with them thousands. */
function isCrowded() {
  const stage = document.querySelector("#stage canvas"),
    pen = Object.assign(document.createElement("canvas"), { width: 300, height: 150 }).getContext("2d");
  if (!stage?.width) return false;
  pen.drawImage(stage, 0, 0, 300, 150);
  return new Set(new Uint32Array(pen.getImageData(0, 0, 300, 150).data.buffer)).size > 100;
}

// The browsers go side by side, and each of them makes one visit after the other.
describe("one visit", { concurrency: visitors.length }, () => {
  for (const visitor of visitors)
    describe(`in ${visitor.name}`, { skip: visitor.skip, concurrency: 1 }, () => {
      for (const screen of Object.keys(SCREENS)) visit(visitor, screen);
    });
});

function visit(visitor, screen) {
  const on = `on ${SCREENS[screen].name}`;

  test(`from the first screen to the sheet, ${on}`, async (t) => {
    const { page, step } = await openWindow(t, visitor, screen),
      next = page.getByRole("button", { name: /^Yes, go on: \d short questions?$/ }); // on a phone it stands in the guide's bar
    await step("first screen", async () => {
      await page.goto(`${at.main}/`);
      await page.waitForFunction(isCrowded);
    });
    await step("a wish", async () => {
      await page.locator("#say").fill("I'm 71 and they've offered me a new knee. Will I kneel in my garden again?");
      await page.getByRole("button", { name: "Find people like me" }).click();
      await next.waitFor();
    });
    await step("three taps", async () => {
      await next.click();
      // With a key: clicks that come so soon after each other in one place count as one (shared/ui/once.js).
      for (const answer of ["No, not at all", "Yes", "A woman"])
        await page.locator("#about .ballot").getByRole("button", { name: answer, exact: true }).press("Enter");
      await says(
        page,
        "#answer h1",
        new RegExp(`^\\s*${facts.example.value}\\s*of 100 people like you\\b[^.]* could kneel`),
      );
    });
    await step("an offer", async () => {
      await openSlips(page);
      await page
        .locator("#guide .offer")
        .getByRole("button", { name: /^Ask( both)?$/ })
        .click();
      await says(page, "#found:not([hidden]) .leaf", "Ask:"); // it opens by itself
      if (options.url) {
        const found = page.locator('#found .answered [data-kind="partner"] b', { hasText: /withdrawn|reached/ });
        t.diagnostic(`CiteGuard: ${await found.innerText({ timeout: 40_000 }).catch(() => "nobody asked it")}`);
      }
      await page.locator("#found").getByRole("button", { name: "Go back" }).first().click();
      await page.locator("#answer:not([hidden])").waitFor();
    });
    await step("turned", () => turn(page, screen));
    await step("everyone", async () => {
      await page
        .locator("#answer .switch")
        .getByRole("button", { name: /^Everyone/ })
        .click();
      await says(page, "#answer h1", new RegExp(`^\\s*${facts["knee-kneel-everyone"].value}\\s*of 100 people`));
    });
    await step("who was asked", async () => {
      await page.locator("#asked").click();
      await says(page, "dialog[open]", new RegExp(`${facts.desks.text}\\s*websites, one for each hospital`));
    });
    await step("the sheet", async () => {
      await page.keyboard.press("Escape");
      await page.locator("#answer").getByRole("button", { name: "Make a page for my appointment" }).first().click();
      await says(page, "#sheet", "For my appointment");
    });
  });

  if (screen === "wide")
    test("from the first sentence to the printed page, with the keyboard alone", async (t) => {
      const { page, step } = await openWindow(t, visitor, screen);
      /** Goes to a button with the Tab key and presses Enter. Then the focus is on the title of what comes. */
      const press = (name, title) =>
        step(`press ${name}`, async () => {
          await page.getByRole("button", { name }).first().waitFor(); // one of them comes with its number, after the answer
          await tabTo(page, name);
          await page.keyboard.press("Enter");
          await says(page, "h1:focus", title);
        });
      await page.addInitScript(() => {
        window.print = () => document.body.append("It was printed.");
      });
      await page.goto(`${at.main}/`);
      await step("a wish", async () => {
        await tabTo(page, "What do you want to do again?");
        await page.keyboard.type("I'm 71 and they've offered me a new knee. Will I kneel in my garden again?");
        await page.keyboard.press("Enter");
        await says(page, "h1:focus", "I heard");
      });
      await press(/^Yes, go on: \d short questions?$/, "Can you kneel down");
      await press("No, not at all", "disability");
      await press("Yes", "a woman or a man");
      await press("A woman", /of 100 people like you\b[^.]* could kneel/);
      await press(/^And the pain\?/, "less pain than before");
      await press("Back to kneeling", /of 100 people like you\b[^.]* could kneel/);
      await press("Make a page for my appointment", "For my appointment");
      await step("print", async () => {
        await tabTo(page, "Print");
        await page.keyboard.press("Enter");
        await says(page, "body", "It was printed.");
      });
    });

  test(`check our work, ${on}`, async (t) => {
    const { page, step } = await openWindow(t, visitor, screen);
    await step("the last desk", async () => {
      await page.goto(`${at.main}/check/`);
      // Safari forgets a press if the text in the button is replaced meanwhile. So this one lasts until the page has
      // something new to say.
      await page.getByRole("button", { name: "All but the last" }).hover();
      await page.mouse.down();
      await says(page, "#together [data-status]", "Here is the first hospital's hidden table.");
      await page.mouse.up();
      await says(page, "#together [data-aloud]", "One is missing, and the sum is still noise.");
      await page.getByRole("button", { name: "Add the last one" }).click();
      await says(page, "#together [data-aloud]", "The last table is in and the noise is gone.");
    });
    await step("turned", () => turn(page, screen));
    await step("count the files", async () => {
      await page.goto(`${at.main}/check/#count`);
      await page.locator("#count [data-choose]").click();
      await says(
        page,
        "#count [data-status]",
        `${facts["cells-compared"].text} compared, ${facts["cells-compared"].text} equal.`,
      );
    });
    await step("let a hospital lie", async () => {
      await page.goto(`${at.main}/check/#hospital`);
      await page.getByRole("button", { name: "Let a hospital lie" }).click();
      await says(page, "#hospital [data-aloud]", "So the page leaves the North East out, and says so.");
    });
    await step("make the AI lie", async () => {
      await page.goto(`${at.main}/check/#lie`);
      await page.locator("#lie textarea").fill("Of 100 women like you, 95 can kneel.");
      await says(page, "#lie [data-seen] s", "95");
    });
    await step("the rest", () => readOn(page));
  });

  test(`the kit and the other desks, ${on}`, async (t) => {
    const { page, step } = await openWindow(t, visitor, screen);
    await step("the kit", async () => {
      await page.goto(`${at.main}/kit/`);
      for (let i = 0; i < 3; i += 1) await page.locator(".door").nth(i).click();
      await says(page, "[data-status]", "The answer is exact all the same");
      await readOn(page);
    });
    for (const desk of ["evidence", "recovery", "hospital"])
      await step(desk, async () => {
        await page.goto(`${at[desk]}/`);
        await page.locator("#guide > *").first().waitFor({ state: "attached" });
        await readOn(page);
      });
  });
}
