// Experiment 5: what somebody taps about themselves stays on the page, and the list of what left it
// is held against what the servers saw and what the other website heard.

import assert from "node:assert/strict";
import { test } from "node:test";
import { inRoot, readJson } from "../../tools/files.mjs";
import { openPage, sites, skip, textOf, untilText } from "./helpers/page.mjs";

const world = sites();
const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));
const cards = await readJson(inRoot("sites", "evidence", "cards.json"));
const EXAMPLE = ["now 0", "disability yes", "sex woman"];
const NOTHING_LEFT = "nothing has left this page";

/** Opens the page and waits until all it loads by itself is there. */
async function open(t, options) {
  const page = await openPage(t, world.site, { hash: "#tap", ...options });
  await page.waitForSelector("#tap [data-ask]:not([disabled])");
  await page.waitForLoadState("networkidle");
  return page;
}
const tap = (page, answer) => page.click(`#tap [data-answer="${answer}"]`);
const list = (page) => textOf(page, "#tap [data-list]");
const figure = (page) => textOf(page, "#tap [data-figure] .fact");
const status = (page) => textOf(page, "#tap [data-status]");

test("three taps change the figure, and not one request leaves the page", { skip }, async (t) => {
  const page = await open(t);
  const before = world.site.asked.length;
  assert.equal(await figure(page), String(facts["knee-kneel-everyone"].value));
  const figures = new Set([await figure(page)]);
  for (const answer of EXAMPLE) {
    await tap(page, answer);
    await untilText(page, "#tap [data-aloud]", NOTHING_LEFT);
    figures.add(await figure(page));
  }
  assert.equal(await figure(page), String(facts.example.value));
  assert.ok(figures.size > 2, "the figure follows the taps");
  assert.match(await status(page), /^3 taps, and nothing has left this page\./);
  assert.equal(await list(page), "Nothing.");
  await page.waitForTimeout(500);
  assert.deepEqual(world.site.asked.slice(before), [], "the servers agree");
});

/** Lets the frame of the other website hand on every message that reaches it. */
const listenIn = (origin, heard) => async (page) => {
  await page.context().exposeBinding("handOn", (_, message) => { heard.push(message); });
  await page.context().addInitScript((origin) => {
    if (location.origin !== origin) return;
    addEventListener("message", ({ ports }) => ports.forEach((port) => port.addEventListener("message", ({ data }) => globalThis.handOn(data))));
  }, origin);
};

test("asking the evidence desk sends one message, and the page shows it word for word", { skip }, async (t) => {
  const { origins, asked } = world.site;
  const heard = [];
  const page = await open(t, { before: listenIn(origins.evidence, heard) });
  for (const answer of EXAMPLE) await tap(page, answer);
  const before = asked.length;
  await page.click("#tap [data-ask]");
  await untilText(page, "#tap [data-aloud]", "One message has left this page.");

  const shown = await page.locator("#tap [data-list] code").allInnerTexts();
  assert.deepEqual(shown.map((text) => JSON.parse(text)), heard, "it is what the other website heard, and all of it");
  assert.equal(shown.length, 1);
  assert.deepEqual(Object.keys(heard[0].args).sort(), ["about", "joint"]);
  assert.doesNotMatch(shown[0], /disab|wom[ae]n|"now"|not at all|"0"/i, "nothing she tapped is in it");
  assert.match(await list(page), new RegExp(`^To the evidence desk, another website at ${new URL(origins.evidence).host} .* ${shown[0].length} characters Back came \\d+ cards\\. The first: `));

  // What the browser fetched for it are the files of the other site's answering page. They are the same for everybody.
  const fetched = asked.slice(before);
  assert.ok(fetched.length > 0);
  for (const line of fetched) assert.match(line, new RegExp(`^GET ${origins.evidence}/[^?]*$`));

  const link = page.locator("#tap [data-list] a");
  const [, ref] = /#(E\d\d)$/.exec(await link.getAttribute("href"));
  assert.equal(await link.innerText(), cards.find((card) => card.ref === ref).title, "the title is the one the desk published");

  await page.click("#tap [data-ask]");
  await untilText(page, "#tap [data-aloud]", "2 messages have left this page.");
  assert.equal(heard.length, 2, "asked again, the other website hears it again, and the page counts it");
  assert.deepEqual((await page.locator("#tap [data-list] code").allInnerTexts()).map((text) => JSON.parse(text)), heard);
});

test("without a connection the taps still work, and only the question fails", { skip }, async (t) => {
  const page = await open(t, { expected: /ERR_INTERNET_DISCONNECTED|ERR_FAILED|chrome-error/ });
  await page.context().setOffline(true);
  for (const answer of EXAMPLE) await tap(page, answer);
  await untilText(page, "#tap [data-aloud]", `3 taps, and ${NOTHING_LEFT}`);
  assert.equal(await figure(page), String(facts.example.value));
  await page.click("#tap [data-ask]");
  await untilText(page, "#tap [data-status]", "The evidence desk can't be reached right now. Try again in a minute.", 30_000);
  assert.equal(await textOf(page, "#tap [data-aloud]"), await status(page), "a screen reader hears it too");
  await page.context().setOffline(false);
  await page.click("#tap [data-ask]");
  await untilText(page, "#tap [data-status]", "One message has left this page.");
});

test("everything our scripts can send is written down, word for word", { skip }, async (t) => {
  const page = await open(t, { expected: /404|WebSocket/ });
  await tap(page, "sex woman");
  await page.evaluate(async () => {
    navigator.sendBeacon("/one", "a beacon");
    await fetch("/two", { method: "POST", body: "a fetch" });
    const request = new XMLHttpRequest();
    request.open("POST", "/three");
    await new Promise((done) => { request.onloadend = done; request.send("an old request"); });
    const { port1 } = new MessageChannel();
    port1.postMessage({ a: "message" });
    new Image().src = "/four.png?she=woman";
  });
  await untilText(page, "#tap [data-list]", "?she=woman");
  const all = await page.locator("#tap [data-list]").innerText();
  for (const words of ["a beacon", "a fetch", "an old request", '{"a":"message"}']) assert.ok(all.includes(words), `${words} is missing in: ${all}`);
  assert.ok(await page.locator("#tap .left").evaluate((node) => node.classList.contains("sent")));
});

test("by keyboard: an answer keeps the focus, and can be taken back", { skip }, async (t) => {
  const page = await open(t);
  await page.focus('#tap [data-answer="now 0"]');
  const focused = () => page.evaluate(() => ({ answer: document.activeElement.dataset.answer, pressed: document.activeElement.getAttribute("aria-pressed") }));
  await page.keyboard.press("Enter");
  assert.deepEqual(await focused(), { answer: "now 0", pressed: "true" });
  await page.keyboard.press("Tab");
  assert.equal((await focused()).answer, "now 1");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press(" ");
  assert.deepEqual(await focused(), { answer: "now 0", pressed: "false" });
  assert.equal(await figure(page), String(facts["knee-kneel-everyone"].value));

  // The desk has to wait with its answer until the button was pressed a second time.
  const twice = Promise.withResolvers();
  await page.route("**/bridge/action-bridge.html", async (route) => { await twice.promise; await route.continue(); });
  await page.focus("#tap [data-ask]");
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("#tap [data-ask]").getAttribute("aria-disabled"), "true", "while the desk is asked, the button is off");
  await page.keyboard.press("Enter"); // does nothing
  twice.resolve();
  await untilText(page, "#tap [data-aloud]", "One message has left this page.");
  assert.deepEqual(await page.evaluate(() => [document.activeElement.textContent, document.activeElement.getAttribute("aria-disabled")]), ["Ask the evidence desk", null]);
  assert.equal(await page.locator("#tap [data-list] code").count(), 1);

  await page.focus("#tap [data-again]");
  await page.keyboard.press("Enter");
  assert.equal((await focused()).answer, "now 0", "after starting again the first answer has the focus");
  assert.ok(await page.locator("#tap [data-again]").isHidden());
});
