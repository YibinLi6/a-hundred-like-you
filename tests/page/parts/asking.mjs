// The list of what the visitor said, and the short questions that follow from it.

import assert from "node:assert/strict";
import test from "node:test";
import { boxes, openPage, scene, textOf, titleOf } from "../helpers/window.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { answered } from "./walk.mjs";

const LIST = { place: { scene: "heard" } };
const PROMISE = "The AI reads what you type and the goals on your list. Your answers about yourself never leave this page.";
const GOALS = [
  { quote: "kneel in my garden again", question: "knee-kneel" }, { quote: "sleep through the night", question: "knee-night" },
  { quote: "climb the stairs to my flat", question: "knee-stairs" }, { quote: "do my own shopping", question: "knee-shop" },
];
/** A visit in which nothing has been answered yet. */
function fresh(goals, state = "heard") {
  const kept = visitWith(goals, { state });
  kept.visit.taps = [];
  return kept;
}
const next = (page) => page.locator("#heard .foot .btn").first();
const inWindow = ({ top, bottom }, height) => top >= 0 && bottom <= height + 1;

export function asking(world) {
  test("the button on the list says how many questions come, and so many come", async (t) => {
    for (const [goals, count] of [[["knee-urine"], 1], [["knee-kneel"], 3], [["knee-kneel", "knee-night"], 4], [["hip-socks", "hip-stairs", "hip-pain"], 6]]) {
      const page = await openPage(t, world.sites, { kept: fresh(goals), ...LIST });
      assert.equal(await next(page).innerText(), `Next: ${count} short ${count === 1 ? "question" : "questions"}`);
      await next(page).click();
      for (let i = 1; i <= count; i += 1) {
        await page.waitForFunction((nth) => document.querySelector("#about .nth").textContent === nth, `${i} of ${count}`);
        await page.locator("#about .ballot button").first().click();
      }
      await answered(page);
      await page.goBack();
      await scene(page, "about");
    }
  });

  test("what needs no question says why, and what nobody was asked about leads to the page for the appointment", async (t) => {
    for (const [goals, reason] of [[["knee-wound"], "this number was"], [["knee-wound", "knee-bleeding"], "these numbers were"]]) {
      const page = await openPage(t, world.sites, { kept: fresh(goals), ...LIST });
      assert.equal(await next(page).innerText(), "Next: how it went");
      assert.match(await textOf(page, "#heard .foot"), new RegExp(`No questions this time\\. Whatever people said before the operation, ${reason} much the same\\.$`));
      await next(page).click();
      await answered(page);
    }
    const kept = fresh([{ quote: "ride my motorbike", closest: [] }]);
    kept.visit.joint = "knee";
    const page = await openPage(t, world.sites, { kept, ...LIST });
    assert.equal(await next(page).innerText(), "Make a page for my appointment");
    await next(page).click();
    await scene(page, "sheet");
  });

  test("on a computer the list is in sight with both ways on, or the foot says how much is below it", async (t) => {
    for (const [width, height] of [[1440, 900], [1366, 650], [1024, 768]]) {
      for (let n = 1; n <= GOALS.length; n += 1) {
        const page = await openPage(t, world.sites, { width, height, kept: fresh(GOALS.slice(0, n)), ...LIST });
        const [foot] = await boxes(page, "#heard .foot"), [bar] = await boxes(page, "#guide"), name = `${n} goals at ${width} x ${height}`;
        for (const box of await boxes(page, "#heard .foot .btn")) assert.ok(inWindow(box, bar.top), name);
        const covered = (await boxes(page, "#heard .band")).filter(({ bottom }) => bottom > foot.top + 1).length;
        const below = page.locator("#heard .foot .words");
        assert.equal(await below.isVisible(), covered > 0, name);
        if (covered === 0) continue;
        assert.equal(await below.innerText(), `${covered} more below`, name);
        for (let left = covered - 1; left >= 0; left -= 1) {
          await below.click();
          if (left === 0) await below.waitFor({ state: "hidden" });
          else await page.waitForFunction((text) => document.querySelector("#heard .foot .words").textContent === text, `${left} more below`);
        }
        const [last] = await boxes(page, "#heard .band:last-child"), [under] = await boxes(page, "#heard .foot");
        assert.ok(last.bottom <= under.top + 1, name);
      }
    }
  });

  test("on a phone two goals and what comes next are in sight, and a longer list goes on below", async (t) => {
    for (let n = 1; n <= GOALS.length; n += 1) {
      const page = await openPage(t, world.sites, { width: 390, height: 844, hasTouch: true, isMobile: true, kept: fresh(GOALS.slice(0, n)), ...LIST });
      const [bar] = await boxes(page, "#guide"), bands = await boxes(page, "#heard .band"), [button] = await boxes(page, "#heard .foot .btn");
      assert.ok(bands.slice(0, 2).every((box) => inWindow(box, bar.top)), `${n} goals`);
      if (n < 3) assert.ok(inWindow(button, bar.top), `${n} goals: ${button.bottom}`);
      else assert.ok(bands[2].top < bar.top - 100 && bands.at(-1).bottom > bar.top, `${n} goals: the third is cut where everybody can see it`);
      await page.locator("#heard .foot .btn").last().scrollIntoViewIfNeeded();
      assert.deepEqual(await page.locator("#heard .foot .btn").allInnerTexts(), [`Next: ${[3, 4, 6, 8][n - 1]} short questions`, "Something else"]);
    }
  });

  test("whoever goes through the list by keyboard always sees where they are", async (t) => {
    const page = await openPage(t, world.sites, { width: 1024, height: 600, kept: fresh(GOALS), ...LIST });
    const buttons = await page.locator("#heard .band button").count();
    await page.locator("#heard .band button").first().focus();
    for (let i = 0; i < buttons; i += 1) {
      const hidden = await page.evaluate(() => {
        const { bottom } = document.activeElement.getBoundingClientRect();
        return bottom > document.querySelector("#heard .foot").getBoundingClientRect().top ? document.activeElement.textContent : "";
      });
      assert.equal(hidden, "", `button ${i + 1}`);
      await page.keyboard.press("Tab");
    }
  });

  test("the first question says why these are asked, and one tap says more", async (t) => {
    const page = await openPage(t, world.sites, { kept: fresh(["knee-kneel"]), ...LIST });
    await next(page).click();
    await scene(page, "about");
    assert.equal(await textOf(page, "#about .promise"), `We ask only what changes the number most. Why these? ${PROMISE}`);
    const why = page.getByRole("button", { name: "Why these?" }), more = page.locator("#because");
    assert.equal(await more.isVisible(), false);
    await why.focus();
    await page.keyboard.press("Enter");
    assert.match(await more.innerText(), /^We tried several things people tell the NHS .*three for each goal at most\. Age is not one of them/);
    assert.equal(await why.getAttribute("aria-expanded"), "true");
    await page.keyboard.press("Enter");
    assert.equal(await more.isVisible(), false);
    await why.click();
    await page.locator("#about .ballot button").first().click();
    await page.waitForFunction(() => document.querySelector("#about .nth").textContent === "2 of 3");
    assert.equal(await textOf(page, "#about .promise"), PROMISE);
    assert.equal(await more.isVisible(), false);
  });

  test("letters twice as large lie over nothing on the way to the answer", async (t) => {
    // Larger letters come in two ways: the whole page grows, so its window gets smaller, or only the letters do.
    for (const [width, height, size] of [[390, 844, 130], [390, 844, 200], [300, 649, 100], [195, 422, 100]]) {
      const kept = visitWith([{ quote: "Mum wants to kneel again", question: "knee-kneel" }], { state: "heard" });
      kept.visit.taps = [];
      const page = await openPage(t, world.sites, { width, height, kept, ...LIST, before: (page) => page.addInitScript((size) => document.addEventListener("DOMContentLoaded", () => { document.documentElement.style.fontSize = `${size}%`; }), size) });
      const name = `${width} x ${height}, letters at ${size}%`;
      const covered = () => page.evaluate(() => [...document.querySelectorAll("main > section:not([hidden]) button")].filter((button) => {
        if (!button.checkVisibility()) return false;
        button.scrollIntoView({ block: "center" });
        const { left, top, width, height } = button.getBoundingClientRect();
        return !button.contains(document.elementFromPoint(left + width / 2, top + height / 2));
      }).map((button) => button.textContent));
      const crossed = () => page.evaluate(() => { // words that stand on other words
        const parts = [...document.querySelectorAll("#about :is(.nth, .theirs > *, h1, .ballot, .ways > *, .promise)")].filter((part) => part.checkVisibility());
        const boxOf = (part) => { const range = document.createRange(); range.selectNodeContents(part); return range.getBoundingClientRect(); };
        return parts.flatMap((one, i) => parts.slice(i + 1).filter((other) => {
          const [a, b] = [boxOf(one), boxOf(other)];
          return !one.contains(other) && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 8 && b.top < a.bottom - 8;
        }).map((other) => `${one.textContent} / ${other.textContent}`));
      });
      assert.deepEqual(await covered(), [], name);
      await page.evaluate(() => document.querySelector("#heard .foot .btn").click());
      await scene(page, "about");
      assert.match(await titleOf(page), /^Can you kneel/);
      assert.deepEqual(await covered(), [], name);
      assert.deepEqual(await crossed(), [], name);
    }
  });
}
