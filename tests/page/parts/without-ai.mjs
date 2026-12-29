// What reaches the visitor from our two desks when no AI answers: none is on, or it fails after the yes. Code asks the
// desks over their bridges then. To the visitor it looks the same, and the list of who was asked says how it was.

import assert from "node:assert/strict";
import test from "node:test";
import { offer, openSlips, threeAnswered } from "../helpers/offers.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { boxes, caption, openPage, scene, textOf, titleOf, write } from "../helpers/window.mjs";

const SIZES = [
  [1440, 900],
  [390, 844],
];
const BY_CODE = "This page sent the words, and the website found the answer by itself.";

export function withoutAi(world) {
  const { stringify } = JSON;
  /** Each test has a goal and a thing told of its own, because they share one AI and look at what it was asked. */
  const open = (t, goal, { told, off = true, transcript = [], words = [], ...options }) => {
    const kept = visitWith([goal], { told, off });
    Object.assign(kept.agents, { transcript });
    Object.assign(kept.visit, { words });
    return openPage(t, world.sites, { kept, place: { scene: "answer", question: goal }, ...options });
  };
  const askBoth = async (page) => {
    await openSlips(page);
    const words = await page.locator(".slips q").allInnerTexts();
    await page.getByRole("button", { name: /^(Ask both|Preguntar a las dos)$/ }).click();
    return words;
  };
  /** What the list of who was asked says about other websites. */
  const listOf = async (page) => {
    await page.locator("#asked").click();
    const list = await textOf(page, "dialog.asked[open] section:nth-of-type(2)");
    await page.keyboard.press("Escape");
    return list;
  };
  const inWindow = async (page, selector, height) => {
    for (const { top, bottom } of await boxes(page, selector))
      assert.ok(top >= 0 && bottom <= height + 1, stringify({ selector, top, bottom, height }));
  };

  for (const [width, height] of SIZES) {
    test(`with no AI on, one tap still brings what both desks know, at ${width}x${height}`, async (t) => {
      const goal = width > 1000 ? "knee-limp" : "knee-stand",
        { model } = world.sites;
      const page = await open(t, goal, { told: [["tablets", "I can't take ibuprofen"]], width, height });
      await openSlips(page);
      assert.match(
        await textOf(page, "#guide .offer"),
        /^You wrote “I can't take ibuprofen”\. Shall I ask our two other websites\? We send only these words\. Then CiteGuard, by another team, checks the studies by number\./,
      );
      const words = await askBoth(page);
      assert.match(
        words.join(" | "),
        /^What should somebody who can't take some painkillers do before a new knee\? \| What helps people .* after a new knee\?$/,
      );
      assert.equal(await page.locator("dialog[open]").count(), 0, "nobody asks a second time");
      await scene(page, "found");
      await threeAnswered(page);
      assert.deepEqual(await page.locator("#found .sign h2").allInnerTexts(), [
        "The recovery desk",
        "The evidence desk",
      ]);
      assert.ok((await page.locator("#found .leaf").count()) >= 2);
      assert.deepEqual(
        words.map((one) => model.askedAbout(one).length),
        [0, 0],
        "no AI read them",
      );

      const list = await listOf(page);
      for (const one of words) assert.ok(list.includes(`${one} No AI took part. ${BY_CODE} It answered:`), list);
    });

    test(`with no AI on, a typed question for a desk goes there after a yes, at ${width}x${height}`, async (t) => {
      const [asked, desk, title] =
        width > 1000
          ? ["What helps me sleep after the operation?", "The evidence desk", /^Sleep was on average no better/]
          : ["When can I drive again?", "The recovery desk", /^Driving again/];
      const page = await open(t, "knee-night", { width, height });
      await write(page, asked);
      await page.keyboard.press("Enter");
      const card = page.locator("dialog.request[open]");
      await card.waitFor();
      assert.equal(await textOf(page, "dialog.request blockquote"), `New knee: ${asked}`);
      assert.ok((await textOf(page, "dialog.request .to")).startsWith(desk));
      await card.getByRole("button", { name: "Send it" }).click();
      await scene(page, "found");
      assert.match(await textOf(page, "#found .leaf h3"), title);
      assert.ok((await caption(page)).startsWith(`${desk} says: `));
      await inWindow(page, "#guide .sub, #guide .caption .btn", height);
    });
  }

  test("an AI that fails after the yes is not mentioned in the bar, but in the list of who was asked", async (t) => {
    const page = await open(t, "hip-limp", { told: [["caring", "I look after my husband"]], off: false });
    await openSlips(page);
    const words = await page.locator(".slips q").allInnerTexts();
    for (const one of words) world.sites.model.when(one, () => ({ status: 429, says: "3036: daily free allocation" }));
    await page.getByRole("button", { name: "Ask both" }).click();
    await scene(page, "found");
    assert.deepEqual(await page.locator("#found .sign h2").allInnerTexts(), ["The recovery desk", "The evidence desk"]);
    await caption(page);
    assert.equal(await page.getByRole("button", { name: "Try again" }).count(), 0);
    assert.doesNotMatch(await textOf(page, "#guide"), /allowance|free AI/);
    const list = await listOf(page);
    assert.equal(list.split("The AI gave no answer we could use.").length, 3, list);
    for (const one of words) assert.equal(list.split(one).length, 2, "it was sent once");
    assert.equal(await textOf(page, "#ai"), "AI guide: off");
  });

  // The desks send what their cards say in Spanish, too. Where that doesn't come, the guide says why it is English.
  for (const [speaks, how, isGone] of [
    ["es", "in Spanish"],
    [null, "that stayed in English"],
    ["es", "in Spanish, without the desks' translation", true],
  ]) {
    test(`somebody who writes in Spanish ${isGone ? "learns which words are English and why" : "hears in Spanish what both desks know"}, on a page ${how}`, async (t) => {
      const said = "Quiero dormir mejor con una cadera nueva. Vivo sola.",
        why = "Esto está en inglés. Sin una IA no puedo traducirlo.";
      const page = await open(t, "hip-night", {
        told: [["alone", "Vivo sola"]],
        words: [said],
        transcript: [{ who: "visitor", text: said, at: "2026-12-23T12:00:00.000Z" }],
        ...(isGone && { expected: /ERR_FAILED/ }),
        before: async (page) => {
          if (speaks)
            await page.addInitScript((code) => {
              if (top === window && location.host) sessionStorage.setItem("hundred-language", code);
            }, speaks);
          if (isGone) await page.context().route("**/cards.es.json", (route) => route.abort());
        },
      });
      await askBoth(page);
      await scene(page, "found");
      const links = await page
        .locator("#found .sign a:visible")
        .evaluateAll((all) => all.map(({ href }) => new URL(href).pathname));
      assert.deepEqual(
        links,
        speaks ? ["/es", "/es"] : ["/", "/"],
        "the desks' own pages are read in the language of this one",
      );
      const titles = await page.locator("#found .from-site .leaf:first-child h3").allInnerTexts(),
        line = page.locator("body > .voice p", {
          hasText: isGone ? why : "Nuestra página sobre la recuperación dice:",
        });
      await line.waitFor({ state: "attached" });
      if (isGone) {
        await caption(page);
        assert.equal(await textOf(page, "#guide .sub"), why, "the guide doesn't say again what stands on the papers");
      }
      // Each word as a screen reader takes it: in the language of the nearest element that names one.
      const { en: english, es: spanish } = await line.evaluate((one) => {
        const heard = { en: "", es: "" },
          words = document.createTreeWalker(one, NodeFilter.SHOW_TEXT);
        while (words.nextNode())
          heard[words.currentNode.parentElement.closest("[lang]").lang.slice(0, 2)] += words.currentNode.data;
        return heard;
      });
      assert.match(spanish, /^Nuestra página sobre la recuperación dice:/);
      assert.doesNotMatch(spanish, /\b(the|and|with|after)\b/i);
      // The titles are as they stand on the papers. On a page that stayed in English that is all the English there is.
      assert.ok(
        titles.length === 2 && titles.every((title) => (speaks && !isGone ? spanish : english).includes(title)),
        `${titles.join(" | ")}: ${english} / ${spanish}`,
      );
      if (speaks && !isGone) assert.equal(english, "");
      if (!speaks)
        assert.equal(titles.reduce((rest, title) => rest.replace(title, ""), english).replace(/[\s().]/g, ""), "");
      const list = await listOf(page);
      if (speaks) assert.match(list, /localhost:\d+ .* No ha intervenido ninguna IA\. /);
    });
  }

  test("when the AI and the bridges are down, the guide says so, and can try again", async (t) => {
    const asked = "What helps people walk further after a new knee?";
    let isDown = false;
    world.sites.model.when(asked, () => {
      isDown = true;
      return { status: 500 };
    });
    const page = await open(t, "knee-walk", {
      told: [],
      off: false,
      expected: /ERR_FAILED/,
      before: (page) =>
        page
          .context()
          .route(`${world.sites.origins.evidence}/bridge/**`, (route) => (isDown ? route.abort() : route.continue())),
    });
    await offer(page).waitFor();
    await page.waitForTimeout(800);
    await page.getByRole("button", { name: "Ask", exact: true }).focus();
    await page.keyboard.press("Enter");
    const again = page.getByRole("button", { name: "Try again" });
    await again.waitFor({ timeout: 25_000 }); // the frame of a bridge has ten seconds to answer
    assert.match(await caption(page), /^Our free AI is not working just now\. .*Try again/);
    isDown = false;
    world.sites.model.when(asked, () => null);
    await again.click();
    await scene(page, "found");
    assert.deepEqual(await page.locator("#found .sign h2").allInnerTexts(), ["The evidence desk"]);
  });
}
