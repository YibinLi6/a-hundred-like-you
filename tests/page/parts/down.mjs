// What the page says when others do not answer, and how it goes on from there.

import assert from "node:assert/strict";
import test from "node:test";
import { askHere, letter } from "../helpers/offers.mjs";
import { openPage, scene, textOf, titleOf } from "../helpers/window.mjs";
import { facts, visitWith } from "../helpers/visits.mjs";
import { answered } from "./walk.mjs";

const KNEELING = { scene: "answer", question: "knee-kneel" };
/** The browser itself writes down every request that fails. */
const FAILED = /ERR_FAILED|ERR_INTERNET_DISCONNECTED|Failed to (load|fetch)/;

/** Lets no request through to these sites until the test says so. */
function cutOff(origins) {
  let down = true;
  return {
    restore: () => { down = false; },
    before: (page) => page.context().route((url) => origins.includes(url.origin), (route) => (down ? route.abort() : route.continue())),
  };
}

export function down(world) {
  const opening = (t, { before }, { off = false, ...more } = {}) => openPage(t, world.sites, { kept: visitWith(["knee-kneel"], { taps: { sex: "woman", disability: "yes" }, off }), place: KNEELING, expected: FAILED, before, ...more });

  test("when no desk can be reached the page says so, and asks again when told to", async (t) => {
    const line = cutOff(Object.values(world.sites.origins.desks));
    const page = await opening(t, line);
    await page.getByRole("button", { name: "Ask them again" }).waitFor();
    assert.match(await titleOf(page), /^0 desks can be used None of the regions can be reached right now\./);
    line.restore();
    await page.getByRole("button", { name: "Ask them again" }).click();
    await answered(page);
    assert.match(await titleOf(page), new RegExp(`^${facts.example.value} of 100 people like you could kneel`));
  });

  test("while we put new files online, an open page says so, and goes on with them", async (t) => {
    let isDone = false; // until then, epoch.json names other files than the regions and the evidence desk send
    const page = await opening(t, { before: (page) => page.context().route(`${world.sites.origins.main}/epoch.json`, async (route) => {
      if (isDone) return route.continue();
      const epoch = await (await route.fetch()).json(), other = (hash) => [...hash].reverse().join("");
      for (const { bundles } of epoch.regions) for (const id of Object.keys(bundles)) bundles[id] = other(bundles[id]);
      epoch.cards.evidence.sha256 = other(epoch.cards.evidence.sha256);
      return route.fulfill({ json: epoch });
    }) });
    await page.getByRole("button", { name: "Ask them again" }).waitFor();
    assert.equal(await titleOf(page), "0 desks can be used Our numbers may be changing right now, so none of them is used. Ask again in a minute, or load the page again.");
    isDone = true;
    await page.getByRole("button", { name: "Ask them again" }).click();
    await answered(page);
    assert.match(await titleOf(page), new RegExp(`^${facts.example.value} of 100 people like you could kneel`));
    await askHere(page, "#help");
    await page.locator("#help .rule").first().waitFor();
  });

  test("whichever region answers first, the page lists them in the same order", async (t) => {
    const { desks } = world.sites.origins, late = [desks["north-east"], desks.yorkshire], missing = desks.london;
    const page = await opening(t, { before: (page) => page.context().route((url) => [...late, missing].includes(url.origin), async (route) => {
      if (new URL(route.request().url()).origin === missing) return route.abort();
      await new Promise((resolve) => setTimeout(resolve, 900));
      return route.continue().catch(() => {}); // the test may be over by then
    }) });
    await answered(page);
    await page.locator("#asked").click();
    const names = await page.locator("dialog.asked[open] summary b").allTextContents();
    assert.deepEqual(names, await page.evaluate(async () => (await (await fetch("epoch.json")).json()).regions.map(({ name }) => name)));
    assert.match(await textOf(page, "dialog.asked"), / your browser fetched eight files, one for each region that answered\. .* London \d+ desks, left out /);
  });

  test("when one region is missing, the others still count and the page names the one that is not in it", async (t) => {
    const line = cutOff([world.sites.origins.desks["north-east"]]);
    const page = await opening(t, line);
    await answered(page);
    assert.match(await titleOf(page), /^\d+ of 100 people like you could kneel/);
    assert.match(await textOf(page, "#answer .info"), /North East/);
    line.restore();
    await page.getByRole("button", { name: "Ask them again" }).click();
    await page.waitForFunction(() => !document.querySelector("#answer .info").innerText.includes("North East"));
    await answered(page);
    assert.match(await textOf(page, "#answer .info"), new RegExp(`Counted from ${facts["example-people"].text} women`));
  });

  test("while one region hangs, another answer about the visitor changes the page at once", async (t) => {
    const hangs = world.sites.origins.desks.london;
    const page = await opening(t, { before: (page) => page.context().route((url) => url.origin === hangs, () => {}) }); // it never answers
    await answered(page); // when its time is up
    assert.match(await textOf(page, "#answer .info"), /London/);
    const began = Date.now();
    await page.locator('#answer .whom [data-trait="sex"]').click();
    await page.locator("dialog.tries").getByRole("button", { name: "A man" }).click();
    await page.waitForFunction(() => document.querySelector("#answer .whom").innerText.includes(" men "));
    assert.ok(Date.now() - began < 6000, `after ${Date.now() - began} ms`); // a region is given 8 seconds
    assert.match(await textOf(page, "#answer .info"), /London/, "and it still says who is not in it");
  });

  // The frame of a bridge has ten seconds to answer.
  for (const [desk, part, place] of [["evidence", "#help", KNEELING], ["recovery", "#sheet .other-sites", { scene: "sheet" }]]) {
    test(`when the ${desk} desk can't be reached its letter stays, and never says that it has nothing`, async (t) => {
      const line = cutOff([world.sites.origins[desk]]), page = await opening(t, line, { off: true, place });
      const here = letter(page, part), words = here.locator("q").last();
      await here.waitFor();
      const before = await words.innerText();
      await here.getByRole("button").click();
      await here.getByText(`The ${desk} desk can't be reached right now.`).waitFor({ timeout: 25_000 });
      assert.doesNotMatch(await textOf(page, part), /has nothing|no good research|One moment|Asking/);
      assert.equal(await words.innerText(), before, "the same words can go out once more");
      line.restore();
      await here.getByRole("button", { name: "Try again" }).click();
      await here.waitFor({ state: "detached" });
      if (desk === "evidence") await page.locator(`${part} .rule`).first().waitFor();
    });
  }

  test("without the addresses of our websites nobody can be asked, and the page says so and can try again", async (t) => {
    let isDown = true, asked = 0; // the numbers need the same file, and they come first
    const page = await opening(t, { before: (page) => page.context().route(`${world.sites.origins.main}/epoch.json`, (route) => (isDown && (asked += 1) > 1 ? route.abort() : route.continue())) }, { off: true });
    await answered(page);
    await page.locator("#help").getByText("Our other websites can't be reached right now.").waitFor();
    assert.equal(await letter(page, "#help").count(), 0);
    isDown = false;
    await page.locator("#help").getByRole("button", { name: "Try again" }).click();
    await letter(page, "#help").waitFor();
  });

  test("the sheet is whole without the partner desks", async (t) => {
    const { evidence, recovery } = world.sites.origins;
    const page = await opening(t, cutOff([evidence, recovery]), { place: { scene: "sheet" } });
    await page.locator("#sheet .table .paper img.deep").waitFor();
    assert.match(await textOf(page, "#sheet .table .paper"), new RegExp(`${facts.example.value} of 100 people like me could kneel`));
    assert.ok(await page.locator("#sheet .table .paper li").count() >= 1);
  });

  test("without a connection a visit that has its tables goes on", async (t) => {
    const page = await opening(t, { before: async () => {} });
    await answered(page);
    await page.context().setOffline(true);
    await page.locator('#answer .whom [data-trait="sex"]').click();
    await page.locator("dialog.tries").getByRole("button", { name: "A man" }).click();
    await page.waitForFunction(() => document.querySelector("#answer .whom").innerText.includes(" men "));
    await page.getByRole("button", { name: "Make a page for my appointment" }).first().click();
    await scene(page, "sheet");
    await page.locator("#sheet .table .paper img.deep").waitFor();
    await page.context().setOffline(false);
  });
}
