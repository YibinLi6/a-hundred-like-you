// Opens the partner pages in a real browser. All tests of the browser share one copy of the sites,
// because building it takes a while.

import assert from "node:assert/strict";
import { after, before } from "node:test";
import { tellLoops } from "../../loops.mjs";
import { FOR_EARS } from "../../page/helpers/ears.mjs";
import { watch } from "../../page/helpers/state.mjs";
import { NEEDS_DATA, openBrowser, openSites, PATIENCE } from "./sites.mjs";

export const WIDE = { width: 1440, height: 900 },
  TABLET = { width: 1024, height: 768 },
  PHONE = { width: 390, height: 844 };
/** The smallest phone, and a wide screen on which somebody has enlarged everything four times. */
export const NARROW = { width: 320, height: 640 };
/** What a sheet of A4 has room for between the margins. */
export const PAPER = { width: 688, height: 1032 };
/** Which site a page is on, and where there. */
export const PAGES = {
  "the evidence desk": ["evidence", "/"],
  "the recovery desk": ["recovery", "/"],
  "the evidence desk in Spanish": ["evidence", "/es"],
  "the recovery desk in Spanish": ["recovery", "/es"],
  "the evidence desk in Chinese": ["evidence", "/zh"],
  "the recovery desk in Chinese": ["recovery", "/zh"],
  "the notes of the evidence desk": ["evidence", "/sources"],
  "a large hospital's desk": ["desks-london", "/rvr/"],
  "a desk with fewer than 30 people": ["desks-west-midlands", "/nt445/"],
  "a hospital that is not compared": ["desks-west-midlands", "/rrj/"],
  "a region": ["desks-london", "/"],
};
/** Pages for single tests. The last two ask our desks: a site that is not ours, and our own main page. */
export const MORE = {
  "a hospital with wide ranges": ["desks-south-east", "/nt418/"],
  "a small hospital with a note at the top": ["desks-south-west", "/rvj/"],
  "a hospital with a long word in its name": ["desks-south-east", "/rxq/"],
  "a hospital with new hips only": ["desks-london", "/rqm/"],
  "a hospital with answers left out": ["desks-yorkshire", "/rcb/"],
  "another site": ["stranger", "/"],
  "our main page": ["main", "/"],
};
const browser = await openBrowser({ args: [FOR_EARS] }).catch(() => null);
export const when = { skip: browser ? false : "needs Google Chrome" };
/** The pages of the hospitals and the regions, and our main page, can only be built from the records. */
export const FROM_RECORDS = { skip: when.skip || NEEDS_DATA };
const siteOf = (name) => (PAGES[name] ?? MORE[name])[0];
export const isRegions = (name) => siteOf(name).startsWith("desks-");
export const isHospitals = (name) => isRegions(name) && PAGES[name][1] !== "/";
/** Whether a page is there to be looked at. */
export const isBuilt = (name) => !NEEDS_DATA || !(isRegions(name) || siteOf(name) === "main");
export const FINGER = { hasTouch: true, isMobile: true };
/** As high as a finger needs it, in pixels. Links in running text are as high as their line. */
export const TOUCH = 56;

/** The sites, once they are open: { addresses, model }, with the address of each one by the name of its folder. */
export let sites;
let opening;

before(() => (opening = open()), PATIENCE);
after(async () => {
  await opening.catch(() => {}); // Node doesn't wait for `before` when none of these tests is chosen, so this does.
  await browser?.close();
  await sites?.close();
});

async function open() {
  if (!when.skip) sites = await openSites();
}

/**
 * Opens a page, does something with it and closes it again. Errors on the way are failures.
 *
 * :param without: keeps back files of the page before it opens. Then nobody waits for all of it, and
 *   errors are no failures.
 */
export async function visit(name, viewport, visitor, { without, ...options } = {}) {
  const [site, place] = PAGES[name] ?? MORE[name],
    url = `${sites.addresses[site]}${place}`;
  const context = await browser.newContext({ viewport, locale: "en-GB", ...options }),
    page = await context.newPage(),
    state = watch(page),
    wrong = [];
  page.on("pageerror", (error) => wrong.push(error.message));
  page.on("console", (message) => message.type() === "error" && wrong.push(message.text()));
  page.on("response", (response) => response.status() >= 400 && wrong.push(`${response.status()} ${response.url()}`));
  await tellLoops(page);
  await without?.(page);
  try {
    await page.goto(url, { waitUntil: without ? "commit" : "networkidle" });
    const result = await visitor(page);
    if (!without) assert.deepEqual(wrong, [], url);
    return result;
  } catch (error) {
    console.log(`${url} when its test failed. ${await state()}`);
    throw error;
  } finally {
    await context.close();
  }
}

export const inView = (page, selector) =>
  page.locator(selector).evaluate((node) => {
    const { top, bottom, left } = node.getBoundingClientRect();
    return top >= 0 && bottom <= innerHeight && node.contains(document.elementFromPoint(left + 4, (top + bottom) / 2));
  });
/** Unfolds every line of a page, and says how many it has. */
export const unfoldAll = (page) =>
  page.evaluate(() => {
    const lines = document.querySelectorAll(".fold");
    for (const line of lines) line.open = true;
    return lines.length;
  });
export const shownCards = (page) =>
  page.locator(".card").evaluateAll((cards) => cards.filter((card) => card.checkVisibility()).map(({ id }) => id));
export const ask = async (page, words) => {
  await page.fill("[data-agent-check=input]", words);
  await page.keyboard.press("Enter");
};

export const press = (page, name) => page.getByRole("button", { name, exact: true }).click();
/** Waits until the desk says these words. */
export const hear = (page, words) => page.locator("#guide .caption", { hasText: words }).waitFor();
/** The question before anything is sent to another site, line by line, once it is there. */
export async function consent(page) {
  const card = page.locator("dialog[open]").filter({ has: page.locator(".handover") });
  await card.waitFor();
  return (await card.innerText()).split(/\n+/);
}

/** Says yes to the words on the card, once all of them have been in sight. On a small phone that takes a tap or two on "Read on". */
export async function sendIt(page) {
  const on = page.getByRole("button", { name: "Read on", exact: true });
  for (let taps = 0; await on.isVisible(); taps += 1) {
    assert.ok(taps < 2, "two taps were not enough");
    await page.waitForTimeout(1600); // a tap sooner than this was meant for what stood there before
    await on.click();
    await page.waitForTimeout(1600);
  }
  await press(page, "Send it");
}

/** Runs in the page of any site, and asks one of our desks the way the official runtime does. */
export async function askDesk([desk, name, args]) {
  const { ActionBridgeClient } = await import("/runtime/action-transport.js");
  const client = new ActionBridgeClient(new URL("bridge/action-bridge.html", desk).href);
  try {
    await client.connect();
    return await client.request("execute", { name, args, requestId: crypto.randomUUID(), slyData: {} });
  } finally {
    client.dispose();
  }
}

/** Switches our free AI off, on a page that has it. */
export async function goWithoutAi(page) {
  await page.click("#ai");
  await press(page, "Go on without an AI");
  await hear(page, "The AI is off.");
}

/** Sets up an AI on this computer: one that says the same to everything, or the stand-in, sites.model. */
export async function setUpAnAi(page, says = null) {
  const address = "http://127.0.0.1:59999",
    headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
  await page.route(`${address}/**`, (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    if (route.request().url().endsWith("/models"))
      return route.fulfill({ headers, json: { data: [{ id: "a-model" }] } });
    if (!route.request().url().endsWith("/chat/completions")) return route.fulfill({ headers, json: {} });
    if (says === null)
      return route
        .fetch({ url: `${sites.model.url}/v1/chat/completions` })
        .then((response) => route.fulfill({ response, headers: { ...response.headers(), ...headers } }))
        .catch(() => {}); // the page may be gone
    const choice = (part, finish_reason) => ({
      choices: [{ index: 0, [part]: { role: "assistant", content: says }, finish_reason }],
    });
    if (!route.request().postDataJSON().stream) return route.fulfill({ headers, json: choice("message", "stop") });
    return route.fulfill({
      headers,
      contentType: "text/event-stream",
      body: `data: ${JSON.stringify(choice("delta", "stop"))}\n\ndata: [DONE]\n\n`,
    });
  });
  await page.click("#ai");
  await page.fill("[name=address]", `${address}/v1`);
  await page.getByRole("button", { name: "Show its models" }).click();
  await page.getByRole("button", { name: "a-model" }).click();
  await page.locator("#ai", { hasText: /guide: on/ }).waitFor();
}
