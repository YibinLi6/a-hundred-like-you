// The guide answers with a figure while something else stands in front, and the page shows it: the people it speaks of are on
// the stage. But nobody is moved who has gone on by themselves. And the words that somebody typed stay above the answer.

import assert from "node:assert/strict";
import test from "node:test";
import { asMessage } from "../../../shared/agents/listener.js";
import { inRoot, readJson } from "../../../tools/files.mjs";
import { listen } from "../helpers/ears.mjs";
import { goTo } from "../helpers/looks.mjs";
import { gate } from "../helpers/model.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { above, caption, openPage, scene, textOf, titleOf, withoutAi, write } from "../helpers/window.mjs";
import { remember } from "./languages.mjs";
import { answered } from "./walk.mjs";

const groups = await readJson(inRoot("research", "recount", "results", "groups.json"));
/** How many of a hundred could kneel, from the count that shares no code with ours. The group is "before disability sex". */
const kneeling = (group) => {
  const [people, could] = groups["knee-kneel"][group];
  return Math.round((100 * could) / people);
};
const [HERS, FOR_MEN, FOR_HIM] = ["0 yes woman", "0 yes man", "3 any man"].map(kneeling);

const KNEEL = { scene: "answer", question: "knee-kneel" };
const CARDS = { ...KNEEL, view: "found", refs: ["E01", "H21"] };
const IN_FRONT = {
  "the cards of other websites": [CARDS, "found"],
  "the page for the appointment": [{ scene: "sheet" }, "sheet"],
  "the page for the fridge": [{ scene: "sheet", view: "fridge" }, "fridge"],
};
const kept = () =>
  visitWith(["knee-kneel", "knee-night"], {
    taps: { sex: "woman", disability: "yes" },
    asked: ["knee-kneel", "knee-night"],
  });

/** A visit with an answer, and then with something else in front of it. */
async function openAt(t, sites, [place, id], more = {}) {
  const page = await openPage(t, sites, { kept: kept(), place: KNEEL, ...more });
  await answered(page);
  await goTo(page, place);
  await scene(page, id);
  return page;
}
async function send(page, words) {
  await write(page, words);
  await page.keyboard.press("Enter");
}
async function ask(page, words) {
  await send(page, words);
  await page.locator("#guide .caption").waitFor();
  return caption(page);
}
const pressed = (page) => page.locator('#compare .set[aria-pressed="true"] .name').allInnerTexts();
/** Waits until the number on the stage is this one. */
const onStage = (page, number) =>
  page.waitForFunction(
    (number) => document.querySelector("#answer:not([hidden]) h1 .t-number")?.textContent === String(number),
    number,
  );
const numberIn = (text, number) => assert.match(text, new RegExp(`(?<!\\d)${number}(?!\\d)`), text);
const showMe = (page) => page.locator("#guide .caption").getByRole("button", { name: "Show me" });

export function figurePart(world) {
  for (const [what, front] of Object.entries(IN_FRONT)) {
    test(`from ${what}: "And my husband?" puts the men he is like on the stage, and one tap leads back to the visitor's own`, async (t) => {
      const page = await openAt(t, world.sites, front);
      numberIn(await ask(page, "And my husband? He can still kneel a little."), FOR_HIM);
      await scene(page, "answer");
      await onStage(page, FOR_HIM);
      assert.match(await titleOf(page), new RegExp(`^${FOR_HIM} of 100 men `));
      assert.equal(await page.evaluate(() => scrollY), 0);
      await page.getByRole("button", { name: "Back to people like you" }).click();
      await onStage(page, HERS);
    });
  }

  test("with an AI and without one, why it is lower leads to its rows, and a group or another question to the stage", async (t) => {
    for (const hasAi of [true, false]) {
      const openCards = () =>
        openAt(t, world.sites, IN_FRONT["the cards of other websites"], {
          before: async (page) => {
            if (!hasAi) await withoutAi(page);
          },
        });
      const why = await openCards();
      await ask(why, "Why is my number lower than everyone's?");
      await scene(why, "answer");
      await why.waitForFunction(() => {
        const own = document.querySelector('#compare .set[aria-pressed="true"]')?.getBoundingClientRect();
        return own && own.top >= 0 && own.bottom <= document.getElementById("guide").getBoundingClientRect().top;
      });
      const men = await openCards();
      numberIn(await ask(men, "And for men?"), FOR_MEN);
      await onStage(men, FOR_MEN);
      assert.deepEqual(await pressed(men), ["Men"]);
      const pain = await openCards();
      await ask(pain, "And the pain?");
      await scene(pain, "answer");
      await pain.waitForFunction(() => /pain/.test(document.querySelector("#answer h1").innerText));
    }
  });

  test("the pain is what comes after a question at the page for the appointment, too", async (t) => {
    const page = await openAt(t, world.sites, IN_FRONT["the page for the appointment"]);
    await ask(page, "And the pain?");
    await scene(page, "answer");
    await page.waitForFunction(() => /pain/.test(document.querySelector("#answer h1").innerText));
  });

  test("an AI that only names the visitor's figure leads there, and when it speaks of a card that stays in front", async (t) => {
    const { model } = world.sites,
      page = await openAt(t, world.sites, IN_FRONT["the cards of other websites"]);
    const [figure, card] = [
      "Tell me something about gardens in the spring",
      "Tell me something about gardens in the summer",
    ];
    model.when(card, () => ({ text: "It says that kneeling can be practised [E01]." }));
    model.when(figure, () => ({ text: "[count:knee-kneel] of 100 people like you could kneel afterwards." })); // later than the other one, which it goes on from
    await ask(page, card);
    await page.waitForTimeout(400);
    await scene(page, "found");
    numberIn(await ask(page, figure), HERS);
    await onStage(page, HERS);
  });

  test("after the men, a question about the visitor's own figure brings theirs back", async (t) => {
    const page = await openAt(t, world.sites, [KNEEL, "answer"]);
    await ask(page, "And for men?");
    await onStage(page, FOR_MEN);
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      "guide-box",
      "whoever writes to the guide can go on",
    );
    world.sites.model.when("What was mine once more", () => ({
      text: "[count:knee-kneel] of 100 people like you could.",
    }));
    await ask(page, "What was mine once more");
    await onStage(page, HERS);
  });

  const GOES_ON = {
    "writes the next message": (page) => page.locator("#guide-box").fill("And what about"),
    scrolls: async (page) => {
      await page.mouse.move(400, 200);
      await page.mouse.wheel(0, 300);
    },
    "opens what was asked": (page) => page.locator("#asked").press("Enter"),
  };
  for (const [i, [what, goesOn]] of Object.entries(GOES_ON).entries()) {
    test(`nobody is moved who ${what} while the guide thinks, and a button leads to the figure`, async (t) => {
      const page = await openAt(t, world.sites, IN_FRONT["the cards of other websites"]),
        words = `Hm, and what else have you got there, my dear number ${"x".repeat(i + 1)}?`,
        held = gate({ tool: "website_compare", input: { by: "women and men", question: "knee-kneel" } });
      world.sites.model.when(words, ({ last, tools }) =>
        last.role !== "tool" && tools.includes("website_compare") ? held.step() : { text: "That is all." },
      );
      await send(page, words);
      await page.locator("#guide .doing").waitFor();
      await goesOn(page);
      const at = await page.evaluate(() => scrollY);
      held.open();
      await showMe(page).waitFor({ state: "attached" });
      await page.waitForTimeout(400);
      await scene(page, "found");
      assert.ok(Math.abs((await page.evaluate(() => scrollY)) - at) < 2 || what === "scrolls");
      if (what === "opens what was asked") await page.keyboard.press("Escape");
      await showMe(page).press("Enter");
      await scene(page, "answer");
      await page.waitForFunction(() => {
        const { top } = document.querySelector("#compare h2").getBoundingClientRect();
        return top >= 0 && top < innerHeight / 2;
      });
      assert.equal(await textOf(page, "#compare h2"), "Women and men");
      if (what === "writes the next message")
        assert.equal(await page.locator("#guide-box").inputValue(), "And what about");
    });
  }

  test("whoever listens hears where they are now, and every figure once from the page", async (t) => {
    const page = await openAt(t, world.sites, IN_FRONT["the cards of other websites"], { before: listen });
    await page.waitForTimeout(900);
    await page.evaluate(() => {
      globalThis.said.length = 0;
    });
    await ask(page, "And for men?");
    await onStage(page, FOR_MEN);
    await page.waitForTimeout(900);
    const said = await page.evaluate(() => globalThis.said),
      headings = said.filter((line) => line.startsWith("heading: "));
    assert.match(headings.at(-1), new RegExp(`^heading: ${FOR_MEN} of 100 men `), said.join("\n"));
    assert.equal(
      said.filter((line) => line.startsWith("says: ") && line.includes(`${FOR_MEN} of 100 men`)).length <= 1,
      true,
      said.join("\n"),
    );
  });

  test("nothing new goes out for all this: the same requests as when the answer was in front", async (t) => {
    const asked = [],
      words = "And for men?";
    const openIt = async (front) => {
      const page = await openAt(t, world.sites, front);
      await page.waitForLoadState("networkidle");
      const mine = [];
      page.on("request", (request) =>
        mine.push(`${request.method()} ${new URL(request.url()).pathname} ${request.postData() ?? ""}`),
      );
      await ask(page, words);
      await onStage(page, FOR_MEN);
      await page.waitForTimeout(500);
      asked.push(mine.sort());
    };
    await openIt([KNEEL, "answer"]);
    await openIt(IN_FRONT["the cards of other websites"]);
    assert.deepEqual(asked[1], asked[0]);
    // Whatever somebody types, the listener hears it: these words and nothing else.
    const sent = asked[0]
      .filter((line) => !line.startsWith("GET "))
      .map((line) => JSON.parse(line.slice(line.indexOf("{"))).messages);
    assert.deepEqual(
      sent.map((messages) => messages.filter(({ role }) => role !== "system").map(({ content }) => content)),
      [[asMessage(words)]],
    );
  });

  const TYPED = {
    en: ["And for men?", "You: “And for men?”"],
    es: ["¿Y los hombres?", "Usted: «¿Y los hombres?»"],
    zh: ["男的呢？", "您：“男的呢？”"],
  };
  for (const [code, [words, line]] of Object.entries(TYPED)) {
    test(`${code}: what they typed stands above the answer in one line, and on a phone only while the guide thinks`, async (t) => {
      const page = await openPage(t, world.sites, {
        kept: kept(),
        place: KNEEL,
        before: (page) => remember(page, code),
      });
      await answered(page);
      assert.equal(await page.locator("#guide .wrote").isVisible(), false);
      await ask(page, words);
      assert.equal(plain(await above(page)), plain(line));
      await page.setViewportSize({ width: 390, height: 844 });
      assert.equal(await above(page), null);
    });
  }

  test("a long message is cut to one line while the guide thinks, and gone when the page speaks by itself", async (t) => {
    for (const width of [1440, 390]) {
      const page = await openAt(t, world.sites, [KNEEL, "answer"], { width, height: 844 }),
        words = `My knee has been like this for ${width} days and I would like to hear what you think of it, all in all, before I go and see somebody about that in the spring`,
        held = gate({ text: "That is a long time." });
      world.sites.model.when(words, held.step);
      await send(page, words);
      await page.locator("#guide .doing").waitFor();
      const line = page.locator("#guide .wrote"),
        { width: wide, height } = await line.boundingBox();
      assert.ok(height < 36 && wide <= width, `${wide} by ${height}`);
      assert.ok((await line.textContent()).includes(words));
      held.open();
      await caption(page);
      assert.equal(await line.isVisible(), width > 1000);
      await page.evaluate(() => {
        document.querySelector("#guide .caption-ways button:last-child").click();
      });
      assert.equal(await line.isVisible(), false);
    }
  });
}

/** Browsers differ in the quotation marks that they set. */
const plain = (text) => text.replace(/["“”„«»「」\s]/g, "");
