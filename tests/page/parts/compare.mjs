// "Why 12 and not 30?", right below the hundred: the figure on the stage, counted again for other people.

import assert from "node:assert/strict";
import test from "node:test";
import { inRoot, readJson } from "../../../tools/files.mjs";
import { atFocus, faultsByEar, tabTo } from "../helpers/ears.mjs";
import { liar } from "../helpers/liar.mjs";
import { goTo } from "../helpers/looks.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { caption, openPage, scene, textOf, titleOf, withoutAi, write } from "../helpers/window.mjs";
import { remember } from "./languages.mjs";
import { LARGE, lookAround, WINDOWS } from "./looks.mjs";
import { print } from "./paper.mjs";
import { answered } from "./walk.mjs";

const at = (kept, question = "knee-kneel") => ({ kept, place: { scene: "answer", question } });
const HERS = { taps: { sex: "woman", disability: "yes" } };
const EXAMPLE = at(visitWith(["knee-kneel"], HERS));
/** Somebody who has told us nothing about themselves. */
const NOTHING = { taps: { "now:knee-kneel": null, disability: null, sex: null } };

/** What the page should say of each group, from the count that shares no code with ours. */
const recount = (name) => readJson(inRoot("research", "recount", "results", name));
const groups = await recount("groups.json"), { "every group at each age": ages } = await recount("age.json");
const share = ([people, could]) => ({ people: people.toLocaleString("en-GB"), of100: Math.round((100 * could) / people) });
const kneeling = (group) => share(groups["knee-kneel"][group]);
const [EVERYONE, AS_BEFORE, WITH_DISABILITY, WOMEN, LIKE_HER] = ["any any any", "0 any any", "any yes any", "any any woman", "0 yes woman"].map(kneeling);

/** The rows that stand there: [[name, number]], and the names of those that are pressed. */
const rows = (page) => page.locator("#compare .set").evaluateAll((all) => all.map((one) => [one.querySelector(".name").firstChild.textContent.trim(), Number(one.querySelector("b")?.textContent.match(/\d+/)[0] ?? NaN)]));
const pressed = (page) => page.locator('#compare .set[aria-pressed="true"] .name').allInnerTexts();
/** Waits until the rows are there, and counted for what is chosen now. */
const counted = (page) => page.locator("#compare:has(.set) .compared:not([aria-busy])").waitFor();
const countBy = async (page, words) => {
  await page.locator("#compare .by").getByRole("button", { name: words, exact: true }).click();
  await counted(page);
};
/** Asks the guide, and waits for its answer. */
async function ask(page, words) {
  await write(page, words);
  await page.keyboard.press("Enter");
  await page.locator("#guide .caption .doing, #guide .caption").first().waitFor();
  return caption(page);
}

export function comparePart(world) {
  test("the rows lead from everyone to the people like the visitor, one thing in common after the other", async (t) => {
    const asked = [];
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"], HERS), before: (page) => page.on("request", (request) => asked.push(new URL(request.url()).pathname)) });
    const ofOurs = () => asked.filter((path) => /\/js\/compare\/|\/compared\.js$|\/compare\.css$/.test(path));
    assert.deepEqual(ofOurs(), [], "nobody has an answer yet, so nothing of it is loaded");
    await goTo(page, { scene: "answer", question: "knee-kneel" });
    await answered(page);
    await page.getByRole("button", { name: `Why ${LIKE_HER.of100} and not ${EVERYONE.of100}?` }).click();
    assert.equal(await page.evaluate(() => document.activeElement.textContent), `Why ${LIKE_HER.of100} and not ${EVERYONE.of100}?`);
    await counted(page);
    assert.deepEqual((await rows(page)).map(([, number]) => number), [EVERYONE, AS_BEFORE, WITH_DISABILITY, WOMEN, LIKE_HER].map(({ of100 }) => of100));
    assert.deepEqual(await pressed(page), ["People like you"]);
    const said = await textOf(page, "#compare");
    assert.ok(said.includes("Nobody can say what caused it. These people only had this in common with you."), said);
    assert.ok(ofOurs().length > 2, "it comes with the answer");
  });

  test("a tap puts the people of a row on the stage, and one tap brings the visitor's own back", async (t) => {
    const page = await openPage(t, world.sites, EXAMPLE);
    await answered(page);
    await counted(page);
    const own = await titleOf(page), kept = () => page.evaluate(() => JSON.parse(sessionStorage.getItem("hundred-visit")).visit.taps), before = await kept();
    await page.locator("#compare .set", { hasText: "Women" }).dblclick({ delay: 60 }); // an unsure hand
    assert.match(await titleOf(page), new RegExp(`^${WOMEN.of100} of 100 women could `));
    assert.equal(await page.evaluate(() => document.activeElement.id), "answer-title");
    assert.match(await textOf(page, "#answer .info"), new RegExp(`Counted from ${WOMEN.people} women\\.`));
    assert.equal(await page.locator('#answer .switch [aria-pressed="true"]').count(), 0, "neither like the visitor nor everyone");
    assert.deepEqual(await pressed(page), ["Women"]);
    await page.getByRole("button", { name: "Back to people like you" }).click();
    assert.equal(await titleOf(page), own);
    assert.deepEqual(await pressed(page), ["People like you"]);
    assert.deepEqual(await kept(), before, "what the visitor said about themselves is theirs");

    await page.locator("#compare .set", { hasText: "Everyone" }).click();
    assert.match(await titleOf(page), new RegExp(`^${EVERYONE.of100} of 100 people could `));
    assert.deepEqual(await pressed(page), ["Everyone"]);
  });

  test("a few words count it again: by women and men, by how it was before, by age", async (t) => {
    const page = await openPage(t, world.sites, EXAMPLE);
    await answered(page);
    await counted(page);
    await countBy(page, "women and men");
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "Women and men");
    assert.deepEqual(await rows(page), [["Women", LIKE_HER.of100], ["Men", kneeling("0 yes man").of100]]);
    assert.match(await textOf(page, "#compare .compared"), /^People like you otherwise .+ Nobody can say what caused the difference\./);

    await countBy(page, "how it was before");
    const before = [0, 1, 2, 3, 4].map((now) => groups["knee-kneel"][`${now} yes woman`]);
    assert.deepEqual((await rows(page)).map(([, number]) => number), before.map((one) => (one[0] < 100 ? NaN : share(one).of100)));

    await countBy(page, "age");
    assert.deepEqual(await rows(page), ["Under 60", "60 to 69", "70 to 79", "80 or over"].map((name, i) => [name, share(ages["knee-kneel"]["0 yes woman"][i]).of100]));
    const said = await textOf(page, "#compare .compared");
    assert.ok(said.includes("The fewer people there are, the more chance moves a figure. These four are counted from NHS England's files, not by the desks. For 12 of 100 people with a new knee, the files don't tell the age."), said);

    await page.locator("#answer .switch").getByRole("button", { name: /^Everyone/ }).click();
    await page.waitForFunction((first) => document.querySelector("#compare .set b").textContent.includes(first), String(share(ages["knee-kneel"]["any any any"][0]).of100));
    assert.deepEqual((await rows(page)).map(([, number]) => number), ages["knee-kneel"]["any any any"].map((one) => share(one).of100));
    assert.doesNotMatch(await textOf(page, "#compare .compared"), /like you/);
  });

  test("whoever has told nothing about themselves, and a question without such facts, get the four ages", async (t) => {
    for (const { group, question, kept } of [{ question: "knee-kneel", group: "any any any", kept: visitWith(["knee-kneel"], NOTHING) }, { question: "knee-again", group: "any", kept: visitWith(["knee-again"]) }]) {
      const page = await openPage(t, world.sites, at(kept, question));
      await answered(page);
      await page.locator("#answer .info").getByRole("button", { name: "What was it at my age?" }).click();
      await counted(page);
      const all = ages[question][group] ?? Object.values(ages[question])[0];
      assert.deepEqual((await rows(page)).map(([, number]) => number), all.map((one) => share(one).of100), question);
      assert.equal(await page.locator("#compare .set[aria-pressed]").count(), 0, "the stage has no ages");
    }
  });

  test("an age with fewer than 100 people says so, and gives no figure", async (t) => {
    const page = await openPage(t, world.sites, at(visitWith(["knee-kneel"], { start: 3, taps: { sex: "woman", disability: "no" } })));
    await answered(page);
    await counted(page);
    await countBy(page, "age");
    assert.deepEqual((await rows(page)).map(([, number]) => number), ages["knee-kneel"]["3 no woman"].map((one) => (one ? share(one).of100 : NaN)));
    assert.match(await textOf(page, "#compare .few"), /^\S.* Fewer than 100 people$/);
  });

  // The guide goes there by itself, and its words stand over the foot of the window.
  const WORDS = { en: ["Why is my number lower than everyone's?", "And for men?"], es: ["¿Por qué mi número es más bajo que el de todos?", "¿Y los hombres?"], zh: ["为什么我的数字比所有人的低？", "男的呢？"] };
  for (const [code, [why, men]] of Object.entries(WORDS)) {
    test(`${code}: the guide counts again by itself, with an AI and without one, and shows the rows`, async (t) => {
      const { model } = world.sites, before = async (page) => remember(page, code);
      for (const hasAi of [true, false]) {
        const page = await openPage(t, world.sites, { ...EXAMPLE, before: async (page) => { await before(page); if (!hasAi) await withoutAi(page); } });
        await answered(page);
        await counted(page);
        const asked = model.askedAbout(why).length + model.askedAbout(men).length, title = await titleOf(page);
        const said = await ask(page, why);
        for (const { of100 } of [EVERYONE, LIKE_HER]) assert.match(said, new RegExp(`(?<!\\d)${of100}(?!\\d)`), said);
        assert.equal(await page.evaluate(() => document.activeElement.id), "guide-box");
        const forMen = await ask(page, men), { of100 } = kneeling("0 yes man");
        assert.match(forMen, new RegExp(`(?<!\\d)${of100}(?!\\d)`), forMen);
        assert.deepEqual((await rows(page)).map(([, number]) => number), [LIKE_HER.of100, of100]);
        assert.equal(await titleOf(page), title, "the stage stays with the visitor");
        assert.equal(model.askedAbout(why).length + model.askedAbout(men).length, asked, "the page can do that without an AI");
      }
    });
  }

  for (const [width, height, hasTitle] of [[1280, 600], [1280, 688], [1366, 650], [360, 740], [390, 664], [390, 844], [1536, 730], [768, 1024], [1440, 900, true], [1920, 1080, true]]) {
    test(`${width} by ${height}: the guide's words don't cover the row of the people like the visitor`, async (t) => {
      const page = await openPage(t, world.sites, { ...EXAMPLE, width, height });
      await answered(page);
      await ask(page, WORDS.en[0]);
      const own = page.locator('#compare .set[aria-pressed="true"]');
      const isWhole = () => page.waitForFunction((hasTitle) => {
        const { top, bottom } = document.querySelector('#compare .set[aria-pressed="true"]').getBoundingClientRect();
        return top >= 0 && bottom <= document.getElementById("guide").getBoundingClientRect().top && (!hasTitle || document.querySelector("#compare h2").getBoundingClientRect().top >= 0);
      }, hasTitle);
      await isWhole();
      assert.match(await own.innerText(), /People like you/);
      // Its words grow, and the page goes on with them, until the visitor looks at something by themselves.
      const grow = (rem) => page.addStyleTag({ content: `#guide .caption { min-height: ${rem}rem; }` });
      await grow(8);
      await isWhole();
      await page.mouse.move(width / 2, height / 4);
      await page.mouse.wheel(0, -150);
      await page.waitForTimeout(200);
      const theirs = await page.evaluate(() => scrollY);
      await grow(11);
      await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => scrollY), theirs);
    });
  }

  // Somebody at one of the controls below would find it under the guide's bar.
  for (const [code, width] of [["en", 390], ["en", 1440], ["es", 390], ["es", 1440], ["zh", 390], ["zh", 1440]]) {
    test(`${code}, ${width} pixels wide: when the rows come late, whoever is further below keeps their place`, async (t) => {
      let letCome;
      const late = new Promise((resolve) => { letCome = resolve; });
      const page = await openPage(t, world.sites, { ...EXAMPLE, width, height: 844, before: async (page) => {
        await remember(page, code);
        await page.context().route("**/js/page/compared.js", async (route) => { await late; await route.continue(); });
      } });
      await answered(page);
      const below = await page.locator("#compare ~ .part :is(button, a[href], summary)").evaluateAll((all) => all.find((one) => one.checkVisibility() && one.closest(".part").previousElementSibling.id !== "compare").computedName);
      await tabTo(page, below);
      const top = () => page.evaluate(() => Math.round(document.activeElement.getBoundingClientRect().top)), tall = () => page.locator("#compare").evaluate((part) => part.getBoundingClientRect().height);
      const before = await top(), kept = await tall();
      letCome();
      await counted(page);
      await page.waitForTimeout(100);
      assert.ok(Math.abs(await top() - before) <= 1, `${below} stood at ${before} and stands at ${await top()} now`);
      assert.deepEqual((await atFocus(page)).faults, []);
      const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
      assert.ok(Math.abs(await tall() - kept) < 6 * rem, `the room that was kept is ${Math.round((await tall() - kept) / rem)} rem too small`);
    });
  }

  for (const slower of [6, 12]) {
    test(`on a computer ${slower} times as slow, nothing slips under the guide's bar for whoever goes by keys`, async (t) => {
      const page = await openPage(t, world.sites, { ...EXAMPLE, width: 390, height: 844 });
      const devtools = await page.context().newCDPSession(page);
      await devtools.send("Emulation.setCPUThrottlingRate", { rate: slower });
      page.setDefaultTimeout(60_000);
      await page.reload({ waitUntil: "commit" });
      await answered(page);
      for (let i = 0; i < 60; i += 1) {
        await page.keyboard.press("Tab");
        const now = await atFocus(page);
        if (!now && i > 1) break;
        assert.deepEqual(now?.faults ?? [], [], now?.name);
      }
    });
  }

  test("when the figures can't be loaded, the part says so, and one tap asks again", async (t) => {
    let isDown = true;
    const page = await openPage(t, world.sites, { ...EXAMPLE, expected: /Failed to (?:load|fetch)/, before: (page) => page.context().route("**/ages.json", (route) => (isDown ? route.abort() : route.continue())) });
    await answered(page);
    await counted(page);
    await page.locator("#compare .by").getByRole("button", { name: "age", exact: true }).click();
    await page.getByText("These figures can't be loaded right now. Check your connection.").waitFor();
    isDown = false;
    await page.locator("#compare").getByRole("button", { name: "Try again" }).click();
    await counted(page);
    assert.deepEqual((await rows(page)).map(([name]) => name), ["Under 60", "60 to 69", "70 to 79", "80 or over"]);
  });

  test("a region that is left out of the answer is left out of every row, and there are no ages then", async (t) => {
    const page = await openPage(t, world.sites, { ...EXAMPLE, before: await liar(world.sites) });
    await answered(page);
    await counted(page);
    const all = await rows(page);
    assert.equal(all.length, 5);
    assert.match(await titleOf(page), new RegExp(`^${all.at(-1)[1]} of 100 people like you`));
    assert.match(await textOf(page, "#answer .switch"), new RegExp(`Everyone ${all[0][1]}$`));
    assert.deepEqual(await page.locator("#compare .by button").allInnerTexts(), ["how it was before", "disability", "women and men"]);
  });

  test("on paper there are the rows and their sentence, and nothing to press", async (t) => {
    for (const width of [390, 1440]) {
      const page = await openPage(t, world.sites, { ...EXAMPLE, width, height: 844 });
      await answered(page);
      await counted(page);
      await print(page);
      const said = await textOf(page, "#compare");
      assert.ok(said.startsWith(`Why ${LIKE_HER.of100} and not ${EVERYONE.of100}? `) && said.endsWith("These people only had this in common with you."), `${width}: ${said}`);
      assert.equal(await page.locator("#compare .by").isVisible(), false);
    }
  });

  for (const code of ["en", "es", "zh"]) {
    test(`${code}: in every window the rows are whole and clear, and a screen reader gets them as they are`, async (t) => {
      const page = await openPage(t, world.sites, { ...EXAMPLE, before: (page) => remember(page, code) });
      await answered(page);
      await counted(page);
      assert.deepEqual(await faultsByEar(page, ".stand, .foot, .info"), []);
      await lookAround(page, [LARGE, ...WINDOWS], "why");
      for (const index of [2, 3]) { // women and men, age
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.locator("#compare .by button").nth(index).click();
        await counted(page);
        await lookAround(page, [LARGE, [360, 640], [768, 1024], [1280, 720]], `count ${index}`);
      }
      await scene(page, "answer");
    });
  }

  test("for somebody's mother the rows are about her", async (t) => {
    const page = await openPage(t, world.sites, at(visitWith([{ quote: "My mum wants to kneel in her garden", question: "knee-kneel" }], HERS)));
    await answered(page);
    await counted(page);
    assert.deepEqual(await pressed(page), ["Like your mum"]);
    assert.doesNotMatch(await textOf(page, "#compare .compared"), /\byou\b(?!r)/);
  });
}
