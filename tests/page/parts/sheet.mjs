// The sheet for the appointment, on the screen and on paper.

import assert from "node:assert/strict";
import test from "node:test";
import { openPage, ready, scene, textOf } from "../helpers/window.mjs";
import { facts, questions, visitWith } from "../helpers/visits.mjs";

const SHEET = { scene: "sheet" };
const KNEE = ["knee-kneel", "knee-night", "knee-walk", "knee-stairs", "knee-work", "knee-pain"];
const HIP = ["hip-socks", "hip-walk", "hip-shop", "hip-sudden", "hip-pain", "hip-wash"];
const DANCING = { quote: "dance at my granddaughter's wedding", closest: ["knee-walk"] };

/** Waits until every goal with a figure has it, and nothing comes from the desks any more. */
async function whole(page, figures) {
  await scene(page, "sheet");
  await page.waitForFunction((figures) => document.querySelectorAll("#sheet .table .paper img.deep").length === figures, figures);
  await page.evaluate(() => new Promise((resolve) => {
    const rest = () => setTimeout(resolve, 800);
    let timer = rest();
    new MutationObserver(() => { clearTimeout(timer); timer = rest(); }).observe(document.querySelector("#sheet .table"), { childList: true, subtree: true });
  }));
}

const pagesOf = (pdf) => (pdf.toString("latin1").match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length;
const idsOn = (page) => page.locator("#sheet .table .goals > section > div > ul > li").evaluateAll((all) => all.map((one) => one.dataset.id));

export function sheet(world) {
  for (const [name, all] of Object.entries({ knee: KNEE, hip: HIP })) {
    test(`one to six goals about a ${name} fit on one page of either size, in letters that can be read`, async (t) => {
      for (let n = 1; n <= 6; n++) {
        // The first is something they can do already, and from the third on one is something nobody was asked about.
        const goals = n < 3 ? all.slice(0, n) : [...all.slice(0, n - 1), { ...DANCING, closest: [`${name}-walk`] }];
        const page = await openPage(t, world.sites, { kept: visitWith(goals, { taps: { [`now:${all[0]}`]: questions.get(all[0]).levels.at(-1) } }), place: SHEET });
        await whole(page, goals.length - (n < 3 ? 0 : 1));
        for (const format of ["A4", "Letter"]) assert.equal(pagesOf(await page.pdf({ format })), 1, `${n} goals on ${format}`);
        await page.emulateMedia({ media: "print" });
        const points = await page.locator("#sheet .table .paper").evaluate((paper) => ["p:has(b)", "li > p", ".fine"].map((part) => parseFloat(getComputedStyle(paper.querySelector(part)).fontSize) * .75));
        const [sentence, question, small] = points, least = n < 4 ? 11.5 : 10.4;
        assert.ok(sentence >= least && question >= least && small >= 8.9, `${n} goals are printed at ${points.map((size) => size.toFixed(1)).join(", ")} points`);
      }
    });
  }

  test("the longest sheet fits on one page, and one that needs a second says so before it is printed", async (t) => {
    // Six things somebody can do already: every one of them has more to say about it.
    const page = await openPage(t, world.sites, { kept: visitWith(KNEE, { start: -1, taps: { sex: "woman", disability: "yes" } }), place: SHEET });
    await whole(page, 6);
    const warning = page.getByText("This will print on more than one page. Take something off to get it back on one.");
    for (const format of ["A4", "Letter"]) assert.equal(pagesOf(await page.pdf({ format })), 1, format);
    assert.equal(await warning.count(), 0);

    // What the visitor puts on the page stays there, also when it gets too long.
    const put = [];
    while (!await warning.count()) {
      const waiting = page.locator("#sheet .table details").first();
      if (await waiting.getAttribute("open") === null) await waiting.locator("summary").click();
      put.push(await waiting.locator("li").first().getAttribute("data-id"));
      await waiting.locator("li button").first().click();
    }
    assert.ok(put.every((id) => id), "nothing was left to put on");
    const on = await idsOn(page);
    assert.ok(put.every((id) => on.includes(id)));
    assert.equal(pagesOf(await page.pdf({ format: "Letter" })), 2);
    await page.locator(`#sheet .table [data-id="${put.at(-1)}"]`).getByRole("button", { name: /^Take it off: / }).click();
    await warning.waitFor({ state: "detached" });
    assert.equal(pagesOf(await page.pdf({ format: "Letter" })), 1);
  });

  test("the sheet carries the visitor's own figure first, and what belongs to it", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel", "knee-walk", DANCING], { taps: { sex: "woman", disability: "yes" } }), place: SHEET });
    await whole(page, 2);
    const paper = await textOf(page, "#sheet .table .paper");
    assert.match(paper, /^For my appointment About a new knee/);
    assert.match(paper, new RegExp(`${facts.example.value} of 100 people like me could kneel down and get up again with little or no difficulty, about six months after a new knee\\. Of everyone, it was ${facts["knee-kneel-everyone"].value}\\. Counted from ${facts["example-people"].text} women with a disability`));
    assert.ok(paper.includes(questions.get("knee-walk").note), "what goes with a figure on the page is missing on paper");
    assert.match(paper, /dance at my granddaughter['’]s wedding Nobody has counted this, so I am asking you\./);
    assert.match(paper, /These are other people's results, not a forecast for me\. People who can do one of these can often do the other, too\./);
    assert.doesNotMatch(paper, /\bfor you\b/);
  });

  test("a question comes off the sheet and goes back on, and a reload remembers it", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel", "knee-night"]), place: SHEET });
    await whole(page, 2);
    const before = await idsOn(page), [first] = before;
    const its = page.locator(`#sheet .table [data-id="${first}"]`), words = await its.locator("p").first().innerText();
    await its.getByRole("button", { name: `Take it off: ${words}` }).click();
    assert.deepEqual(await idsOn(page), before.filter((id) => id !== first));
    // The button moved with its question, and so did the keyboard.
    assert.match(await page.evaluate(() => document.activeElement.textContent), /more you could ask$/);
    await page.reload();
    await ready(page);
    await whole(page, 2);
    assert.deepEqual(await idsOn(page), before.filter((id) => id !== first));
    await page.locator(`#sheet .table details:has([data-id="${first}"]) summary`).click();
    await its.getByRole("button", { name: `Put it on: ${words}` }).click();
    assert.deepEqual([...await idsOn(page)].sort(), [...before].sort());
    assert.equal(pagesOf(await page.pdf({ format: "A4" })), 1);
  });
}
