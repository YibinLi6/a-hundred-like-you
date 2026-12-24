// What a tab keeps or can't keep, what comes out of the printer, and a clock that is wrong.

import assert from "node:assert/strict";
import test from "node:test";
import { openPage } from "../helpers/window.mjs";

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
}
