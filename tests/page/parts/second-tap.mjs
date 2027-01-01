// What one yes to the guide's offer brings: both desks, and then CiteGuard, another team's website, by itself. And that one
// sees at a glance who has answered and what each was sent.

import assert from "node:assert/strict";
import test from "node:test";
import { CITEGUARD, citeGuard, NOT_THERE } from "../../agents/helpers/citeguard.mjs";
import { openIn } from "../../agents/helpers/neighbour.mjs";
import { listen } from "../helpers/ears.mjs";
import { lettersOf } from "../helpers/looks.mjs";
import { gate } from "../helpers/model.mjs";
import { checkStudies, answerRequest, openSlips, sayYes } from "../helpers/offers.mjs";
import { numbersOf } from "../helpers/studies.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { boxes, openPage, scene, textOf, titleOf, write } from "../helpers/window.mjs";
import { logOf } from "./studies.mjs";

const PHONE = { width: 390, height: 844 },
  KNEELING = { scene: "answer", question: "knee-kneel" },
  { origin } = new URL(CITEGUARD.url);
const ALONE = "What should somebody who lives alone get ready before a new knee?",
  KNEEL = "What helps people kneel after a new knee?";

export const BAND = "#found .answered",
  column = (page, kind) => textOf(page, `${BAND} [data-kind="${kind}"]`);
/** The references of the cards on the papers of a desk. */
export const refsOn = (page, kind) =>
  page.evaluate(
    (first) => history.state.place.refs.filter((ref) => ref.startsWith(first)),
    kind === "evidence" ? "E" : "H",
  );
/** Until CiteGuard has answered, or it is known that it won't. */
export const checked = (page) =>
  page.waitForFunction(
    (band) =>
      /withdrawn|reached|retirado|撤回/.test(document.querySelector(`${band} [data-kind="partner"] b`)?.textContent),
    BAND,
  );
const inWindow = async (page, selector, room = 0) => {
  const [[one], [bar]] = [await boxes(page, selector), await boxes(page, "#guide")];
  assert.ok(one.top >= 0 && one.top <= bar.top - room, `${selector} begins at ${one.top}, and the bar at ${bar.top}`);
};

/** Goes to another place of the visit without a load, as with the buttons of the browser. */
export const goTo = (page, place) =>
  page.evaluate((place) => {
    history.pushState({ place }, "");
    dispatchEvent(new PopStateEvent("popstate", { state: { place } }));
  }, place);

/** The page comes in this language. */
export const speaks = (page, code) =>
  page.addInitScript((code) => {
    if (top === window && location.host && code !== "en") sessionStorage.setItem("hundred-language", code);
  }, code);

/** { open, asked }: how a test gets to the offer, and to what comes after a yes. */
export function afterYes(world) {
  /** Somebody has an answer and an offer. `went` fills with what goes to CiteGuard, and `site` is what its stand-in does. */
  async function open(
    t,
    {
      told = [["alone", "I live alone"]],
      goals = ["knee-kneel"],
      site = {},
      isSilent = false,
      before,
      ...options
    } = {},
  ) {
    const went = [];
    const page = await openPage(t, world.sites, {
      kept: visitWith(goals, { told, off: true }),
      place: { ...KNEELING, question: goals[0] },
      ...options,
      before: async (page) => {
        page.context().on("request", (request) => {
          if (request.url().startsWith(origin)) went.push(request.url());
        });
        await openIn(page.context(), citeGuard(site), { isSilent }); // it goes before the one of openPage()
        await before?.(page);
      },
    });
    return { page, went };
  }
  /**
   * Says yes, and then taps the link below the evidence desk's cards, unless `isChecked` is false. Where the window is
   * low, "Read on" stands in the place of the yes until all the words have been in sight.
   */
  async function asked(t, { isChecked = true, ...options } = {}) {
    const { page, went } = await open(t, options);
    await openSlips(page);
    assert.deepEqual(went, [], "before the yes nothing goes to another team");
    await sayYes(page);
    await scene(page, "found");
    if (isChecked) await checkStudies(page);
    return { page, went };
  }
  return { open, asked };
}

export function secondTap(world) {
  const { open, asked } = afterYes(world);

  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [1280, 720],
    [1024, 768],
  ])
    test(`three names stand side by side with what each was sent, and the first paper begins below, at ${width}x${height}`, async (t) => {
      const { page } = await asked(t, { width, height, site: { wait: 150 } });
      await checked(page);
      assert.equal(await titleOf(page), "Three other websites have answered.");
      assert.equal(await textOf(page, "#asked"), "259 websites");
      const [advice, research] = [await refsOn(page, "recovery"), await refsOn(page, "evidence")],
        numbers = numbersOf(...research);
      // The papers of the second desk begin below the window. Where there is room, its first one is named above.
      const first = await textOf(page, '#found [data-kind="evidence"] .leaf h3'),
        named = width >= 1200 && height >= 752 ? `The first: ${first} ` : "";
      assert.deepEqual(await Promise.all(["recovery", "evidence", "partner"].map((kind) => column(page, kind))), [
        `The recovery desk It sent ${advice.length} cards. We sent only this: ${ALONE}`,
        `The evidence desk It sent ${research.length} cards. ${named}We sent only this: ${KNEEL}`,
        `CiteGuard, another team's website None of the ${numbers.length} studies has been withdrawn. We sent only their numbers.`,
      ]);
      const all = await boxes(page, `${BAND} li`),
        [bar] = await boxes(page, "#guide");
      assert.ok(
        all.every(({ top, bottom }) => top === all[0].top && bottom < bar.top),
        JSON.stringify(all),
      );
      await inWindow(page, "#found .leaf", height > 720 ? 60 : 20);
      if (width >= 1366) {
        const ends = await page.evaluate(() => {
          const all = document.createRange();
          all.selectNodeContents(document.querySelector("#found .leaf > p"));
          return all.getBoundingClientRect().bottom;
        });
        assert.ok(ends <= bar.top, `the advice on it ends at ${ends}, and the bar begins at ${bar.top}`);
      }
      assert.deepEqual(
        (await logOf(page)).map(([what]) => what),
        [numbers.join(", ")],
        "the numbers of the studies, and no other word",
      );
    });

  for (const [width, height] of [
    [390, 844],
    [360, 640],
  ])
    test(`a phone has the three names, and the first paper begins in the window, at ${width}x${height}`, async (t) => {
      const { page } = await asked(t, { width, height });
      await page.locator("#found h1", { hasText: "Three" }).waitFor();
      assert.deepEqual(await page.locator(`${BAND} button`).allInnerTexts(), [
        "The recovery desk",
        "The evidence desk",
        "CiteGuard, another team's website",
      ]);
      await checked(page);
      assert.deepEqual(
        await page
          .locator(`${BAND} p`)
          .evaluateAll((all) => all.filter((one) => one.offsetHeight).map((one) => one.innerText.trim())),
        height > 800 ? ["None of the 6 studies has been withdrawn."] : [],
        "what CiteGuard has found, where there is room",
      );
      await inWindow(page, "#found :is(.leaf, .bubble)", 55);
      if (height > 800) await inWindow(page, "#found .bubble .btn", 60);
    });

  test("each name leads to its part, for whoever goes by keys, too", async (t) => {
    const { page } = await asked(t, { width: 1366, height: 768 });
    await checked(page);
    const go = async (name) => {
      await page.locator(BAND).getByRole("button", { name }).press("Enter");
      await page.waitForTimeout(100);
      const [now] = await boxes(page, ":focus"),
        [bar] = await boxes(page, "#guide");
      assert.ok(now.top >= 0 && now.bottom <= bar.top, `${name}: ${JSON.stringify(now)}`);
      return page.evaluate(() => document.activeElement.innerText.replace(/\s+/g, " ").trim());
    };
    assert.equal(await go("The evidence desk"), "The evidence desk");
    assert.match(
      await go("CiteGuard, another team's website"),
      /withdrawn\. CiteGuard, another team's website, looked/,
    );
    assert.equal(await go("The recovery desk"), "The recovery desk");
  });

  test("the papers are there while CiteGuard still looks, nothing moves when it answers, and it is said once", async (t) => {
    for (const size of [{ width: 1366, height: 768 }, PHONE]) {
      const { page } = await asked(t, { ...size, site: { wait: 700 }, before: listen });
      assert.equal(await titleOf(page), "Two other websites have answered.");
      if (size !== PHONE)
        assert.equal(
          await column(page, "partner"),
          "CiteGuard, another team's website CiteGuard is looking. We sent only the numbers of the studies.",
        );
      assert.equal(await textOf(page, "#found .leaf .studies"), "CiteGuard is looking.");
      const places = async () =>
        (await boxes(page, "#found :is(.leaf, .bubble, .clerk, .visitor)"))
          .slice(0, 5)
          .map(({ top, left }) => [top, left]);
      const before = await places();
      await checked(page);
      assert.deepEqual(await places(), before);
      assert.equal(await page.evaluate(() => document.activeElement.id), "found-title", "the focus stays");
      await page.waitForTimeout(1200);
      const said = await page.evaluate(() => globalThis.said);
      assert.equal(said.filter((line) => /^heading: Two other websites have answered\.$/.test(line)).length, 1, said);
      assert.equal(
        said.filter((line) => /^says: Three other websites have answered\. None of the \d+ studies/.test(line)).length,
        1,
        said.join("\n"),
      );
      assert.equal(
        await page
          .locator("#found")
          .getByRole("button", { name: /^Ask CiteGuard/ })
          .count(),
        0,
      );
    }
  });

  test("a yes to what the desk asks back stands among the words that were sent, and no paper moves", async (t) => {
    const { page } = await asked(t, { width: 1366, height: 768 });
    await page.locator("#found .bubble.asked").waitFor();
    await checked(page);
    const [before] = await boxes(page, "#found .bubble");
    await page.locator("#found .bubble").getByRole("button", { name: "Yes", exact: true }).click();
    await page.locator("#found .bubble.yes").waitFor();
    assert.equal(
      await column(page, "recovery"),
      `The recovery desk It sent ${(await refsOn(page, "recovery")).length} cards. We sent only this: ${ALONE} There are stairs at home.`,
    );
    assert.equal((await boxes(page, "#found .bubble"))[0].top, before.top);
  });

  test("on each desk stands how long it took", async (t) => {
    const { page } = await open(t, {
      kept: visitWith(["knee-kneel"], { told: [["alone", "I live alone"]] }), // with the played AI
    });
    await openSlips(page);
    await sayYes(page);
    await scene(page, "found");
    const took = await page.locator("#found .took").allInnerTexts();
    assert.equal(took.length, await page.locator("#found .sign").count());
    for (const one of took) assert.match(one, /^Its agent answered in \d+\.\d seconds\.$/);
  });

  test("without an AI it says that the website answered, and not its agent", async (t) => {
    const { page } = await asked(t);
    const took = await page.locator("#found .took").allInnerTexts();
    assert.equal(took.length, 2);
    for (const one of took) assert.match(one, /^It answered in \d+\.\d seconds\.$/);
  });

  // --- When it isn't asked ------------------------------------------------------------------------------------------

  test("a yes for the recovery desk alone sends CiteGuard nothing, and no word of it stands there", async (t) => {
    const { page, went } = await open(t, { told: [], goals: ["knee-wash"] });
    await openSlips(page);
    const { slips, words } = {
      slips: await page.locator(".slips li").evaluateAll((all) => all.map(({ dataset }) => dataset.kind)),
      words: await textOf(page, "#guide .offer .sub"),
    };
    assert.deepEqual(slips, ["recovery"]);
    assert.doesNotMatch(words, /CiteGuard/);
    assert.match(words, /We send only these words\./);
    await sayYes(page);
    await scene(page, "found");
    await page.waitForTimeout(1500);
    assert.deepEqual([went, await page.locator(`${BAND} [data-kind="partner"]`).count()], [[], 0]);
    assert.equal(await titleOf(page), "The recovery desk has answered.");
  });

  test("a phone doesn't name the only one that has answered a third time, between the title and its sign", async (t) => {
    const { page } = await asked(t, { ...PHONE, told: [], goals: ["knee-wash"] });
    assert.equal(await titleOf(page), "The recovery desk has answered.");
    assert.equal(await page.locator("#found .sign").first().isVisible(), true);
    assert.equal(await page.locator(BAND).isVisible(), false);
    await page.setViewportSize({ width: 1366, height: 768 });
    assert.match(
      await column(page, "recovery"),
      /^The recovery desk It sent (?:1 card|\d+ cards)\. We sent only this: .+/,
    );
    assert.equal(await page.locator(BAND).isVisible(), true, "there it says what was sent");
  });

  test("after a stop nothing goes to CiteGuard any more", async (t) => {
    const recovery = gate();
    const words = "has a helper at home and has to drive"; // nobody else asks this
    world.sites.model.when(words, recovery.step);
    t.after(recovery.open);
    const { page } = await open(t, {
      kept: visitWith(["knee-kneel"], {
        told: [
          ["helped", "my son will help me"],
          ["drives", "I drive to work"],
        ],
      }),
      site: { wait: 2500 },
    });
    await openSlips(page);
    await sayYes(page);
    const log = () => page.evaluate(() => document.querySelector("#asked").innerText);
    await page.waitForFunction(() => document.querySelector("#asked").innerText.startsWith("259"), null, {
      timeout: 20_000,
    }); // the evidence desk has answered, and the first number is out
    await page.waitForTimeout(1000); // a tap on a button that has only just come counts for nothing
    await page.getByRole("button", { name: "Please stop" }).click();
    await page.waitForTimeout(400);
    const numbers = () =>
      // the answer to the last one can still be on its way
      page.evaluate(
        (name) =>
          JSON.parse(sessionStorage.getItem("hundred-visit")).agents.log.find(({ site }) => site === name)?.what,
        CITEGUARD.name,
      );
    const sent = await numbers();
    await page.waitForTimeout(3000);
    const [[later, became] = []] = await logOf(page);
    assert.equal(became, "It was stopped before it had answered.");
    assert.equal(await page.getByText("CiteGuard can't be reached").count(), 0, "nobody was silent");
    assert.ok((await page.getByRole("button", { name: /^Ask CiteGuard/ }).count()) > 0, "they can still ask");
    assert.ok(sent && !sent.includes(","), `${sent}, ${await log()}`);
    assert.equal(later, sent, "no other number went out");
  });

  test("a card that comes another way has the button for it, and so has a page that was loaded again", async (t) => {
    const { page, went } = await open(t, { goals: ["knee-night"], told: [] });
    await write(page, "What helps me sleep after the operation?");
    await page.keyboard.press("Enter");
    await answerRequest(page);
    await scene(page, "found");
    const button = page.locator("#found").getByRole("button", { name: "Ask CiteGuard, another team's website" });
    await button.waitFor();
    await page.waitForTimeout(1200);
    await page.reload();
    await button.waitFor();
    await page.waitForTimeout(1200);
    assert.deepEqual(went, []);
    assert.match(
      await column(page, "evidence"),
      /^The evidence desk It sent 1 card\. We sent only this: New knee: What helps me sleep/,
    );
  });

  test("when CiteGuard is silent the page says so, and it doesn't count as one that has answered", async (t) => {
    const about = Object.fromEntries(numbersOf("E01", "E02", "E03").map((doi) => [doi, NOT_THERE]));
    const { page } = await asked(t, { site: { about } });
    await checked(page);
    assert.equal(
      await column(page, "partner"),
      "CiteGuard, another team's website CiteGuard can't be reached right now. That says nothing about the studies.",
    );
    assert.equal(await titleOf(page), "Two other websites have answered.");
    assert.equal(await textOf(page, "#asked"), "258 of 259 sites");
  });

  test("a study that has been withdrawn is named there, and its card says it", async (t) => {
    const [first] = numbersOf("E01"),
      { page } = await asked(t, { site: { about: { [first]: { isRetracted: true } } } });
    await checked(page);
    assert.match(
      await column(page, "partner"),
      /One study has been withdrawn\. Its card says so\. We sent only their numbers\.$/,
    );
    assert.ok((await page.locator("#found .withdrawn:not([hidden])").count()) > 0);
  });

  // --- Before the yes, and while they are asked ---------------------------------------------------------------------

  test("on a phone the button says what one gets and who would be asked, in one line each", async (t) => {
    const SAYS = {
      en: ["Tips for living alone Ask our two other websites", "Tips for kneeling Ask our research website"],
      es: ["Consejos: vivir solo Consultar dos webs nuestras", "Consejos: arrodillarse Consultar: investigación"],
      zh: ["一个人住的建议 问我们的另外两个网站", "关于跪下的建议 问我们的医学研究网页"],
    };
    for (const [code, both] of Object.entries(SAYS))
      for (const [i, told] of [[["alone", "I live alone"]], []].entries()) {
        const { page } = await open(t, { width: 360, height: 640, told, before: (page) => speaks(page, code) });
        const button = page.locator("#guide .offer .what");
        for (const width of [260, 280, 320, 344, 360, 390]) {
          await page.setViewportSize({ width, height: 640 });
          await button.waitFor();
          await page.waitForTimeout(150);
          const says = (await button.innerText()).replace(/\s+/g, " ");
          assert.ok(says.startsWith(both[i]), says);
          assert.ok(await button.locator(".about").evaluate((one) => one.scrollWidth <= one.clientWidth), says);
          const lines = await button.locator(".in-short").evaluate((short) => {
            const range = document.createRange();
            range.selectNodeContents(short.lastChild);
            return range.getClientRects().length;
          });
          assert.ok(lines <= (width < 344 ? 2 : 1), `${code}, ${width} wide, ${lines} lines: ${both[i]}`);
        }
        await lettersOf(page, 32); // a phone with letters twice as large
        for (const width of [320, 390]) {
          await page.setViewportSize({ width, height: 844 });
          await page.waitForTimeout(150);
          const cut = await button.evaluate((one) =>
            [one, one.querySelector(".about")].some((part) => part.scrollWidth > part.clientWidth + 1),
          );
          assert.equal(cut, false, `${code}, ${width} wide with large letters: ${both[i]}`);
        }
      }
  });

  test("from the tap on the bar says whom it asks, and never that the guide is reading", async (t) => {
    const { page } = await open(t, {
      kept: visitWith(["knee-kneel"], { told: [["works", "I work in a bakery at night"]] }),
      before: (page) =>
        page.addInitScript(() => {
          if (top !== window) return;
          const lines = (globalThis.lines = []);
          addEventListener("DOMContentLoaded", () =>
            new MutationObserver(() => {
              const line = document.querySelector("#guide .doing")?.textContent;
              if (line && line !== lines.at(-1)) lines.push(line);
            }).observe(document.getElementById("guide"), { childList: true, subtree: true, characterData: true }),
          );
        }),
    });
    await openSlips(page);
    await page.evaluate(() => {
      globalThis.lines.length = 0;
    });
    await sayYes(page);
    await scene(page, "found");
    const lines = await page.evaluate(() => globalThis.lines);
    assert.match(lines[0], /^Asking the recovery desk and the evidence desk/);
    assert.deepEqual(
      lines.filter((line) => /reading what you wrote/.test(line)),
      [],
      lines.join("\n"),
    );
  });

  test("the link at the top counts websites only where there is room to say what they are", async (t) => {
    const LONG = "256 websites that we run",
      ADDED = `Your browser has just added up the answers from ${LONG}`;
    for (const [width, says] of [
      [1440, ADDED],
      [1360, ADDED],
      [1359, LONG],
      [1024, LONG],
      [1023, "Who did what"],
      [390, "Who did what"],
    ]) {
      const { page } = await open(t, { width, height: 800 });
      await page.locator("#asked", { hasText: "256" }).waitFor();
      assert.equal(await textOf(page, "#asked"), says);
      assert.equal(await page.locator("#asked").getAttribute("aria-label"), `Who did what: ${ADDED}`);
      const all = (await boxes(page, ".top > *")).filter((one) => one.width > 0);
      assert.ok(
        all.slice(1).every(({ left }, i) => left >= all[i].right),
        `${width}: ${JSON.stringify(all)}`,
      );
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    }
  });

  test("Spanish and Chinese have all of it in their own words", async (t) => {
    for (const [code, size, title, names, first] of [
      ["es", {}, /^Otras tres páginas web han respondido\.$/, /CiteGuard, la página web de otro equipo/, "La primera:"],
      ["zh", {}, /^另外三个网站已经回答。$/, /另一个团队的网站CiteGuard/, "第一张："],
      ["es", PHONE, /^Otras tres páginas web han respondido\.$/, /CiteGuard, la página web de otro equipo/],
    ]) {
      const { page } = await asked(t, { ...size, before: (page) => speaks(page, code) });
      await checked(page);
      assert.match(await titleOf(page), title);
      assert.match(await textOf(page, BAND), names);
      assert.doesNotMatch(await textOf(page, BAND), /We sent|withdrawn|The first/);
      if (first) assert.ok((await column(page, "evidence")).includes(first));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    }
  });
}
