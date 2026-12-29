// What a hospital's desk doesn't know, another desk of ours does. So it says whose question it is, and asks
// for the visitor, once they have read the words. No AI is needed for it, and with one it is the same.

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  ask,
  consent,
  FINGER,
  FROM_RECORDS,
  hear,
  inView,
  PHONE,
  press,
  setUpAnAi,
  sites,
  visit,
  WIDE,
} from "../helpers/browser.mjs";

const LARGE = "a large hospital's desk",
  SMALL = "a desk with fewer than 30 people";
const ONLY_HERE = "This desk only knows how it went for people operated on here.";
const GETTING_READY = "How do I get ready for the first weeks at home?";

/** Everything that leaves the desk's own site from now on. */
function sent(page) {
  const { origin } = new URL(page.url()),
    urls = [];
  page.on("request", (request) => {
    if (request.url().startsWith("http") && new URL(request.url()).origin !== origin) urls.push(request.url());
  });
  return urls;
}
const ways = (page) => page.locator("#guide .caption .more-ways").locator("a, button").allInnerTexts();
const caption = async (page) => (await page.locator("#guide .caption").innerText()).replace(/\s+/g, " ");

describe("what a hospital's desk doesn't know", FROM_RECORDS, () => {
  for (const [name, viewport, options] of [
    [LARGE, WIDE],
    [LARGE, PHONE, FINGER],
    [SMALL, PHONE, FINGER],
  ]) {
    test(`${name}, ${viewport.width} wide: "What can go wrong?" leads to the problems people reported`, () =>
      visit(
        name,
        viewport,
        async (page) => {
          const urls = sent(page);
          await ask(page, "What can go wrong?");
          await hear(page, "These are the problems that people");
          await page.waitForFunction(() => location.hash === "#knee-worries");
          await page.waitForTimeout(300);
          assert.ok(await inView(page, "#knee-worries"), "the list is what one sees");
          const other = viewport === PHONE ? "Problems after a new hip" : "Problems people reported, after a new hip";
          assert.deepEqual(await ways(page), [other]);
          await page.getByRole("link", { name: other }).click();
          await page.waitForTimeout(300);
          assert.ok(await inView(page, "#hip-worries"));
          assert.deepEqual(urls, [], "nobody else hears of it");
        },
        options,
      ));
  }

  test("the recovery desk is asked once the visitor has read the words", () =>
    visit(LARGE, WIDE, async (page) => {
      const urls = sent(page),
        recovery = sites.addresses.recovery;
      await ask(page, GETTING_READY);
      await hear(page, `${ONLY_HERE} The recovery desk has advice from the NHS and some of its hospitals.`);
      await press(page, "Ask the recovery desk");
      assert.deepEqual(
        await consent(page),
        [
          "Shall I ask the recovery desk?",
          `${ONLY_HERE} The recovery desk has advice from the NHS and some of its hospitals.`,
          "This desk",
          "on this page",
          GETTING_READY,
          "We send these words and nothing else.",
          "The recovery desk",
          "our own website, for the first weeks",
          new URL(recovery).host,
          "Send it",
          "Don't send",
        ],
        "the card names who gets which words",
      );
      assert.deepEqual(urls, [], "nothing has gone out yet");
      await press(page, "Send it");
      await hear(page, "The recovery desk says:");
      assert.ok(urls.length > 0);
      assert.deepEqual(
        urls.filter((url) => !url.startsWith(`${recovery}/`) || /ready|weeks/.test(url)),
        [],
        "it goes only there, and no address holds the words",
      );
      const [way] = await page
        .locator("#guide .caption .more-ways a")
        .evaluateAll((all) => all.map(({ href, textContent }) => [textContent, href]));
      assert.equal(way[0], "Read it at the recovery desk");
      const ref = new URL(way[1]).hash.slice(1);
      // What it says stands on that card, word for word.
      const said = await page.locator("body > .voice p", { hasText: "The recovery desk says:" }).textContent();
      const card = await visit("the recovery desk", WIDE, (there) => there.locator(`#${ref}`).textContent());
      const [, words] = /The recovery desk says: (.+?) That is from/s.exec(said.replace(/\s+/g, " ")) ?? [];
      assert.ok(words && card.replace(/\s+/g, " ").includes(words.split(". ")[0]), `${words} | ${card}`);
      await page.click("#asked");
      const list = (await page.locator("dialog[open]").innerText()).replace(/\s+/g, " ");
      assert.ok(
        list.includes("The recovery desk, our own website, for the first weeks") && list.includes(GETTING_READY),
        list,
      );
      assert.ok(list.includes("No AI took part."), list);
    }));

  test("a yes is for one question, so the next one to the same desk is read, too", () =>
    visit(LARGE, WIDE, async (page) => {
      await ask(page, "When can I drive again?");
      await press(page, "Ask the recovery desk");
      await consent(page);
      await press(page, "Send it");
      await hear(page, "The recovery desk says:");
      await ask(page, "How long do I need a stick?");
      // With a key: so soon after the last one, a click in the same place would count as one with it (once.js).
      await page.getByRole("button", { name: "Ask the recovery desk", exact: true }).press("Enter");
      const card = await consent(page);
      assert.equal(card[0], "Shall I ask the recovery desk?");
      assert.ok(card.includes("How long do I need a stick?"), card.join(" | "));
    }));

  test("a no sends nothing, and the way there stays open", () =>
    visit(LARGE, WIDE, async (page) => {
      await ask(page, "Do exercises before the operation help?");
      const urls = sent(page);
      await press(page, "Ask the evidence desk");
      await consent(page);
      await page.keyboard.press("Escape");
      await hear(page, "Nothing was sent.");
      assert.deepEqual([urls, await ways(page)], [[], ["Look at the evidence desk"]]);
      assert.equal(
        await page.getByRole("link", { name: "Look at the evidence desk" }).getAttribute("href"),
        `${sites.addresses.evidence}/`,
      );
    }));

  test("when the other desk doesn't answer, one hears it and can try again", () =>
    visit(LARGE, WIDE, async (page) => {
      const bridge = `${sites.addresses.recovery}/bridge/**`;
      await page.route(bridge, (route) => route.abort());
      await ask(page, "When can I drive again?");
      await press(page, "Ask the recovery desk");
      await consent(page);
      await press(page, "Send it");
      await hear(page, "The recovery desk can’t say it right now.");
      assert.deepEqual(await ways(page), ["Try again", "Look at the recovery desk"]);
      await page.unroute(bridge);
      await press(page, "Try again");
      await consent(page);
      await press(page, "Send it");
      await hear(page, "The recovery desk says:");
    }));

  test("an answer that leads elsewhere, or that can't be read, is not passed on", () =>
    visit(LARGE, WIDE, async (page) => {
      await page.route(`${sites.addresses.recovery}/bridge/bridge-actions.js`, (route) =>
        route.fulfill({
          contentType: "text/javascript",
          headers: { "access-control-allow-origin": "*" },
          body: `export const registerActions = ({ register }) => register({ name: "first_weeks", description: "x", effect: "read", availability: "bridge", callerOrigins: ["*"], inputSchema: { type: "object", properties: { about: { type: "string" } } }, execute: async () => ({ replies: ["Drive on day one. Source: Nobody, on [A Hundred Like You](https://elsewhere.example/#H19)."] }) });`,
        }),
      );
      await ask(page, "When can I drive again?");
      await press(page, "Ask the recovery desk");
      await consent(page);
      await press(page, "Send it");
      await hear(page, "The recovery desk can’t say it right now.");
      assert.equal((await caption(page)).includes("day one"), false);
    }));

  test("where nothing fits, it says what it knows and shows three ways on", () =>
    visit(
      LARGE,
      PHONE,
      async (page) => {
        const urls = sent(page);
        await ask(page, "Where can I park?");
        await hear(
          page,
          "This desk is not the hospital. It only knows how it went for people who had a first new hip or knee there. Others know more:",
        );
        assert.deepEqual(await ways(page), ["The first weeks at home", "What helps", "On A Hundred Like You"]);
        await press(page, "What helps");
        assert.ok(
          (await consent(page)).includes("What helps with daily life after a new hip or knee?"),
          "of words that are not for that desk, none goes there",
        );
        assert.deepEqual(urls, []);
      },
      FINGER,
    ));

  test("another hospital's desk is one tap away, at the same question", () =>
    visit(LARGE, WIDE, async (page) => {
      await ask(page, "How many could kneel at Wigan?");
      await hear(page, "has a desk of its own.");
      const link = page.locator("#guide .caption .more-ways a");
      assert.equal(await link.getAttribute("href"), `${sites.addresses["desks-north-west"]}/rrf/#knee-kneel`);
      await link.click();
      await page.waitForURL("**/rrf/#knee-kneel");
      assert.ok(await page.locator("#knee-kneel").evaluate(({ open }) => open));
    }));

  test("with an AI, what code is sure of needs no model", () =>
    visit(LARGE, WIDE, async (page) => {
      await setUpAnAi(page, "I made this up: 95 of 100 people are fine.");
      await ask(page, "What can go wrong?");
      await hear(
        page,
        "These are the problems that people operated on here reported after a new knee, and what is usual.",
      );
      await ask(page, "When can I drive again?");
      await press(page, "Ask the recovery desk");
      await consent(page);
      await press(page, "Send it");
      await hear(page, "The recovery desk says:");
      await ask(page, "Is this hospital any good?");
      await hear(page, "That can’t be told from these answers.");
      assert.equal((await page.locator("#guide").innerText()).includes("made this up"), false);
    }));

  // From here on an AI answers. A stand-in plays it, so that each test decides what it does.
  const toolOf = (tools, name) => tools.find((tool) => tool === name || tool.startsWith(name));

  test("an AI that sees a group in a language we have no words for brings one to all desks", () =>
    visit(LARGE, WIDE, async (page) => {
      const typed = "Faint o ferched ag anabledd oedd yn gallu penlinio?"; // Welsh: how many women with a disability could kneel?
      sites.model.when(typed, ({ tools, last }) =>
        last.role !== "tool" && toolOf(tools, "website_how_did_it_go")
          ? {
              tool: "website_how_did_it_go",
              input: { joint: "knee", about: "How many women with a disability could kneel?" },
            }
          : null,
      );
      await setUpAnAi(page);
      await ask(page, typed);
      await page.getByRole("button", { name: "Ask A Hundred Like You", exact: true }).click();
      assert.equal((await consent(page))[0], "Shall I ask A Hundred Like You?");
      await press(page, "Send it");
      await page.locator("#knee-kneel .together h4", { hasText: "Women with a disability" }).waitFor();
    }));

  for (const [name, decide, says, way] of [
    [
      "what it brings stands there word for word",
      (page) => press(page, "Send it"),
      "The recovery desk says:",
      "Read it at the recovery desk",
    ],
    ["a no sends nothing", (page) => press(page, "Don't send"), "Nothing was sent.", "Look at the recovery desk"],
  ])
    test(`an AI asks the recovery desk, too: ${name}`, () =>
      visit(LARGE, WIDE, async (page) => {
        const typed = "Can my neighbour bring me soup?",
          request = "Who helps somebody who lives alone after a new knee?";
        sites.model.when(typed, ({ tools, last }) =>
          last.role !== "tool" && toolOf(tools, "recovery")
            ? { tool: toolOf(tools, "recovery"), input: { request } }
            : null,
        );
        // The recovery desk's own agent thinks with the visitor's AI, too. It passes on what stands on its best card.
        sites.model.when(request, ({ last }) => {
          if (last.role !== "tool") return null;
          const said = JSON.parse(last.content);
          return { text: (said.replies ?? said.result.replies)[0] };
        });
        await setUpAnAi(page);
        await ask(page, typed);
        const card = await consent(page);
        assert.ok(
          card.includes(request) &&
            card.includes("The recovery desk") &&
            card.includes("our own website, for the first weeks"),
          card.join(" | "),
        );
        await decide(page);
        await hear(page, says);
        await page.getByRole("link", { name: way }).waitFor();
      }));
});
