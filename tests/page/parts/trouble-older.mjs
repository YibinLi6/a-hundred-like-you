// Browsers that are older than ours, and browsers that block more than ours.

import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { filesIn } from "../../../tools/files.mjs";
import { gate } from "../helpers/model.mjs";
import { openSlips } from "../helpers/offers.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { boxes, caption, openPage, ready, scene, textOf, titleOf } from "../helpers/window.mjs";
import { answered } from "./walk.mjs";

const KNEELING = { scene: "answer", question: "knee-kneel" };
const ALONE = { kept: visitWith(["knee-kneel"], { told: [["alone", "I live alone"]] }), place: KNEELING };
const FAILED = /ERR_FAILED|ERR_BLOCKED_BY_CLIENT|Failed to (load|fetch)/;
const TOO_OLD = "This browser is too old for this page. Please try another one, or a newer phone or computer.";
const NOT_LOADED = "The page could not load all of its parts. Please check your connection.";

/** Changes every script on its way to the page, or only one. */
const change = (page, file, changed) =>
  page.route(`**/${file}`, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: changed(await response.text()) });
  });
/** Safari before 16.4 can't read a pattern with "(?<!" or "(?<=" in it, nor any script that has one. No browser can read what stands there instead. */
const asInSafari15 = (page) => change(page, "*.js", (script) => script.replace(/\(\?<(?=[!=])/g, "(?<%"));
/** While a new version of the page goes online, a browser may get one file of the old one: it has nothing by the name that another file asks for. */
const withAnotherVersion = (page) =>
  change(page, "ui/once.js", (script) => script.replaceAll("countOnce", "countTwice"));
/** Chrome 109 is the last one for Windows 7 and 8. These came later. */
const asInChrome109 = (page) =>
  page.addInitScript(() => {
    for (const list of [Array.prototype, Object.getPrototypeOf(Uint8Array.prototype)])
      for (const way of ["toSorted", "toReversed", "toSpliced", "with"]) delete list[way];
    delete AbortSignal.any;
  });

/** Tapped before the page can answer, so this doesn't wait until it has. */
const tapKnee = (page) => page.locator('[data-joint="knee"]').first().dispatchEvent("click");
/** What a screen reader finds in the page, also words that come from a style sheet. */
const inSight = (page) => page.locator("body").ariaSnapshot();

export function troubleOlder(world) {
  test("the guide answers in Chrome 109, too", async (t) => {
    const page = await openPage(t, world.sites, { ...ALONE, before: asInChrome109 });
    await openSlips(page);
    await page.getByRole("button", { name: "Ask both" }).click();
    await scene(page, "found");
    assert.equal(await titleOf(page), "Two other websites have answered.");
    await page.locator("#guide-box").waitFor(); // they can write again
    await page.locator("#found").getByRole("button", { name: "Go back" }).first().click();
    await scene(page, "answer");
    for (const part of ["#help", "#weeks"]) await page.locator(`${part} article`).first().waitFor();
  });

  // An iPhone 7. The page looks whole and does nothing: after a tap it says that the rest is on its way, and
  // that they can wait or load it again. Neither of the two ever helps.
  test("a browser that is too old says so at once, in the visitor's language", async (t) => {
    for (const [locale, says, width, height] of [
      ["en-GB", TOO_OLD, 1440, 900],
      ["en-GB", TOO_OLD, 390, 844],
      ["es-ES", /^Este navegador es demasiado antiguo/, 390, 844],
      ["zh-CN", /^这个浏览器太旧/, 320, 568],
    ]) {
      const page = await openPage(t, world.sites, {
        locale,
        width,
        height,
        before: asInSafari15,
        whole: false,
        expected: /Invalid regular expression/,
      });
      const strip = page.locator("#trouble");
      await strip.waitFor();
      await page.waitForLoadState(); // the stylesheet that puts the strip at the foot of the window can come after it
      assert.match(await textOf(page, "#trouble"), says instanceof RegExp ? says : new RegExp(`^${says}$`));
      assert.equal(await strip.getByRole("link").count(), 0, "loading it again does not help here");
      assert.equal(await strip.locator("span").evaluate((one) => one.closest("[lang]").lang), locale.slice(0, 2));
      const [covers] = await boxes(page, "#trouble"),
        [call] = await boxes(page, ".maker span");
      assert.ok(call.top >= 0 && call.bottom <= covers.top, `the number to call is covered at ${width} by ${height}`);
      await tapKnee(page);
      await page.waitForTimeout(1000); // longer than a tap waits for its answer
      assert.doesNotMatch(await textOf(page, "#trouble"), /One moment/);
    }
  });

  // Whoever loads the page while a new version goes online may get files of both. They wait for a page that never
  // comes, while loading it again would help at once.
  test("a file from another version of the page is a reason to load it again", async (t) => {
    const page = await openPage(t, world.sites, {
      before: withAnotherVersion,
      whole: false,
      expected: /does not provide an export/,
    });
    await page.locator("#arrive h1").waitFor();
    await tapKnee(page);
    await page.getByText(NOT_LOADED).waitFor();
    await page.unrouteAll();
    await page.getByRole("link", { name: "Load it again" }).click();
    await ready(page);
    assert.equal(await page.locator("#trouble").isVisible(), false);
  });

  // The words and pictures of the first screen are there, and that is all. No tap does anything, and nobody says why.
  for (const file of ["js/early.js", "js/page/memory.js"]) {
    test(`when ${file} never comes, the page says so without it`, async (t) => {
      const page = await openPage(t, world.sites, {
        before: (page) => page.route(`**/${file}`, (route) => route.abort()),
        whole: false,
        expected: FAILED,
      });
      await page.locator("#arrive h1").waitFor();
      await page.waitForLoadState();
      assert.doesNotMatch(await inSight(page), /could not load/, "that is not sure so early");
      await page.evaluate(() => {
        for (const one of document.getAnimations()) one.finish();
      }); // what comes by itself after a while
      assert.match(await inSight(page), /could not load all of its parts/);
    });
  }

  // "Check our work" in a browser that is too old: "The tables are on their way." for ever, and six grey buttons.
  test("“Check our work” says it, too, in a browser that is too old", async (t) => {
    const page = await openPage(t, world.sites, {
      path: "check/",
      before: asInSafari15,
      whole: false,
      expected: /Invalid regular expression/,
    });
    await page.waitForLoadState();
    await page.waitForFunction(() => document.querySelector(".soon").disabled);
    for (const one of await page.locator("[data-status]").allInnerTexts()) assert.doesNotMatch(one, /on their way/);
    assert.equal(await textOf(page, "[data-status]"), TOO_OLD);
    assert.equal(await page.locator("[data-aloud]").first().textContent(), TOO_OLD, "for a screen reader, too");
  });

  // The kit page is for people at a clinic. No clinics in the room, "= ?" and buttons that do nothing, and no word why.
  for (const [when, before, says] of [
    ["a browser is too old", asInSafari15, TOO_OLD],
    [
      "a script of it is lost",
      (page) => page.route("**/kit/js/three/three.js", (route) => route.abort()),
      "This page could not load all of its parts. Check your connection and load the page again.",
    ],
  ]) {
    test(`the kit page says it, too, when ${when}`, async (t) => {
      for (const [width, height] of [
        [1440, 900],
        [390, 844],
      ]) {
        const page = await openPage(t, world.sites, {
          path: "kit/",
          width,
          height,
          before,
          whole: false,
          expected: /Invalid regular expression|ERR_FAILED/,
        });
        await page.locator("[data-status]").filter({ hasText: says }).waitFor({ timeout: 5000 });
        const [why] = await boxes(page, "[data-status]");
        assert.ok(why.bottom <= height, `it is not in the first window at ${width} by ${height}`);
      }
    });
  }

  // Nobody would go down to the end of a page that does nothing to read there why.
  for (const name of ["check", "kit"]) {
    test(`without scripts ${name}/ says at its top why nothing happens`, async (t) => {
      for (const [width, height] of [
        [1440, 900],
        [390, 844],
      ]) {
        const page = await openPage(t, world.sites, {
          path: `${name}/`,
          width,
          height,
          javaScriptEnabled: false,
          whole: false,
        });
        await page.waitForLoadState();
        const [why] = await boxes(page, "noscript .strip");
        assert.ok(why?.height > 0 && why.bottom <= height, `it is not in the first window at ${width} by ${height}`);
      }
    });
  }

  // Safari 16.4 to 17.3, on an iPhone 8 for example. A blind visitor hears what they said and then what the guide
  // offers. The answer between the two is missing.
  test("a screen reader is told the answer in Safari 16 and 17, too", async (t) => {
    const page = await openPage(t, world.sites, {
      ...ALONE,
      before: (page) =>
        page.addInitScript(() => {
          delete Element.prototype.checkVisibility;
        }),
    });
    await answered(page);
    await page
      .locator("body > .voice p", { hasText: /\d+ of 100 people like you could kneel/ })
      .waitFor({ state: "attached" });
  });

  // Firefox before 125. Whoever has written something sees an empty stage until the AI has read it, for some seconds.
  test("the visitor's words are on stage while the AI reads, in an older Firefox, too", async (t) => {
    const mine = "I would love to kneel on the kitchen floor again, with my new knee.",
      reading = gate();
    world.sites.model.when(mine, reading.step);
    t.after(reading.open);
    const page = await openPage(t, world.sites, {
      before: (page) =>
        page.addInitScript(() => {
          delete Intl.Segmenter;
        }),
    });
    await page.locator("#say").fill(mine);
    await page.locator("#say").press("Enter");
    await scene(page, "listening");
    assert.equal(await titleOf(page), mine);
  });

  test("where the frames of our two websites are blocked, the guide says that they did not answer", async (t) => {
    const { evidence, recovery } = world.sites.origins;
    const page = await openPage(t, world.sites, {
      ...ALONE,
      expected: FAILED,
      before: (page) =>
        page.route(
          (url) => [evidence, recovery].includes(url.origin),
          (route) =>
            route.request().resourceType() === "document" ? route.abort("blockedbyclient") : route.continue(),
        ),
    });
    await openSlips(page);
    const number = await titleOf(page);
    await page.getByRole("button", { name: "Ask both" }).click();
    await page
      .locator("#guide .sub", {
        hasText: /The (recovery|evidence) desk did not answer, so I don’t know what it would say\./,
      })
      .waitFor({ timeout: 25_000 }); // a frame has ten seconds to answer, and either can be the last
    await caption(page);
    assert.equal(await titleOf(page), number);
    await page.getByRole("button", { name: "Everything said so far" }).click();
    for (const desk of ["recovery", "evidence"])
      await page
        .locator("dialog[open]")
        .getByText(`The ${desk} desk did not answer, so I don’t know what it would say.`)
        .waitFor();
  });

  test("a card that is named in everything said so far opens, and whoever goes by keys is at its title", async (t) => {
    const words = "Tell me something about gardens in the autumn";
    world.sites.model.when(words, () => ({ text: "It says that kneeling can be practised [E01]." }));
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"], { cards: ["E01"] }),
      place: { scene: "answer", question: "knee-kneel" },
    });
    await page.locator("#ai[data-on]").waitFor();
    await page.locator("#guide-box").fill(words);
    await page.keyboard.press("Enter");
    await page.locator("#guide .caption a").waitFor();
    await page.getByRole("button", { name: "Everything said so far" }).click();
    await page.locator("dialog[open] .talk .by-guide a").last().press("Enter");
    await page.locator("dialog[open]").waitFor({ state: "hidden" });
    await page.locator("#found-title").waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.id), "found-title");
  });

  // A company or a hospital lets through what is on its list, and only our main address is on it.
  test("where nothing but our main address gets through, each part says what it can't reach, and one tap asks again", async (t) => {
    const { main } = world.sites.origins;
    let isClosed = true;
    const page = await openPage(t, world.sites, {
      expected: FAILED,
      before: (page) =>
        page.route(
          (url) => url.origin !== main,
          (route) => (isClosed ? route.abort() : route.continue()),
        ),
    });
    await page.locator("#say").fill("I want to kneel in my garden again, it's my knee.");
    await page.locator("#say").press("Enter");
    await scene(page, "heard");
    assert.match(
      await caption(page),
      /^Our free AI can’t be reached just now\. .*I looked for key words in what you wrote\./,
    );
    await page
      .locator("#heard")
      .getByRole("button", { name: /^Yes, go on: / })
      .click();
    await scene(page, "about");
    for (const answer of ["No, not at all", "Yes", "A woman"]) {
      await page.getByRole("button", { name: answer, exact: true }).press("Enter");
      await page.waitForFunction(
        (answer) => !document.querySelector("#about:not([hidden])")?.textContent.includes(answer),
        answer,
      );
    }
    await page.getByRole("button", { name: "Ask them again" }).waitFor();
    assert.match(
      await textOf(page, "#answer"),
      /0 hospitals can be counted None of the regions can be reached right now\. Check your connection and try again\./,
    );
    isClosed = false;
    await page.getByRole("button", { name: "Ask them again" }).click();
    await answered(page);
    assert.match(await titleOf(page), /^\d+ of 100 people like you could kneel/);
  });

  // 90 lists of December 2026 stop nothing of ours, and hide nothing. Most of their rules are about words like these,
  // and two are about any address at workers.dev, where we are: /init and /js/script.js.
  test("nothing of ours has a name that blockers look for", async (t) => {
    const TELLS =
      /(^|[^a-z])(ads?|advert\w*|adserver|affiliates?|analytics|banners?|beacon|gtm|pixels?|promo|sponsor\w*|telemetry|track(er|ing)?|cookie-?\w+|newsletter|popups?|social-?share)([^a-z]|$)/i;
    const sites = path.dirname(world.sites.folder),
      files = await filesIn(sites);
    assert.deepEqual(
      files.filter((file) => TELLS.test(file) || /^[^/]+\/(init|js\/script\.js)$/.test(file)),
      [],
    );
    const page = await openPage(t, world.sites, ALONE);
    await openSlips(page);
    const names = await page.evaluate(() =>
      [...document.querySelectorAll("*")].flatMap((one) => [one.id, ...one.classList]),
    );
    assert.ok(names.length > 500, `only ${names.length} names`);
    assert.deepEqual(
      [...new Set(names)].filter((name) => TELLS.test(name)),
      [],
    );
  });
}
