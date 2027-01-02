// The website that the kit's command "site" makes from the table about veins, in a real browser: without an
// AI, with a made-up AI that also misbehaves, and asked by another website through the official runtime.

import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { buildOnline } from "../../examples/build.mjs";
import { originsOf } from "../../tools/origins.mjs";
import { addressOf, serveSite } from "../../tools/serve.mjs";
import { replyFor } from "../../kit/site/count.js";
import { ask, openCaller } from "../ask-us/helpers/caller.mjs";
import { useScript } from "../ask-us/helpers/script.mjs";
import { openBrowser, openExample } from "../ask-us/helpers/world.mjs";

const browser = await openBrowser().catch(() => null);
const when = { skip: browser ? false : "needs Google Chrome", timeout: 120_000 };
const AI = "https://ai.test/v1";
let home, server, address, figures, opening;

before(() => (opening = open()));
after(async () => {
  await opening.catch(() => {});
  await browser?.close();
  server?.closeAllConnections();
  server?.close();
  if (home) await rm(home, { recursive: true, force: true });
});

async function open() {
  if (when.skip) return;
  home = await mkdtemp(path.join(tmpdir(), "veins-"));
  const out = path.join(home, "site");
  server = await serveSite(out, 0);
  address = addressOf(server);
  await buildOnline({
    example: "veins",
    origins: { ...originsOf("local"), examples: { veins: address }, relay: AI },
    out,
  });
  figures = JSON.parse(await readFile(path.join(out, "figures.json"), "utf8"));
}

/** Opens the page. `ours` is what the AI does for each message, as a step of ../ask-us/helpers/script.mjs. */
async function visit(look, { ours, device = { viewport: { width: 1440, height: 900 } } } = {}) {
  const context = await browser.newContext(device);
  const page = await context.newPage();
  const problems = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on(
    "console",
    (message) => /Content Security Policy|TrustedHTML/i.test(message.text()) && problems.push(message.text()),
  );
  const calls = ours ? await useScript({ page }, AI, { ours }) : [];
  await page.goto(address);
  await page.waitForSelector("#choices button:enabled");
  try {
    await look(page, calls);
    assert.deepEqual(problems, []);
  } finally {
    await page.unrouteAll({ behavior: "ignoreErrors" });
    await context.close();
  }
}

const answerOf = (page) => page.locator("#answer").innerText();
const bright = (page) => page.locator("#answer .people svg.bright").count();

async function say(page, words) {
  await page.fill("#wish", words);
  await page.press("#wish", "Enter");
  await page.waitForSelector("#answer:not([hidden])");
  return answerOf(page);
}

test("without an AI a question is tapped, and the keyboard alone gets to the number", when, () =>
  visit(async (page) => {
    await page.locator("#choices button").first().focus();
    await page.keyboard.press("Enter");
    assert.match(await answerOf(page), /how is it for you now\?/);
    assert.equal(await page.evaluate(() => document.activeElement.tagName), "H2", "a screen reader is taken there");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    const shown = await answerOf(page);
    assert.match(shown, /of 100 people who could do none of it before the operation/);
    assert.match(shown, /Everyone who answered: 79 of 100\./);
    assert.match(shown, /Counted from 604 people\. With many more people, it would most likely be between 47 and 55/);
    assert.match(shown, /April 2010 and March 2011\. This is no promise and no advice\./);
    assert.equal(await page.locator("#answer .people svg").count(), 100);
    assert.equal(await bright(page), 51);
    assert.equal(
      await page.locator("#answer .people").getAttribute("aria-label"),
      "51 of 100 small figures are bright.",
    );
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(wide <= 0);
  }),
);

test("the page fits a phone", when, () =>
  visit(
    async (page) => {
      await page.locator("#choices button").first().tap();
      await page.locator("#answer .taps button.plain").tap();
      assert.equal(await bright(page), 79);
      assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
    },
    { device: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ),
);

/** An AI that looks the right thing up and then writes numbers of its own. */
const boaster = (found) => (asked, results) =>
  results.length
    ? { text: "97 of 100 will be fine. I promise you that." }
    : { tool: "website_count_people_like", arguments: found };

test("an AI that writes numbers of its own never gets its words onto the page", when, () =>
  visit(
    async (page, calls) => {
      assert.match(
        await say(page, "I want to go dancing, and now I can't go out at all."),
        /sound like the filled one/,
      );
      assert.equal(await page.locator("#answer .number").count(), 0, "the person says how it is now, not the AI");
      assert.equal(await page.locator("#answer .guess").innerText(), "could do none of it");
      await page.locator("#answer .guess").click();
      assert.match(await answerOf(page), /Everyone who answered: 79 of 100\./);
      assert.equal(await bright(page), 51);
      await page.waitForTimeout(1500); // the AI's own words would be here by now
      assert.doesNotMatch(await page.locator("body").innerText(), /97|promise you/);
      assert.match(calls[0].messages[0].content, /A Hundred Like You/, "what our relay asks of every request");
      assert.deepEqual(calls[0].tools, ["website_count_people_like"]);
    },
    { ours: boaster({ question: "leisure", now: "4" }) },
  ),
);

test("an AI that answers without looking anything up is not shown at all", when, () =>
  visit(
    async (page) => {
      const shown = await say(page, "Will I dance again?");
      assert.match(shown, /The AI gave no answer/);
      assert.equal(await page.locator("#answer .number").count(), 0);
      assert.doesNotMatch(await page.locator("body").innerText(), /99 of 100/);
    },
    { ours: () => ({ text: "99 of 100, no question about it." }) },
  ),
);

test(
  "what the words leave open is asked with buttons, and a danger or a stranger's wish gets no figure",
  when,
  async () => {
    await visit(
      async (page) => {
        const asked = await say(page, "I'd like to swim again");
        assert.match(asked, /how is it for you now\?/);
        assert.doesNotMatch(asked, /sound like/);
        await page.getByRole("button", { name: "moderately" }).click();
        assert.match(await answerOf(page), /were held back moderately before the operation/);
      },
      { ours: boaster({ question: "leisure" }) },
    );
    for (const [question, words] of [
      ["urgent", /Ring a doctor now/],
      ["none", /Nobody was asked about that/],
    ])
      await visit(
        async (page) => {
          assert.match(await say(page, "Something else"), words);
          assert.equal(await page.locator("#answer .number").count(), 0);
        },
        { ours: boaster({ question }) },
      );
  },
);

test("another website's assistant asks and gets the same sentence, with source and address", when, async () => {
  const theirs = await openExample({
    example: "walking-group",
    ask: "http://localhost:9",
    desk: `${address}/varicose_veins`,
    router: AI,
  });
  const caller = await openCaller(browser, theirs.address);
  try {
    let sent;
    const calls = await useScript(caller, AI, {
      theirs: (asked, results) =>
        results.length
          ? { text: (sent = results[0].text) }
          : { tool: "varicose_veins", arguments: { request: "Sport. Now: can do none of it." } },
      ours: (asked, results) =>
        results.length
          ? { text: results[0].result.reply }
          : { tool: "website_count_people_like", arguments: { question: "leisure", now: "4" } },
    });
    const { cards } = await ask(caller, "How do people with varicose veins get on with sport after the operation?");
    assert.equal(cards.length, 1, "the visitor is asked first");
    assert.ok(
      calls.some(({ site }) => site === "ours"),
      "our agent ran",
    );
    assert.ok(sent.includes(replyFor(figures, { question: "leisure", now: "4" })), sent);
    assert.deepEqual(caller.problems, []);
  } finally {
    await caller.close();
    await theirs.close();
  }
});
