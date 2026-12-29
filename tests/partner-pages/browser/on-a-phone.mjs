// On a phone there is little room: for an answer with its buttons, and at the head of a page.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ask,
  consent,
  FINGER,
  goWithoutAi,
  isBuilt,
  isRegions,
  PHONE,
  press,
  visit,
  when,
} from "../helpers/browser.mjs";
import { brokenWords } from "../helpers/reading.mjs";

const SMALLER = { width: 360, height: 640 },
  LOW = { width: 320, height: 568 };
const DESKS = {
  "a large hospital's desk": [
    ["How was the food there?", "Others know more:"],
    ["How many could not sleep?", "had no knee pain in bed at night"],
    ["How many were disappointed?", "of 100 people operated on here"],
    ["Will I need another operation?", "another operation on the same knee"],
    ["How many people from Birmingham could kneel?", "The hospitals there have desks of their own."],
    ["What about blood clots?", "Nobody was asked about blood clots."],
    ["What about women over 80?", "one thing at a time"],
  ],
  "the evidence desk": [
    ["Does exercise help after a new knee?", "I looked for your words in the cards."],
    ["What helped people sleep better?", "I looked for your words in the cards."],
  ],
  "the recovery desk": [
    ["How do I get ready before the operation?", "I looked for your words in the cards."],
    ["Can I walk without a stick?", "I looked for your words in the cards."],
  ],
};

/** What stands in the bar after an answer: how much of the window it takes, and what of it is out of sight. */
const bar = (page) =>
  page.evaluate(() => {
    const caption = document.querySelector("#guide .caption"),
      form = document.querySelector("#guide form").getBoundingClientRect();
    const buttons = [...caption.querySelectorAll(".more-ways a, .more-ways button")].filter((one) =>
      one.checkVisibility(),
    );
    return {
      buttons: buttons.length,
      share: caption.getBoundingClientRect().height / innerHeight,
      cut: Math.max(0, caption.scrollHeight - caption.clientHeight - 1),
      covered: buttons.filter((one) => one.getBoundingClientRect().bottom > form.top + 1).map((one) => one.textContent),
    };
  });

for (const [name, questions] of Object.entries(DESKS)) {
  test(
    `an answer of ${name} and its buttons fit on a phone, and leave the page room`,
    { skip: when.skip || !isBuilt(name) },
    async () => {
      for (const viewport of [PHONE, SMALLER, LOW]) {
        await visit(
          name,
          viewport,
          async (page) => {
            if (!isRegions(name)) await goWithoutAi(page);
            for (const [typed, says] of questions) {
              await ask(page, typed);
              await page.locator("body > .voice p", { hasText: says }).waitFor({ state: "attached" }); // in the bar the end of it may be cut
              await page.waitForTimeout(400); // the buttons come right after the words
              const { buttons, share, cut, covered } = await bar(page),
                at = `${viewport.width} x ${viewport.height}, "${typed}"`;
              assert.ok(buttons <= 3, `${at}: ${buttons} buttons`);
              assert.ok(share <= 0.61, `${at}: ${Math.round(share * 100)}% of the window`);
              assert.deepEqual([cut, covered], [0, []], `${at}: out of sight`);
            }
          },
          FINGER,
        );
      }
    },
  );
}

test("the head of a page stays low on a phone, also when somebody has been asked", { skip: when.skip }, async () => {
  for (const [name, typed] of [
    ["a large hospital's desk", "When can I drive again?"],
    ["the evidence desk", "Does anything help me to kneel after a new knee?"],
    ["the recovery desk", "When may I drive again?"],
  ]) {
    if (!isBuilt(name)) continue;
    await visit(
      name,
      PHONE,
      async (page) => {
        await ask(page, typed);
        if (isRegions(name)) {
          await press(page, "Ask the recovery desk");
          await consent(page);
          await press(page, "Send it");
        }
        await page.locator("#asked").waitFor();
        for (const width of [320, 344, 360, 390, 412, 600]) {
          await page.setViewportSize({ width, height: PHONE.height });
          const lines = await page.locator(".top > *").evaluateAll((all) =>
            all
              .filter((one) => one.checkVisibility())
              .map((one) => {
                const { paddingTop, paddingBottom, lineHeight } = getComputedStyle(one);
                return [
                  one.textContent.trim(),
                  Math.round(
                    (one.getBoundingClientRect().height - parseFloat(paddingTop) - parseFloat(paddingBottom)) /
                      parseFloat(lineHeight),
                  ),
                ];
              }),
          );
          assert.equal(lines.length, 3, `${name}, ${width} wide: ${lines.join(" | ")}`);
          assert.ok(
            lines.every(([, count]) => count <= 3),
            `${name}, ${width} wide: ${lines.join(" | ")}`,
          );
        }
        assert.match(await page.locator(".top > a").innerText(), /A\sHundred Like You/);
      },
      FINGER,
    );
  }
});

const HOSPITAL = "a large hospital's desk";
test(
  "that a website stayed silent is told to whoever hears it, and the link has whole words",
  { skip: when.skip || !isBuilt(HOSPITAL) },
  () =>
    visit(
      HOSPITAL,
      PHONE,
      async (page) => {
        await ask(page, "When can I drive again?");
        await press(page, "Ask the recovery desk");
        await consent(page);
        await press(page, "Send it");
        const asked = page.locator("#asked");
        await page.waitForFunction(() => /silent/.test(document.querySelector("#asked").textContent));
        for (const width of [320, 360, 390]) {
          await page.setViewportSize({ width, height: PHONE.height });
          assert.equal((await asked.innerText()).replace(/\s+/g, " "), "Who did what");
          assert.equal(await asked.getAttribute("aria-label"), "Who did what: 1 silent website");
          assert.deepEqual(await page.evaluate(brokenWords), [], `${width} wide`);
        }
      },
      { ...FINGER, without: (page) => page.route("**/bridge/action-bridge.html*", (route) => route.abort()) },
    ),
);

test(
  "a hospital's first figure is in the first window, below whose desk it is, and the Tab key gets there",
  { skip: when.skip || !isBuilt(HOSPITAL) },
  () =>
    visit(HOSPITAL, PHONE, async (page) => {
      await page.locator("#guide-box").waitFor();
      const [notice, name, figure, lead, table, bar] = await Promise.all(
        ["#notice", "h1", ".question[open] .figure", ".who .t-lead", ".hidden-table", "#guide"].map((part) =>
          page.locator(part).first().boundingBox(),
        ),
      );
      assert.ok(notice.y >= 0 && notice.y < name.y && name.y < figure.y, "whose desk it is comes first");
      assert.ok(
        figure.y + figure.height < bar.y,
        `the figure ends at ${figure.y + figure.height}, the bar begins at ${bar.y}`,
      );
      assert.ok(figure.y < lead.y && lead.y < table.y);
      const isThere = () => page.evaluate(() => document.activeElement.matches(".question[open] > summary"));
      for (let keys = 0; keys < 12 && !(await isThere()); keys += 1) await page.keyboard.press("Tab");
      assert.ok(await isThere());
    }),
);
