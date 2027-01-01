// Our recovery desk asks one thing back, over what it has just handed over. The people and the papers stay where they
// are: words come into a bubble that has had its place from the start, and at most one more card comes on top.

import assert from "node:assert/strict";
import test from "node:test";
import { inRoot, readJson } from "../../../tools/files.mjs";
import { hears, listen, saidAfterName, tabTo } from "../helpers/ears.mjs";
import { faultsOf, lettersOf } from "../helpers/looks.mjs";
import { gate } from "../helpers/model.mjs";
import { openSlips } from "../helpers/offers.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { boxes, openPage, scene, textOf, write } from "../helpers/window.mjs";

const [ALONE, STAIRS] = await readJson(inRoot("sites", "recovery", "cards.json")).then((cards) =>
  ["H04", "H08"].map((ref) => cards.find((card) => card.ref === ref).title),
);
const ASKED =
  "Do you have stairs at home? If you say yes, we send only this: There are stairs at home. If you say no, nothing is sent. Yes No";

export function asksBack(world) {
  /**
   * Somebody who lives alone has said yes to both of our desks, and what came back is on the page. `words` are what they
   * wrote. No other test has the same, because all of them share one AI.
   */
  async function open(
    t,
    words,
    { goal = "knee-kneel", off = false, taps, button = "Ask both", guide = null, ...options } = {},
  ) {
    const kept = visitWith([goal], { told: [["alone", "I live alone"]], off, taps });
    Object.assign(kept.visit, { words: [words] });
    if (guide) world.sites.model.when(words, ({ tools }) => (tools.length ? null : guide()));
    const page = await openPage(t, world.sites, { kept, place: { scene: "answer", question: goal }, ...options });
    await openSlips(page);
    await page.getByRole("button", { name: button }).click();
    await scene(page, "found");
    return page;
  }
  const bubble = (page, state) => page.locator(`#found .bubble.${state}`).waitFor();
  const tap = (page, name) => page.locator("#found .bubble").getByRole("button", { name, exact: true }).click();
  const titles = (page) => page.locator('#found .from-site[data-kind="recovery"] .leaf h3').allInnerTexts();
  /** What the desk has handed over before it asks. The one for somebody who lives alone is among them, and the one on stairs isn't. */
  const handedOver = async (page) => {
    const had = await titles(page);
    assert.deepEqual([had.includes(ALONE), had.includes(STAIRS)], [true, false], had.join("\n"));
    return had;
  };
  /** Where everything stands that must not move while the question comes and goes. */
  const places = async (page) =>
    JSON.stringify([
      await page.evaluate(() => scrollY),
      ...(await Promise.all(
        ["#found h1", "#found .visitor", "#found .clerk", "#found .leaf"].map((part) => boxes(page, part)),
      )),
    ]);
  /** What the list of who was asked says about other websites. */
  const listOf = async (page) => {
    await page.locator("#asked").click();
    const list = await textOf(page, "dialog.asked[open] section:nth-of-type(2)");
    await page.keyboard.press("Escape");
    return list;
  };

  /** What the story at the top of "Who did what" says. */
  const storyOf = async (page) => {
    await page.locator("#asked").click();
    await page.locator("dialog.asked[open]", { hasText: "It asked back" }).waitFor();
    const all = await textOf(page, "dialog.asked[open]");
    await page.keyboard.press("Escape");
    return all;
  };

  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    test(`without an AI the desk asks one thing back, and a yes brings one more card on top, at ${width}x${height}`, async (t) => {
      const page = await open(t, `I live alone, ${width} steps from the sea.`, { off: true, width, height });
      await bubble(page, "asked");
      assert.equal(await textOf(page, "#found .bubble"), ASKED);
      const had = await handedOver(page);
      await page.locator("#found .bubble").scrollIntoViewIfNeeded();
      const at = await page.evaluate(() => scrollY),
        [before] = await boxes(page, "#found .bubble");
      await tap(page, "Yes");
      await bubble(page, "yes");
      assert.equal(await textOf(page, "#found .bubble"), "Then take this card, too.");
      assert.deepEqual(await titles(page), [STAIRS, ...had], "the others stay as they were");
      const [after] = await boxes(page, "#found .bubble");
      assert.deepEqual(
        [await page.evaluate(() => scrollY), after.top],
        [at, before.top],
        "the window stays where it was",
      );
      assert.equal(
        await page.evaluate(() => document.activeElement.className),
        "bubble yes",
        "and so does whoever goes by keys",
      );

      const list = await listOf(page);
      assert.ok(
        list.includes("The recovery desk wanted to know whether there are stairs at home. This page passed it on."),
        list,
      );
      assert.match(
        list,
        /There are stairs at home\. No AI took part\. This page sent the words, and the website found the answer by itself\./,
      );
      assert.match(await storyOf(page), /It asked back: “Do you have stairs at home\?” This page passed it on\./);

      // They are one answer now: for somebody who goes on and comes back, and after a reload.
      await page.reload();
      await bubble(page, "yes");
      assert.deepEqual(await titles(page), [STAIRS, ...had]);
      await page.goBack();
      await scene(page, "answer");

      // Its question is one for the appointment, unless they take it off.
      const question = page.locator('#sheet .table .asks > ul > li[data-id="H08"]');
      await page.getByRole("button", { name: "Make a page for my appointment" }).first().click();
      await question.waitFor();
      assert.match(
        await question.innerText(),
        /My stairs at home are like this\. How should I go up and down them at first\?/,
      );
      await question.getByRole("button", { name: /^Leave this out/ }).click();
      await question.waitFor({ state: "detached" });
      await page.goBack();
      await scene(page, "answer");
      await page.goForward();
      await page.locator("#sheet .table .asks").waitFor();
      await page.waitForTimeout(500);
      assert.equal(await question.count(), 0);

      // And the page for the fridge knows of the stairs. They read that before it goes out.
      await page.getByRole("button", { name: "One for the fridge, too" }).first().click();
      await scene(page, "fridge");
      await page.locator(".goes-out", { hasText: "They live alone and have to use stairs." }).waitFor();
      await page.locator(".fridge-side .do").getByRole("button", { name: "Ask two websites" }).click();
      await page
        .locator(".fridge-door li:not(.blank)", { hasText: "Stairs: good leg up first, new knee down first." })
        .waitFor();
    });

    test(`the guide keeps a question back that the visitor has answered, and nothing has moved, at ${width}x${height}`, async (t) => {
      const { open: go, step } = gate({ text: "My bed is in the front room" }),
        said = `I live alone. My bed is in the front room, ${width} nights by now.`;
      const page = await open(t, said, { width, height, guide: step });
      await bubble(page, "open");
      assert.ok(
        (await page.locator("#found .bubble .dots").isVisible()) &&
          !(await page.locator("#found .bubble .question").isVisible()),
      );
      const before = await places(page);
      go();
      await bubble(page, "kept");
      const why =
        "The recovery desk wanted to know whether there are stairs at home. Your guide kept it back: you had written “My bed is in the front room”.";
      assert.deepEqual([await textOf(page, "#found .bubble"), await places(page)], [why, before]);
      assert.equal(await page.locator("#found .bubble button:visible").count(), 0);
      assert.ok((await listOf(page)).includes(why));
      const read = world.sites.model.askedAbout(said).filter(({ tools }) => !tools.length);
      assert.deepEqual([read.length, read[0].messages.length], [1, 2], "one short request more for the whole visit");
      await page.reload();
      await bubble(page, "kept");
      assert.equal(await textOf(page, "#found .bubble"), why);
    });
  }

  test("the guide passes the question on, and a no sends nothing", async (t) => {
    const { open: go, step } = gate({ text: "ASK" }),
      page = await open(t, "I live alone with a cat called Tilda.", { guide: step });
    await bubble(page, "open");
    const before = await places(page);
    go();
    await bubble(page, "asked");
    assert.deepEqual([await textOf(page, "#found .bubble"), await places(page)], [ASKED, before]);
    const had = await handedOver(page);
    await tap(page, "No");
    await bubble(page, "no");
    assert.equal(await textOf(page, "#found .bubble"), "Then you don't need the card on stairs.");
    assert.deepEqual(await titles(page), had);
    const list = await listOf(page);
    assert.ok(
      list.includes(
        "The recovery desk wanted to know whether there are stairs at home. Your guide passed it on. You said no, so nothing was sent.",
      ),
      list,
    );
    assert.equal(list.split(/It answered/).length, 3, "both desks were asked once");
    assert.match(
      await storyOf(page),
      /It asked back: “Do you have stairs at home\?” You hadn.t said, so your guide passed it on\./,
    );
  });

  // Asked how others do on stairs, the page shows the number and has a goal for it. The page for the fridge takes that for none of theirs.
  test("after a no there is no line on stairs on the page for the fridge either, even if they ask about their mum's", async (t) => {
    const page = await open(t, "I live alone, and I want to kneel in church again.", { off: true });
    await bubble(page, "asked");
    await tap(page, "No");
    await bubble(page, "no");
    await page.goBack();
    await scene(page, "answer");
    await write(page, "My mum is 82. Can she still climb stairs after it?");
    await page.locator("#guide-box").press("Enter");
    await page.locator("#answer .result", { hasText: "could walk down a flight of stairs" }).waitFor();
    await page.evaluate(() => {
      location.hash = "#/fridge";
    });
    await scene(page, "fridge");
    const ask = page.getByRole("button", { name: "Ask two websites" });
    await ask.waitFor();
    assert.match(await textOf(page, ".goes-out"), /month by month\? They live alone\. They want to kneel\.”$/);
    await ask.click();
    await page.locator(".fridge-side .do").getByRole("button", { name: "Print", exact: true }).waitFor();
    const lines = await page.locator(".fridge-door .fridge-row li:not(.blank) > p").allInnerTexts();
    assert.deepEqual([lines.length, lines.filter((line) => /stairs/i.test(line))], [10, []], lines.join("\n"));
  });

  test("when the desk's own agent wants to know nothing, or something else, nothing shows that it could", async (t) => {
    for (const [goal, joint, wish] of [
      ["hip-socks", "a new hip", "nothing"],
      ["hip-limp", "a new hip or knee", "What is your blood pressure?"],
    ]) {
      const about = `What should somebody who lives alone get ready before ${joint}?`;
      world.sites.model.when(about, ({ tools }) =>
        tools.includes("website_first_weeks")
          ? { tool: "website_first_weeks", input: { joint: "hip", about, ask_back: wish } }
          : null,
      );
      const page = await open(t, `I live alone, and my hip hurts. ${wish}`, { goal });
      await page.waitForTimeout(500);
      assert.equal(await page.locator("#found .bubble").count(), 0, wish);
      assert.doesNotMatch(await listOf(page), /wanted to know|blood pressure/);
      await page.close();
    }
  });

  test("when the desk can't be reached with the answer, the bubble says so, and another tap works", async (t) => {
    const { recovery } = world.sites.origins,
      page = await open(t, "I live alone near a mill.", { off: true, expected: /ERR_FAILED/ });
    await bubble(page, "asked");
    const had = await handedOver(page);
    await page.context().route(`${recovery}/bridge/**`, (route) => route.abort());
    await tap(page, "Yes");
    await bubble(page, "sent");
    assert.equal(await page.locator("#found .bubble button:visible").count(), 0, "one tap is enough");
    await page.locator("#found .bubble.asked").waitFor({ timeout: 25_000 }); // the frame of a bridge has ten seconds to answer
    assert.match(
      await textOf(page, "#found .bubble"),
      /^Do you have stairs at home\? .*recovery desk.* If you say yes, we send only this/,
    );
    assert.deepEqual(await titles(page), had);
    await page.context().unroute(`${recovery}/bridge/**`);
    await tap(page, "Yes");
    await bubble(page, "yes");
    assert.deepEqual(await titles(page), [STAIRS, ...had]);
  });

  test("whoever listens hears the question once, and answers it with the keys alone", async (t) => {
    const page = await open(t, "I live alone near a wood.", { off: true, before: listen });
    await page.waitForFunction(() => said.some((line) => line.includes("asks")));
    await page.waitForTimeout(900);
    const said = await page.evaluate(() => globalThis.said.splice(0));
    assert.equal(
      said.filter((line) => line === "says: The recovery desk asks: Do you have stairs at home?").length,
      1,
      said.join("\n"),
    );
    assert.ok(
      said.indexOf("heading: Two other websites have answered.") < said.findIndex((line) => line.includes("asks")),
      said.join("\n"),
    );
    await tabTo(page, "No");
    assert.equal(await saidAfterName(page), "If you say no, nothing is sent.");
    await page.keyboard.press("Shift+Tab");
    assert.equal(
      await saidAfterName(page),
      "If you say yes, we send only this: There are stairs at home.",
      "what goes out is said before anybody presses",
    );
    await page.evaluate(() => globalThis.said.splice(0));
    await page.keyboard.press("Enter");
    await bubble(page, "yes");
    await hears(page, "group: One moment.", "group: Then take this card, too.");
    await page.keyboard.press("Tab");
    assert.equal(
      await page.evaluate(() => document.activeElement.closest(".leaf")?.querySelector("h3").innerText),
      STAIRS,
      "the new card comes next",
    );
  });

  test("a yes that somebody writes counts like the tap, and the guide says what the desk says", async (t) => {
    const page = await open(t, "I live alone near a lock.", { off: true });
    await bubble(page, "asked");
    const had = await handedOver(page);
    await page.locator("#guide-box").fill("Yes, I do.");
    await page.locator("#guide-box").press("Enter");
    await bubble(page, "yes");
    assert.deepEqual(await titles(page), [STAIRS, ...had]);
    await page.locator("#guide .caption", { hasText: "Then take this card, too." }).waitFor();
  });

  test("on paper, upright or across, nobody asks anything, and each part of a card has room for its words", async (t) => {
    const page = await open(t, "I live alone near a pier.", { off: true });
    await bubble(page, "asked");
    await page.emulateMedia({ media: "print" });
    for (const [width, height] of [
      [718, 1040],
      [1040, 718],
    ]) {
      await page.setViewportSize({ width, height });
      const parts = await page
        .locator("#found .bubble, #found .leaf-foot > *")
        .evaluateAll((all) =>
          all.filter((one) => one.checkVisibility()).map((one) => [one.className || one.tagName, one.offsetWidth]),
        );
      assert.ok(
        parts.length > 4 && parts.every(([name, wide]) => name !== "bubble asked" && wide > 200),
        `${width} wide: ${JSON.stringify(parts)}`,
      );
    }
  });

  test("the bubble fits into every window, with large letters, too, and in every language of the page", async (t) => {
    for (const [code, button] of [
      ["en", "Ask both"],
      ["es", "Preguntar a las dos"],
      ["zh", "两个都问"],
    ]) {
      const page = await open(t, `I live alone near a hill, ${code}.`, {
        off: true,
        button,
        before: (page) =>
          page.addInitScript((code) => {
            if (top === window && location.host) sessionStorage.setItem("hundred-language", code);
          }, code),
      });
      await bubble(page, "asked");
      for (const [width, height, letters] of [
        [1440, 900, 16],
        [1024, 768, 16],
        [768, 1024, 16],
        [390, 844, 16],
        [320, 568, 16],
        [390, 844, 24],
      ]) {
        await page.setViewportSize({ width, height });
        await lettersOf(page, letters);
        await page.waitForTimeout(150);
        assert.deepEqual(await faultsOf(page), [], `${code}, ${width} by ${height}, letters of ${letters}`);
      }
      await page.close();
    }
  });
}
