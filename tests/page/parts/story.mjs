// Who did what: "Who did what" begins with the story of the visit. What it says comes from what happened, and whoever
// wants to can read each exchange with an AI or another website word for word.

import assert from "node:assert/strict";
import test from "node:test";
import { tabTo } from "../helpers/ears.mjs";
import { gate } from "../helpers/model.mjs";
import { openSlips, sayYes, threeAnswered } from "../helpers/offers.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { openPage, scene, textOf, write } from "../helpers/window.mjs";
import { answered } from "./walk.mjs";

const STORY = "dialog.asked[open] .story",
  KNEELING = { scene: "answer", question: "knee-kneel" };

export function story(world) {
  const kept = (words, options) => {
    const one = visitWith(["knee-kneel"], options);
    Object.assign(one.visit, { words: [words] });
    Object.assign(one.agents, { transcript: [{ who: "visitor", at: "2026-12-28T10:00:00.000Z", text: words }] });
    return one;
  };
  const openStory = async (page) => {
    await page.locator("#asked").click();
    await page.locator(STORY).waitFor();
  };
  const steps = (page) =>
    page
      .locator(`${STORY} .step`)
      .allInnerTexts()
      .then((all) => all.map((text) => text.replace(/\s+/g, " ").trim()));

  test("the story names each hand, and next to an AI's own words stands what the page made of them", async (t) => {
    const words = "I live alone, two doors from the mill.",
      thanks = "Thank you, the mill is quiet today.";
    const reading = gate({
      text: "[count:knee-kneel] of 100 people like you could kneel. 87% of them were happy with it.",
    });
    let begins;
    const hasBegun = new Promise((resolve) => {
      begins = resolve;
    });
    world.sites.model.when(thanks, () => {
      begins();
      return reading.step();
    });
    const page = await openPage(t, world.sites, {
      kept: kept(words, { told: [["alone", "I live alone"]] }),
      place: KNEELING,
    });
    await answered(page);
    await openSlips(page);
    await page.getByRole("button", { name: "Ask both" }).click();
    await threeAnswered(page);
    await write(page, thanks);
    await page.locator("#guide-box").press("Enter");
    await hasBegun;
    await openStory(page);

    // Whoever has opened it while the guide is still answering sees the answer come.
    assert.equal(await page.locator(`${STORY} .step.by-page s`).count(), 0);
    reading.open();
    await page.locator(`${STORY} .step.by-page s`).waitFor();

    await page.keyboard.press("Escape");
    const { origins } = world.sites,
      sent = [];
    page.on("request", (request) => sent.push(new URL(request.url()).origin));
    await openStory(page);
    assert.deepEqual(
      [...new Set(sent)].filter((origin) => origin !== origins.main),
      [],
      "to tell it nobody else is asked",
    );
    const all = await steps(page),
      at = (pattern) => all.findIndex((one) => pattern.test(one));
    const order = [
      /^You I live alone, two doors/,
      /^This page .*Added up 256 hospitals and found [\d,]+ people like you\. \d+ of 100 people like you could kneel/,
      /^You Let this page ask both websites\./,
      /^The recovery desk, an AI from another website of ours(, [\d.]+ seconds)? Brought \d+ of its \d+ cards\./,
      /^The evidence desk, an AI from another website of ours/,
      /^This page Asked CiteGuard, without an AI\. It is another team’s website\./,
      /^You Thank you, the mill/,
      /^Guide, an AI(, [\d.]+ seconds)? Answered in its own words\./,
      /^This page .*87%.* Crossed out: a percentage without a source\./,
    ].map(at);
    assert.ok(
      !order.includes(-1) && order.every((place, i) => i === 0 || place > order[i - 1]),
      `${order}\n${all.join("\n")}`,
    );

    const read = JSON.stringify([words, thanks].flatMap((said) => world.sites.model.askedAbout(said)));
    assert.ok(read.includes(thanks));
    for (const told of ["Added up", "tap.", "Let this page", "10,068"])
      assert.ok(!read.includes(told), `an AI was given a line of the story: ${told}`);

    const byGuide = page
      .locator(`${STORY} .step.by-ai`)
      .filter({ hasText: /^\s*Guide, an AI/ })
      .last();
    await byGuide.locator("summary").press("Enter");
    assert.match(
      await byGuide.locator("pre").innerText(),
      /^\[count:knee-kneel\] of 100 people like you could kneel\. 87%/,
    );
    const made = byGuide.locator(".exact > div > p").first();
    assert.match(await made.innerText(), /^\d+ of 100 people like you could kneel/);
    assert.equal(await made.locator("s").innerText(), "87%");
    assert.equal(await made.locator(".scribbled").count(), 0, "whoever looks behind the page can read it");

    // Each address there is one that this page has fetched, and it still has something.
    const desk = page.locator(`${STORY} .step`).filter({ hasText: "Brought" }).first();
    await desk.locator("summary").click();
    assert.match(
      await desk.innerText(),
      /What went out\s+What should somebody who lives alone .*\s+What came back\s+[^]*Not sent to it: your answers to the short questions and the rest of what you wrote\./,
    );
    // The person of a step stays beside the name, and what opens stands on the same ground as the rest of it.
    for (const [width, height] of [
      [390, 844],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      const [name, person, exact] = await desk.evaluate((step) =>
        [".hand", "img", ".proof[open] h4"].map((one) => {
          const { left, top, bottom } = step.querySelector(one).getBoundingClientRect();
          return { left, top, bottom };
        }),
      );
      assert.ok(person.top < name.bottom && person.bottom < exact.top, `${width}: ${person.top} beside ${name.bottom}`);
      const ground = await desk.evaluate(
        (step) => step.getBoundingClientRect().left + parseFloat(getComputedStyle(step).backgroundPositionX),
      );
      assert.ok(exact.left - ground > 12, `${width}: the words begin at ${exact.left} and their ground at ${ground}`);
      assert.match(await byGuide.locator(".hand").innerText(), /^Guide, an AI, \d+\.\d seconds$/, `${width}`);
    }
    const files = await page.locator(`${STORY} .proof a`).evaluateAll((links) => links.map(({ href }) => href));
    assert.ok(
      files.some((href) => href === `${origins.recovery}/recovery.network.json`),
      files.join(),
    );
    assert.ok(
      files.some((href) => href.endsWith("/bundles/knee-kneel.bin")),
      files.join(),
    );
    for (const file of files) assert.equal((await fetch(file)).status, 200, file);

    await page.keyboard.press("Escape");
    await page.reload();
    await answered(page).catch(() => scene(page, "found"));
    await openStory(page);
    assert.deepEqual(await steps(page), all, "a reload changes nothing in it");
  });

  test("each AI has its name and a line in plain words, also one that the page has no words for", async (t) => {
    const one = kept("Thank you, that will do.", {}),
      entry = {
        at: "2026-12-28T10:00:01.000Z",
        kind: "model",
        to: "relay.example",
        by: null,
        model: "@cf/google/gemma-4-26b-a4b-it",
        what: [],
        tools: [],
        size: 100,
        ms: 420,
        site: world.sites.origins.main,
      };
    one.agents.log = [
      ["listener", "NO"],
      ["some_helper", "Yes."],
    ].map(([agent, text], i) => ({ ...entry, id: i + 1, agent, reply: { text, calls: [] } }));
    const page = await openPage(t, world.sites, { kept: one, place: KNEELING });
    await answered(page);
    await openStory(page);
    const all = (await steps(page)).join(" | ");
    assert.match(
      all,
      /Safety check, an AI, 0\.4 seconds Looked for signs that somebody needs a doctor right now\. There were none\./,
    );
    assert.match(all, /Some helper, an AI, 0\.4 seconds Was asked, and gave an answer\./);
  });

  test("whoever looks here for those who made the page finds them one tap away, and the visit stays as it is", async (t) => {
    const page = await openPage(t, world.sites, { kept: kept("I want to kneel again."), place: KNEELING });
    await answered(page);
    await openStory(page);
    const [made] = await Promise.all([
      page.context().waitForEvent("page"),
      page.locator(STORY).getByRole("link", { name: "Who made this page?" }).click(),
    ]);
    await made.waitForFunction(() => {
      const { top, bottom } = document.getElementById("end-title")?.getBoundingClientRect() ?? {};
      return bottom > 0 && top >= 0 && bottom <= innerHeight;
    });
    assert.match(await textOf(made, "#end .tell"), /^It is an independent project/);
    assert.equal(await made.evaluate(() => sessionStorage.getItem("hundred-visit")), null, "it is a visit of its own");
    assert.ok(await page.locator(STORY).isVisible());
    assert.match(page.url(), /#\/answer/);
  });

  for (const [width, height] of [
    [1440, 900],
    [320, 640],
  ]) {
    test(`without an AI the story says so and is still right, at ${width}x${height}`, async (t) => {
      const words = `I live alone, and it is ${width} steps to the shop.`;
      const page = await openPage(t, world.sites, {
        width,
        height,
        kept: kept(words, { told: [["alone", "I live alone"]], off: true }),
        place: KNEELING,
      });
      await answered(page);
      await openSlips(page);
      await sayYes(page);
      await threeAnswered(page);
      await openStory(page);
      assert.match(await textOf(page, STORY), /No AI took part\. The page went by the words it knows\./);
      assert.equal(await page.locator(`${STORY} .by-ai`).count(), 0);
      const all = await steps(page);
      assert.match(
        all.at(-3),
        /^This page Asked the recovery desk, without an AI\. It sent \d+ of its \d+ cards\..*Asked the evidence desk, without an AI\./,
      );
      // Only their tap has asked another team's tool.
      assert.match(all.at(-2), /^You /);
      assert.match(all.at(-1), /^This page Asked CiteGuard, without an AI\./);
      const wide = await page
        .locator(STORY)
        .evaluate((one) =>
          [one, ...one.querySelectorAll("*")]
            .filter((part) => !part.closest("img") && part.getBoundingClientRect().right > innerWidth + 1)
            .map((part) => part.className || part.tagName),
        );
      assert.deepEqual(wide, [], "nothing stands out of the window");
      await tabTo(page, "Word for word");
      await page.keyboard.press("Enter");
      assert.ok(
        await page
          .locator(`${STORY} .proof[open] a`)
          .first()
          .getAttribute("href")
          .then((href) => href.endsWith("/bridge/action-bridge.html")),
      );
    });
  }
}
