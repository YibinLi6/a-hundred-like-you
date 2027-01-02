// What a visitor sees on a slow or broken line, and whether they can go on.

import assert from "node:assert/strict";
import test from "node:test";
import { gate } from "../helpers/model.mjs";
import { openSlips } from "../helpers/offers.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { caption, openPage, ready, scene, textOf, write } from "../helpers/window.mjs";

const KNEEL = "I want to kneel in my garden again, it's my knee.";
const FAILED = /ERR_FAILED|Failed to (load|fetch)/;

/** Loses one file of the page so many times, and lets it through after that. */
function lose(file, times = 1) {
  let left = times;
  return (page) => page.route(`**/${file}`, (route) => (left-- > 0 ? route.abort() : route.continue()));
}

export function troubleNetwork(world) {
  // Their Wi-Fi is gone for a moment while the page loads. All of it has come but one of two short lists. Nobody asks
  // for that again, so the page stays dead: "The list of desks can't be loaded, so nothing can be counted."
  test("a line that is gone for a moment while the page loads keeps nobody out", async (t) => {
    for (const file of ["epoch.json", "catalogue/catalogue.json"]) {
      const page = await openPage(t, world.sites, { before: lose(file), expected: FAILED });
      assert.equal(await page.locator("#trouble").isVisible(), false, file);
      await page.getByRole("button", { name: "My knee", exact: true }).click();
      await scene(page, "pictures");
    }
  });

  // The line goes in the first half second. The words of the page are there, but none of its looks and no script. It is a
  // white page with small print and dead buttons, and nothing says that it should look different.
  test("whoever gets the page without its looks reads how to go on", async (t) => {
    const page = await openPage(t, world.sites, {
      before: (page) => page.route(/\.(?:css|js)$/, (route) => route.abort()),
      whole: false,
      expected: FAILED,
    });
    const line = page.getByText("If this page looks bare, some of its parts did not come.");
    assert.ok(await line.isVisible());
    await page.unrouteAll();
    await line.getByRole("link", { name: "Load it again" }).click();
    await ready(page);
    assert.equal(
      await page.getByText("If this page looks bare").isVisible(),
      false,
      "with the looks there it says nothing",
    );
  });

  // Somebody's Wi-Fi blinks for a second while the page loads. Every message was answered with "No AI is set up" from
  // then on, and nothing but a reload brought the AI back.
  for (const [what, file] of [
    ["the list of the guide's agents", "agent-manifest.json"],
    ["one of the guide's scripts", "runtime/engine.js"],
  ]) {
    test(`when ${what} is lost once while the page loads, the next message still reaches the AI`, async (t) => {
      const page = await openPage(t, world.sites, { before: lose(file), expected: FAILED });
      await page.locator("#say").fill(KNEEL);
      await page.locator("#say").press("Enter");
      await scene(page, "heard");
      assert.match(await caption(page), /^I heard “kneel in my garden again”\. If that is right, go on\./);
      assert.equal(await textOf(page, "#ai"), "AI guide: on");
    });
  }

  // The AI is off, and code asks our desks. Whom the page may ask is known only when all files of the guide are there. It
  // waits a few seconds for them, and on a slow line a question then got "No AI is set up", which a desk could have answered.
  test("with the AI off, a question on a slow line still goes to the desk", async (t) => {
    const { open, step } = gate();
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-night"], { off: true }),
      place: { scene: "answer", question: "knee-night" },
      before: (page) =>
        page.route("**/runtime/engine.js", async (route) => {
          await step();
          await route.continue().catch(() => {});
        }),
    });
    await write(page, "What helps me sleep after the operation?");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() =>
      /is reading what you wrote|No AI is set up/.test(document.getElementById("guide").textContent),
    );
    open();
    await page.locator("dialog.request[open]").getByRole("button", { name: "Send it" }).waitFor();
  });

  // Whoever only has a look at the first screen needs no page for an appointment. So it comes with their first goal.
  test("the page for the appointment comes with the first goal, and when the line was gone one tap gets it", async (t) => {
    const PAGE = "**/js/page/sheet.js";
    let asked = 0; // counted here, because the browser's own list of files ends after 250
    const page = await openPage(t, world.sites, {
      before: (page) =>
        page.route(PAGE, (route) => {
          asked += 1;
          return route.continue();
        }),
    });
    await page.getByRole("button", { name: "My knee", exact: true }).click();
    await scene(page, "pictures");
    assert.equal(asked, 0);
    await Promise.all([page.waitForResponse(PAGE), page.locator("#pictures .tile").first().click()]);
    assert.equal(asked, 1);

    const late = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"]),
      place: { scene: "sheet" },
      before: (page) => page.route(PAGE, (route) => route.abort()),
      whole: false,
      expected: FAILED,
    });
    const failed = late.locator("#sheet").getByText("This page did not load."),
      aloud = late.getByRole("log").getByText("This page did not load.");
    await failed.waitFor();
    await aloud.waitFor({ state: "attached" });
    assert.equal(await textOf(late, "#sheet h1"), "For my appointment");
    await late.unrouteAll();
    await late.locator("#sheet").getByRole("button", { name: "Try again" }).click();
    await late.locator("#sheet .paper h1").waitFor();
    assert.equal(await failed.count(), 0);
  });

  test("what stands behind the first screen comes with the first tap, and when the line was gone one tap gets it", async (t) => {
    const REST = "**/js/page/scenes.js";
    let asked = 0;
    const page = await openPage(t, world.sites, {
      expected: FAILED,
      before: (page) =>
        page.route(REST, (route) => {
          asked += 1;
          return route.abort();
        }),
    });
    assert.equal(asked, 0);
    await page.getByRole("button", { name: "My knee", exact: true }).click();
    await scene(page, "pictures");
    await page.locator("#pictures .tile").first().click();
    await page.evaluate(() => {
      location.hash = "knee-kneel";
    });
    await page.locator("#about").getByText("This page did not load.").waitFor();
    assert.ok(asked > 0);
    // Our website can be reached, and the file stays missing, as one does in Safari: the page loads again, at the same place.
    await Promise.all([
      page.waitForEvent("load"),
      page.locator("#about").getByRole("button", { name: "Try again" }).press("Enter"),
    ]);
    await page.locator("#about").getByText("This page did not load.").waitFor();
    await page.unrouteAll();
    await page.locator("#about").getByRole("button", { name: "Try again" }).press("Enter"); // a second click right after the first counts once
    await page.locator("#about").getByRole("button", { name: "Yes, easily" }).waitFor();
    await page.waitForFunction(() => document.activeElement.matches("#about h1"));
  });

  // The page has come, they write, and the line is gone in the moment when their words go. Whoever were told to load the
  // page again would have to write it all again.
  test("words that are sent while the line is gone can go again with one tap", async (t) => {
    const page = await openPage(t, world.sites, { expected: FAILED });
    await page.context().route("**/guard/**", (route) => route.abort());
    await page.locator("#say").fill(KNEEL);
    await page.locator("#say").press("Enter");
    await page.locator("#guide").getByText("The page could not load all of its own files.").waitFor();
    await page.context().unrouteAll();
    await page.locator("#guide .caption").getByRole("button", { name: "Try again" }).click({ timeout: 3000 });
    await scene(page, "heard");
    assert.match(await caption(page), /^I heard “kneel in my garden again”\./);
  });

  // Somebody has only tapped so far, so what checks the words of an AI has not been needed yet. They say yes to an offer on
  // a train that enters a tunnel. "Asking the evidence desk" stood there for good, without a box to write in.
  test("whoever says yes to an offer while the line is gone reads what is wrong, and one tap asks again", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-stand"], { told: [] }),
      place: { scene: "answer", question: "knee-stand" },
      expected: /ERR_INTERNET_DISCONNECTED|Failed to (load|fetch)/,
    });
    await openSlips(page);
    await page.context().setOffline(true);
    await page.locator("#guide .offer .yes").click();
    assert.match(await caption(page), /^The page could not load all of its own files\. /);
    await page.context().setOffline(false);
    await page.locator("#guide .caption").getByRole("button", { name: "Try again" }).click();
    await scene(page, "found");
  });

  // They have written two lines, slowly, and one part of the page did not come. "Load it again" gives them an empty box.
  test("whoever loads a page again that did not come as a whole finds their words in the box", async (t) => {
    const words = `${KNEEL}\nI live alone.`;
    for (const [way, loadAgain] of [
      ["the link", (page) => page.getByRole("link", { name: "Load it again" }).click()],
      ["the browser's own button", (page) => page.reload()],
    ]) {
      const page = await openPage(t, world.sites, {
        before: lose("js/visit.js", Infinity),
        whole: false,
        expected: FAILED,
      });
      await page.getByText("The page could not load all of its parts.").waitFor();
      await page.locator("#say").fill(words);
      await page.unrouteAll();
      await loadAgain(page);
      await ready(page);
      assert.equal(await page.locator("#say").inputValue(), words, way);
      await page.locator("#say").press("Enter");
      await scene(page, "heard");
      await page.reload();
      await ready(page);
      assert.equal(await page.locator("#say").inputValue(), "", "they come back once");
    }
  });
}
