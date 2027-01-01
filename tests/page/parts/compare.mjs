// "Why 12 and not 30?", right below the hundred: the figure on the stage, counted again for other people.

import assert from "node:assert/strict";
import test from "node:test";
import { inRoot, readJson } from "../../../tools/files.mjs";
import { atFocus, faultsByEar, hears, listen } from "../helpers/ears.mjs";
import { LIE, liar } from "../helpers/liar.mjs";
import { goTo } from "../helpers/looks.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { caption, openPage, scene, textOf, titleOf, untilNextClick, withoutAi, write } from "../helpers/window.mjs";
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
const groups = await recount("groups.json"),
  { "every group at each age": ages } = await recount("age.json");
const share = ([people, could]) => ({
  people: people.toLocaleString("en-GB"),
  of100: Math.round((100 * could) / people),
});
/** The number that a row has, or NaN for one that only says "Fewer than 100 people". */
const numberOf = (group) => (group?.[0] >= 100 ? share(group).of100 : NaN);
const kneeling = (group) => share(groups["knee-kneel"][group]);
const [EVERYONE, AS_BEFORE, WITH_DISABILITY, WOMEN, LIKE_HER] = [
  "any any any",
  "0 any any",
  "any yes any",
  "any any woman",
  "0 yes woman",
].map(kneeling);

/** The rows that stand there: [[name, number]], and the names of those that are pressed. */
const rows = (page) =>
  page.locator("#compare .set").evaluateAll((all) =>
    all.map((one) => {
      const name = one.querySelector(".name").cloneNode(true);
      name.querySelector(".size")?.remove();
      return [name.textContent.trim(), Number(one.querySelector("b")?.textContent.match(/\d+/)[0] ?? NaN)];
    }),
  );
const pressed = (page) => page.locator('#compare .set[aria-pressed="true"] .name').allInnerTexts();
/** Waits until the rows are there, and counted for what is chosen now. On a phone nobody has to see them yet when they are "attached". */
const counted = (page, state = "visible") =>
  page.locator("#compare:has(.set) .compared:not([aria-busy])").waitFor({ state });
const countBy = async (page, words) => {
  await page.locator("#compare .by").getByRole("button", { name: words, exact: true }).click();
  await counted(page);
};
/**
 * The ages come only with `late`. The page asks for them early and gives up after eight seconds, which a slow computer needs
 * to get here. So the early request fails at once, and the one after a tap has all of its time.
 */
async function agesWait(page, late) {
  let isEarly = true;
  await page.context().route("**/ages.json", async (route) => {
    if (isEarly) {
      isEarly = false;
      return route.abort();
    }
    await late;
    await route.continue();
  });
}
/** On a phone the rows wait behind one line. */
const unfold = async (page) => {
  if (await page.locator("#compare .unfold").isVisible()) await page.locator("#compare .unfold").press("Enter");
};
/** The example, in one of the three languages that the page speaks. */
async function openIn(t, sites, code, { before = async () => {}, ...more } = {}) {
  const page = await openPage(t, sites, {
    ...EXAMPLE,
    ...more,
    before: async (page) => {
      await remember(page, code);
      await before(page);
    },
  });
  await page.locator(`html[lang="${code}"]`).waitFor();
  await answered(page);
  return page;
}
/** Waits until the other parts are whole, too. They come from other desks, and push down what is below them. */
const settled = (page) =>
  page.evaluate(
    () =>
      new Promise((done) => {
        let last = 0,
          since = 0;
        const look = (now) => {
          const { scrollHeight } = document.documentElement;
          if (scrollHeight !== last) [last, since] = [scrollHeight, now];
          if (now - since > 1000) done();
          else requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      }),
  );
/** Asks the guide, and waits for its answer. */
async function ask(page, words) {
  await write(page, words);
  await page.keyboard.press("Enter");
  await page.locator("#guide .caption .doing, #guide .caption").first().waitFor();
  return caption(page);
}

export function comparePart(world) {
  test("a group that is small enough to say so says it by ear, too, whether it can be tapped or not", async (t) => {
    const taps = { "now:knee-kneel": "2", ...HERS.taps }; // 947 of them
    const page = await openPage(t, world.sites, at(visitWith(["knee-kneel"], { taps })));
    await answered(page);
    await counted(page);
    const small = await page.locator("#compare button.set:has(.size)").evaluateAll((all) =>
      all.map((one) => {
        const size = one.querySelector(".size").textContent.trim();
        return [size, one.getAttribute("aria-label").includes(size)];
      }),
    );
    assert.ok(small.length > 0);
    assert.deepEqual(
      small.filter(([, isHeard]) => !isHeard),
      [],
    );
  });

  test("the rows: everyone, then all with one thing in common with the visitor, as they were asked, and last the people like them", async (t) => {
    const asked = [];
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"], HERS),
      before: (page) => page.on("request", (request) => asked.push(new URL(request.url()).pathname)),
    });
    const ofOurs = () => asked.filter((path) => /\/js\/compare\/|\/compared\.js$|\/compare\.css$/.test(path));
    assert.deepEqual(ofOurs(), [], "nobody has an answer yet, so nothing of it is loaded");
    await goTo(page, { scene: "answer", question: "knee-kneel" });
    await answered(page);
    await page.getByRole("button", { name: `Why ${LIKE_HER.of100} and not ${EVERYONE.of100}?` }).click();
    assert.equal(
      await page.evaluate(() => document.activeElement.textContent),
      `Why ${LIKE_HER.of100} and not ${EVERYONE.of100}?`,
    );
    await counted(page);
    assert.deepEqual(await rows(page), [
      ["Everyone", EVERYONE.of100],
      ["People who could not kneel down and get up again before the operation", AS_BEFORE.of100],
      ["People with a disability", WITH_DISABILITY.of100],
      ["Women", WOMEN.of100],
      ["People like you", LIKE_HER.of100],
    ]);
    assert.deepEqual(await pressed(page), ["People like you"]);
    const said = await textOf(page, "#compare");
    assert.ok(said.includes("Nobody can say what caused it. Compare each row with the first one."), said);
    assert.ok(ofOurs().length > 2, "it comes with the answer");
  });

  test("a tap puts the people of a row on the stage, and one tap brings the visitor's own back", async (t) => {
    const page = await openPage(t, world.sites, EXAMPLE);
    await answered(page);
    await counted(page);
    const own = await titleOf(page),
      kept = () => page.evaluate(() => JSON.parse(sessionStorage.getItem("hundred-visit")).visit.taps),
      before = await kept();
    await page.locator("#compare .set", { hasText: "Women" }).click();
    assert.match(await titleOf(page), new RegExp(`^${WOMEN.of100} of 100 women could `));
    assert.equal(await page.evaluate(() => document.activeElement.id), "answer-title");
    assert.match(await textOf(page, "#answer .info"), new RegExp(`Counted from ${WOMEN.people} women\\.`));
    assert.equal(
      await page.locator('#answer .switch [aria-pressed="true"]').count(),
      0,
      "neither like the visitor nor everyone",
    );
    assert.deepEqual(await pressed(page), ["Women"]);
    const line = await page
      .locator("#limits .scale i")
      .evaluate((bar) => ["--low", "--high"].map((name) => bar.style.getPropertyValue(name)));
    assert.match(
      await textOf(page, "#limits"),
      new RegExp(`between ${line.join(" and ")}\\.`),
      "the line below the stage is about the women, too",
    );
    const link = (words) => page.locator("#answer .down").getByRole("button", { name: words, exact: true }).waitFor();
    await link(`Why ${LIKE_HER.of100} for you?`); // "12 and not 30" beside another number would look like a mistake
    await page.getByRole("button", { name: "Back to people like you" }).click();
    assert.equal(await titleOf(page), own);
    await link(`Why ${LIKE_HER.of100} and not ${EVERYONE.of100}?`);
    assert.deepEqual(await pressed(page), ["People like you"]);
    assert.deepEqual(await kept(), before, "what the visitor said about themselves is theirs");

    await page.locator("#compare .set", { hasText: "Everyone" }).dblclick({ delay: 60 }); // an unsure hand
    assert.match(await titleOf(page), new RegExp(`^${EVERYONE.of100} of 100 people could `));
    assert.deepEqual(await pressed(page), ["Everyone"]);
  });

  test("what stands below the rows fits how far they lie apart, and when chance could do it nobody asks why", async (t) => {
    const openFor = async (id, taps) => {
      const page = await openPage(t, world.sites, at(visitWith([id], { taps }), id));
      await answered(page);
      await counted(page);
      return page;
    };
    // 579 people like the visitor. Their range has everyone's figure in it.
    const few = await openFor("hip-pain", { "now:hip-pain": "2", disability: "yes", anxious: null }),
      [[, all], ...others] = await rows(few),
      mine = others.at(-1)[1];
    assert.ok(mine - all > 2, `${mine} and ${all}`);
    assert.equal(await textOf(few, "#compare h2"), "How was it for others?");
    assert.match(
      await textOf(few, "#compare .compared"),
      /Nobody can say what caused the difference\. Compare each row with the first one\. With few people, chance can change a number a lot\./,
    );
    assert.match(
      await ask(few, "Why is my number higher than everyone's?"),
      new RegExp(
        `^${mine} of 100 people like you [^.]+\\. Of everyone, it was ${all} of 100\\. Chance alone could make that difference\\.`,
      ),
    );

    // 10,048 people, 24.3 to 29.04 of 100, and everyone is at 29.6. Visitors read "24 to 30", and 30 for everyone.
    const near = await openFor("knee-kneel", { "now:knee-kneel": "1", disability: "yes", sex: null });
    assert.equal(await textOf(near, "#compare h2"), "How was it for others?");

    const pair = await openFor("knee-kneel", { "now:knee-kneel": "3", disability: "yes", sex: null });
    await countBy(pair, "disability");
    assert.deepEqual(
      (await rows(pair)).map(([, number]) => number),
      ["3 yes any", "3 no any"].map((group) => kneeling(group).of100),
    );
    assert.match(
      await textOf(pair, "#compare .compared"),
      /Chance alone could make that difference\. With few people, chance can change a number a lot\./,
    );

    const same = await openFor("knee-wound", {}),
      of100 = ages["knee-wound"].any.map((group) => share(group).of100);
    assert.deepEqual(
      (await rows(same)).map(([, number]) => number),
      of100,
    );
    assert.ok(Math.max(...of100) - Math.min(...of100) <= 2, String(of100));
    assert.match(
      await textOf(same, "#compare .compared"),
      /That is hardly a difference\. These four come straight from NHS England's files\./,
    );
  });

  test("a few words count it again: by women and men, by how it was before, by age", async (t) => {
    const page = await openPage(t, world.sites, EXAMPLE);
    await answered(page);
    await counted(page);
    await countBy(page, "women and men");
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "Women and men");
    assert.deepEqual(await rows(page), [
      ["Women", LIKE_HER.of100],
      ["Men", kneeling("0 yes man").of100],
    ]);
    assert.match(
      await textOf(page, "#compare .compared"),
      /^People otherwise like you .+ Nobody can say what caused the difference\./,
    );

    await countBy(page, "how it was before");
    const before = [0, 1, 2, 3, 4].map((now) => groups["knee-kneel"][`${now} yes woman`]);
    assert.deepEqual(
      (await rows(page)).map(([, number]) => number),
      before.map(numberOf),
    );

    await countBy(page, "age");
    assert.deepEqual(
      await rows(page),
      ["Under 60", "60 to 69", "70 to 79", "80 or over"].map((name, i) => [
        name,
        share(ages["knee-kneel"]["0 yes woman"][i]).of100,
      ]),
    );
    const said = await textOf(page, "#compare .compared");
    assert.ok(
      said.includes(
        "With few people, chance can change a number a lot. These four come straight from NHS England's files. For 12 of 100 people with a new knee, the files don't tell the age.",
      ),
      said,
    );

    await page
      .locator("#answer .switch")
      .getByRole("button", { name: /^Everyone/ })
      .click();
    await page.waitForFunction(
      (first) => document.querySelector("#compare .set b").textContent.includes(first),
      String(share(ages["knee-kneel"]["any any any"][0]).of100),
    );
    assert.deepEqual(
      (await rows(page)).map(([, number]) => number),
      ages["knee-kneel"]["any any any"].map((one) => share(one).of100),
    );
    assert.doesNotMatch(await textOf(page, "#compare .compared"), /like you/);
  });

  test("whoever listens hears what is counted now, with other people on the stage, too, and while the ages are on their way nothing old stands there", async (t) => {
    let letCome;
    const late = new Promise((resolve) => {
      letCome = resolve;
    });
    const page = await openPage(t, world.sites, {
      ...EXAMPLE,
      expected: /Failed to load/,
      before: async (page) => {
        await listen(page);
        await agesWait(page, late);
      },
    });
    await answered(page);
    await counted(page);
    await page.locator("#compare .set", { hasText: "Women" }).click();
    const press = async (words) => {
      await page.evaluate(() => {
        globalThis.said.length = 0;
      });
      await page.locator("#compare .by").getByRole("button", { name: words, exact: true }).focus();
      await page.keyboard.press("Enter");
      return page.evaluate(() => globalThis.said.filter((line) => line.startsWith("heading: ")));
    };
    assert.deepEqual(await press("women and men"), ["heading: Women and men"]);
    await counted(page);
    assert.deepEqual(
      [await rows(page), await pressed(page)],
      [
        [
          ["Women", LIKE_HER.of100],
          ["Men", kneeling("0 yes man").of100],
        ],
        [],
      ],
      "all women are on the stage, and none of these rows is for all of them",
    );
    assert.deepEqual(await press("age"), ["heading: What was it at my age?"]);
    assert.equal(await page.locator("#compare .sets").isVisible(), false);
    await hears(page, "button: age", "heading: What was it at my age?", "says: One moment."); // only for what takes a second
    letCome();
    await counted(page);
    await hears(page, "says: The numbers are here now.");
    assert.deepEqual(
      [await page.locator("#compare .sets").isVisible(), (await rows(page)).map(([name]) => name)],
      [true, ["Under 60", "60 to 69", "70 to 79", "80 or over"]],
    );
  });

  test("whoever has told nothing about themselves, and a question without such facts, get the four ages", async (t) => {
    for (const { group, question, kept } of [
      { question: "knee-kneel", group: "any any any", kept: visitWith(["knee-kneel"], NOTHING) },
      { question: "knee-again", group: "any", kept: visitWith(["knee-again"]) },
    ]) {
      const page = await openPage(t, world.sites, at(kept, question));
      await answered(page);
      await page.locator("#answer .down").getByRole("button", { name: "What was it at my age?" }).click();
      await counted(page);
      assert.deepEqual(
        (await rows(page)).map(([, number]) => number),
        ages[question][group].map(numberOf),
        question,
      );
      assert.equal(await page.locator("#compare .set[aria-pressed]").count(), 0, "the stage has no ages");
    }
  });

  test("whoever looks for their age finds it behind who was counted, and gets there with one tap", async (t) => {
    const link = (page, name = "At your age?") =>
      page.locator("#answer .info .hint").getByRole("button", { name, exact: true });
    const AGES = ["Under 60", "60 to 69", "70 to 79", "80 or over"];
    for (const [width, height] of [
      [390, 844],
      [1366, 768],
    ]) {
      const page = await openPage(t, world.sites, { ...EXAMPLE, width, height });
      await answered(page);
      await link(page).click();
      await page.locator("#compare .name", { hasText: AGES[3] }).waitFor();
      await counted(page);
      assert.deepEqual(
        (await rows(page)).map(([name]) => name),
        AGES,
      );
      assert.equal(await textOf(page, "#compare h2:focus"), "What was it at my age?");
    }
    const mum = await openPage(
      t,
      world.sites,
      at(visitWith([{ quote: "My mum wants to kneel in her garden", question: "knee-kneel" }], HERS)),
    );
    await answered(mum);
    await link(mum, "At their age?").click();
    await mum.locator("#compare h2", { hasText: "What was it at my mum's age?" }).waitFor();

    const nobody = await openPage(t, world.sites, at(visitWith(["knee-kneel"], NOTHING)));
    await answered(nobody);
    assert.equal(await link(nobody).isVisible(), false, "the link below says it already");
  });

  const HER_AGE = {
    en: ["My mum is 82. Can she still climb stairs after it?", "What was it at my mum's age?", "See it at four ages"],
    es: [
      "Mi madre tiene 82 años. ¿Podrá subir escaleras después?",
      "¿Cómo les fue a personas de la edad de mi madre?",
      "Vea cómo fue a cuatro edades",
    ],
    zh: ["我妈妈82岁。手术后她还能上下楼梯吗？", "和我妈妈同龄的人怎么样？", "看看四个年龄段的情况"],
  };
  for (const [code, [words, title, inOneLine]] of Object.entries(HER_AGE)) {
    test(`${code}: while the page hasn't asked about a goal, this part names no figure that isn't there, and nobody in it is like them`, async (t) => {
      // Three answers for kneeling, and then a question about somebody else and another goal. So the page shows everyone.
      const page = await openIn(t, world.sites, code, { width: 390, height: 844, before: withoutAi });
      await ask(page, words);
      await page.waitForFunction(
        (of100) => document.querySelector("#answer h1").innerText.includes(of100),
        String(share(groups["knee-stairs"]["any any any"]).of100),
      );
      await answered(page);
      await counted(page, "attached");
      assert.deepEqual([await textOf(page, "#compare h2"), await textOf(page, "#compare .unfold")], [title, inOneLine]);
      await page.locator("#answer .down").getByRole("button", { name: title }).click();
      assert.deepEqual(
        (await rows(page)).map(([, number]) => number),
        ages["knee-stairs"]["any any any"].map(numberOf),
      );
      assert.deepEqual(await pressed(page), []);
    });
  }

  test("an age with fewer than 100 people says so, and gives no figure", async (t) => {
    const page = await openPage(
      t,
      world.sites,
      at(visitWith(["knee-kneel"], { start: 3, taps: { sex: "woman", disability: "no" } })),
    );
    await answered(page);
    await counted(page);
    await countBy(page, "age");
    assert.deepEqual(
      (await rows(page)).map(([, number]) => number),
      ages["knee-kneel"]["3 no woman"].map(numberOf),
    );
    assert.match(await textOf(page, "#compare .few"), /^\S.* Fewer than 100 people$/);
  });

  test("on a phone the rows wait behind one line, until somebody goes there or the guide counts again", async (t) => {
    const openOnPhone = async (more = {}) => {
      const page = await openPage(t, world.sites, { ...EXAMPLE, width: 390, height: 844, ...more });
      await answered(page);
      await counted(page, "attached");
      assert.equal(await page.locator("#compare .set").first().isVisible(), false);
      return page;
    };
    const page = await openOnPhone(),
      line = page.getByRole("button", { name: "See what else changes it" });
    const why = `Why ${LIKE_HER.of100} and not ${EVERYONE.of100}?`,
      focus = () => page.evaluate(() => document.activeElement.textContent);
    assert.equal(
      await textOf(page, "#compare"),
      `${why} Everyone includes people who started out better. See what else changes it`,
    );
    await line.click();
    assert.equal(await line.isVisible(), false);
    assert.equal(await focus(), why, "the line is gone, and here is what comes of it");
    await page.waitForFunction(() => {
      const { top } = document.querySelector("#compare h2").getBoundingClientRect();
      return top > -1 && top < 24; // a window scrolls to whole pixels, and the title may begin between two of them
    }); // the title is the first in the window
    assert.equal((await rows(page)).length, 5);
    assert.ok(await page.locator("#compare .set").last().isVisible());
    await goTo(page, { scene: "sheet" });
    await goTo(page, EXAMPLE.place);
    await answered(page);
    assert.ok(await page.locator("#compare .set").last().isVisible(), "it is folded again");

    const other = await openOnPhone();
    await other.locator("#answer .down").getByRole("button", { name: why }).click();
    assert.ok(await other.locator("#compare .set").last().isVisible(), "the link goes to a line instead of the rows");

    const asks = await openOnPhone();
    await ask(asks, WORDS.en[0]);
    assert.ok(await asks.locator("#compare .set").last().isVisible(), "the guide speaks of rows that nobody sees");

    const ages = await openOnPhone(at(visitWith(["knee-kneel"], NOTHING)));
    assert.equal(await textOf(ages, "#compare"), "What was it at my age? See it at four ages");
    const mum = await openOnPhone(
      at(visitWith([{ quote: "My mum wants to kneel in her garden", question: "knee-kneel" }], { ...HERS, start: 1 })),
    );
    assert.equal(
      await textOf(mum, "#compare .unfold"),
      "See what each thing about your mum changes",
      "she could still kneel a little, and so nobody knows whether the others started out better",
    );
  });

  // The guide goes there by itself, and its words stand over the foot of the window.
  const WORDS = {
    en: ["Why is my number lower than everyone's?", "And for men?"],
    es: ["¿Por qué mi número es más bajo que el de todos?", "¿Y los hombres?"],
    zh: ["为什么我的数字比所有人的低？", "男的呢？"],
  };
  /** What the link to the rows says while the men are on the stage. */
  const WHY_YOU = {
    en: `Why ${LIKE_HER.of100} for you?`,
    es: `¿Por qué ${LIKE_HER.of100} para usted?`,
    zh: `为什么像您这样的人是${LIKE_HER.of100}？`,
  };
  for (const [code, [why, men]] of Object.entries(WORDS)) {
    test(`${code}: the guide counts again by itself, with an AI and without one, and shows the rows`, async (t) => {
      const { model } = world.sites;
      for (const hasAi of [true, false]) {
        const page = await openIn(t, world.sites, code, {
          before: async (page) => {
            if (!hasAi) await withoutAi(page);
          },
        });
        await counted(page);
        const asked = model.askedAbout(why).length + model.askedAbout(men).length,
          title = await titleOf(page),
          number = () => page.locator("#answer h1 .t-number").innerText();
        const said = await ask(page, why);
        assert.match(said, new RegExp(`(?<!\\d)${AS_BEFORE.of100}(?!\\d)`), said);
        assert.equal(await page.evaluate(() => document.activeElement.id), "guide-box");
        assert.equal(await titleOf(page), title, "these are several groups, so the stage stays with the visitor");
        const forMen = await ask(page, men),
          { of100 } = kneeling("0 yes man");
        assert.match(forMen, new RegExp(`(?<!\\d)${of100}(?!\\d)`), forMen);
        assert.deepEqual(
          (await rows(page)).map(([, number]) => number),
          [LIKE_HER.of100, of100],
        );
        assert.equal(await number(), String(of100), "the men are on the stage");
        assert.equal(await textOf(page, "#answer .down button:nth-of-type(2)"), WHY_YOU[code]);
        assert.equal(
          model.askedAbout(why).length + model.askedAbout(men).length,
          asked,
          "the page can do that without an AI",
        );
      }
    });
  }

  for (const [width, height, hasTitle] of [
    [1280, 600],
    [1280, 688, true],
    [1366, 650, true],
    [1536, 730, true],
    [1440, 900, true],
    [1920, 1080, true],
    [1024, 768, true],
    [768, 1024],
    [640, 360],
    [390, 844],
    [390, 664],
    [360, 740],
  ]) {
    test(`${width} by ${height}: the guide's words don't cover the row of the people like the visitor`, async (t) => {
      const page = await openPage(t, world.sites, { ...EXAMPLE, width, height });
      await answered(page);
      await ask(page, WORDS.en[0]);
      const own = page.locator('#compare .set[aria-pressed="true"]');
      const isWhole = (hasTitle) =>
        page.waitForFunction((hasTitle) => {
          const { top, bottom } = document.querySelector('#compare .set[aria-pressed="true"]').getBoundingClientRect();
          return (
            top > -1 &&
            bottom <= document.getElementById("guide").getBoundingClientRect().top &&
            (!hasTitle || document.querySelector("#compare h2").getBoundingClientRect().top >= 0)
          );
        }, hasTitle);
      await isWhole(hasTitle);
      assert.match(await own.innerText(), /People like you/);
      if (height < 400) return; // no room for more words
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

  for (const [width, height] of [
    [1440, 900],
    [1440, 960],
    [1366, 768],
    [1366, 650],
  ]) {
    test(`${width} by ${height}: above the guide's words the last line is whole, and the title is in sight`, async (t) => {
      const page = await openPage(t, world.sites, { ...EXAMPLE, width, height });
      await answered(page);
      await ask(page, WORDS.en[0]);
      await settled(page);
      const { cut, top } = await page.evaluate(() => {
        const edge = document.getElementById("guide").getBoundingClientRect().top,
          range = new Range(),
          cut = [];
        for (const part of document.querySelectorAll("#compare .sets ~ *")) {
          const texts = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
          while (texts.nextNode()) {
            range.selectNodeContents(texts.currentNode);
            // Above its tallest letters a line is empty.
            if ([...range.getClientRects()].some((line) => line.top + line.height / 5 < edge && line.bottom > edge))
              cut.push(texts.currentNode.data);
          }
        }
        return { cut, top: document.querySelector("#compare h2").getBoundingClientRect().top };
      });
      assert.deepEqual(cut, []);
      assert.ok(top >= 0, `the title begins at ${top}`);
    });
  }

  // Somebody at one of the controls below would find it under the guide's bar.
  const ROWS = { what: "the rows", file: "**/js/page/compared.js", at: EXAMPLE },
    AGES = { what: "the ages", file: "**/ages.json", at: at(visitWith(["knee-kneel"], NOTHING)) };
  for (const [code, width, { what, file, at }] of [
    ["en", 390, ROWS],
    ["en", 1440, ROWS],
    ["es", 390, ROWS],
    ["es", 1440, ROWS],
    ["zh", 390, ROWS],
    ["zh", 1440, ROWS],
    ["en", 390, AGES],
    ["en", 1440, AGES],
  ]) {
    test(`${code}, ${width} pixels wide: when ${what} come late, whoever is further below keeps their place`, async (t) => {
      let letCome;
      const late = new Promise((resolve) => {
        letCome = resolve;
      });
      const page = await openIn(t, world.sites, code, {
        ...at,
        width,
        height: 844,
        before: async (page) => {
          await page.context().route(file, async (route) => {
            await late;
            await route.continue();
          });
        },
      });
      await unfold(page);
      for (let i = 0; i < 60; i += 1) {
        await page.keyboard.press("Tab");
        if (await page.evaluate(() => document.activeElement.matches("#compare ~ .part ~ .part *"))) break;
      }
      await settled(page);
      const below = await page.evaluate(() => document.activeElement.computedName);
      const top = () => page.evaluate(() => Math.round(document.activeElement.getBoundingClientRect().top)),
        tall = () => page.locator("#compare").evaluate((part) => part.getBoundingClientRect().height);
      const before = await top(),
        kept = await tall();
      letCome();
      await counted(page);
      await page.waitForTimeout(100);
      assert.ok(Math.abs((await top()) - before) <= 1, `${below} stood at ${before} and stands at ${await top()} now`);
      assert.deepEqual((await atFocus(page)).faults, []);
      const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
      assert.ok(
        Math.abs((await tall()) - kept) < 3 * rem,
        `the room that was kept is ${Math.round(((await tall()) - kept) / rem)} rem too small`,
      );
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
        if (now?.name.startsWith("See people")) await page.keyboard.press("Enter");
      }
    });
  }

  test("when the figures can't be loaded, the part says so, and one tap asks again", async (t) => {
    let isDown = true,
      giveUp;
    const late = new Promise((resolve) => {
        giveUp = resolve;
      }),
      says = "These figures can't be loaded right now. Check your connection.";
    const page = await openPage(t, world.sites, {
      ...EXAMPLE,
      expected: /Failed to (?:load|fetch)/,
      before: async (page) => {
        await listen(page);
        await page.context().route("**/ages.json", async (route) => {
          await late;
          await (isDown ? route.abort() : route.continue());
        });
      },
    });
    await answered(page);
    await counted(page);
    await page.evaluate(() => {
      globalThis.said.length = 0;
    });
    await page.locator("#compare .by").getByRole("button", { name: "age", exact: true }).click();
    await hears(page, "button: age", "heading: What was it at my age?", "says: One moment.");
    giveUp();
    await page.locator("#compare").getByText(says).waitFor();
    await hears(page, `says: ${says}`);
    isDown = false;
    await page.locator("#compare").getByRole("button", { name: "Try again" }).click();
    assert.equal(
      await page.evaluate(() => document.activeElement.textContent),
      "What was it at my age?",
      "the button is gone, and nobody loses their place",
    );
    await counted(page);
    assert.deepEqual(
      (await rows(page)).map(([name]) => name),
      ["Under 60", "60 to 69", "70 to 79", "80 or over"],
    );
  });

  test("whoever looked for their age while nothing could be loaded gets the ages when they try again", async (t) => {
    let isDown = true;
    const page = await openPage(t, world.sites, {
      ...EXAMPLE,
      expected: /Failed to (?:load|fetch)/,
      before: (page) => page.context().route("**/compare/*.js", (route) => (isDown ? route.abort() : route.continue())),
    });
    await answered(page);
    await page.locator("#answer .info").getByRole("button", { name: "At your age?" }).click();
    const again = page.locator("#compare").getByRole("button", { name: "Try again" });
    await again.click();
    await untilNextClick(page);
    isDown = false;
    await again.press("Enter");
    await page.locator("#compare .set", { hasText: "Under 60" }).waitFor();
    await counted(page);
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "What was it at my age?");
  });

  test("two choices, one soon after the other, are not both told that the figures are on their way", async (t) => {
    let letCome;
    const late = new Promise((resolve) => {
      letCome = resolve;
    });
    const page = await openPage(t, world.sites, {
      ...EXAMPLE,
      expected: /Failed to load/,
      before: async (page) => {
        await listen(page);
        await agesWait(page, late);
      },
    });
    await answered(page);
    await counted(page);
    await page.evaluate(async () => {
      globalThis.said.length = 0;
      const choose = (words) => {
        const button = [...document.querySelectorAll("#compare .by button")].find((one) => one.textContent === words);
        button.focus();
        button.click();
      };
      choose("women and men");
      await new Promise((resolve) => setTimeout(resolve, 850)); // the first line has its turn after a second
      choose("age");
    });
    await hears(
      page,
      "button: women and men",
      "heading: Women and men",
      "button: age",
      "heading: What was it at my age?",
      "says: One moment.",
    );
    letCome();
    await counted(page);
  });

  test("a region that is left out of the answer is left out of every row, and there are no ages then", async (t) => {
    const {
      question,
      group,
      its_lie: { with_the_rule: figure },
    } = LIE;
    const page = await openPage(t, world.sites, {
      ...at(visitWith([question], { taps: group }), question),
      before: await liar(world.sites),
    });
    await answered(page);
    await counted(page);
    const all = await rows(page);
    assert.equal(all.length, 5);
    assert.deepEqual(all.at(-1), ["People like you", figure]);
    assert.match(await textOf(page, "#answer .switch"), new RegExp(`Everyone ${all[0][1]} of 100$`));
    assert.match(await textOf(page, "#answer .info"), /is left out, because its figures don.t fit/);
    assert.deepEqual(await page.locator("#compare .by button").allInnerTexts(), [
      "how it was before",
      "disability",
      "feeling anxious or low",
    ]);
  });

  // There the system paints a box behind each line of words, and the numbers are higher than their lines.
  test("in the colours of a contrast theme every number is whole, whatever stands in the next row", async (t) => {
    for (const [width, height] of [
      [1280, 800],
      [390, 844],
    ]) {
      const page = await openPage(t, world.sites, {
        ...EXAMPLE,
        width,
        height,
        forcedColors: "active",
        colorScheme: "dark",
      });
      await answered(page);
      if (width < 500) await unfold(page);
      await counted(page);
      const all = page.locator("#compare .set"),
        only = (i) =>
          all.evaluateAll(
            (sets, i) =>
              sets.forEach((one, at) => {
                one.style.visibility = i === null || i === at ? "" : "hidden";
              }),
            i,
          );
      const picture = (i) => all.nth(i).locator("b").screenshot({ animations: "disabled" });
      for (let i = 0; i < (await all.count()); i += 1) {
        const among = await picture(i);
        await only(i);
        assert.ok(
          among.equals(await picture(i)),
          `${width} by ${height}, row ${i + 1}: another row covers a part of the number`,
        );
        await only(null);
      }
    }
  });

  test("on paper there are the rows and their sentence, and nothing to press", async (t) => {
    for (const width of [390, 1440]) {
      const page = await openPage(t, world.sites, { ...EXAMPLE, width, height: 844 });
      await answered(page);
      await counted(page, "attached");
      await print(page);
      const said = await textOf(page, "#compare");
      assert.ok(
        said.startsWith(`Why ${LIKE_HER.of100} and not ${EVERYONE.of100}? `) &&
          said.endsWith("Compare each row with the first one."),
        `${width}: ${said}`,
      );
      assert.equal(await page.locator("#compare .by, #compare .unfold").filter({ visible: true }).count(), 0);
      const looks = await page.locator("#compare .set").evaluateAll((all) =>
        all.map((one) => {
          const { backgroundColor, outlineStyle, borderTopStyle, textDecorationLine } = getComputedStyle(one);
          return [backgroundColor, outlineStyle, borderTopStyle, textDecorationLine].join();
        }),
      );
      assert.deepEqual(
        looks,
        Array(5).fill("rgba(0, 0, 0, 0),none,none,none"),
        "plain rows, and not one of them like a button",
      );
    }
  });

  for (const code of ["en", "es", "zh"]) {
    test(`${code}: in every window the rows are whole and clear, and a screen reader gets them as they are`, async (t) => {
      const page = await openIn(t, world.sites, code, { width: 390, height: 844 });
      await counted(page, "attached");
      await page.waitForLoadState("networkidle");
      const byEar = async () =>
        (await faultsByEar(page, ".pain")).filter(
          ({ fault }) => code !== "zh" || !["joined", "spoken"].includes(fault),
        ); // Chinese words stand without spaces, and a Chinese sentence has the number at its end
      assert.deepEqual(await byEar(), [], "folded");
      await lookAround(page, [LARGE, [320, 568], [390, 844], [640, 360]], "folded");
      await page.setViewportSize({ width: 390, height: 844 });
      await unfold(page);
      await counted(page);
      assert.deepEqual(await byEar(), []);
      await lookAround(page, [LARGE, ...WINDOWS], "why");
      for (const index of [2, 3]) {
        // women and men, age
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.locator("#compare .by button").nth(index).click();
        await counted(page);
        await lookAround(page, [LARGE, [360, 640], [768, 1024], [1280, 720]], `count ${index}`);
      }
      // As many lines as its text has: an age and its number stay in one piece.
      await page.setViewportSize({ width: 360, height: 640 });
      const broken = await page.locator("#compare .set :is(.name, b)").evaluateAll((all) =>
        all
          .filter((node) => {
            const range = document.createRange();
            range.selectNodeContents(node.matches("b") ? node : node.firstChild);
            return (
              new Set([...range.getClientRects()].filter(({ width }) => width > 0).map(({ top }) => Math.round(top)))
                .size > 1
            );
          })
          .map((node) => node.innerText),
      );
      assert.deepEqual(broken, []);
      await scene(page, "answer");
    });
  }

  test("for somebody's mother the rows are about her", async (t) => {
    const page = await openPage(
      t,
      world.sites,
      at(visitWith([{ quote: "My mum wants to kneel in her garden", question: "knee-kneel" }], HERS)),
    );
    await answered(page);
    await counted(page);
    assert.deepEqual(await pressed(page), ["Like your mum"]);
    await page.locator("#compare .set", { hasText: "Women" }).click();
    await page
      .locator("#answer .down")
      .getByRole("button", { name: `Why ${LIKE_HER.of100} for your mum?` })
      .waitFor();
    assert.doesNotMatch(await textOf(page, "#compare .compared"), /\byou\b(?!r)/);

    for (const [code, quote, name] of [
      ["en", "My mum wants to feel better", "Women, like your mum"],
      ["es", "Mi madre quiere estar mejor", "Mujeres, como su madre"],
      ["zh", "我妈妈想好起来", "和您妈妈一样：女性"],
    ]) {
      const one = await openIn(
        t,
        world.sites,
        code,
        at(visitWith([{ quote, question: "knee-allergy" }], { taps: { sex: "woman" } }), "knee-allergy"),
      ); // it counts by one thing only
      await counted(one);
      assert.deepEqual(await pressed(one), [name]);
    }
  });
}
