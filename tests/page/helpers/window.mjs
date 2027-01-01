// Windows of the installed Chrome on the main page.

import assert from "node:assert/strict";
import { atEnd } from "../../at-end.mjs";
import { CITEGUARD, citeGuard } from "../../agents/helpers/citeguard.mjs";
import { openIn } from "../../agents/helpers/neighbour.mjs";
import { openChrome } from "../../chrome.mjs";
import { tellLoops } from "../../loops.mjs";
import { FOR_EARS } from "./ears.mjs";
import { watch } from "./state.mjs";

export const browser = await openChrome({ args: [FOR_EARS] }).catch(() => null);

/** What the server sends, or null once the window is closed: a test may end before the page has asked for everything. */
const fetched = (route) =>
  route.fetch().catch((error) => {
    if (/disposed|closed/i.test(error.message)) return null;
    throw error;
  });

/** On a slow device fewer people move (#isSlow in shared/crowd/crowd.js). A busy test computer would count as one. */
async function asOnAQuickDevice(route) {
  const response = await fetched(route);
  if (!response) return;
  const said = await response.text(),
    quick = said.replace(/(?<=const TOO_LONG = )\d+/, "Infinity");
  assert.notEqual(quick, said, "crowd.js no longer says from when on a device is slow");
  await route.fulfill({ response, body: quick });
}

/**
 * A stand-in for CiteGuard, another team's website. The page may only ask it once the visitor has said yes to an offer of the
 * guide that names it: `onYes` is called then. A test that asks it with a button of the page has a stand-in of its own.
 */
async function standsIn(context, page, onYes) {
  await openIn(context, citeGuard({ wait: 400 })); // the cards are there first, as with the real one
  await page.exposeFunction("saidYes", (words) => {
    if (words.includes(CITEGUARD.name)) onYes();
  });
  await page.addInitScript(() => {
    if (top !== window) return;
    addEventListener(
      "click",
      ({ target }) => {
        // A yes to an offer that names it, or the link below the evidence desk's cards, which says beside it whom it asks.
        const tapped = target.closest(".offer .yes, .check-studies button");
        if (tapped) saidYes(tapped.closest(".offer, .check-studies").innerText);
      },
      { capture: true },
    );
  });
}

/**
 * Opens the page in a window of its own.
 *
 * Whatever a test does, two things hold for all of them: the page asks nobody but our own sites, and
 * nothing goes wrong that the test did not expect. When a test fails, it says what the page was doing.
 *
 * :param t: the test, which closes the window when it ends
 * :param sites: what openSites returned
 * :param path: what comes after the address of the site, such as "#knee-kneel"
 * :param kept: a visit from visits.mjs that this tab remembers
 * :param place: where the visitor was in it, such as { scene: "answer", question: "knee-kneel" }
 * :param still: whether the visitor asked for less movement. Otherwise their device counts as a quick one, however slowly the test computer draws
 * :param expected: the errors in the console that belong to the test
 * :param strangers: other sites that the test answers for
 * :param before: called with the window before the page opens
 * :param whole: whether to wait for everything behind the first look, otherwise for nothing at all
 * :param restored: whether to wait for the cards and the hospital of `kept`, too. Their desks send them later
 */
export async function openPage(
  t,
  sites,
  {
    path = "",
    width = 1440,
    height = 900,
    kept = null,
    place = null,
    still = true,
    expected = /$^/,
    strangers = [],
    before = async () => {},
    whole = true,
    restored = true,
    ...options
  } = {},
) {
  const context = await browser.newContext({
    viewport: { width, height },
    reducedMotion: still ? "reduce" : "no-preference",
    locale: "en-GB",
    bypassCSP: Boolean(sites.hospitals), // our policy allows every address with https, and here they have none
    ...options,
  });
  const page = await context.newPage(),
    state = watch(page);
  const wrong = [],
    unknown = new Set();
  const { main, evidence, recovery, desks } = sites.origins;
  const hospitals = sites.hospitals?.origins ?? [];
  const known = [main, evidence, recovery, sites.relay, ...Object.values(desks), ...hospitals, ...strangers];
  const { origin: checker } = new URL(CITEGUARD.url);
  if (!strangers.includes(checker)) await standsIn(context, page, () => known.push(checker));
  page.on("console", (message) => {
    if (message.type() === "error" && !expected.test(message.text())) wrong.push(message.text());
  });
  page.on("pageerror", (error) => {
    if (!expected.test(error.message)) wrong.push(error.stack ?? error.message);
  });
  page.on("dialog", (dialog) => {
    wrong.push(`A dialog opened: ${dialog.message()}`);
    dialog.dismiss();
  });
  context.on("request", (request) => {
    if (/^(https?|wss?):/.test(request.url()) && !known.includes(new URL(request.url()).origin))
      unknown.add(request.url());
  });
  atEnd(t, async () => {
    if (!t.passed) t.diagnostic(await state());
    await context.close();
    assert.deepEqual([...unknown], [], "the page asked a site that is not ours");
    assert.deepEqual(wrong, []);
  });
  if (kept) {
    await page.addInitScript(
      ([kept, place]) => {
        if (top !== window || !location.host || sessionStorage.getItem("test-has-begun")) return;
        sessionStorage.setItem("test-has-begun", "yes");
        sessionStorage.setItem("hundred-visit", kept);
        history.replaceState({ place }, "");
      },
      [JSON.stringify(kept), place],
    );
  }
  await tellLoops(page);
  if (!still) await page.route("**/crowd/crowd.js", asOnAQuickDevice);
  await before(page);
  page.setDefaultTimeout(30_000); // how quickly the page is there belongs to tests of its own
  await page.goto(`${sites.origins.main}/${path}`, { waitUntil: whole ? "load" : "commit" });
  if (whole) await ready(page);
  const { cards = [], hospital = null } = kept?.visit ?? {};
  if (whole && restored && (cards.length || hospital)) await page.waitForLoadState("networkidle", { timeout: 40_000 }); // hundreds of files, on a busy computer
  return page;
}

/** Waits until everything behind the first look is there. A busy test computer has several windows to fill at once. */
export const ready = (page) =>
  page.waitForFunction(() => document.getElementById("guide").childElementCount > 0, null, { timeout: 60_000 });

/** For `before`: a page that no AI was ever set up for, neither the visitor's nor our own allowance. */
export const withoutAi = (page) =>
  page.route(/^http:\/\/localhost:\d+\/agent-manifest\.json$/, async (route) => {
    const response = await fetched(route);
    if (!response) return;
    const { llm_router: ours, ...json } = await response.json();
    assert.ok(ours, "there was none to take away");
    await route.fulfill({ response, json });
  });

/**
 * For page.addInitScript() and page.evaluate(): from now on no wait of the page for somebody who doesn't answer comes to its end. Such
 * a wait has five seconds or more. So a page that waits where it shouldn't never goes on, and no test has to measure that by the clock.
 */
export function waitForGood() {
  const LONG = 5000,
    { setTimeout } = window,
    { timeout } = AbortSignal;
  window.setTimeout = (work, time, ...more) => (time >= LONG ? 0 : setTimeout(work, time, ...more));
  AbortSignal.timeout = (time) => (time >= LONG ? new AbortController().signal : timeout.call(AbortSignal, time));
}

/** The heading of the scene that is open. */
export const titleOf = (page) =>
  page.locator("main > section:not([hidden]) h1:not(.sheet .trial h1)").first().innerText().then(words);

/** Waits until a scene is open, by its section's id. */
export const scene = (page, id) => page.locator(`main > #${id}:not([hidden])`).waitFor();

/**
 * Gives an answer to the short question that is open: the first one, or another by its place. With a key, because a click in
 * the same place within a second counts as the second one of an unsure hand (shared/ui/once.js), and tests are quick.
 */
export const answerWith = (page, nth = 0) => page.locator("#about .ballot button").nth(nth).press("Enter");
/** After a click on a button that says something else by now, until the next click on it counts. */
export const untilNextClick = (page) => page.waitForTimeout(650);

/** What a reader sees in an element: its text with single spaces. */
export const textOf = (page, selector) => page.locator(selector).first().innerText().then(words);

/** The way on from what was heard. On a phone it stands in the guide's bar. */
export const wayOn = (page) => page.locator("#guide .guide-step .btn, #heard .foot .btn:not(.line)");

const words = (text) => text.replace(/\s+/g, " ").trim();

/**
 * Writes into the guide's message box. Three seconds after a number has come, an offer of the guide may
 * stand in its place, on a slow computer before the test has got here. "Something else" brings the box back.
 */
export async function write(page, words) {
  const instead = page.locator("#guide .offer").getByRole("button", { name: "Something else" });
  await page.addLocatorHandler(instead, async () => {
    await page.waitForTimeout(800); // a tap in the first moment of an offer does not count (offers.js)
    await instead.click();
  });
  await page.locator("#guide-box").fill(words);
  await page.removeLocatorHandler(instead);
}

/** The guide's last line, without the visitor's words above it, once it has stopped working or waiting for its agents to load. */
export async function caption(page) {
  await page.waitForFunction(() => {
    const guide = document.getElementById("guide");
    return !guide.classList.contains("busy") && !guide.querySelector(".doing")?.checkVisibility();
  });
  return words(
    await page.locator("#guide .caption").evaluate((caption) => {
      const theirs = caption.querySelector(".wrote");
      return caption.innerText.trim().slice(theirs.checkVisibility() ? theirs.innerText.length : 0);
    }),
  );
}

/** The visitor's own words above the guide's, or null while they don't stand there. */
export const above = (page) =>
  page.locator("#guide .wrote").evaluate((theirs) => (theirs.checkVisibility() ? theirs.innerText : null));

/** Where elements stand in the window: { top, bottom, left, right, width, height } of each. */
export const boxes = (page, selector) =>
  page.locator(selector).evaluateAll((all) =>
    all.map((one) => {
      const { top, bottom, left, right, width, height } = one.getBoundingClientRect();
      return { top, bottom, left, right, width, height };
    }),
  );
