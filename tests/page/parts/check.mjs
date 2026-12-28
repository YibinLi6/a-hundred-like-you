// From the answer to "Check our work" by the link beside the number: the figure on stage is counted again there,
// from NHS England's files alone. Nothing but this tab's memory takes it along.

import assert from "node:assert/strict";
import test from "node:test";
import { caption, openPage, ready, textOf, titleOf, write } from "../helpers/window.mjs";
import { facts, questions, visitWith } from "../helpers/visits.mjs";
import { answered } from "./walk.mjs";

const EXAMPLE = {
  kept: visitWith(["knee-kneel", "knee-night"], { taps: { sex: "woman", disability: "yes" } }),
  place: { scene: "answer", question: "knee-kneel" },
};
const NAME = questions.get("knee-kneel").name;
const said = (page) => textOf(page, "#count [data-status]");

/** Goes on to the check page by the link beside the number, and returns what it says before anything is counted. */
async function goOn(page) {
  await page.locator("#answer").getByRole("link", { name: "Check it yourself" }).click();
  return arrived(page);
}
/** The same for somebody who has no number before them. */
async function goThere(page) {
  await page.goto(new URL("/check/#count", page.url()).href);
  return arrived(page);
}
async function arrived(page) {
  await page.waitForSelector("#count [data-choose]:not(.soon)");
  return said(page);
}
async function count(page) {
  await page.click("#count [data-choose]");
  await page.waitForFunction(() => document.querySelector("#count [data-aloud]").textContent, null, {
    timeout: 60_000,
  });
  return said(page);
}
/** Where something that the two visitors below chose can leave the main page, and the check page's words for it. */
const LEAVES = [
  [/\/chat\/completions /, "what you type to the guide and the goals on your list"],
  [/\/bundles\/[\w-]+\.bin /, "Which goals you look at"],
  [/\/(?:region|desk|own|usual)\.json /, "which hospital you choose"],
  [/\/(?:(?:es|zh)(?:-\w+)?|traditional|line-ends)\.js |\/signs\.(?:es|zh)\.json /, "which language you read"],
];

/** "12 of 100", the figure on stage. */
const onStage = async (page) => /^\d+ of 100/.exec(await titleOf(page))[0];

export function checkPart(world) {
  test("the figure on stage, like the visitor or for everyone, comes out of the files again", async (t) => {
    const page = await openPage(t, world.sites, EXAMPLE);
    await answered(page);
    const [hers, everyones] = [facts.example.text, facts["knee-kneel-everyone"].text];
    assert.equal(await onStage(page), hers);
    assert.ok((await goOn(page)).startsWith(`You saw ${hers} for "${NAME}". Is that right?`));
    assert.doesNotMatch(page.url(), /kneel|woman|yes/, "the address says nothing about her");
    const words = await count(page);
    assert.ok(
      words.startsWith(
        `${hers}, the same again. That is ${facts["example-can"].text} of ${facts["example-people"].text} women with a disability who could not kneel`,
      ),
      words,
    );

    await page.goBack();
    await ready(page);
    await answered(page);
    await page
      .locator("#answer .switch")
      .getByRole("button", { name: /^Everyone/ })
      .click();
    assert.equal(await onStage(page), everyones);
    assert.ok((await goOn(page)).startsWith(`You saw ${everyones} for "${NAME}".`));
    assert.ok(
      (await count(page)).startsWith(
        `${everyones}, the same again. That is ${facts["knee-kneel-can"].text} of ${facts["knee-kneel-people"].text} people who had a new knee`,
      ),
    );
  });

  test("a figure without a region is counted again without it, and no figure is none there either", async (t) => {
    const { desks } = world.sites.origins;
    const page = await openPage(t, world.sites, {
      ...EXAMPLE,
      expected: /ERR_FAILED/,
      before: (page) => page.route(`${desks.london}/bundles/knee-kneel.bin`, (route) => route.abort()),
    });
    await answered(page);
    const figure = await onStage(page);
    await goOn(page);
    const words = await count(page);
    assert.ok(words.startsWith(`${figure}, the same again.`), words);
    assert.match(words, /The figure you saw was counted without London, and so is this one\./);

    await page.route("**/bundles/knee-kneel.bin", (route) => route.abort());
    await page.goBack();
    await page.getByRole("button", { name: "Ask them again" }).waitFor();
    assert.match(await goThere(page), /^One press counts NHS England's files for /);
  });

  test("whoever starts again leaves nothing of their visit on the check page", async (t) => {
    const page = await openPage(t, world.sites, EXAMPLE);
    await answered(page);
    assert.match(await goOn(page), /^You saw /);
    await page.goto(`${world.sites.origins.main}/`);
    await ready(page);
    await page.getByRole("button", { name: "Start again" }).click();
    await Promise.all([page.waitForEvent("load"), page.getByRole("button", { name: "Clear it" }).press("Enter")]);
    await ready(page);
    assert.match(await goThere(page), /^One press counts NHS England's files for /);
    assert.ok(await page.locator("#count [data-known]").isHidden());
  });

  test("the link opened in another tab leads to a page that knows nothing of the visit", async (t) => {
    const page = await openPage(t, world.sites, EXAMPLE);
    await answered(page);
    for (const how of [{ modifiers: ["ControlOrMeta"] }, { modifiers: ["Shift"] }, { button: "middle" }]) {
      const [other] = await Promise.all([
        page.context().waitForEvent("page"),
        page.locator("#answer").getByRole("link", { name: "Check it yourself" }).click(how),
      ]);
      assert.match(await arrived(other), /^One press counts NHS England's files for /, JSON.stringify(how));
      assert.ok(await other.locator("#count [data-known]").isHidden());
      await other.close();
    }
  });

  test("what differs between the requests of two visits is what they give away, and the check page names all of it", async (t) => {
    const visit = async ({ goal, hospital, language, taps, words }) => {
      const requests = new Set();
      world.sites.model.when(words, () => ({ text: "Most people ask how it feels." })); // the same for both, so that no file differs by what an AI has said
      const page = await openPage(t, world.sites, {
        kept: visitWith([goal], { hospital, taps }),
        place: { scene: "answer", question: goal },
        before: async (page) => {
          await page.addInitScript((code) => {
            if (top === window && location.host) sessionStorage.setItem("hundred-language", code);
          }, language);
          page.context().on("request", (request) => requests.add(`${request.url()} ${request.postData() ?? ""}`));
        },
      });
      await answered(page);
      await page.locator("#hospital").scrollIntoViewIfNeeded();
      await page.locator("#hospital .own > div:not([aria-busy]):not(:empty)").waitFor({ timeout: 40_000 });
      await page.locator("#ai[data-on]").waitFor(); // after six seconds without an AI the page answers by itself
      await write(page, words);
      await Promise.all([page.waitForRequest(/\/chat\/completions$/), page.keyboard.press("Enter")]);
      await caption(page);
      return { page, requests };
    };
    const [one, other] = await Promise.all([
      visit({
        goal: "knee-kneel",
        hospital: "RGT",
        language: "es",
        taps: { sex: "woman", disability: "yes" },
        words: "¿Hay algo más que debería preguntar sobre arrodillarme?",
      }),
      visit({
        goal: "knee-night",
        hospital: "RRJ",
        language: "zh",
        taps: { disability: "no" },
        words: "关于晚上的疼痛，我还应该问些什么？",
      }),
    ]);
    const differ = [...one.requests.symmetricDifference(other.requests)];
    await one.page.goto(`${world.sites.origins.main}/check/#tap-check`); // it is folded, and this address opens it
    const said = await textOf(one.page, "#tap-check .what > div:last-child dd");
    assert.deepEqual(
      differ.filter((request) => !LEAVES.some(([address]) => address.test(request))),
      [],
      "nobody knows of these",
    );
    for (const [address, words] of LEAVES) {
      assert.ok(
        differ.some((request) => address.test(request)),
        `"${words}" was not tried`,
      );
      assert.ok(said.includes(words), `"${words}" is not in: ${said}`);
    }
    assert.match(said, /What you tap about yourself is in none of these\.$/);
  });
}
