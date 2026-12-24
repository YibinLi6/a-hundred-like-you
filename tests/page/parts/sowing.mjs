// What to sow once the new knee may kneel again: a question that the page offers next to the advice on
// kneeling. Our recovery desk and another team's website answer it together. That website is a stand-in,
// and what it says is a real reply.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { neighbour, openIn } from "../../agents/helpers/neighbour.mjs";
import { hears, listen } from "../helpers/ears.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { boxes, caption, openPage, scene, textOf, titleOf } from "../helpers/window.mjs";
import { withCards } from "./cards.mjs";

const CLOCK = neighbour({ url: "https://wbavon.github.io/sow-clock/sow_clock" }), PAGE = "https://wbavon.github.io/sow-clock/";
const [{ reply: LIST }] = JSON.parse(readFileSync(new URL("../../visit/fixtures/their-replies.json", import.meta.url), "utf8")).real.good;
const HERS = "#weeks .sowing", WIDE = { width: 1440, height: 900 }, PHONE = { width: 390, height: 844 };
/** A phone, the same with the bars of its browser, smaller ones, and one on its side. */
const PHONES = [PHONE, { width: 390, height: 664 }, { width: 360, height: 640 }, { width: 375, height: 553 }, { width: 844, height: 390 }];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** What the page itself says about that website. */
const ABOUT = "Sow Clock says what can be sown around the last spring frost, and how many days it takes until the first harvest. It is a website of another team in this challenge. We don't run it and haven't checked it.";

/** The answer on this question, after both desks were asked about it. */
const at = (question, goal = question, more = {}) => ({ kept: visitWith([goal], { asked: [question], ...more }), place: { scene: "answer", question } });
const byTheirWords = (quote) => at("knee-kneel", { quote, question: "knee-kneel" });
const month = (page) => page.locator(HERS).getByRole("combobox", { name: "Month of the operation" });
const ask = (page) => page.locator(HERS).getByRole("button", { name: "Ask the guide" });

/** Whether they see who gets the words, and can say yes and no to that, without moving anything: [name, yes, no]. */
const inSight = (page) => page.locator("dialog.request[open]").locator("#request-to b, .yes-no .btn").evaluateAll((all) => all.map((one) => {
  const { top, bottom, left, width } = one.getBoundingClientRect();
  return top >= 0 && bottom <= innerHeight && one.contains(document.elementFromPoint(left + width / 2, (top + bottom) / 2));
}));

export function sowing(world) {
  /** The answer on kneeling, where that website has its list ready. `asked` fills with the addresses at which somebody asks there. */
  async function open(t, options = {}) {
    const asked = [];
    world.sites.model.when("after the last spring frost?", ({ last, tools }) => (last.role === "tool" || !tools.length ? { text: LIST } : null));
    const page = await openPage(t, world.sites, { ...at("knee-kneel"), strangers: [CLOCK.origin], ...options, before: async (page) => {
      await listen(page);
      page.context().on("request", (request) => { if (request.url().startsWith(PAGE)) asked.push(request.url()); });
      await openIn(page.context(), CLOCK);
    } });
    await withCards(page);
    await page.locator(HERS).waitFor();
    if (options.width) await page.locator(`${HERS} summary`).click(); // on a phone it is folded up like the cards around it
    return { page, asked };
  }

  for (const [window, size, sizes] of [["a wide window", {}, [WIDE, { width: 1024, height: 768 }]], ["a phone", PHONE, PHONES]]) {
    test(`on ${window} the guide asks two websites, and what the other one says stands there large and whole`, async (t) => {
      const { page, asked } = await open(t, size);
      assert.deepEqual(await month(page).locator("option").allTextContents(), MONTHS);
      assert.equal(await month(page).inputValue(), "3", "in June there is a lot to sow");
      assert.equal(await page.locator(HERS).getByRole("link", { name: "Sow Clock" }).getAttribute("href"), PAGE);
      assert.match(await textOf(page, HERS), /It asks the recovery desk first, and then Sow Clock, a website of another team in this challenge\.$/);
      await month(page).selectOption("February");
      await ask(page).click();

      const card = page.locator("dialog.request[open]");
      for (const [words, why] of [
        ["When can people try kneeling on a new knee?", null],
        ["What does your catalog say can be sown outdoors in May in England, after the last spring frost? In plain sentences, please: the crops, and how many days until the first harvest.",
          "After an operation in February, people can try kneeling in May at the earliest."],
      ]) {
        await card.locator("blockquote", { hasText: words }).waitFor();
        if (why) assert.equal(await textOf(page, "#request-why"), why);
        for (const one of sizes.toReversed()) { // the last one is the window they have
          await page.setViewportSize(one);
          assert.deepEqual(await inSight(page), [true, true, true], `the name, a yes and a no at ${one.width} by ${one.height}, with ${words.length} letters`);
        }
        assert.deepEqual(asked.filter((address) => address.includes("/bridge/")), [], "nothing of theirs runs before a yes");
        await card.locator(".row .btn").first().click();
      }

      const answer = async () => {
        for (const theirs of ["blockquote", "h3"]) await page.locator(`#found ${theirs}`).waitFor(); // after a reload the card comes later
        assert.equal(await titleOf(page), "Two other websites have answered.");
        assert.equal(await textOf(page, "#found blockquote"), LIST);
        assert.match(await textOf(page, "#found .quoted"), /^Sow Clock is somebody else's website\. We don't run it and haven't checked it\. .+ The guide asked: What does your catalog say can be sown outdoors in May .+ first harvest\.$/);
        assert.equal(await textOf(page, "#found h3"), "Kneeling on a new knee for the first time", "the card that says when");
      };
      await answer();
      await caption(page);
      assert.ok(await page.locator("#guide .caption").isHidden(), "nobody needs it twice");
      const [[list], [bar]] = [await boxes(page, "#found blockquote"), await boxes(page, "#guide")];
      assert.ok(list.top > 0 && list.bottom < bar.top, `the list ends at ${list.bottom}, and the bar begins at ${bar.top}`);
      assert.deepEqual(await page.evaluate(() => JSON.parse(sessionStorage.getItem("hundred-visit")).visit.words), ["My operation is in February. What could I sow once I may kneel again?"]);

      await page.reload();
      await answer();
      await page.getByRole("button", { name: "Go back" }).first().click();
      await scene(page, "answer");
    });
  }

  test("for a month that website knows nothing about, the page says when it is, and nobody is asked", async (t) => {
    const { page } = await open(t);
    await month(page).focus();
    await page.evaluate(() => { globalThis.said.length = 0; });
    await month(page).selectOption("August");
    assert.equal(await textOf(page, HERS), `And then My operation is in ${MONTHS.join(" ")} . What could I sow once I may kneel again? After an operation in August, people can try kneeling in November at the earliest. ${ABOUT}`);
    assert.equal(await ask(page).count(), 0);
    await hears(page, "says: After an operation in August, people can try kneeling in November at the earliest.");
    await month(page).selectOption("March");
    await ask(page).waitFor();
  });

  test("it begins with the month they have told", async (t) => {
    const { page } = await open(t, at("knee-kneel", "knee-kneel", { words: ["My new knee is planned for May. I want to kneel in my garden again."] }));
    assert.equal(await month(page).inputValue(), "5");
    assert.match(await textOf(page, HERS), /After an operation in May, people can try kneeling in August at the earliest\./);
  });

  test("without an AI it says when they may kneel, and leads to that website", async (t) => {
    const { page } = await open(t, at("knee-kneel", "knee-kneel", { off: true }));
    assert.equal(await ask(page).count(), 0);
    assert.ok((await textOf(page, HERS)).endsWith(`After an operation in March, people can try kneeling in June at the earliest. ${ABOUT}`));
    assert.equal(await page.locator(`${HERS} a`).getAttribute("href"), PAGE);
  });

  test("it stands next to the advice on kneeling, and nowhere else", async (t) => {
    // It comes once the agents have loaded. Then the button for the AI says that it is on.
    const shows = async (options) => {
      const page = await openPage(t, world.sites, { ...PHONE, ...options });
      await withCards(page);
      await page.locator("#ai", { hasText: /: on$/ }).waitFor();
      await page.waitForLoadState("networkidle");
      return page.locator(HERS).isVisible();
    };
    assert.equal(await shows(byTheirWords("I want to kneel in my garden again")), true);
    assert.equal(await shows(byTheirWords("I want to kneel down to pray")), false, "that is not about a garden");
    assert.equal(await shows(at("knee-night")), false);
    assert.equal(await shows(at("hip-socks")), false);
  });

  test("somebody who asks for their mum asks for her", async (t) => {
    const page = await openPage(t, world.sites, { ...PHONE, ...byTheirWords("My mum can't kneel in her garden any more") });
    await withCards(page);
    await page.locator(HERS).waitFor();
    assert.equal(await textOf(page, HERS), "And then What could your mum sow then?");
    await page.locator(`${HERS} summary`).click();
    assert.match((await page.locator(`${HERS} form .t-label`).allInnerTexts()).join(" "), /^My mum.s operation is in [\s\S]+\. What could my mum sow once kneeling is allowed again\?$/);
  });
}
