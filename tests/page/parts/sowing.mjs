// What to sow once the new knee may kneel again: the block next to the advice on kneeling, and the same question typed to
// the guide. Our code asks Sow Clock, another team's website, for its list. That website is a stand-in with the list
// that the real one gave.

import assert from "node:assert/strict";
import test from "node:test";
import { openIn } from "../../agents/helpers/neighbour.mjs";
import { PAGE, sowClockWith } from "../../agents/helpers/sow-clock.mjs";
import { hears, listen } from "../helpers/ears.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { caption, openPage, textOf, write } from "../helpers/window.mjs";
import { withCards } from "./cards.mjs";

const HERS = "#weeks .sowing",
  BED = "#weeks .bed",
  PHONE = { width: 390, height: 844 };
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
/** The browser itself writes down every request that fails. */
const FAILED = /ERR_FAILED|Failed to (load|fetch)/;

/** What the page itself says about that website, before and after. */
const ABOUT = "It is a website of another team in this challenge. We don't run it and haven't checked it.";
const JUNE = [
  "Courgettes 45 to 65 days ready in July or August",
  "Beans 50 to 65 days ready in August",
  "Basil 50 to 70 days ready in August",
  "Cucumbers 50 to 70 days ready in August",
  "Sunflowers 60 to 90 days ready in August or September",
  "Sweetcorn 70 to 100 days ready in August or September",
  "Pumpkins 90 to 110 days ready in September or October",
];
const SAID =
  "For June, after the last frost, Sow Clock's list has these, with the days until the first harvest: courgettes (45 to 65), beans (50 to 65), basil (50 to 70), cucumbers (50 to 70), sunflowers (60 to 90), sweetcorn (70 to 100), pumpkins (90 to 110).";

/** The answer on this question, after both desks were asked about it. Nobody has an AI unless `off` is false. */
const at = (question, goal = question, more = {}) => ({
  kept: visitWith([goal], { asked: [question], off: true, ...more }),
  place: { scene: "answer", question },
});
const byTheirWords = (quote) => at("knee-kneel", { quote, question: "knee-kneel" });
const month = (page) => page.locator(HERS).getByRole("combobox", { name: "Month of the operation" });
const ask = (page) => page.locator(HERS).getByRole("button");
const plants = async (page) =>
  (await page.locator(`${BED} li`).allInnerTexts()).map((text) => text.replace(/\s+/g, " ").trim());
async function send(page, words) {
  await write(page, words);
  await page.keyboard.press("Enter");
}
const straight = (text) => text.replaceAll("\u2019", "'");

export function sowing(world) {
  /** The answer on kneeling. `asked` fills with the addresses at which somebody asks that website. */
  async function open(t, { reply, isSilent, ...options } = {}) {
    const asked = [];
    const page = await openPage(t, world.sites, {
      ...at("knee-kneel"),
      strangers: [new URL(PAGE).origin],
      ...options,
      before: async (page) => {
        await listen(page);
        page.context().on("request", (request) => {
          if (request.url().startsWith(PAGE)) asked.push(request.url());
        });
        await openIn(page.context(), sowClockWith(reply), { isSilent });
      },
    });
    await withCards(page);
    await page.locator(HERS).waitFor();
    if (options.width) await page.locator(`${HERS} summary`).click(); // on a phone it is folded up like the cards around it
    return { page, asked };
  }

  for (const [who, options] of [
    ["without an AI", {}],
    ["with one", at("knee-kneel", "knee-kneel", { off: false })],
    ["on a phone", PHONE],
  ]) {
    test(`${who} one tap brings the plants, and nothing of that website is loaded before it`, async (t) => {
      const { page, asked } = await open(t, options);
      assert.deepEqual(await month(page).locator("option").allTextContents(), MONTHS);
      assert.equal(await month(page).inputValue(), "3", "in June there is a lot to sow");
      assert.equal(await page.locator(HERS).getByRole("link", { name: "Sow Clock" }).getAttribute("href"), PAGE);
      assert.match(
        straight(await textOf(page, HERS)),
        new RegExp(
          `at the earliest\\. Ask Sow Clock Sow Clock has a list of what can be sown when\\. ${ABOUT.replaceAll(".", "\\.")} Nothing about you goes there, only the request for its list\\.$`,
        ),
      );
      assert.deepEqual(asked, []);

      await ask(page).click();
      await page.locator(`${BED} li`).first().waitFor();
      assert.deepEqual(await plants(page), JUNE);
      const words = straight(await textOf(page, BED));
      assert.match(
        words,
        /^To sow in June, after the last frost This is from the list of Sow Clock, another team's website, with the days until the first harvest\. The quickest comes first\./,
      );
      assert.match(
        words,
        /The months of the harvest are our own sum, for seeds sown in the middle of June\. We don't run Sow Clock and haven't checked its list\. Courgettes are called \u201CZucchini\u201D there\.$/,
      );
      assert.equal(await page.locator(BED).getByRole("link", { name: "Sow Clock" }).getAttribute("href"), PAGE);
      assert.equal(await ask(page).count(), 0);
      assert.ok(
        await page.evaluate((bed) => document.activeElement === document.querySelector(`${bed} h3`), BED),
        "whoever listens is where the answer begins",
      );
      // The drawings come after the words. One that can't be loaded is "complete" as well, but has no size.
      await page.waitForFunction(
        (bed) => [...document.querySelectorAll(`${bed} img`)].every((one) => one.complete),
        BED,
      );
      for (const drawing of await page
        .locator(`${BED} img`)
        .evaluateAll((all) => all.map(({ naturalWidth, alt }) => [naturalWidth > 0, alt])))
        assert.deepEqual(drawing, [true, ""]);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nothing sticks out");

      // Another month needs no other request.
      const before = asked.length;
      await month(page).selectOption("January");
      assert.match(await textOf(page, `${BED} h3`), /^To sow in April, before the last frost$/);
      assert.deepEqual((await plants(page)).map((text) => text.split(" ")[0]).toSorted(), [
        "Carrots",
        "Kale",
        "Lettuce",
        "Peas",
        "Radishes",
        "Spinach",
      ]);
      assert.equal(asked.length, before);
    });
  }

  test("who was asked shows what went out and what came back, and after a reload nobody is asked again", async (t) => {
    const { page, asked } = await open(t);
    await ask(page).click();
    await page.locator(`${BED} li`).first().waitFor();
    await page.locator("#asked").click();
    const entry = straight(await textOf(page, "dialog.asked"));
    assert.match(
      entry,
      /Sow Clock, somebody else's website\. We don't run it and haven't checked it\. wbavon\.github\.io get_crop_catalog No AI took part\./,
    );
    assert.match(
      entry,
      /It answered: beans: sow 1 to 2 weeks after the last frost, 50 to 65 days until the first harvest\./,
    );
    await page.keyboard.press("Escape");
    const before = asked.length;
    await page.reload();
    await page.locator(`${BED} li`).first().waitFor();
    assert.deepEqual(await plants(page), JUNE);
    assert.equal(asked.length, before);
  });

  test("for a month that its list has nothing for, the page says so, and nobody is asked", async (t) => {
    const { page, asked } = await open(t);
    await month(page).focus();
    await page.evaluate(() => {
      globalThis.said.length = 0;
    });
    await month(page).selectOption("August");
    assert.ok(
      straight(await textOf(page, HERS)).endsWith(
        `After an operation in August, people can try kneeling in November at the earliest. Sow Clock has nothing on its list for November. The list is about what goes in around the last spring frost. ${ABOUT}`,
      ),
    );
    assert.equal(await ask(page).count(), 0);
    await hears(page, "says: After an operation in August, people can try kneeling in November at the earliest.");
    await month(page).selectOption("March");
    await ask(page).waitFor();
    assert.deepEqual(asked, []);
  });

  test("when no answer comes, the page says so after some seconds, with the link", async (t) => {
    const { page } = await open(t, { isSilent: true, expected: FAILED });
    await ask(page).click();
    assert.equal(await textOf(page, `${HERS} .asking`), "Asking Sow Clock.");
    await page.locator(`${HERS} .silent`).waitFor({ timeout: 9000 });
    assert.equal(
      straight(await textOf(page, `${HERS} .silent`)),
      "Sow Clock didn't answer just now. Its page may open all the same.",
    );
    assert.equal(await page.locator(`${HERS} .silent a`).getAttribute("href"), PAGE);
    assert.equal(await ask(page).innerText(), "Ask once more");
    assert.ok(await page.locator(BED).isHidden());
  });

  test("it begins with the month they have told", async (t) => {
    const { page } = await open(
      t,
      at("knee-kneel", "knee-kneel", {
        words: ["My new knee is planned for May. I want to kneel in my garden again."],
      }),
    );
    assert.equal(await month(page).inputValue(), "5");
    assert.match(
      await textOf(page, HERS),
      /After an operation in May, people can try kneeling in August at the earliest\./,
    );
  });

  test("typed to the guide, the same question is answered after a tap or a typed yes, without an AI", async (t) => {
    const says = async (page, words) => {
      await page.locator("#guide .caption", { hasText: words }).waitFor();
      await caption(page); // while the guide is busy no message goes out
      return straight(await textOf(page, "#guide .caption .sub"));
    };
    for (const yes of [
      (page) => page.locator("#guide").getByRole("button", { name: "Ask Sow Clock" }).click(),
      (page) => send(page, "Yes please"),
    ]) {
      const { page, asked } = await open(t);
      await send(page, "My operation is in March. What could I sow once I may kneel again?");
      assert.equal(
        await says(page, "Shall I ask it?"),
        "After an operation in March, people can try kneeling in June at the earliest. Sow Clock, another team's website, has a list of what can be sown when, and only the request for it goes there. Shall I ask it?",
      );
      assert.deepEqual(asked, []);
      await yes(page);
      assert.equal(await says(page, "For June"), SAID);
      assert.deepEqual(await plants(page), JUNE, "the block has it, too");
      const before = asked.length;
      await send(page, "And in April?");
      assert.match(
        await says(page, "For April"),
        /^For April, before the last frost, Sow Clock's list has these, .*: radishes \(25 to 35\), /,
      );
      assert.equal(asked.length, before);
      await page.close();
    }
  });

  test("it stands next to the advice on kneeling, and nowhere else", async (t) => {
    const open = async (options) => {
      const page = await openPage(t, world.sites, { ...PHONE, ...options });
      await withCards(page);
      return page;
    };
    const shows = async (options) => {
      const page = await open(options);
      await page.waitForLoadState("networkidle");
      return page.locator(HERS).isVisible();
    };
    await (await open(byTheirWords("I want to kneel in my garden again"))).locator(HERS).waitFor();
    assert.equal(await shows(byTheirWords("I want to kneel down to pray")), false, "that is not about a garden");
    assert.equal(await shows(at("knee-night")), false);
    assert.equal(await shows(at("hip-socks")), false);
  });

  test("somebody who asks for their mum asks for her", async (t) => {
    const page = await openPage(t, world.sites, {
      ...PHONE,
      ...byTheirWords("My mum can't kneel in her garden any more"),
    });
    await withCards(page);
    await page.locator(HERS).waitFor();
    assert.equal(await textOf(page, HERS), "And then What could your mum sow then?");
    await page.locator(`${HERS} summary`).click();
    assert.match(
      straight(await textOf(page, HERS)),
      /My mum's operation is in .+\. What could my mum sow once kneeling is allowed again\?/,
    );
  });
}
