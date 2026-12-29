// "Check our work" in the installed Chrome, on sites that are served the way they will be online.

import assert from "node:assert/strict";
import { after, before } from "node:test";
import { atEnd } from "../../at-end.mjs";
import { openChrome } from "../../chrome.mjs";
import { tellLoops } from "../../loops.mjs";
import { NEEDS_DATA } from "../../needs.mjs";
import { openSite } from "./site.mjs";

export const browser = NEEDS_DATA ? null : await openChrome().catch(() => null);
/** Why the tests of the page can't run here, or false. */
export const skip = NEEDS_DATA || (browser ? false : "needs Google Chrome");

/** So often a test looks whether something has come, in milliseconds. By the clock, because a test may stop the page's frames. */
const LOOK = 30;

/** Of every window: { site, wrong }, the sites it is on and the errors its test did not expect. */
const windows = new WeakMap();

/** The sites for all tests of one file. They open before the first one and close after the last. */
export function sites() {
  const world = { site: null };
  before(async () => {
    if (!skip) world.site = await openSite();
  });
  after(async () => {
    await browser?.close();
    await world.site?.close();
  });
  return world;
}

/**
 * Opens the page in a window of its own.
 *
 * Whatever a test does, two things hold for all of them: the page asks nobody but our own sites, and
 * nothing goes wrong that the test did not expect.
 *
 * :param t: the test, which closes the window when it ends
 * :param site: what openSite returned
 * :param hash: the part of the page to open, such as "#lie"
 * :param still: whether the visitor asked for less movement
 * :param letters: how large the letters are that somebody has set in the browser, 16 if nobody has
 * :param folded: whether what is folded stays so until somebody opens it. Otherwise a test finds all of it open
 * :param expected: the errors in the console that belong to the test
 * :param before: called with the window before the page opens
 * :param until: how far the page has to be. "commit": it has only begun to come
 */
export async function openPage(
  t,
  site,
  {
    hash = "",
    width = 1440,
    height = 900,
    still = true,
    letters = 16,
    folded = false,
    expected = /$^/,
    before: prepare = async () => {},
    until = "load",
    ...options
  } = {},
) {
  const context = await browser.newContext({
    viewport: { width, height },
    reducedMotion: still ? "reduce" : "no-preference",
    ...options,
  });
  const page = await context.newPage();
  const wrong = [];
  windows.set(page, { site, wrong });
  const strangers = new Set();
  const own = [site.origins.main, site.origins.evidence, ...Object.values(site.origins.desks)];
  page.on("console", (message) => {
    if (message.type() === "error" && !expected.test(message.text())) wrong.push(message.text());
  });
  page.on("pageerror", (error) => wrong.push(error.stack));
  page.on("dialog", (dialog) => {
    wrong.push(`A dialog opened: ${dialog.message()}`);
    dialog.dismiss();
  });
  context.on("request", (request) => {
    if (/^(https?|wss?):/.test(request.url()) && !own.includes(new URL(request.url()).origin))
      strangers.add(request.url());
  });
  atEnd(t, async () => {
    await context.close();
    assert.deepEqual([...strangers], [], "the page asked a site that is not ours");
    assert.deepEqual(wrong, []);
  });
  if (letters !== 16)
    await (
      await context.newCDPSession(page)
    ).send("Page.setFontSizes", { fontSizes: { standard: letters, fixed: letters } });
  if (!folded)
    await page.addInitScript(() =>
      document.addEventListener("DOMContentLoaded", () => {
        for (const part of document.querySelectorAll("details.fold")) part.open = true;
      }),
    );
  await tellLoops(page);
  await prepare(page);
  await page.goto(`${site.url}/check/${hash}`, { waitUntil: until });
  return page;
}

/** Presses a button as often as a test likes. With a key: a second click in the same place counts as one of an unsure hand if it comes this soon (shared/ui/once.js). */
export const press = (page, selector) => page.locator(selector).press("Enter");

/** What a reader sees in an element: its text with single spaces. */
export const textOf = async (page, selector) =>
  (await page.locator(selector).first().innerText()).replace(/\s+/g, " ").trim();

/** Waits until an element's text has these words in it, or matches, and until nothing moves any more. */
export async function untilText(page, selector, words, timeout = 20_000) {
  const { source, flags } =
    words instanceof RegExp ? words : { source: words.replace(/[\\^$.|?+*()[\]{}]/g, "\\$&"), flags: "" };
  const wait = page.waitForFunction(
    ([selector, source, flags]) =>
      new RegExp(source, flags).test(document.querySelector(selector)?.textContent.replace(/\s+/g, " ")),
    [selector, source, flags],
    { timeout, polling: LOOK },
  );
  await wait.catch(async (error) => {
    const found = await page
      .evaluate((selector) => document.querySelector(selector)?.textContent, selector)
      .catch(() => "");
    throw new Error(
      [
        `${selector} should say: ${words}`,
        `It says: ${found}`,
        ...windows.get(page).wrong,
        await evidenceDesk(page),
      ].join("\n"),
      { cause: error },
    );
  });
  await settled(page);
}

/** If the code of the evidence desk doesn't load, the desk never answers and nobody says why. This does. */
async function evidenceDesk(page) {
  const desk = await page.context().newPage();
  try {
    await desk.goto(`${windows.get(page).site.origins.evidence}/bridge/action-bridge.html`);
    return await desk.evaluate(() =>
      import("/bridge/bridge-actions.js").then(
        () => "",
        (error) => `The evidence desk doesn't work: ${error}`,
      ),
    );
  } catch {
    return "The evidence desk can't be reached.";
  } finally {
    await desk.close();
  }
}

/** Waits until nothing moves. Even with less movement there are very short transitions, one after another down the tree. */
export const settled = (page) =>
  page.waitForFunction(() => document.getAnimations().every(({ playState }) => playState !== "running"), null, {
    polling: LOOK,
  });

/** Waits until the first table lies there and the buttons work. It comes by itself, so the page doesn't say it aloud. */
export async function firstTable(page) {
  await page.waitForFunction(
    () =>
      document
        .querySelector("#together [data-status]")
        .textContent.includes("Here is the first hospital's hidden table.") &&
      !document.querySelector("#together .soon"),
    null,
    { polling: LOOK },
  );
  await settled(page);
}

/** Holds a file back, so that a test can do something before it is there. `before` is meant for openPage. */
export function holdBack(file) {
  let letGo;
  const until = new Promise((resolve) => {
    letGo = resolve;
  });
  return {
    letGo,
    before: (window) =>
      window.route(file, async (route) => {
        await until;
        await route.continue();
      }),
  };
}

/**
 * Lets a test stop the drawing, as a browser does in a tab that nobody looks at: `pause()` and `goOn()` in the
 * page. It is meant for openPage's `before`.
 */
export const canPause = (window) =>
  window.addInitScript(() => {
    const [draw, cancel] = [
      globalThis.requestAnimationFrame.bind(globalThis),
      globalThis.cancelAnimationFrame.bind(globalThis),
    ];
    const waiting = new Map();
    let paused = false;
    let last = 0;
    globalThis.requestAnimationFrame = (work) => {
      if (!paused) return draw(work);
      waiting.set((last -= 1), work);
      return last;
    };
    globalThis.cancelAnimationFrame = (frame) => {
      if (!waiting.delete(frame)) cancel(frame);
    };
    globalThis.pause = () => {
      paused = true;
    };
    globalThis.goOn = () => {
      paused = false;
      for (const work of waiting.values()) draw(work);
      waiting.clear();
    };
  });
