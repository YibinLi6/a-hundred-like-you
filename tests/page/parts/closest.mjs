// When nobody was asked about anything the visitor said: the page goes on with the closest question by itself,
// and says wherever the number stands that it is not about their wish.

import assert from "node:assert/strict";
import test from "node:test";
import {
  answerWith,
  boxes,
  caption,
  openPage,
  ready,
  scene,
  textOf,
  titleOf,
  untilNextClick,
  wayOn,
  withoutAi,
  write,
} from "../helpers/window.mjs";
import { remember } from "./languages.mjs";
import { answered } from "./walk.mjs";

const PROPOSE = "website_propose_goals";
const HIKE = "Being able to go long hikes again with my dogs, now with a new knee";
const WISH = "go long hikes again with my dogs";
const WALKING = "How long can you walk, with a stick if you use one, before the pain gets severe?";
const PHONE = { width: 390, height: 844, hasTouch: true, isMobile: true };
const SIZES = { "on a phone": PHONE, "in a wide window": { width: 1366, height: 650 } };

/** The start of a visit in which somebody writes `words`. `hears` is what the pretended AI finds in them, and without it there is no AI. */
async function wrote(t, { sites }, words, { hears = null, ...size } = PHONE) {
  if (hears)
    sites.model.when(words, ({ tools, last }) =>
      last.role !== "tool" && tools[0] === PROPOSE
        ? { tool: PROPOSE, input: { joint: "knee", goals: [], unasked: hears } }
        : null,
    );
  const page = await openPage(t, sites, { ...size, ...(!hears && { before: withoutAi }) });
  if (hears) await page.locator("#ai[data-on]").waitFor(); // after six seconds without an AI the page answers by itself
  await page.locator("#say").fill(words);
  await page.keyboard.press("Enter");
  await scene(page, "heard");
  return page;
}

async function toTheNumber(page, questions = 3) {
  assert.equal(await wayOn(page).innerText(), `Yes, go on: ${questions} short questions`);
  await wayOn(page).click();
  for (let i = 1; i <= questions; i += 1) {
    await page.waitForFunction(
      (nth) => document.querySelector("#about .nth").textContent === nth,
      `${i} of ${questions}`,
    );
    await answerWith(page, 1);
  }
  await answered(page);
}

const band = (page, nth = 1) => textOf(page, `#heard .band:nth-child(${nth})`);

export function closest(world) {
  for (const [where, size] of Object.entries(SIZES))
    for (const hasAi of [true, false]) {
      test(`${where}, with${hasAi ? "" : "out"} an AI, one wish that nobody was asked about leads to a number in one tap and three questions`, async (t) => {
        const words = `${HIKE}${hasAi ? "!" : ""}`,
          page = await wrote(t, world, words, {
            ...size,
            hears: hasAi && [{ quote: WISH, closest: ["knee-walk", "knee-stand"] }],
          });
        assert.equal(await titleOf(page), "Here is what I heard");
        const theirs = await page.locator("#heard .band q").innerText();
        assert.ok(words.includes(theirs) && theirs.includes("hikes"), theirs);
        assert.ok(
          (await band(page)).startsWith(`${theirs} Nobody was asked about this. The closest question: ${WALKING}`),
          await band(page),
        );
        assert.match(await band(page), /Or is this closer\? stand up from a chair without it hurting$/);
        // It is old news once they go on, but on a slow computer it might come only then. On a phone it is not there without an AI.
        if (hasAi || size !== PHONE)
          await page.waitForFunction(
            (said) => new RegExp(said).test(document.querySelector("#guide .caption").textContent),
            size === PHONE ? "Nobody was asked about" : "closest question is “walk for more than a quarter of an hour”",
          );
        await toTheNumber(page);
        assert.match(await textOf(page, "#answer-title"), /could walk for more than a quarter of an hour/);
        const line = await textOf(page, `#answer .only-closest ${size === PHONE ? ".brief" : ".whole"}`);
        assert.match(
          line,
          size === PHONE
            ? /^Closest question to “.*hikes.*”$/
            : /^Nobody was asked about “.*hikes.*”\. This is the closest question\.$/,
        );
        if (size === PHONE) {
          const [bar] = await boxes(page, "#guide"),
            [brief] = await boxes(page, "#answer .only-closest .brief");
          for (const part of ["#answer .stand", "#answer .sides", "#answer .next .btn"])
            assert.ok((await boxes(page, part))[0].bottom <= bar.top + 1, `${part} is below the bar`);
          assert.ok(brief.height < 30, "it takes more than one line");
        }
        await page.locator("#answer .next .btn").click();
        await scene(page, "sheet");
        const paper = await textOf(page, "#sheet .paper");
        assert.match(paper, /The closest question to “.*hikes.*”, which nobody was asked about\./);
        assert.match(paper, /I said: “.*hikes.*”\. Is that realistic for me, and when\?/);
      });
    }

  test("an AI that gives the number to the wish is not believed", async (t) => {
    const page = await wrote(t, world, `${HIKE}?!`, {
        ...SIZES["in a wide window"],
        hears: [{ quote: WISH, closest: ["knee-walk"] }],
      }),
      asked = "Will I be fine with my dogs?";
    await toTheNumber(page);
    world.sites.model.when(asked, ({ tools, last }) =>
      last.role !== "tool" && tools[0] === PROPOSE
        ? { tool: PROPOSE, input: { joint: "knee", goals: [], unasked: [] } }
        : { text: "[count:knee-walk] of 100 people like you could go hiking." },
    );
    await page.locator("#guide:not(.busy)").waitFor(); // while it is still at work, Enter leaves the words where they are
    await write(page, asked);
    await page.keyboard.press("Enter");
    // The caption before it says that nobody was asked, too, but it has no figure.
    await page.waitForFunction(() =>
      /Nobody was asked about .*hikes.*\d+ of 100/.test(document.querySelector("#guide .caption").textContent),
    );
    assert.match(
      await caption(page),
      /^Nobody was asked about .*hikes.*\d+ of 100 people like you could walk for more than a quarter of an hour/,
    );
  });

  test("another of the closest questions takes its place with one tap, and it is the one that is counted", async (t) => {
    const page = await wrote(t, world, HIKE),
      other = page.locator("#heard .instead .closest button");
    await untilNextClick(page);
    await other.click();
    await page.waitForFunction(
      () =>
        /Can you|How/.test(document.querySelector("#heard .instead").textContent) &&
        /walk for more than/.test(document.querySelector("#heard .instead .closest").textContent),
    );
    assert.match(await band(page), /Or is this closer\? walk for more than a quarter of an hour$/);
    assert.equal(
      await page.evaluate(() => document.activeElement.closest(".instead .closest") !== null),
      true,
      "the focus is lost",
    );
    await page.reload();
    await ready(page);
    await scene(page, "heard");
    assert.match(
      await band(page),
      /Or is this closer\? walk for more than a quarter of an hour$/,
      "it is forgotten after a reload",
    );
    await toTheNumber(page);
    assert.match(await textOf(page, "#answer-title"), /stand up from a chair/);
    await page.reload();
    await answered(page);
    assert.match(await textOf(page, "#answer .only-closest .brief"), /^Closest question to “.*hikes/);
  });

  test("wishes with the same closest question are one band, each with its own way out, and one choice counts for all", async (t) => {
    const page = await wrote(t, world, "I want to ski, play tennis, play hockey and run, with a new knee"),
      wishes = page.locator("#heard .band.instead .wishes li");
    assert.equal(await titleOf(page), "I heard four things");
    assert.equal(await page.locator("#heard .band").count(), 1);
    assert.equal(await page.locator("#heard .band img").count(), 1);
    assert.match(
      await band(page),
      /^ski Not this play tennis Not this play hockey Not this run.* Nobody was asked about these\. The closest question: How long can you walk/,
    );
    await untilNextClick(page);
    await wishes.nth(0).getByRole("button").click();
    await page.waitForFunction(() => document.querySelectorAll("#heard .wishes li").length === 3);
    assert.match(await textOf(page, "#heard .band.out"), /^Left out: ski/);
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "Put it back");
    await page.waitForTimeout(1200); // it stands where another button was a moment ago
    await page.locator("#heard .band.out button").click();
    await page.waitForFunction(() => document.querySelectorAll("#heard .wishes li").length === 4);
    assert.equal(
      await page.evaluate(() => document.activeElement.closest(".wishes li")?.querySelector("h2").textContent),
      "ski",
      "the focus is lost",
    );
    await untilNextClick(page);
    await page.locator("#heard .instead .closest").getByRole("button", { name: "walk without a limp" }).click();
    await page.waitForFunction(() =>
      /walk for more than/.test(document.querySelector("#heard .instead .closest").textContent),
    );
    assert.deepEqual([await page.locator("#heard .band").count(), await wishes.count()], [1, 4]);
    await toTheNumber(page);
    assert.match(await textOf(page, "#answer-title"), /without a limp/);
    assert.equal(await textOf(page, "#answer .only-closest .brief"), "Closest question to “ski” and 3 more");
  });

  test("wishes with different closest questions are two bands", async (t) => {
    const page = await wrote(t, world, "I want to run and do yoga with a new knee");
    assert.deepEqual(
      [await page.locator("#heard .band.instead").count(), await page.locator("#heard .wishes").count()],
      [2, 0],
    );
    assert.match(await band(page, 2), /do yoga.* The closest question: Can you kneel down and get up again\?/);
    await toTheNumber(page, 5);
  });

  for (const [how, choose] of Object.entries({
    "a picture chosen": async (page) => {
      await page.locator("#pictures .tile", { hasText: "Kneel down" }).click();
      await page.goBack();
    },
    "a wish typed": async (page) => {
      await page.locator("#guide-box").fill("kneel in my garden");
      await page.keyboard.press("Enter");
    },
  }))
    test(`${how} under “Something else” leads on, and the first wish has no number then`, async (t) => {
      const page = await wrote(t, world, HIKE);
      await page.locator("#heard .foot").getByRole("button", { name: "Something else" }).click();
      await scene(page, "pictures");
      await untilNextClick(page);
      await choose(page);
      await scene(page, "heard");
      await page.waitForFunction(() => document.querySelectorAll("#heard .band").length === 2);
      assert.equal(await page.locator("#heard .band.instead").count(), 0);
      assert.match(
        await textOf(page, "#heard .band.unasked"),
        /hikes.* Nobody was asked about this, so there is no number for it\./,
      );
      await toTheNumber(page);
      assert.match(await textOf(page, "#answer-title"), /could kneel down/);
      assert.equal(await textOf(page, "#answer .only-closest"), "");
    });

  test("two wishes with the same closest question are two things heard, and one number", async (t) => {
    const page = await wrote(t, world, "Play hockey and run, with a new knee");
    assert.equal(await titleOf(page), "I heard two things");
    assert.equal(await page.locator("#heard .band.instead").count(), 1);
    await toTheNumber(page);
    assert.match(await textOf(page, "#answer .only-closest .brief"), /^Closest question to “Play hockey” and “run/);
    await page.goBack();
    await scene(page, "about");
  });

  test("“Not this” leaves out the wish with its question, and it comes back with both", async (t) => {
    const page = await wrote(t, world, HIKE);
    await untilNextClick(page);
    await page.locator("#heard .instead > button").click();
    assert.match(await band(page), /^Left out: /);
    assert.equal(await page.getByText("short questions").count(), 0);
    await untilNextClick(page);
    await page.locator("#heard .band.out button").click();
    assert.match(await band(page), /Nobody was asked about this\. The closest question:/);
    await toTheNumber(page);
  });

  test("a wish with a question of its own that is written later leads on, and the other is offered again", async (t) => {
    const page = await wrote(t, world, HIKE);
    await page.locator("#guide-box").fill("I also want to climb the stairs");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.querySelectorAll("#heard .band q").length === 2);
    assert.equal(await titleOf(page), "I heard two things");
    assert.equal(await page.locator("#heard .band.instead").count(), 0);
    assert.match(
      await textOf(page, "#heard .band.unasked"),
      /Nobody was asked about this, so there is no number for it\./,
    );
    await toTheNumber(page);
    assert.equal(await page.locator("#answer .only-closest").innerText(), "");
  });

  test("next to a wish with a question of its own nothing is taken for them", async (t) => {
    const page = await wrote(t, world, "I want to kneel in my garden and dance again, with a new knee");
    assert.equal(await titleOf(page), "I heard two things");
    assert.equal(await page.locator("#heard .band.instead").count(), 0);
    assert.match(await textOf(page, "#heard .band.unasked"), /The closest questions are/);
  });

  test("words that are read from right to left begin on the right, and an English wish with an Arabic word doesn't", async (t) => {
    const arabic = "أريد أن أركع في الصلاة مرة أخرى",
      mixed = "I want to go on the hajj حج again with my new knee";
    for (const [words, direction] of [
      [arabic, "rtl"],
      [mixed, "ltr"],
    ]) {
      const page = await wrote(t, world, words, { ...PHONE, hears: [{ quote: words, closest: ["knee-kneel"] }] });
      if (await page.locator("#heard .foot .switch button").count())
        await page.locator("#heard .foot .switch button").first().click();
      assert.deepEqual(
        await page
          .locator("#heard .instead :is(h2, h2 q, p)")
          .evaluateAll((all) => all.map((one) => getComputedStyle(one).direction)),
        [direction, direction, "ltr"],
      );
      await toTheNumber(page);
      assert.equal(
        await page.locator("#answer .only-closest .brief bdi").evaluate((one) => getComputedStyle(one).direction),
        direction,
      );
      await page.locator("#answer .next .btn").click();
      await scene(page, "sheet");
      const directions = await page
        .locator("#sheet .paper :is(h3[dir], h3 bdi, .asks bdi)")
        .evaluateAll((all) => all.map((one) => getComputedStyle(one).direction));
      assert.deepEqual([directions.length, new Set(directions)], [3, new Set([direction])]);
    }
  });

  test("whoever writes only of the way up the stairs is told that people were asked about the way down", async (t) => {
    const THEIRS = {
      en: ["My knee. I want to climb the stairs again", "People were asked about going down, not up."],
      es: ["Es la rodilla. Quiero volver a subir las escaleras", "A la gente se le preguntó por bajar, no por subir."],
      zh: ["我要换膝关节。我想能上楼梯", "当时问人们的是下楼，不是上楼。"],
    };
    const lines = async (words, code) => {
      const before = async (page) => {
        await withoutAi(page);
        await remember(page, code);
      };
      const page = await openPage(t, world.sites, { ...PHONE, before });
      await page.locator("#say").fill(words);
      await page.keyboard.press("Enter");
      await scene(page, "heard");
      return page.locator("#heard .not-theirs").allInnerTexts();
    };
    for (const [code, [words, line]] of Object.entries(THEIRS)) assert.deepEqual(await lines(words, code), [line]);
    assert.deepEqual(await lines("My hip. I want to walk down the stairs again", "en"), [
      "People were asked about going up, not down.",
    ]);
    assert.deepEqual(await lines("My knee. I want to go up and down the stairs again", "en"), []);
  });
}
