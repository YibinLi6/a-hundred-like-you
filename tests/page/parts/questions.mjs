// All forty questions of the catalogue on the page, with the real tables behind them.

import assert from "node:assert/strict";
import test from "node:test";
import { inRoot, readJson } from "../../../tools/files.mjs";
import { openPage, textOf, titleOf } from "../helpers/window.mjs";
import { goTo } from "../helpers/looks.mjs";
import { catalogue, facts, questions, visitWith } from "../helpers/visits.mjs";
import { answered } from "./walk.mjs";

const evidence = await readJson(inRoot("sites", "evidence", "cards.json"));

const NO_RESEARCH = {
  worry: "We have not looked for research on this. You can ask about it at your appointment.",
  other: "The evidence desk has found no good research on this yet. That is worth asking about too.",
};
const kneeling = (taps, start = 0) => ({ kept: visitWith(["knee-kneel"], { start, taps }), place: { scene: "answer", question: "knee-kneel" } });

/** Waits until both partner desks have said what they have on the question on stage. */
const desksHaveSpoken = (page) => page.waitForFunction(() => ["help", "weeks"].every((id) => !document.getElementById(id).innerText.includes("One moment.")));

export function questionsOnPage(world) {
  for (const joint of ["knee", "hip"]) {
    const asked = catalogue.questions.filter((question) => question.joint === joint);

    test(`every question about a ${joint} shows the figure that was counted without this page, and what to keep in mind`, async (t) => {
      const ids = asked.map(({ id }) => id), kept = visitWith(ids.slice(0, 6));
      kept.visit.taps = visitWith(ids).visit.taps;
      const page = await openPage(t, world.sites, { kept, place: { scene: "sheet" } });
      for (const { id, kind, note } of asked) {
        await goTo(page, { scene: "answer", question: id });
        await answered(page);
        const everyone = facts[`${id}-everyone`].value;
        const close = await page.locator("#answer .close").textContent();
        if (await page.locator("#answer .switch").isVisible()) assert.match(await textOf(page, "#answer .switch"), new RegExp(`Everyone ${everyone}$`), id);
        else if (close) assert.equal(close, `Much the same as for everyone: ${everyone} of 100.`, id);
        else assert.match(await titleOf(page), new RegExp(`^${everyone} of 100 people`), id);

        const sure = await textOf(page, "#limits");
        assert.match(sure, /^How sure is this\? With many more people the figure would most likely land between \d+ and \d+\./, id);
        assert.match(sure, /It is what happened to other people, not a forecast for you\./, id);
        if (note) assert.ok((await textOf(page, "#answer .below")).includes(note), `${id}: ${note}`);

        await desksHaveSpoken(page);
        const help = await textOf(page, "#help"), cards = page.locator("#help .card");
        if (evidence.some(({ goals, joints }) => goals.includes(id) && joints.includes(joint))) assert.ok(await cards.count() >= 1, `${id}: ${help}`);
        if (await cards.count() === 0) assert.ok(help.endsWith(kind === "worry" ? NO_RESEARCH.worry : NO_RESEARCH.other), `${id}: ${help}`);
        for (const card of await cards.all()) {
          assert.match(await card.innerText(), /Tried on: [\s\S]+Keep in mind: /, id);
          assert.match(await card.getByRole("link").getAttribute("href"), /^https:\/\//, id);
        }
        await page.locator("#weeks .calls").evaluate((one) => { one.open = true; }); // they wait behind one line
        assert.match(await textOf(page, "#weeks .signs"), new RegExp(`^After a new ${joint}: signs that need a call at once Call 999 .+ Call 111 `), id);
      }
    });

    test(`somebody who can do it already hears what they could lose, for every question about a ${joint}`, async (t) => {
      const ids = asked.filter(({ traits }) => traits.includes("now")).map(({ id }) => id), kept = visitWith(ids.slice(0, 6));
      kept.visit.taps = visitWith(ids, { start: -1 }).visit.taps;
      const page = await openPage(t, world.sites, { kept, place: { scene: "sheet" } });
      for (const id of ids) {
        await goTo(page, { scene: "answer", question: id });
        await answered(page);
        const says = await textOf(page, "#answer .still");
        if (!says) {
          // Hardly anybody has an operation without any pain, so nobody can be compared with them.
          assert.match(await textOf(page, "#answer .info"), /Too few people said the same about today as you/, id);
          continue;
        }
        const [, lost] = /Afterwards, (\d+) of 100 people like you/.exec(says);
        assert.match(await titleOf(page), new RegExp(`^${100 - lost} of 100 `), id); // both together are all hundred
      }
    });
  }

  test("an answer that too few people gave is named, not dropped in silence", async (t) => {
    const page = await openPage(t, world.sites, kneeling({ "now:knee-kneel": questions.get("knee-kneel").levels.at(-2), sex: "woman", disability: "yes" }));
    await answered(page);
    assert.match(await textOf(page, "#answer .info"), /Too few women said the same as you, so this figure counts women and men together\./);
  });

  test("with more than one goal the page says that the figures don't multiply", async (t) => {
    const LINE = "People who could do one of these things could often do the others, too.";
    const alone = await openPage(t, world.sites, kneeling());
    await answered(alone);
    assert.ok(!(await alone.locator("#limits").textContent()).includes(LINE));
    const both = await openPage(t, world.sites, { kept: visitWith(["knee-kneel", "knee-night"]), place: { scene: "answer", question: "knee-night" } });
    await answered(both);
    assert.ok((await both.locator("#limits").textContent()).includes(LINE));
  });

  test("a hospital says its own figure, or that it has too few answers for one", async (t) => {
    const page = await openPage(t, world.sites, kneeling());
    await answered(page);
    await page.locator("#hospital input").fill("leeds general infirmary");
    await page.getByRole("group", { name: "Hospitals" }).getByRole("button").first().click();
    await page.getByText("The hospital does not run this desk").waitFor();
    assert.match(await textOf(page, "#hospital .own"), /^Leeds Teaching Hospitals NHS Trust About six months after a new knee, \d+ of 100 people operated on at Leeds Teaching Hospitals NHS Trust could kneel down and get up again with little or no difficulty\./);
    await page.getByRole("button", { name: "Choose another hospital" }).click();
    await page.locator("#hospital input").fill("zzzzzz");
    await page.getByText("No hospital here has that name. Try the town, or part of the name.").waitFor();
  });
}
