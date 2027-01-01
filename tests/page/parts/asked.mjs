// Nothing from another website is on the page before somebody has asked for it. Where it belongs a letter waits,
// with the exact words. One tap sends them, and what comes back takes the letter's place.

import assert from "node:assert/strict";
import test from "node:test";
import { inRoot, readJson } from "../../../tools/files.mjs";
import { CITEGUARD } from "../../agents/helpers/citeguard.mjs";
import { gate } from "../helpers/model.mjs";
import { askHere, letter, offer, openSlips, readByDesks, threeAnswered } from "../helpers/offers.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { openPage, scene, textOf, wayOn } from "../helpers/window.mjs";
import { pagesOf } from "./sheet.mjs";
import { answered } from "./walk.mjs";

const CARDS = (
  await Promise.all(["evidence", "recovery"].map((desk) => readJson(inRoot("sites", desk, "cards.json"))))
).flat();
const LARGE = { width: 1440, height: 900 },
  PHONE = { width: 390, height: 844 };
const ALONE = "What should somebody who lives alone get ready before a new knee?",
  KNEEL = "What helps people kneel after a new knee?";
const HELP = "#help",
  BAND = "#sheet .other-sites";

/** Whatever the page has of the desks' cards, in sight or not. The signs that need a call are open to everybody. */
const cardsOn = (page) =>
  page.evaluate(
    (titles) => {
      const all = document.body.cloneNode(true);
      for (const part of all.querySelectorAll(".calls, script")) part.remove();
      return titles.filter((title) => all.textContent.includes(title));
    },
    CARDS.map(({ title }) => title),
  );
const idsIn = (page, part) =>
  page.locator(`${part} article[id]`).evaluateAll((all) => all.map(({ id }) => id.replace("card-", "")));
const ways = (page) => page.locator("#answer .down button", { hasText: "What might help?" });
/** What went to our other websites so far, as the page remembers it. */
const wentOut = (page) =>
  page.evaluate(() =>
    JSON.parse(sessionStorage.getItem("hundred-visit"))
      .agents.log.filter(({ kind, whose }) => kind === "partner" && whose !== "partner")
      .map(({ what }) => what),
  );

export function asked(world) {
  /** The answer on a goal, or the sheet. In what an AI gets to read, each test has a goal of its own. */
  const open = (
    t,
    { goals = ["knee-kneel"], told = [], off = true, place = { scene: "answer", question: goals[0] }, ...options } = {},
  ) => openPage(t, world.sites, { kept: visitWith(goals, { told, off }), place, ...options });

  for (const [how, size, off, goal] of [
    ["without an AI, on a large screen", LARGE, true, "knee-kneel"],
    ["with an AI, on a phone", PHONE, false, "hip-work"],
  ]) {
    test(`before a yes nothing from another website is here, and one tap sends just the words on the letter, ${how}`, async (t) => {
      const desk = gate(),
        { evidence } = world.sites.origins;
      const page = await open(t, { goals: [goal], off, ...size }),
        here = letter(page, HELP);
      await answered(page);
      await here.waitFor();
      assert.deepEqual(await cardsOn(page), []);
      assert.equal(await ways(page).isVisible(), false, "the guide offers the same right below");
      const words = await here.locator("q").innerText();
      assert.match(words, /^What helps people .+ after a new (?:knee|hip)\?$/);
      assert.equal(await textOf(page, `${HELP} .sign`), `The evidence desk ${new URL(evidence).host}`);
      if (!off) world.sites.model.when(words, desk.step);
      t.after(desk.open);

      const before = await page.evaluate(() => [history.length, scrollY]);
      await here.evaluate((one) => one.scrollIntoView({ block: "center" }));
      await here.getByRole("button", { name: "Ask the evidence desk" }).click();
      if (!off) {
        // an AI over there takes its time
        await here.getByText("Asking the evidence desk.").waitFor();
        assert.deepEqual(
          [
            await here.locator("q").innerText(),
            await here.getByRole("button").count(),
            await page.locator("dialog[open]").count(),
          ],
          [words, 0, 0],
          "nobody asks a second time",
        );
        assert.equal(
          await page.evaluate(() => document.activeElement.textContent),
          "What might help?",
          "the button with the focus is gone",
        );
        await page.getByRole("button", { name: "Please stop" }).waitFor(); // the guide has it as soon as its agents have loaded
      }
      desk.open();
      await here.waitFor({ state: "detached" });
      const came = await idsIn(page, HELP);
      assert.ok(came.length > 0);
      const count = came.length === 1 ? "1 card" : `${came.length} cards`;
      assert.equal(await ways(page).textContent(), `What might help? ${count}`);
      // Where the link would need a line of its own it stays away (answer.js), and a phone has no room for the count.
      const inSight = await ways(page).isVisible();
      if (size.width > 640) assert.ok(inSight, "the link is there");
      assert.equal(await ways(page).locator(".how-many").isVisible(), inSight && size.width > 640);
      assert.deepEqual(
        [await page.locator("#answer").isVisible(), await page.evaluate(() => history.length)],
        [true, before[0]],
        "the visitor stays where they are",
      );
      assert.deepEqual(await wentOut(page), [words]);
      if (!off) assert.deepEqual([...new Set(readByDesks(world.sites.model, words))], [words]);

      await page.locator("#asked").click();
      const list = await textOf(page, "dialog.asked[open] section:nth-of-type(2)");
      assert.equal(list.split(words).length, 2, list);
      await page.keyboard.press("Escape");

      await page.reload();
      await answered(page);
      await page.locator(`${HELP} article`).first().waitFor();
      assert.deepEqual(
        [await idsIn(page, HELP), await here.count(), await wentOut(page)],
        [came, 0, [words]],
        "after a reload the cards are there, and nobody was asked again",
      );
    });
  }

  test("from the first words to the page for the fridge no request leaves for another website before a yes", async (t) => {
    const { main, evidence, recovery, desks } = world.sites.origins,
      went = new Set();
    const elsewhere = () => [...went].filter((origin) => ![main, ...Object.values(desks)].includes(origin)).sort();
    const page = await openPage(t, world.sites, {
      kept: visitWith([], { off: true, told: [] }),
      before: async (page) => {
        page.context().on("request", (request) => {
          if (request.url().startsWith("http")) went.add(new URL(request.url()).origin);
        });
      },
    });
    await page.locator("#say").fill("I live alone. I want to kneel in my garden again with my new knee.");
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    await wayOn(page).click();
    await scene(page, "about");
    for (const name of ["No, not at all", "Yes", "A woman"])
      await page.locator("#about").getByRole("button", { name, exact: true }).press("Enter");
    await answered(page);
    await page.locator("#weeks .calls summary").waitFor(); // the signs that need a call are open to everybody
    await offer(page).waitFor();
    assert.deepEqual(elsewhere(), []);
    await page.getByRole("button", { name: "One for the fridge, too" }).click();
    await scene(page, "fridge");
    await page.getByRole("button", { name: /^Ask \w+ websites$/ }).waitFor();
    assert.deepEqual(elsewhere(), []);
    await page.goBack();
    await scene(page, "answer");
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await openSlips(page);
    await page.getByRole("button", { name: "Ask both" }).click();
    await scene(page, "found");
    await threeAnswered(page);
    assert.deepEqual(elsewhere(), [evidence, recovery, new URL(CITEGUARD.url).origin].sort());
  });

  test("whoever stops it has the letter back as it was", async (t) => {
    const desk = gate(),
      page = await open(t, { goals: ["hip-wash"], off: false }),
      here = letter(page, HELP);
    world.sites.model.when("What helps people wash and dress after a new hip?", desk.step);
    t.after(desk.open);
    await here.getByRole("button").click();
    await here.getByText("Asking the evidence desk.").waitFor();
    await page.getByRole("button", { name: "Please stop" }).click();
    await here.getByRole("button", { name: "Ask the evidence desk" }).waitFor();
    assert.doesNotMatch(await textOf(page, HELP), /can't be reached|Asking/);
    assert.deepEqual(await cardsOn(page), []);
  });

  test("after a stop both desks can be asked again, and what comes back opens", async (t) => {
    const [alone, chair] = [
      "What should somebody who lives alone get ready before a new hip?",
      "What helps people stand up from a chair after a new hip?",
    ];
    const desk = gate(),
      page = await open(t, { goals: ["hip-stand"], told: [["alone", "I live alone"]], off: false });
    for (const words of [alone, chair]) world.sites.model.when(words, desk.step);
    t.after(desk.open);
    await openSlips(page);
    await page.getByRole("button", { name: "Ask both" }).click();
    await page.getByRole("button", { name: "Please stop" }).press("Enter"); // it stands where the last tap was
    desk.open();
    await page.evaluate(() => document.activeElement.blur()); // as long as it is there the message box stays
    await openSlips(page);
    assert.deepEqual(await page.locator(".slips q").allInnerTexts(), [alone, chair], "nothing of it is lost");
    await page.getByRole("button", { name: "Ask both" }).click();
    await scene(page, "found");
    assert.equal(await page.locator("#found .sign").count(), 2);
  });

  test("the letter goes over to the desk before anything comes back, nobody has to wait for it, and with less movement nothing goes", async (t) => {
    for (const [size, still] of [
      [LARGE, false],
      [PHONE, false],
      [LARGE, true],
    ]) {
      const page = await open(t, {
        told: [["alone", "I live alone"]],
        still,
        ...size,
        before: (page) =>
          page.addInitScript(() => {
            window.letters = [];
            const isLetter = (one) => one.matches?.("body > blockquote");
            new MutationObserver((changes) => {
              for (const { addedNodes, removedNodes } of changes) {
                for (const one of addedNodes)
                  if (isLetter(one))
                    window.letters.push({
                      one,
                      words: one.innerText,
                      hidden: one.ariaHidden,
                      isOpen: !document.getElementById("found").hidden,
                      came: performance.now(),
                    });
                for (const letter of window.letters)
                  if ([...removedNodes].includes(letter.one)) letter.stayed = performance.now() - letter.came;
              }
            }).observe(document, { childList: true, subtree: true });
          }),
      });
      await openSlips(page);
      await page.getByRole("button", { name: "Ask both" }).click();
      await scene(page, "found");
      assert.equal(
        await page.evaluate(() => document.activeElement.closest("#found") !== null),
        true,
        "they are at the answer at once",
      );
      await page.waitForTimeout(1500);
      const letters = await page.evaluate(() => window.letters.map(({ one, ...letter }) => letter)),
        what = JSON.stringify(letters);
      assert.deepEqual(
        [ALONE, KNEEL].filter((words) => letters.some((letter) => letter.words.includes(words))),
        still ? [] : [ALONE, KNEEL],
        what,
      );
      for (const { hidden, isOpen, stayed } of letters) assert.ok(hidden === "true" && isOpen && stayed < 1000, what);
      assert.equal(await page.locator("body > blockquote").count(), 0);
      await page.close();
    }
  });

  test("what the guide has asked is not asked again on the page, and the other way round", async (t) => {
    const byTheGuide = await open(t, { told: [["alone", "I live alone"]] });
    await letter(byTheGuide, HELP).waitFor();
    await openSlips(byTheGuide);
    await byTheGuide.getByRole("button", { name: "Ask both" }).click();
    await scene(byTheGuide, "found");
    await byTheGuide.locator("#found").getByRole("button", { name: "Go back" }).first().click();
    await scene(byTheGuide, "answer");
    await byTheGuide.locator(`${HELP} article`).first().waitFor();
    assert.equal(await letter(byTheGuide, HELP).count(), 0);
    assert.deepEqual((await wentOut(byTheGuide)).sort(), [KNEEL, ALONE].sort());

    const onThePage = await open(t, { told: [["alone", "I live alone"]] });
    await askHere(onThePage, HELP);
    await onThePage.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await offer(onThePage).waitFor();
    assert.deepEqual(
      await onThePage.locator(".slips q").allInnerTexts(),
      [ALONE],
      "the evidence desk has answered already",
    );
  });

  test("the guide offers nothing while somebody is at the letter, or reads what has come instead", async (t) => {
    for (const size of [LARGE, PHONE]) {
      const page = await open(t, { told: [["alone", "I live alone"]], ...size });
      const atHelp = () =>
        page.locator(HELP).evaluate((one) => one.scrollIntoView({ block: "start", behavior: "instant" }));
      await letter(page, HELP).waitFor();
      await atHelp();
      await page.waitForTimeout(4200); // by then an offer would be here
      assert.equal(await offer(page).isVisible(), false);
      await askHere(page, HELP);
      await atHelp();
      await page.waitForTimeout(4200);
      assert.equal(await offer(page).isVisible(), false);
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await offer(page).waitFor();
    }
  });

  for (const [how, size, off, goals] of [
    ["without an AI, on a large screen", LARGE, true, ["knee-kneel", "knee-night"]],
    ["with an AI, on a phone", PHONE, false, ["hip-transport", "hip-socks"]],
  ]) {
    test(`on the sheet one tap asks both desks about all goals, and their questions come onto it, ${how}`, async (t) => {
      const page = await open(t, { goals, told: [["alone", "I live alone"]], off, place: { scene: "sheet" }, ...size });
      await page.locator("#sheet .table .paper img.deep").nth(1).waitFor();
      const band = page.locator(BAND),
        questions = () =>
          page.locator("#sheet .table .asks > ul > li").evaluateAll((all) => all.map((one) => one.dataset.id));
      await band.waitFor();
      assert.deepEqual(await cardsOn(page), []);
      assert.match(
        await textOf(page, BAND),
        /^Our two other websites may know more questions worth asking\. The questions they send will be added here\. The evidence desk .+ The recovery desk .+ Ask both$/,
      );
      const words = await band.locator("q").allInnerTexts();
      assert.equal(words.length, 2);
      assert.deepEqual(
        words.map((one) => one.split("?").length - 1),
        [2, 3],
        `one question for each goal, and one about living alone: ${words.join(" | ")}`,
      );

      // Whoever prints without asking gets a sheet without that part.
      await page.emulateMedia({ media: "print" });
      assert.equal(await band.isVisible(), false);
      assert.equal(pagesOf(await page.pdf({ format: "A4" })), 1);
      await page.emulateMedia({ media: null }); // with "screen" the next print would show the screen

      const before = await questions();
      await band.evaluate((one) => one.scrollIntoView({ block: "center" }));
      await band.getByRole("button", { name: "Ask both" }).click();
      await band.waitFor({ state: "detached" });
      const now = await questions(),
        theirs = now.filter((id) => /^[EH]\d/.test(id));
      assert.deepEqual(
        before.filter((id) => /^[EH]\d/.test(id)),
        [],
      );
      assert.ok(
        theirs.some((id) => id.startsWith("E")) && theirs.some((id) => id.startsWith("H")),
        `on the sheet: ${now}`,
      );
      assert.equal(
        await page.evaluate(() => document.activeElement.textContent),
        "What I want to ask",
        "where the button was stand the questions",
      );
      await scene(page, "sheet");
      assert.deepEqual((await wentOut(page)).sort(), words.toSorted());
      assert.equal(pagesOf(await page.pdf({ format: "A4" })), 1);
    });
  }
}
