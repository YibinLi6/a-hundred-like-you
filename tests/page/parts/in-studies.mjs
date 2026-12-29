// What the range beside a figure is called in studies, and the agent on another team's website that explains the word. That
// website is a stand-in with the files of the real one, and what its agent says is up to the test's model.

import assert from "node:assert/strict";
import test from "node:test";
import { inRoot, readJson } from "../../../tools/files.mjs";
import { neighbour, openIn } from "../../agents/helpers/neighbour.mjs";
import { listen } from "../helpers/ears.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { openPage, scene, textOf, titleOf } from "../helpers/window.mjs";
import { answered } from "./walk.mjs";

const { neighbours } = await readJson(inRoot("sites", "main", "neighbours.json"));
const { url, page: PAGE, question: WORDS } = neighbours.find(({ name }) => name === "Endpoint Primer");
const SITE = new URL(url).origin;
const HERE = "#limits .in-studies";
const SAYS = "A confidence interval is a range. The true value most likely lies in this interval.";
/** The browser itself writes down every request that fails. */
const FAILED = /ERR_FAILED|Failed to (load|fetch)|did not load/;

const button = (page) => page.locator(HERE).getByRole("button");

export function inStudiesPart(world) {
  /** The answer on kneeling. `asked` fills with the addresses at which somebody asks that website. */
  async function open(t, { off = false, isSilent = false, ...options } = {}) {
    const asked = [];
    world.sites.model.when(WORDS, ({ last }) =>
      last.role === "tool" ? { text: SAYS } : { tool: "website_explain_term", input: { term: "confidence interval" } },
    );
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"], { off }),
      place: { scene: "answer", question: "knee-kneel" },
      strangers: [SITE],
      ...options,
      before: async (page) => {
        await listen(page);
        page.context().on("request", (request) => {
          if (request.url().startsWith(SITE)) asked.push(request.url());
        });
        if (isSilent) await page.context().route(`${SITE}/**`, (route) => route.abort());
        else await openIn(page.context(), neighbour({ url }));
      },
    });
    await answered(page);
    return { page, asked };
  }

  for (const [where, options] of [
    ["", {}],
    [" on a phone", { width: 390, height: 844 }],
  ])
    test(`one tap${where} asks the other team's agent for these words, and nothing of its website is loaded before`, async (t) => {
      const { page, asked } = await open(t, options);
      await button(page).waitFor();
      assert.equal(
        await textOf(page, HERE),
        "In studies, a range like this is called a “confidence interval”. " +
          "Endpoint Primer explains words like that. It belongs to another team in this challenge. We don't run it and haven't checked it. " +
          `${WORDS} We send these words and nothing else. Ask Endpoint Primer`,
      );
      assert.equal(await page.locator(HERE).getByRole("link", { name: "Endpoint Primer" }).getAttribute("href"), PAGE);
      assert.deepEqual(asked, []);

      await button(page).click();
      await scene(page, "found");
      assert.equal(await titleOf(page), "Endpoint Primer has answered.");
      assert.equal(await textOf(page, "#found .leaf blockquote"), SAYS);
      assert.equal(
        await textOf(page, "#found .leaf .was-asked"),
        `Our guide asked: ${WORDS.replace(/"([^"]+)"/, "‘$1’")} We sent these words and nothing else.`,
      );
      assert.ok(asked.length > 0);
      assert.equal(await page.locator("dialog[open]").count(), 0, "the tap was the yes, so nobody is asked again");

      await page.getByRole("button", { name: "Go back" }).first().click();
      await scene(page, "answer");
      const before = asked.length;
      assert.equal(
        await textOf(page, HERE),
        "In studies, a range like this is called a “confidence interval”. See what came back",
      );
      await button(page).click();
      await scene(page, "found");
      assert.equal(asked.length, before, "it has answered already");
    });

  test("no agent of theirs can think without an AI, so then the page doesn't speak of them", async (t) => {
    const { page, asked } = await open(t, { off: true });
    await page.waitForFunction((here) => document.querySelector(here)?.childElementCount === 0, HERE);
    assert.equal(await page.locator(HERE).isVisible(), false);
    assert.deepEqual(asked, []);
  });

  test("when no answer comes, the page says so where they are, and they can ask once more", async (t) => {
    const { page } = await open(t, { isSilent: true, expected: FAILED });
    await button(page).click();
    await page.locator(`${HERE} .silent`).waitFor();
    assert.equal(
      await textOf(page, `${HERE} .silent`),
      "Endpoint Primer didn't answer just now. Its page may open all the same.",
    );
    await page.waitForFunction(() => /: Endpoint Primer did not answer/.test(globalThis.said.at(-1)));
    assert.equal(await button(page).innerText(), "Ask once more");
    await scene(page, "answer");
  });
}
