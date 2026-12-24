// What to sow once the new knee may kneel again: a question that the page offers next to the advice on
// kneeling. Our recovery desk and another team's website answer it together. That website is a stand-in.

import assert from "node:assert/strict";
import test from "node:test";
import { neighbour, openIn } from "../../agents/helpers/neighbour.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { caption, openPage, textOf } from "../helpers/window.mjs";
import { withCards } from "./cards.mjs";

const CLOCK = neighbour({ url: "https://wbavon.github.io/sow-clock/sow_clock" }), PAGE = "https://wbavon.github.io/sow-clock/";
const HERS = "#weeks .sowing", PHONE = { width: 390, height: 844 };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const at = (question, goal = question, more = {}) => ({ kept: visitWith([goal], more), place: { scene: "answer", question } });
const byTheirWords = (quote) => at("knee-kneel", { quote, question: "knee-kneel" });

export function sowing(world) {
  test("the visitor chooses the month of the operation, and the guide asks two websites", async (t) => {
    const asked = [];
    world.sites.model.when("in England", ({ last, tools }) => (last.role === "tool" || !tools.length ? { text: "Sunflowers can go into the ground now." } : null));
    const page = await openPage(t, world.sites, { ...at("knee-kneel"), strangers: [CLOCK.origin], before: async (page) => {
      page.context().on("request", (request) => { if (request.url().startsWith(PAGE)) asked.push(request.url()); });
      await openIn(page.context(), CLOCK);
    } });
    await withCards(page);
    const month = page.locator(HERS).getByRole("combobox", { name: "Month of the operation" });
    await month.waitFor();
    assert.deepEqual(await month.locator("option").allTextContents(), MONTHS);
    assert.equal(await month.inputValue(), String((new Date().getMonth() + 2) % 12 + 1), "the one after next");
    assert.equal(await page.locator(HERS).getByRole("link", { name: "Sow Clock" }).getAttribute("href"), PAGE);
    assert.match(await textOf(page, HERS), /It asks the recovery desk first, and then Sow Clock, a website of another team in this challenge\.$/);

    await month.selectOption("October");
    await page.locator(HERS).getByRole("button", { name: "Ask the guide" }).click();
    const card = page.locator("dialog.request[open]");
    for (const [words, why] of [
      [/^When can people try kneeling on a new knee\?$/, null],
      [/\bsown\b.* in England\b/, /^After an operation in October, people can try kneeling in January at the earliest\./],
    ]) {
      await card.locator("blockquote", { hasText: words }).waitFor();
      if (why) assert.match(await textOf(page, "#request-why"), why);
      assert.deepEqual(asked.filter((address) => address.includes("/bridge/")), [], "nothing of theirs runs before a yes");
      await card.locator(".row .btn").first().click();
    }
    await caption(page);
    assert.match(await textOf(page, "#guide .sub"), /^Sow Clock, somebody else.s website, says: Sunflowers can go into the ground now\./);
    const said = await page.evaluate(() => JSON.parse(sessionStorage.getItem("hundred-visit")).visit.words);
    assert.deepEqual(said, ["My operation is in October. What could I sow once I may kneel again?"]);
  });

  test("without an AI there is only the way to that website", async (t) => {
    const page = await openPage(t, world.sites, at("knee-kneel", "knee-kneel", { off: true }));
    await withCards(page);
    await page.locator(HERS).waitFor();
    assert.equal(await page.locator(`${HERS} form`).count(), 0);
    assert.equal(await textOf(page, HERS), "And then What could you sow then? Sow Clock says what can be sown around the last spring frost, and how many days it takes until the first harvest. It is a website of another team in this challenge. We don't run it and haven't checked it.");
    assert.equal(await page.locator(`${HERS} a`).getAttribute("href"), PAGE);
  });

  test("it stands next to the advice on kneeling, and nowhere else", async (t) => {
    const shows = async (options) => {
      const page = await openPage(t, world.sites, { ...PHONE, ...options });
      await withCards(page);
      await page.waitForLoadState("networkidle");
      return page.locator(HERS).isVisible();
    };
    assert.equal(await shows(byTheirWords("I want to kneel in my garden again")), true);
    assert.equal(await shows(byTheirWords("I want to kneel down to pray")), false, "that is not about a garden");
    assert.equal(await shows(at("knee-night")), false);
    assert.equal(await shows(at("hip-socks")), false);
  });

  test("on a phone it is folded up like the cards around it, and somebody who asks for their mum asks for her", async (t) => {
    const page = await openPage(t, world.sites, { ...PHONE, ...byTheirWords("My mum can't kneel in her garden any more") });
    await withCards(page);
    await page.locator(HERS).waitFor();
    assert.equal(await textOf(page, HERS), "And then What could your mum sow then?");
    await page.locator(`${HERS} summary`).click();
    assert.match((await page.locator(`${HERS} form p`).allInnerTexts()).join(" "), /^My mum.s operation is in [\s\S]+\. What could my mum sow once kneeling is allowed again\?/);
  });
}
