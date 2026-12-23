// "Mum can't get her socks on": a visit for somebody else.

import assert from "node:assert/strict";
import test from "node:test";
import { caption, openPage, ready, scene, textOf, titleOf } from "../helpers/window.mjs";
import { questions, visitWith } from "../helpers/visits.mjs";
import { answered } from "./walk.mjs";

const SAID = "Mum can't get her socks on";
/** What the sheet says, with straight apostrophes. */
const paper = (page) => textOf(page, "#sheet .table .paper").then((text) => text.replaceAll("’", "'"));
const next = (page) => page.locator("#heard .foot .btn").first();

/** Taps the first answer until the questions are over. */
async function tapThrough(page) {
  await scene(page, "about");
  const count = Number((await textOf(page, "#about .nth")).split(" ").at(-1));
  for (let i = 1; i <= count; i += 1) {
    await page.waitForFunction((nth) => document.querySelector("#about .nth").textContent === nth, `${i} of ${count}`);
    await page.locator("#about .ballot button").first().click();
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
    assert.match(await textOf(page, "#heard .band"), /^Mum can't get her socks on Can you put on your own socks, stockings or tights\?/);
    await next(page).click();
    await scene(page, "about");
    assert.equal(await textOf(page, "#about .theirs"), "Answer for your mum. It's for me");
    assert.match(await textOf(page, "#about .promise"), / Your answers about your mum never leave this page\.$/);
    assert.equal(await titleOf(page), questions.get("hip-socks").nowQuestion, "the question stays as people were asked it");
    assert.match(await page.title(), /^About your mum \|/);
    await tapThrough(page);
    assert.match(await textOf(page, "#wrong"), /not only people like your mum\./);

    await page.getByRole("button", { name: "Make a page for my appointment" }).first().click();
    await scene(page, "sheet");
    await page.waitForFunction(() => document.querySelectorAll("#sheet .table .asks li").length > 3);
    const sheet = await paper(page);
    assert.match(sheet, /^For my mum's appointment /);
    assert.match(await page.title(), /^For my mum's appointment \|/);
    assert.match(sheet, /What matters to my mum, and how it went for others/);
    assert.match(sheet, / of 100 people like my mum could put on/);
    assert.match(sheet, /What is my mum's own risk of these\?/);
    assert.match(sheet, /not a forecast for my mum\./);
    // Whoever asks for their mum may be the one who helps, and that one question is about them.
    assert.doesNotMatch(sheet.replace(/What I want to ask|I will be helping .*? the way home\.|\d+ more you could ask/g, ""), /\b(?:I|me|you|he|his|him)\b/);
  });

  test("one tap says that it is for the visitor after all, and that stays so", async (t) => {
    const kept = visitWith([{ quote: SAID, question: "hip-socks" }], { state: "heard" });
    kept.visit.taps = [];
    const page = await openPage(t, world.sites, { kept, place: { scene: "heard" } });
    await next(page).click();
    await page.getByRole("button", { name: "It's for me" }).click();
    assert.equal(await page.locator("#about .theirs").isVisible(), false);
    assert.equal(await page.evaluate(() => document.activeElement.id), "about-title");
    assert.match(await textOf(page, "#about .promise"), / Your answers about yourself never leave this page\.$/);
    await page.reload();
    await ready(page);
    assert.equal(await page.locator("#about .theirs").isVisible(), false);
    await tapThrough(page);
    await page.getByRole("button", { name: "Make a page for my appointment" }).first().click();
    await scene(page, "sheet");
    assert.match(await paper(page), /^For my appointment .* of 100 people like me could put on/);
  });

  test("the AI reads that it is about mum in what the visitor typed, and nowhere else", async (t) => {
    const first = "Mum can't get her socks on because of her hip", then = "Is there anything else about socks that we should ask about?", { model } = world.sites;
    const requests = [];
    const page = await openPage(t, world.sites, { before: (page) => page.context().on("request", (request) => requests.push(`${request.url()} ${request.postData() ?? ""}`)) });
    await page.locator("#say").fill(first);
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    await next(page).click();
    assert.equal(await textOf(page, "#about .theirs"), "Answer for your mum. It's for me");
    await tapThrough(page);
    await page.locator("#guide textarea").fill(then);
    await page.keyboard.press("Enter");
    await caption(page);
    const read = [first, then].flatMap((words) => model.askedAbout(words)).map(({ messages }) => JSON.stringify(messages));
    assert.ok(read.length >= 2);
    for (const text of [...read, ...requests]) assert.doesNotMatch(text.replaceAll(first, ""), /\b(?:your|my) mum\b|forMe/i);
  });
}
