// "Mum can't get her socks on": a visit for somebody else.

import assert from "node:assert/strict";
import test from "node:test";
import { answerRequest, askHere } from "../helpers/offers.mjs";
import { questions, visitWith } from "../helpers/visits.mjs";
import { answerWith, caption, openPage, ready, scene, textOf, titleOf, wayOn } from "../helpers/window.mjs";
import { answered } from "./walk.mjs";

const SAID = "Mum can't get her socks on";
/** What the sheet says, with straight apostrophes. */
const paper = (page) => textOf(page, "#sheet .table .paper").then((text) => text.replaceAll("’", "'"));

/** The two buttons of "Is this about you, or somebody else?" on the list of what was heard, and which of them is chosen. */
const askedForWhom = (page, them) =>
  ["It's for me", them].map((name) => page.locator("#heard").getByRole("button", { name }));
const chosen = (buttons) => Promise.all(buttons.map((one) => one.getAttribute("aria-pressed")));

/** Taps the first answer until the questions are over. */
async function tapThrough(page) {
  await scene(page, "about");
  const count = Number((await textOf(page, "#about .nth")).split(" ").at(-1));
  for (let i = 1; i <= count; i += 1) {
    await page.waitForFunction((nth) => document.querySelector("#about .nth").textContent === nth, `${i} of ${count}`);
    await answerWith(page);
  }
  await answered(page);
}

export function whosePart(world) {
  test("whoever asks for their mum answers for her, and the page for the appointment is hers", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith([], { off: true }) });
    await page.locator("#say").fill(SAID);
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    assert.deepEqual(await page.locator("#heard .huge button").allInnerTexts(), ["My mum's knee", "My mum's hip"]);
    await page.getByRole("button", { name: "My mum's hip" }).click();
    assert.match(
      await textOf(page, "#heard .band"),
      /^Mum can't get her socks on Can you put on your own socks, stockings or tights\?/,
    );
    await wayOn(page).click();
    await scene(page, "about");
    assert.equal(await textOf(page, "#about .theirs"), "Answer for your mum. It's for me");
    assert.equal(
      await titleOf(page),
      questions.get("hip-socks").nowQuestion,
      "the question stays as people were asked it",
    );
    assert.match(await page.title(), /^About your mum \|/);
    await tapThrough(page);
    // This part comes a moment after the answer.
    await page.locator("#wrong", { hasText: "not only people like your mum." }).waitFor();

    assert.deepEqual(
      await page.getByRole("button", { name: /^Make a page for/ }).allInnerTexts(),
      Array(2).fill("Make a page for my mum's appointment"),
    );
    await page.getByRole("button", { name: "Make a page for my mum's appointment" }).first().click();
    await scene(page, "sheet");
    await askHere(page, "#sheet .other-sites");
    await page.waitForFunction(() => document.querySelectorAll("#sheet .table .asks li").length > 3);
    const sheet = await paper(page);
    assert.match(sheet, /^For my mum's appointment /);
    assert.match(await page.title(), /^For my mum's appointment \|/);
    assert.match(sheet, /What matters to my mum, and how it went for others/);
    assert.match(sheet, / of 100 people like my mum could put on/);
    assert.match(sheet, /What is my mum's own risk of these\?/);
    assert.match(sheet, /not a forecast for my mum\./);
    // Whoever asks for their mum may be the one who helps, and that one question is about them.
    // "if you count" speaks to nobody in particular.
    assert.doesNotMatch(
      sheet.replace(
        /if you count|What I want to ask|I will be helping .*? the way home\b[^.]*\.|\d+ more you could ask/g,
        "",
      ),
      /\b(?:I|me|you|he|his|him)\b/,
    );
  });

  test("the answer speaks of people like mum wherever it speaks of people like the visitor", async (t) => {
    const kept = visitWith([{ quote: SAID, question: "hip-socks" }, "hip-night"], {
        taps: { disability: "yes" },
        asked: ["hip-socks"],
      }),
      place = { scene: "answer", question: "hip-socks" };
    const page = await openPage(t, world.sites, { kept, place, still: false, whole: false });
    await page.waitForFunction(() =>
      /people like your mum so far/.test(document.querySelector("#answer .adding")?.textContent),
    );
    await answered(page);
    assert.match(await titleOf(page), /^\d+ of 100 people like your mum could put on/);
    assert.match(await textOf(page, "#answer .switch"), /^Like your mum \d+ of 100 Everyone \d+ of 100$/);
    // All but the cards: their advice is in the words of their desks.
    const whole = await page.locator("#answer").evaluate((all) => {
      const page = all.cloneNode(true);
      for (const cards of page.querySelectorAll("#help, #weeks")) cards.remove();
      return page.textContent.replace(/\s+/g, " ");
    });
    assert.match(whole, /not a forecast for your mum\./);
    assert.match(
      await textOf(page, ".voice p"),
      /^About six months after a new hip, \d+ of 100 people like your mum could/,
      "what a screen reader hears",
    );
    assert.doesNotMatch(whole, /\b(?:like|as|for|quite) (?:you|me)\b|\b(?:she|he|her|his|him)\b/i);
    await page.locator("#help article").first().waitFor();
    const asks = (await page.locator("#help article p").allInnerTexts()).filter((text) => text.startsWith("Ask: "));
    assert.ok(
      asks.length > 0 && asks.every((ask) => /\bmy mum\b/.test(ask) && !/\b(?:I|me)\b/.test(ask)),
      `what to ask the surgeon: ${asks.join(" ")}`,
    );
    await page.locator("#answer [data-trait]").first().click();
    assert.match(await textOf(page, "#answer dialog.tries"), /\? Answer for your mum\./);
    await page.keyboard.press("Escape");

    await page.locator("#answer .pain button").click();
    await scene(page, "pain");
    assert.match(
      await textOf(page, "#pain .sides"),
      /people who started out like your mum\. Your answer stays on this page\.$/,
    );
    await page.getByRole("button", { name: "Severe", exact: true }).click();
    await page.waitForFunction(() =>
      /^\d+ of 100 people like your mum had less pain/.test(
        document.querySelector("#pain h1").innerText.replace(/\s+/g, " ").trim(),
      ),
    );
  });

  test("the guide speaks of people like dad, too, when it counts for his age", async (t) => {
    const words = "My dad is 83 and can't sleep because of his knee";
    const kept = visitWith([{ quote: words, question: "knee-night" }], {
      taps: { disability: "yes" },
      asked: ["knee-night"],
      off: true,
    });
    const page = await openPage(t, world.sites, { kept, place: { scene: "answer", question: "knee-night" } });
    await answered(page);
    await page.locator("#guide-box").fill("Is he too old for it at 83? What was it for people over 80?");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => /\d+ .*80 or over/.test(document.querySelector("#guide .caption")?.textContent));
    assert.match(await caption(page), /100 people like your dad aged 80 or over/);
    assert.doesNotMatch(await caption(page), /people like you\b/);
  });

  test("however long the word is for them, it stays on the line beside the number", async (t) => {
    for (const person of ["Mum", "My grandmother", "My mother-in-law"]) {
      const kept = visitWith([{ quote: `${person} can't kneel`, question: "knee-kneel" }]);
      const page = await openPage(t, world.sites, {
        width: 1440,
        height: 900,
        kept,
        place: { scene: "answer", question: "knee-kneel" },
      });
      await answered(page);
      for (const [width, height] of [
        [1440, 900],
        [1366, 650],
        [1920, 1080],
        [1024, 768],
      ]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(100);
        const { line, room, size } = await page
          .locator("#answer .sentence .t-say")
          .evaluate((one) => ({
            line: one.scrollWidth,
            room: one.clientWidth,
            size: parseFloat(getComputedStyle(one).fontSize),
          }));
        assert.ok(
          line <= room && size >= 28,
          `${person} at ${width}x${height}: ${line} pixels in ${room}, letters of ${size}`,
        );
      }
    }
  });

  test("one tap says that it is for the visitor after all, and that stays so", async (t) => {
    const kept = visitWith([{ quote: SAID, question: "hip-socks" }], { state: "heard" });
    kept.visit.taps = [];
    const page = await openPage(t, world.sites, { kept, place: { scene: "heard" } });
    await wayOn(page).click();
    await page.getByRole("button", { name: "It's for me" }).click();
    assert.equal(await page.locator("#about .theirs").isVisible(), false);
    assert.equal(await page.evaluate(() => document.activeElement.id), "about-title");
    await page.reload();
    await ready(page);
    assert.equal(await page.locator("#about .theirs").isVisible(), false);
    await tapThrough(page);
    await page.getByRole("button", { name: "Make a page for my appointment" }).first().click();
    await scene(page, "sheet");
    assert.match(await paper(page), /^For my appointment .* of 100 people like me could put on/);
  });

  test("where nobody can tell whose hip or knee it is, the page asks, and one tap says it for the whole visit", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith([], { off: true }) });
    const [mine, theirs] = askedForWhom(page, "It's for my mum"),
      taps = () => chosen([mine, theirs]);
    const isFor = async (words) => {
      await wayOn(page).click();
      await scene(page, "about");
      assert.equal(await page.locator("#about .theirs").isVisible(), words !== null);
      if (words) assert.equal(await textOf(page, "#about .theirs"), words);
      await page.goBack();
      await scene(page, "heard");
    };
    await page.locator("#say").fill("My mum can't get her socks on and neither can I. It's the hip");
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    assert.match(
      await textOf(page, "#heard .for-whom"),
      /^Is this about you, or somebody else\? It's for me It's for my mum$/,
    );
    assert.deepEqual(await taps(), ["false", "false"], "nobody has said it");
    await isFor(null); // whoever goes on without a tap is spoken to as before
    await theirs.click();
    assert.deepEqual(await taps(), ["false", "true"]);
    assert.equal(
      await theirs.evaluate((one) => one === document.activeElement),
      true,
      "whoever has tapped is still there",
    );
    await isFor("Answer for your mum. It's for me");
    await page.reload();
    await ready(page);
    assert.deepEqual(await taps(), ["false", "true"], "the tap stays");
    await isFor("Answer for your mum. It's for me");
    await mine.click();
    assert.deepEqual(await taps(), ["true", "false"]);
    await isFor(null);
  });

  test("where the page is sure that it is for somebody else and is wrong, one tap puts it right, before the joint and after it", async (t) => {
    for (const [width, height] of [
      [390, 844],
      [1366, 650],
    ]) {
      const page = await openPage(t, world.sites, { width, height, kept: visitWith([], { off: true }) });
      const both = askedForWhom(page, "It's for my husband"),
        [mine, theirs] = both,
        joints = page.locator("#heard .huge button");
      await page.locator("#say").fill("My husband can't kneel any more");
      await page.keyboard.press("Enter");
      await scene(page, "heard");
      assert.deepEqual(await joints.allInnerTexts(), ["My husband's knee", "My husband's hip"]);
      assert.deepEqual(await chosen(both), ["false", "true"], "the page is sure, and says so");
      for (const one of [...both, ...(await joints.all())])
        assert.equal(
          await one.evaluate((button) => {
            const { left, width, top } = button.getBoundingClientRect();
            return button.contains(document.elementFromPoint(left + width / 2, top + 12));
          }),
          true,
          "nothing covers a button",
        );
      await mine.click();
      assert.deepEqual(await joints.allInnerTexts(), ["My knee", "My hip"]);
      assert.deepEqual(await chosen(both), ["true", "false"]);
      assert.equal(
        await mine.evaluate((one) => one === document.activeElement),
        true,
        "whoever has tapped is still there",
      );
      await page.getByRole("button", { name: "My knee", exact: true }).click();
      await wayOn(page).waitFor();
      assert.deepEqual(await chosen(both), ["true", "false"], "it stands above the list as well");
      await theirs.click();
      await wayOn(page).click();
      await scene(page, "about");
      assert.equal(await textOf(page, "#about .theirs"), "Answer for your husband. It's for me");
      await page.goBack();
      await scene(page, "heard");
      await mine.click();
      await wayOn(page).click();
      await scene(page, "about");
      assert.equal(await page.locator("#about .theirs").isVisible(), false);
    }
  });

  test("whoever writes only of themselves is not asked whom it is for", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith([], { off: true }) });
    await page.locator("#say").fill("I can't kneel any more");
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    assert.equal(await page.locator("#heard .for-whom").isVisible(), false);
    await page.getByRole("button", { name: "My knee", exact: true }).click();
    await wayOn(page).waitFor();
    assert.equal(await page.locator("#heard .for-whom").isVisible(), false);
  });

  test("somebody without a word for them is they, them and their, on the page and on the sheet", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith([], { off: true }) });
    await page.locator("#say").fill("Jo can't get his socks on any more");
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    assert.deepEqual(await page.locator("#heard .huge button").allInnerTexts(), ["Their knee", "Their hip"]);
    await page.getByRole("button", { name: "Their hip" }).click();
    assert.deepEqual(await chosen(askedForWhom(page, "It's for somebody else")), ["false", "true"]);
    await wayOn(page).click();
    await scene(page, "about");
    assert.equal(await textOf(page, "#about .theirs"), "Answer for them. It's for me");
    await tapThrough(page);
    assert.match(await titleOf(page), /^\d+ of 100 people like them could put on/);
    assert.deepEqual(
      await page.getByRole("button", { name: /^Make a page for/ }).allInnerTexts(),
      Array(2).fill("Make a page for their appointment"),
    );
    await page.getByRole("button", { name: "Make a page for their appointment" }).first().click();
    await scene(page, "sheet");
    const sheet = await paper(page);
    assert.match(
      sheet,
      /^For their appointment .*What matters to them, and how it went for others.* of 100 people like them could put on .*What is their own risk of these\?/,
    );
    assert.doesNotMatch(sheet, /\b(?:my|your) them\b|\bthem's\b/);
  });

  test("once they have tapped knee or hip, the guide's question for it is gone", async (t) => {
    const page = await openPage(t, world.sites);
    await page.locator("#say").fill(SAID);
    await page.keyboard.press("Enter");
    const hip = page.getByRole("button", { name: "My mum's hip" });
    await hip.waitFor();
    assert.match(await caption(page), /Is it about your knee or your hip\?/);
    await hip.click();
    await wayOn(page).waitFor();
    assert.equal(await page.locator("#guide .caption").isVisible(), false);
  });

  test("the AI reads that it is about mum in what the visitor typed, and nowhere else", async (t) => {
    const first = "Mum can't get her socks on because of her hip",
      again = "Could you say that again for us?",
      then = "Is there anything else about socks that we should ask about?",
      { model } = world.sites;
    const requests = [];
    const page = await openPage(t, world.sites, {
      before: (page) =>
        page.context().on("request", (request) => requests.push(`${request.url()} ${request.postData() ?? ""}`)),
    });
    await page.locator("#say").fill(first);
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    await wayOn(page).click();
    assert.equal(await textOf(page, "#about .theirs"), "Answer for your mum. It's for me");
    await tapThrough(page);
    await caption(page); // while the guide is still at the first message, Enter sends nothing
    // The guide's AI reads the whole talk for the one, and the AI of our recovery desk only the other one, after a yes.
    for (const words of [again, then]) {
      await page.locator("#guide-box").fill(words);
      await page.keyboard.press("Enter");
      if (words === then) await answerRequest(page);
      await caption(page);
    }
    const read = [first, again, then].flatMap((words) => {
      const calls = model.askedAbout(words).map(({ messages }) => JSON.stringify(messages));
      assert.ok(calls.length > 0, words);
      return calls;
    });
    for (const text of [...read, ...requests])
      assert.doesNotMatch(text.replaceAll(first, ""), /\b(?:your|my) mum\b|forMe/i);
  });
}
