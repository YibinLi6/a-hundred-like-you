// Asks the three websites of other teams that answer on our main page, each with the button that every visitor has there,
// and the agent of one of them with words typed to our guide. Prints a line for each: whether it answered, after how many
// seconds, and its first words.
//
//   node tests/live/strangers.mjs                            on our page online
//   node tests/live/strangers.mjs --url http://localhost:8100
//
// GitHub's computers do it twice a day (.github/workflows/live.yml), and tools/strangers-log.mjs adds up what they found.
// The agents of Endpoint Primer and of Sow Clock think with our free AI, and each takes two calls or three of its share for
// the day. What our code asks of CiteGuard and of Sow Clock needs none.
//
// We don't run these websites. So one that doesn't answer is a line here and no error. It is one when our own page
// can't ask, for example because a button is gone.

import { parseArgs } from "node:util";
import { isStarted } from "../../tools/files.mjs";
import { originsOf } from "../../tools/origins.mjs";
import { sayTry } from "../../tools/strangers-log.mjs";
import { openChrome } from "../chrome.mjs";
import { visitWith } from "../page/helpers/visits.mjs";

const PATIENCE = { ours: 60_000, theirs: 90_000 }; // ms. The page itself gives each of them up long before that
/** A tap in the first moments of a button doesn't count (shared/ui/once.js). */
const UNTIL_A_TAP_COUNTS = 1700;

/** Waits for a button of ours, and until a tap on it counts. */
async function button(page, where, name) {
  const found = page.locator(where).getByRole("button", { name }).first();
  await found.waitFor().catch(() => {
    throw new Error(`the button ${name.source.replace(/[$^]/g, "")} was not there`);
  });
  await found.scrollIntoViewIfNeeded();
  await page.waitForTimeout(UNTIL_A_TAP_COUNTS);
  return found;
}

/**
 * A visit that has come to the page for the appointment: our two desks have sent what they know about kneeling. It has no AI,
 * because neither of the two websites that are asked from there needs one. The page for the fridge asks Sow Clock only
 * for somebody who has asked what they can sow.
 */
const VISIT = visitWith([{ quote: "kneel in my garden", question: "knee-kneel" }], {
  off: true,
  words: ["kneel in my garden", "What can I sow in May?"],
  taps: { sex: "woman" },
  asked: ["knee-kneel"],
});

/** The same visitor a little earlier, on the answer, with an AI. */
const ON_THE_ANSWER = visitWith([{ quote: "kneel in my garden", question: "knee-kneel" }], {
  taps: { sex: "woman" },
  asked: ["knee-kneel"],
});

/**
 * For each website: its button stands on our page at `path`, or where somebody with a `visit` is at this `place`. `way` waits
 * for the button and returns it. `came` runs in the page and gives { words } once the answer stands there, { words: null }
 * once the page says that there is none, and null before that. The words of the two agents are their own. Of the others' our
 * page takes what it needs, and says it itself.
 */
const STRANGERS = {
  "Endpoint Primer": {
    path: "/?example",
    way: (page) => button(page, "#limits .in-studies", /^Ask Endpoint Primer$/),
    came() {
      const said = document.querySelector("#found:not([hidden]) .leaf blockquote");
      if (said) return { words: said.innerText };
      return document.querySelector("#limits .in-studies .silent") && { words: null };
    },
  },
  "CiteGuard": {
    visit: VISIT,
    place: { scene: "sheet" },
    way: (page) => button(page, "#sheet .still-stands", /^Ask CiteGuard$/),
    came() {
      const said = document.querySelector("#sheet .still-stands")?.innerText ?? "";
      if (/CiteGuard, another team's website, looked on/.test(said)) return { words: said };
      return /CiteGuard can't be reached/.test(said) ? { words: null } : null;
    },
  },
  "Sow Clock": {
    visit: VISIT,
    place: { scene: "sheet", view: "fridge" },
    async way(page) {
      // After an operation in February there is something to sow once kneeling is allowed again.
      const months = page.locator("#fridge select");
      const february = months.locator('option[value$="-02"]');
      await february.waitFor({ state: "attached" });
      await months.selectOption(await february.getAttribute("value"));
      return button(page, "#fridge", /^Ask three websites$/);
    },
    came() {
      const lines = [...document.querySelectorAll("#fridge .fridge-paper li:not(.blank)")],
        said = lines.find((line) => line.querySelector("small.other")?.textContent.startsWith("Sow Clock"));
      if (said) return { words: said.querySelector("p").innerText };
      const isOver = [...document.querySelectorAll("#fridge .do button")].some((one) => one.textContent === "Print");
      return isOver ? { words: null } : null;
    },
  },
  "The agent of Sow Clock": {
    visit: ON_THE_ANSWER,
    place: { scene: "answer", question: "knee-kneel" },
    async way(page) {
      await page.locator("#ai[data-on]").waitFor({ state: "attached" });
      await page.locator("#guide-box").fill("When can I plant sunflowers?");
      await page.locator("#guide-box").press("Enter");
      return button(page, "dialog.request[open]", /^Send it$/);
    },
    came() {
      const said = document.querySelector("#found:not([hidden]) .leaf blockquote");
      if (said) return { words: said.innerText };
      return /did not answer/.test(document.querySelector("#guide .caption")?.textContent ?? "") && { words: null };
    },
  },
};
export const NAMES = Object.keys(STRANGERS);

/** Runs in the page before all of its own scripts, and leaves there what it keeps of a visit (sites/main/js/page/memory.js). */
function openIn({ visit, place }) {
  if (top !== window || !location.host) return;
  sessionStorage.setItem("hundred-visit", visit);
  history.replaceState({ place }, "");
}

/** Remembers what our own AI last had to say for itself, if it was anything but an answer. */
function watchOurAi(page) {
  const ai = { trouble: null };
  page.on("response", (response) => {
    if (!response.url().endsWith("/chat/completions") || response.request().method() !== "POST") return;
    const status = response.headers()["x-relay-status"] ?? "ok";
    if (!response.ok() || status !== "ok") ai.trouble = `our free AI said ${response.status()} ${status}`;
  });
  return ai;
}

/**
 * Asks one of them in a window of its own.
 *
 * :param url: the address of our main page
 * :param before: called with the window before the page opens
 * :return: what sayTry() takes. Without `seconds` our page could not ask
 */
export async function askStranger(browser, name, { url, before = async () => {}, patience = PATIENCE }) {
  const { path = "/", visit, place, way, came } = STRANGERS[name];
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: "en-GB",
    reducedMotion: "reduce",
  });
  try {
    const page = await context.newPage(),
      ai = watchOurAi(page);
    page.setDefaultTimeout(patience.ours);
    if (visit) await page.addInitScript(openIn, { visit: JSON.stringify(visit), place });
    await before(page);
    await page.goto(new URL(path, url).href);
    const ask = await way(page);
    await ask.click({ trial: true }); // whatever has to move does it before the clock starts
    const start = performance.now();
    await ask.click();
    const answer = await page
      .waitForFunction(came, null, { timeout: patience.theirs })
      .then((found) => found.jsonValue())
      .catch(() => null);
    const seconds = (performance.now() - start) / 1000;
    if (!answer && (await ask.isVisible())) throw new Error("the tap on its button did nothing");
    return { name, seconds, words: answer?.words ?? null, why: answer?.words ? null : ai.trouble };
  } catch (error) {
    return { name, why: error.message.split("\n")[0] };
  } finally {
    await context.close();
  }
}

/** All of them, one after the other, so that none waits for another. `say` gets a line for each. Returns whether our page could ask all of them. */
export async function askAll({ url, browser, before, patience, say = console.log }) {
  let couldAsk = true;
  for (const name of NAMES) {
    const one = await askStranger(browser, name, { url, before, patience });
    say(sayTry(one));
    couldAsk &&= one.seconds !== undefined;
  }
  return couldAsk;
}

if (isStarted(import.meta)) {
  const { values } = parseArgs({ options: { url: { type: "string", default: originsOf("prod").main } } });
  const browser = await openChrome({ online: true });
  if (!(await askAll({ url: values.url, browser }))) process.exitCode = 1;
  await browser.close();
}
