// What a tab keeps or can't keep, what comes out of the printer, and a clock that is wrong.

import assert from "node:assert/strict";
import test from "node:test";
import { openPage, ready, scene, textOf } from "../helpers/window.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { answered } from "./walk.mjs";

/** A browser that is told to keep nothing: Chrome, Firefox and Safari then throw as soon as a page asks for its storage. */
const KEEPS_NOTHING = () => {
  for (const name of ["sessionStorage", "localStorage"]) Object.defineProperty(window, name, { get() { throw new DOMException("Access is denied for this document.", "SecurityError"); } });
};

export function troubleKeeping(world) {
  // Somebody opens the page and prints it at once, or saves it as a PDF for their notes. Whoever is cut out of a picture
  // once came as a shape, hundreds of them inside each other: Chrome's preview stood still, and no program opened the PDF.
  test("the first screen can be printed before anybody has scrolled: people who are cut out come as a picture", async (t) => {
    const page = await openPage(t, world.sites);
    assert.equal(await page.locator(".photos canvas").count(), 0, "somebody has scrolled");
    const pdf = (await page.pdf({ format: "A4" })).toString("latin1");
    assert.equal(await page.locator(".photos canvas").count(), 3);
    const cuts = pdf.match(/\/ExtGState\s*\/SMask/g)?.length ?? 0;
    assert.ok(cuts < 20, `there are ${cuts} shapes that cut something out`);
  });

  // They have looked at "Check our work", come back by its link, and tapped "Start again", because others use this computer.
  // Then somebody goes Back, and the browser shows the page they had left just as it was, with every word. Under test Chrome
  // never brings a page back like that, so here it only hears that it has come back.
  test("a page that comes back after somebody has started again is loaded afresh", async (t) => {
    const begunAnew = JSON.stringify({ ...visitWith([]), mark: "another visit" });
    for (const [left, what] of [[null, "nothing"], [begunAnew, "a visit that has begun anew"]]) {
      const page = await openPage(t, world.sites, { kept: visitWith([{ quote: "get up to my daughter's flat", question: "knee-stairs" }]), place: { scene: "answer", question: "knee-stairs" } });
      await answered(page);
      const comesBack = () => page.evaluate(() => {
        window.wasLeft = true;
        dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
      });
      await comesBack();
      await page.waitForTimeout(500);
      assert.equal(await page.evaluate(() => window.wasLeft), true, "the visit is still there, so nobody has to wait for it again");
      await page.evaluate((left) => {
        for (const item of Object.keys(sessionStorage)) if (item.startsWith("hundred-")) sessionStorage.removeItem(item);
        if (left) sessionStorage.setItem("hundred-visit", left);
      }, left);
      await comesBack();
      await page.waitForFunction(() => !window.wasLeft);
      await ready(page);
      await scene(page, "arrive");
      assert.equal(await page.locator("#again").isVisible(), false, `the tab holds ${what}`);
      assert.doesNotMatch(await page.evaluate(() => JSON.stringify(sessionStorage) + JSON.stringify(history.state) + document.body.innerText), /daughter|knee-stairs/, `the tab holds ${what}`);
    }
  });

  // The visit works from start to end without any storage, but a reload ends it. The page once showed a sheet with nothing on
  // it then, and beside it "Take this with you" and "Print".
  test("without storage a reload leads to the first screen, not to an empty sheet", async (t) => {
    const page = await openPage(t, world.sites, { path: "#knee-kneel", before: (page) => page.addInitScript(KEEPS_NOTHING) });
    for (let left = 5; left > 0 && await page.locator("#about").isVisible(); left--) {
      const title = await page.locator("#about h1").innerText();
      await page.locator("#about .ballot button").first().click();
      await page.waitForFunction((title) => document.querySelector("#about").hidden || document.querySelector("#about h1").innerText !== title, title);
    }
    await answered(page);
    await page.getByRole("button", { name: "Make a page for my appointment" }).first().click();
    await scene(page, "sheet");
    assert.match(await textOf(page, "#sheet .paper"), /\d+ of 100 people like me could kneel/);
    await page.reload();
    await ready(page);
    await scene(page, "arrive");
    assert.equal(await page.locator("#sheet").isVisible(), false);
  });
}
