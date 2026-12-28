// "What went well, what went wrong", below every answer.

import assert from "node:assert/strict";
import test from "node:test";
import { boxes, openPage, scene, textOf, titleOf } from "../helpers/window.mjs";
import { facts, visitWith } from "../helpers/visits.mjs";

const LINES = {
  wound: "Trouble with the wound",
  urine: "Trouble passing water",
  allergy: "A reaction to a drug",
  bleeding: "Bleeding",
  readmitted: "Back in hospital",
};
const at = (question) => ({ scene: "answer", question });
const part = (page) => page.locator("#wrong:not([hidden])").waitFor();
const counted = (page) => page.locator("#answer:not([hidden]):not(.asking) .whom:not(:empty)").waitFor();

export function wrongPart(world) {
  for (const [joint, goal] of [
    ["knee", "knee-kneel"],
    ["hip", "hip-socks"],
  ]) {
    test(`both sides of a new ${joint} stand next to each other, for everyone, with the numbers as they were counted`, async (t) => {
      const page = await openPage(t, world.sites, { kept: visitWith([goal]), place: at(goal) });
      await part(page);
      const value = (name) => facts[`${joint}-${name}`].value;
      assert.equal(
        await textOf(page, "#wrong h2 + p"),
        `This is everyone who had a new ${joint}, not only people like you.`,
      );
      assert.equal(
        await textOf(page, "#wrong .well h3"),
        `${value("better-everyone")} of 100 said their ${joint} was much better than before.`,
      );
      assert.equal(
        await textOf(page, "#wrong .well p"),
        `${value("better-next")} more said a little better. ${value("better-last")} said the same or worse.`,
      );

      assert.match(
        await textOf(page, "#wrong .ill"),
        /^What went wrong for some Of 100 people\. One person can be in more than one line\. Trouble /,
        "of how many, before the numbers",
      );
      const lines = await page
        .locator("#wrong .ill li")
        .evaluateAll((all) => all.map((one) => one.innerText.replace(/\s+/g, " ").trim()));
      const wanted = Object.entries({ ...LINES, again: `Another operation on the same ${joint}` }).map(
        ([name, words]) => [words, value(`${name}-everyone`)],
      );
      assert.deepEqual([...lines].sort(), wanted.map((line) => line.join(" ")).sort());
      const numbers = lines.map((line) => Number(line.match(/\d+$/)[0]));
      assert.deepEqual(
        numbers,
        [...numbers].sort((one, other) => other - one),
        "the most frequent comes first",
      );
      // As many people as the number says: they stand at the same distance in every line.
      const widths = (await boxes(page, "#wrong .ill img")).map(({ width }) => width),
        step = (widths[0] - widths.at(-1)) / (numbers[0] - numbers.at(-1));
      assert.ok(step > 10, `people stand ${step} pixels apart`);
      numbers.forEach((number, i) =>
        assert.ok(
          Math.abs(widths[0] - widths[i] - step * (numbers[0] - number)) < step / 2,
          `the line of ${number} is ${widths[i]} pixels wide`,
        ),
      );

      assert.match(
        await textOf(page, "#wrong"),
        /People said this themselves, about six months after the operation\. Those who died or did not answer are not in it\. Ask your surgeon for your own risk\.$/,
      );
      const order = await page.locator("#answer .below > *").evaluateAll((all) => all.map(({ id }) => id));
      assert.deepEqual(order.slice(order.indexOf("limits"), order.indexOf("help") + 1), ["limits", "wrong", "help"]);
    });
  }

  for (const [way, back] of [
    ["its button", (page) => page.getByRole("button", { name: "Go back" }).press("Enter")],
    ["the browser's own way", (page) => page.goBack()],
  ]) {
    test(`a line opens its whole answer, and ${way} leads back to the line`, async (t) => {
      const page = await openPage(t, world.sites, {
        kept: visitWith(["knee-kneel", "knee-night"]),
        place: at("knee-kneel"),
      });
      await part(page);
      const line = page.getByRole("link", { name: "Trouble passing water" });
      await line.focus();
      await page.keyboard.press("Enter");
      await page.waitForFunction(() => /urinary problems/.test(document.querySelector("#answer h1").textContent));
      await counted(page);
      assert.match(await titleOf(page), /^\d+ of 100 people like you reported urinary problems/);
      assert.equal(
        await textOf(page, "#answer .close"),
        `Much the same as for everyone: ${facts["knee-urine-everyone"].text}.`,
      );
      assert.equal(await page.evaluate(() => scrollY), 0);

      await back(page);
      await page.waitForFunction(() => document.activeElement.textContent === "Trouble passing water");
      const [{ top, bottom }] = await boxes(page, ":focus");
      assert.ok(top > 0 && bottom < 900, `the line is at ${top}`);
      // Once back, the answer leads on as it did before.
      await page.evaluate(() => scrollTo(0, 0));
      assert.equal(await page.getByRole("button", { name: "Go back" }).count(), 0);
      await page.getByRole("button", { name: "Next: sleep" }).first().click();
      await page.waitForFunction(() => /knee pain in bed/.test(document.querySelector("#answer h1").textContent));
      await counted(page);
      assert.equal(await page.evaluate(() => scrollY), 0);
    });
  }

  test("without its numbers the part stays away, and the answer is whole", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"]),
      place: at("knee-kneel"),
      expected: /Failed to load resource/,
      before: (page) => page.route("**/catalogue/facts.json", (route) => route.abort()),
    });
    await counted(page);
    await scene(page, "answer");
    await page.waitForTimeout(500);
    assert.equal(await page.locator("#wrong").isVisible(), false);
    assert.ok(await page.locator("#help").isVisible());
  });
}
