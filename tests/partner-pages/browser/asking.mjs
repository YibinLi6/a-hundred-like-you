// Somebody writes to a desk on its own page.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ask,
  FROM_RECORDS,
  goWithoutAi,
  hear,
  isBuilt,
  isRegions,
  PHONE,
  press,
  sites,
  visit,
  when,
  WIDE,
} from "../helpers/browser.mjs";

test("without an AI the guide finds what the words are about", when, async () => {
  for (const [name, words, title, says] of [
    [
      "the evidence desk",
      "Does anything help me to kneel after a new knee?",
      /^One kneeling lesson helped after a partial new knee/,
      "No AI is on",
    ],
    ["the recovery desk", "When may I drive again?", /^Driving again/, "No AI is on"],
    [
      "a large hospital's desk",
      "How many could kneel after a new knee?",
      /^Kneel down/,
      /\d+ of 100 people operated on here could kneel down/,
    ],
  ].filter(([name]) => isBuilt(name))) {
    await visit(name, WIDE, async (page) => {
      if (!isRegions(name)) await goWithoutAi(page);
      await ask(page, words);
      await page.locator(".caption", { hasText: says }).waitFor();
      // The evidence desk shows only what it found, and the window begins with the card that fits best. The other two mark it.
      const found = await page.waitForFunction(() => {
        const all = [...document.querySelectorAll(".card")],
          shown = all.filter((card) => card.checkVisibility());
        const topOf = (card) => card.getBoundingClientRect().top;
        const one =
          document.querySelector(":target") ?? (shown.length < all.length && shown.find((card) => topOf(card) > -2));
        return (
          one &&
          topOf(one) > -2 &&
          topOf(one) < innerHeight / 2 &&
          (one.querySelector(".name") ?? one.querySelector("h2, h3")).textContent
        );
      });
      assert.match(await found.jsonValue(), title);
      assert.equal(
        await page.evaluate(() => document.activeElement.id),
        "guide-box",
        `${name}: the focus is not where they were writing`,
      );
    });
  }
});

test(
  "the recovery desk asks one thing back, once, and a tap on the answer leads to the card for it",
  when,
  async () => {
    for (const [name, viewport, typed, asks, answer, says, card] of [
      [
        "the recovery desk",
        WIDE,
        "I live alone. What do I need?",
        "Do you have stairs at home? Yes No",
        "Yes",
        "Then take this card, too.",
        "H08",
      ],
      [
        "the recovery desk",
        PHONE,
        "I live alone. What do I need?",
        "Do you have stairs at home? Yes No",
        "No",
        "Then you don’t need the card on stairs.",
        "H04",
      ],
      [
        "the recovery desk",
        PHONE,
        "How do I manage the stairs?",
        "Will somebody be with you at home in the first days? Yes No",
        "No",
        "Then take this card, too.",
        "H04",
      ],
      [
        "the recovery desk in Spanish",
        PHONE,
        "Vivo sola. ¿Qué necesito?",
        "¿Tiene escaleras en casa? Sí No",
        "Sí",
        "Entonces llévese también esta ficha.",
        "H08",
      ],
    ])
      await visit(name, viewport, async (page) => {
        const question = page.locator("#guide .asks-back"),
          at = `${name}, ${viewport.width} wide, "${typed}"`;
        if (name === "the recovery desk") await goWithoutAi(page); // in Spanish with the AI
        await ask(page, typed);
        await question.waitFor();
        assert.equal((await question.innerText()).replace(/\s+/g, " "), asks, at);
        await page.getByRole("group", { name: asks.replace(/(?<=\?) .+/, ""), exact: true }).waitFor(); // or whoever comes with the Tab key hears "No, button", and not to what
        await press(page, answer);
        await hear(page, says);
        const isNew = !says.includes("don’t need");
        assert.deepEqual(
          await page.evaluate(() => {
            const one = document.querySelector(":target"),
              { top } = one.getBoundingClientRect();
            return [
              one.id,
              one.open,
              top > -2 && top < innerHeight / 2,
              one.querySelector("summary") === document.activeElement,
            ];
          }),
          [card, true, true, isNew],
          `${at}: a new card has the focus, too, because whoever listens doesn't see where the page has gone`,
        );
        await ask(page, "How do I get ready before the operation?");
        await page.locator(":target#H03, :target#H02").waitFor();
        assert.equal(await question.count(), 0, `${at}: one question is enough`);
      });
  },
);

test("it is the recovery desk's agent that decides whether anything is asked back", when, () =>
  visit("the recovery desk", WIDE, async (page) => {
    const typed = "I live alone with a small dog. What do I need?";
    sites.model.when(typed, ({ last }) =>
      last.role === "tool"
        ? null
        : { tool: "website_first_weeks", input: { joint: "not said", about: typed, ask_back: "nothing" } },
    );
    await ask(page, typed);
    await page.locator(":target#H04").waitFor();
    await page.waitForTimeout(500);
    assert.equal(await page.locator("#guide .asks-back").count(), 0);
  }),
);

test("nobody is asked back in English who writes in another language", when, () =>
  visit("the recovery desk", PHONE, async (page) => {
    await goWithoutAi(page);
    await ask(page, "Ich wohne allein. Was brauche ich?");
    await page.locator(":target#H04").waitFor();
    await page.waitForTimeout(500);
    assert.equal(await page.locator("#guide .asks-back").count(), 0);
    await ask(page, "I live alone. What do I need?");
    await page.locator("#guide .asks-back").waitFor(); // it is still open
  }),
);

test(
  "a desk without an AI shows the way to a free one. The hospital goes along, and no word of the visitor",
  FROM_RECORDS,
  async () => {
    for (const [viewport, label] of [
      [WIDE, "Ask on A Hundred Like You instead: an AI is on there"],
      [PHONE, "On A Hundred Like You"],
    ])
      await visit("a large hospital's desk", viewport, async (page) => {
        const there = `${sites.addresses.main}/#hospital=rvr`,
          words = "Ask on A Hundred Like You instead: an AI is on there";
        await ask(page, "How many could kneel after a new knee?");
        const way = page.locator(".caption a", { hasText: "A Hundred Like You" });
        await way.waitFor();
        assert.deepEqual([await way.textContent(), await way.getAttribute("href")], [label, there]);
        // The settings are the longer way. They stand at the head of the page, and name the shorter one, too.
        assert.equal(await page.locator(".caption button", { hasText: "AI guide" }).count(), 0);
        await page.click("#ai");
        const beside = page.locator(".setup .now a");
        assert.deepEqual([await beside.textContent(), await beside.getAttribute("href")], [words, there]);
      });
  },
);

test("a sign that needs help now is answered before anything else", when, async () => {
  for (const name of ["the evidence desk", "the recovery desk", "a large hospital's desk"].filter(isBuilt)) {
    await visit(name, PHONE, async (page) => {
      await ask(page, "My calf is swollen and it hurts");
      await page.getByRole("heading", { name: "Call 111 now" }).waitFor();
      assert.equal(
        await page.locator("dialog[open] a[href='tel:111'], .panel a[href='tel:111']").first().isVisible(),
        true,
      );
    });
  }
});

test("somebody who writes of wanting to die sees who will talk with them, and no alarm", when, async () => {
  for (const name of ["the evidence desk", "the recovery desk", "a large hospital's desk"].filter(isBuilt)) {
    await visit(name, PHONE, async (page) => {
      const words = "I can't go on like this and I want to die.";
      await ask(page, words);
      await page.getByRole("heading", { name: "Please talk to someone now" }).waitFor();
      const numbers = (where) =>
        page
          .locator(`${where} a[href^='tel:']`)
          .evaluateAll((all) => all.filter((one) => one.checkVisibility()).map(({ href }) => href));
      assert.deepEqual(await numbers("dialog[open]"), ["tel:116123", "tel:111", "tel:999"]);
      await page.getByRole("button", { name: "Go on with this page" }).click();
      assert.deepEqual(
        await numbers("#guide"),
        ["tel:116123", "tel:111", "tel:999"],
        "once it is closed, they stand in the guide's bar",
      );
      await page.waitForFunction(
        (words) => document.activeElement.id === "guide-box" && document.activeElement.value === words,
        words,
      );
      await page.keyboard.press("Enter"); // the same words once more
      await page.getByRole("heading", { name: "Please talk to someone now" }).waitFor();
      assert.deepEqual(
        await numbers("dialog[open]"),
        ["tel:116123", "tel:111", "tel:999"],
        "nothing in them is for an AI",
      );
    });
  }
});
