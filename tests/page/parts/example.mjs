// The example: a woman of the first screen holds up a finished answer, and one tap opens it (sites/main/js/example.js). It is
// a visit like any other, counted from the desks, and nobody may take it for their own.

import assert from "node:assert/strict";
import test from "node:test";
import { neighbour, openIn } from "../../agents/helpers/neighbour.mjs";
import { load } from "../../agents/helpers/source.mjs";
import { inRoot } from "../../../tools/files.mjs";
import { checkStudies, openSlips, readByDesks } from "../helpers/offers.mjs";
import { facts, visitWith } from "../helpers/visits.mjs";
import { boxes, openPage, ready, scene, textOf, titleOf, wayOn } from "../helpers/window.mjs";
import { pagesOf } from "./sheet.mjs";
import { answered } from "./walk.mjs";

const { kept } = await load("sites/main/js/example.js");
const { drawHer } = await import(new URL(`file://${inRoot("sites", "main", "build.mjs")}`));

/** Another team's website, as a stand-in at the address of the real one. */
const GARDEN = neighbour({ url: "https://wbavon.github.io/sow-clock/sow_clock" });
const LETTER = "When can I sow sunflowers, counted from the last spring frost?";
const LINE = "An example: a woman who can't kneel now.";
const KNEELS = `${facts.example.value} of 100 people like her could kneel down and get up again with little or no difficulty`;
const WINDOWS = [
  [1366, 768],
  [1366, 641],
  [1440, 900],
  [1024, 768],
  [1280, 593],
  [1920, 950],
  [820, 1180],
  [390, 844],
  [390, 664],
  [412, 780],
  [360, 640],
  [320, 568],
];
/** What the tab keeps of one's own visit. The example has its own names for that, so this goes around them. */
const ownVisit = (page) => page.evaluate(() => JSON.parse(sessionStorage["hundred-visit"]));

export function example(world) {
  const seen = async (page) => {
    await scene(page, "answer");
    await answered(page);
  };

  test("the sign stands on the first screen in every window, covers nothing, and its words are whole", async (t) => {
    const page = await openPage(t, world.sites);
    for (const language of ["en", "es", "zh"]) {
      if (language !== "en") {
        await page.evaluate((code) => sessionStorage.setItem("hundred-language", code), language);
        await page.reload();
        await ready(page);
        await page.waitForFunction((code) => document.documentElement.lang === code, language);
      }
      for (const [width, height] of WINDOWS) {
        const at = `${language} at ${width} by ${height}`;
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(80);
        const [[paper], [form], [strip]] = await Promise.all(
          [".held-up", "#ask", "#examples-strip"].map((one) => boxes(page, one)),
        );
        const apart = (one, other) =>
          one.right <= other.left + 4 ||
          one.left >= other.right - 4 ||
          one.bottom <= other.top + 4 ||
          one.top >= other.bottom - 4;
        assert.ok(apart(paper, form), `${at}: the paper lies on the question`);
        assert.ok(apart(paper, strip), `${at}: the paper lies on what one could say`);
        assert.ok(paper.left >= 0 && paper.right <= width, `${at}: the paper goes over the edge`);
        if (width < 700 && height > 600 && language === "en") {
          const [button] = await boxes(page, "#ask [type=submit]");
          assert.ok(button.bottom <= height, `${at}: the button ends at ${button.bottom}`);
        }
      }
    }
  });

  test("the sign says who told whom, and speaks of hospitals instead of websites", async (t) => {
    const page = await openPage(t, world.sites);
    assert.equal(
      await textOf(page, ".held-up p:nth-of-type(4)"),
      `What ${facts["example-people"].text} women told the NHS, added up from ${facts.desks.text} hospitals.`,
    );
  });

  test("one tap opens her answer, with the white line, and two more bring three other websites", async (t) => {
    world.sites.model.when(LETTER, ({ tools, last }) =>
      last.role === "tool" || !tools.length
        ? { text: "You can direct-sow sunflowers between 0 and 2 weeks after the last spring frost." }
        : null,
    );
    const page = await openPage(t, world.sites, {
      strangers: [GARDEN.origin],
      before: (page) => openIn(page.context(), GARDEN),
    });
    await page.getByRole("link", { name: "See her answer" }).click();
    await page.waitForURL(`${world.sites.origins.main}/?example#/answer`);
    await ready(page);
    await seen(page);
    assert.ok((await titleOf(page)).startsWith(KNEELS));
    assert.equal(await textOf(page, "body > .apart b"), `${LINE} She lives alone and has a disability.`);
    assert.match(await textOf(page, "#answer .switch"), /^Like her \d+ of 100 Everyone \d+ of 100$/);
    await openSlips(page);
    assert.match(
      await textOf(page, "#guide .offer"),
      /^She wrote “get down to plant my sunflowers” and “there's nobody in the house to help me up”\. Shall I ask three other websites\?/,
    );
    await page.getByRole("button", { name: "Ask all three" }).click();
    await scene(page, "found");
    await page.locator("#found .from-site").nth(2).waitFor();
    await checkStudies(page);
    await page.locator(".leaf .studies", { hasText: "looked on" }).first().waitFor();
    const words = "What should somebody who lives alone get ready before a new knee?";
    assert.ok(readByDesks(world.sites.model, words).includes(words), "the recovery desk was really asked");
    assert.ok(await page.locator("body > .apart").isVisible());
    const studies = page.locator(".leaf .studies").first();
    assert.match(await studies.textContent(), /withdrawn\. CiteGuard, another team's website, looked on /);
    assert.ok(
      await studies.isVisible(),
      "what another team's website has found stands on the first research card without a tap",
    );
  });

  test("the link to the four ages speaks of her, as the rest of her page does", async (t) => {
    const page = await openPage(t, world.sites, { path: "?example" });
    await seen(page);
    await page.locator("#answer .info .hint").getByRole("button", { name: "At her age?", exact: true }).click();
    await page.locator("#compare h2", { hasText: "What was it at her age?" }).waitFor();
  });

  test("it says nowhere that the visitor is the one: not on the page, nor on the paper", async (t) => {
    const page = await openPage(t, world.sites, { path: "?example" });
    await seen(page);
    const whole = await page.locator("#answer").evaluate((all) => {
      const page = all.cloneNode(true);
      for (const cards of page.querySelectorAll("#help, #weeks")) cards.remove();
      return page.textContent.replace(/\s+/g, " ");
    });
    assert.doesNotMatch(whole, /\b(?:like|as|for|quite) (?:you|me)\b|\byour her\b|\bmy her\b/i);
    await page.getByRole("button", { name: "Make a page for her appointment" }).first().press("Enter");
    await scene(page, "sheet");
    await page.waitForFunction(() => document.querySelectorAll("#sheet .table .asks li").length > 1);
    assert.match(
      await textOf(page, "#sheet .table .paper"),
      /^For her appointment .* of 100 people like her could kneel/,
    );
    assert.equal(pagesOf(await page.pdf({ format: "A4" })), 1);
    await page.emulateMedia({ media: "print" });
    assert.match(await textOf(page, "body > .apart"), /^An example: .* Not for your appointment\.$/);
  });

  test("it keeps what a visit with her words and her taps would keep", async (t) => {
    const page = await openPage(t, world.sites, { path: "" });
    assert.equal(await page.locator("[data-example]").first().textContent(), kept().visit.words[0]);
    await page.locator("[data-example]").first().click();
    await scene(page, "heard");
    await wayOn(page).click();
    await scene(page, "about");
    for (const name of ["No, not at all", "Yes", "A woman"]) {
      const answer = page.locator("#about .ballot").getByRole("button", { name, exact: true });
      await answer.press("Enter");
      await answer.waitFor({ state: "hidden" });
    }
    await answered(page);
    const { visit, place } = await ownVisit(page),
      hers = kept();
    const essence = ({ words, joint, goals, taps, question }) => ({
      words,
      joint,
      goals: goals.map(({ quote, question, state }) => ({ quote, question, state })),
      taps,
      question,
    });
    assert.deepEqual(essence(visit), essence(hers.visit));
    assert.deepEqual((await ownVisit(page)).agents.offers.told, hers.agents.offers.told);
    assert.deepEqual(place, hers.place);
  });

  test("her visit and one's own never mix, whichever comes first", async (t) => {
    const own = visitWith([{ quote: "climb the stairs", question: "knee-stairs" }]);
    const page = await openPage(t, world.sites, { kept: own, place: { scene: "answer", question: "knee-stairs" } });
    await answered(page);
    const mine = (await ownVisit(page)).visit;
    await page.goto(`${world.sites.origins.main}/?example`);
    await ready(page);
    await seen(page);
    assert.ok((await titleOf(page)).startsWith(KNEELS));
    await page.locator("#answer .switch button").last().click();
    await page.reload();
    await ready(page);
    await seen(page);
    assert.match(await titleOf(page), /^\d+ of 100 people could kneel/, "a reload keeps what was chosen in it");
    assert.deepEqual((await ownVisit(page)).visit, mine);
    await page.getByRole("link", { name: "Begin with your own words" }).click();
    await page.waitForURL(`${world.sites.origins.main}/`);
    await scene(page, "arrive");
    assert.equal(await page.locator(".apart").count(), 0);
    await page.getByRole("button", { name: "Go on where you were" }).click();
    await scene(page, "heard");
    assert.match(await textOf(page, "#heard"), /climb the stairs/);
  });

  test("whoever has turned the AI off finds it off here, too", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"], { off: true }) });
    await page.goto(`${world.sites.origins.main}/?example`);
    await ready(page);
    await seen(page);
    assert.equal(await textOf(page, "#ai"), "Set up the AI guide");
  });

  test("the usual page loads nothing of it, and her picture is the one that our code draws", async (t) => {
    const went = [];
    await openPage(t, world.sites, {
      before: async (page) => page.on("request", (request) => went.push(new URL(request.url()).pathname)),
    });
    assert.ok(!went.includes("/js/example.js") && !went.includes("/js/apart.js"));
    assert.equal(await (await fetch(`${world.sites.origins.main}/her.svg`)).text(), drawHer());
  });
}
