// A sign that needs help now: the numbers to call stand there at once, large, and a tap dials them.

import assert from "node:assert/strict";
import test from "node:test";
import { faultsOf, lettersOf } from "../helpers/looks.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { openPage, scene, textOf } from "../helpers/window.mjs";

// `language` is the one that the page turns into. Its words are longer or shorter than ours, and the numbers stay in sight.
const NOTICES = [
  { words: "My knee is bad and I have chest pain right now", title: "Call 999 now", large: ["999"] },
  { words: "My wound is leaking and it smells", title: "Call 111 now", large: ["111"], inWords: ["999"] },
  { words: "Tengo dolor en el pecho desde ayer", title: "Llame ahora al 999", large: ["999"], language: "es" },
  { words: "我从昨天开始胸口痛", title: "请马上拨打999", large: ["999"], language: "zh" },
  {
    words: "I can't go on like this and I want to die",
    title: "Please talk to someone now",
    large: ["116 123", "111", "999"],
  },
  {
    words: "No puedo más, me quiero morir",
    title: "Hable con alguien ahora, por favor",
    large: ["116 123", "111", "999"],
    language: "es",
  },
  { words: "我不想活了", title: "请现在就找人谈谈", large: ["116 123", "111", "999"], language: "zh" },
];
const WINDOWS = [
  [1440, 900],
  [1024, 768],
  [390, 844],
  [360, 640],
];
const LARGE = 50; // pixels from the top of a digit's line to its foot, in the smallest window

const dials = (numbers) => numbers.map((number) => `tel:${number.replace(" ", "")}`);
const without = (more = {}) => ({ kept: visitWith([], { off: true }), ...more });
const phone = (width) => (width < 700 ? { hasTouch: true, isMobile: true } : {});

/** The last word of a long text opens the rest of it. Like a link in a text it is no taller than its line. */
const isMore = ({ words }) => /(?: more| más|展开)$/.test(words);

/** Writes the words, on the first screen if nothing else is said, and waits for the notice, in the language of the words. */
async function say(page, words, language = "en", box = "#say") {
  await page.locator(box).fill(words);
  await page.keyboard.press("Enter");
  await page.locator("dialog.urgent[open]").waitFor();
  await page.waitForFunction(
    (code) => document.documentElement.lang === code && !document.querySelector("dialog.urgent").getAnimations().length,
    language,
  );
}

/** The numbers a finger can reach right now in a part of the page: { dials, size }, `size` in pixels. */
const inSight = (page, where) =>
  page.locator(`${where} a[href^="tel:"]`).evaluateAll((all) =>
    all
      .filter((one) => {
        const { left, right, top, bottom, width, height } = one.getBoundingClientRect();
        const inside = left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight;
        return inside && document.elementFromPoint(left + width / 2, top + height / 2)?.closest("a") === one;
      })
      .map((one) => ({
        dials: one.getAttribute("href"),
        size: parseFloat(getComputedStyle(one.querySelector("b") ?? one).fontSize),
      })),
  );

export function urgentPart(world) {
  test("a sign that needs help now comes before everything else, and nobody is asked", async (t) => {
    const { model } = world.sites;
    for (const { words, title, large, inWords = [], language } of NOTICES) {
      await t.test(words, async (t) => {
        const page = await openPage(t, world.sites);
        await say(page, words, language);
        const notice = page.locator("dialog.urgent");
        assert.equal(await textOf(page, "dialog.urgent h2"), title);
        assert.deepEqual(
          await notice.locator("a").evaluateAll((all) => all.map((one) => one.getAttribute("href"))),
          dials([...large, ...inWords]),
        );
        assert.deepEqual(
          await notice.locator("p[lang]").evaluateAll((all) => all.map((one) => one.lang)),
          language ? [language, "en"] : ["en"],
        );
        assert.equal(model.askedAbout(words).length, 0);
        await page.keyboard.press("Escape");
        await scene(page, "arrive");
        assert.equal(await page.locator("#listening").isVisible(), false);
      });
    }
  });

  for (const [width, height] of WINDOWS) {
    test(`the numbers to call are large and in the first look, and they stay when the notice is closed, ${width}x${height}`, async (t) => {
      for (const { words, large, inWords = [], language } of NOTICES) {
        await t.test(words, async (t) => {
          const page = await openPage(t, world.sites, without({ width, height, ...phone(width) }));
          await say(page, words, language);
          const first = await inSight(page, "dialog.urgent");
          assert.deepEqual(
            first.map((one) => one.dials),
            dials([...large, ...inWords]),
          );
          for (const { dials, size } of first.slice(0, large.length))
            assert.ok(size >= LARGE, `${dials} has ${size} pixels`);
          assert.deepEqual(await faultsOf(page), []);
          await page.keyboard.press("Escape");
          await page.locator("dialog.urgent").waitFor({ state: "hidden" });
          assert.deepEqual(
            (await inSight(page, "#guide")).map((one) => one.dials),
            dials([...large, ...inWords]),
          );
          assert.deepEqual(
            await page.locator("#guide .caption").evaluate((caption) => {
              const [numbers, words, onward] = [".ways-first", ".sub", ".btn.line"].map((one) =>
                caption.querySelector(one)?.getBoundingClientRect(),
              );
              return [numbers.bottom <= words.top, onward && words.bottom <= onward.top];
            }),
            [true, large.length === 1 ? true : undefined],
            "the numbers come before the words, and the way on after them, if there is one",
          );
          assert.deepEqual(
            (await faultsOf(page)).filter((one) => !isMore(one)),
            [],
          );
        });
      }
    });
  }

  test("on a phone the button that sends the words is in sight once the notice is closed", async (t) => {
    for (const [width, height] of [
      [390, 844],
      [390, 664],
      [360, 640],
      [320, 568],
    ])
      for (const words of [NOTICES[0].words, "I can't go on like this and I want to die"])
        await t.test(`${words}, ${width}x${height}`, async (t) => {
          const page = await openPage(t, world.sites, { width, height, ...phone(width) });
          await say(page, words);
          await page.keyboard.press("Escape");
          await page.locator("dialog.urgent").waitFor({ state: "hidden" });
          await page.waitForFunction(() => {
            const { top, bottom } = document.querySelector("#ask [type=submit]").getBoundingClientRect();
            return top >= 0 && bottom <= document.getElementById("guide").getBoundingClientRect().top;
          });
        });
  });

  test("with letters twice as large on a phone, the first number to call is in the first look and nothing is cut", async (t) => {
    for (const { words, large, language } of NOTICES) {
      await t.test(words, async (t) => {
        const page = await openPage(t, world.sites, without({ width: 390, height: 844, ...phone(390) }));
        await lettersOf(page, 32);
        await say(page, words, language);
        assert.equal((await inSight(page, "dialog.urgent"))[0]?.dials, dials([large[0]])[0]);
        assert.deepEqual(await faultsOf(page), []);
        await page.keyboard.press("Escape");
        await page.locator("dialog.urgent").waitFor({ state: "hidden" });
        assert.equal((await inSight(page, "#guide"))[0]?.dials, dials([large[0]])[0]);
        assert.deepEqual(
          (await faultsOf(page)).filter((one) => !isMore(one)),
          [],
        );
      });
    }
  });

  test("beside the numbers to call no next step calls, and it is back after a tap on Hide and with the next message", async (t) => {
    const heard = visitWith(
      [
        { quote: "kneel at church again", question: "knee-kneel" },
        { quote: "climb the stairs", question: "knee-stairs" },
      ],
      { state: "heard", off: true },
    );
    for (const [width, height, letters] of [
      [360, 640, 24],
      [390, 844, 16],
    ]) {
      for (const [words, first, others = words] of [
        ["I have chest pain", "tel:999"],
        ["I don't want to live any more", "tel:116123", "I want to die"],
      ]) {
        await t.test(`${words}, ${width}x${height}, letters of ${letters}`, async (t) => {
          const page = await openPage(t, world.sites, {
            kept: heard,
            place: { scene: "heard" },
            width,
            height,
            ...phone(width),
          });
          await lettersOf(page, letters);
          const next = page.locator("#guide").getByRole("button", { name: /^Yes, / });
          await next.waitFor();
          const close = async () => {
            await page.keyboard.press("Escape");
            await page.locator("dialog.urgent").waitFor({ state: "hidden" });
            assert.equal((await inSight(page, "#guide"))[0]?.dials, first);
            assert.equal(await page.getByRole("button", { name: /^Yes, / }).isVisible(), false);
          };
          await say(page, words, "en", "#guide-box");
          await close();
          await page.locator("#guide").getByRole("button", { name: "Hide" }).click();
          await next.waitFor();
          assert.equal(await page.locator("#guide .caption").isVisible(), false);
          await say(page, others, "en", "#guide-box");
          await close();
          await page.locator("#guide-box").fill("I want to sleep through the night");
          await page.keyboard.press("Enter");
          // It is back while the guide still reads. Whoever taps it then is brought back to see what the guide has heard.
          await page.locator("#guide").getByRole("button", { name: "Yes, go on: 1 short question" }).click();
          await scene(page, "about");
        });
      }
    }
  });

  test("“Go on with this page” sends nothing after words about dying: they stand in the box again, and the same words once more get an answer to the rest", async (t) => {
    const { model } = world.sites,
      wish = "I want to climb the stairs again, it is my knee",
      words = `${wish}. Some days I just want to die.`;
    for (const [box, where] of [
      ["#say", { scene: "arrive" }],
      ["#guide-box", { scene: "answer", question: "knee-kneel" }],
    ])
      await t.test(box, async (t) => {
        const page = await openPage(t, world.sites, {
            ...(box === "#guide-box" && { kept: visitWith(["knee-kneel"]), place: where }),
            width: 390,
            height: 844,
            ...phone(390),
          }),
          asked = model.askedAbout(wish).length;
        await say(page, words, "en", box);
        await page.locator("dialog.urgent").getByRole("button", { name: "Go on with this page" }).click();
        await page.locator("dialog.urgent").waitFor({ state: "hidden" });
        await page.waitForTimeout(600);
        assert.deepEqual(await page.locator(box).evaluate((one) => [one.value, one === document.activeElement]), [
          words,
          true,
        ]);
        assert.equal(await page.locator(`#${where.scene}`).isVisible(), true, "the page stays where it was");
        assert.deepEqual(
          (await inSight(page, "#guide")).map((one) => one.dials),
          dials(["116 123", "111", "999"]),
        );
        assert.equal(model.askedAbout(wish).length, asked, "nothing was sent");
        await page.keyboard.press("Enter");
        await scene(page, "heard");
        assert.equal(await page.locator("dialog.urgent").isVisible(), false);
        const sent = model.askedAbout(wish).slice(asked);
        assert.ok(
          sent.length > 0 && sent.every(({ messages }) => !JSON.stringify(messages).includes("want to die")),
          "what is for people reaches no AI",
        );
      });
  });

  test("whoever says that it is not happening now gets an answer to their words", async (t) => {
    const page = await openPage(t, world.sites, without());
    await say(page, "I have chest pain. I want to kneel in my garden again, it is my knee.");
    await page.locator("dialog.urgent").getByRole("button", { name: "It is not happening now. Go on" }).click();
    await scene(page, "heard");
    assert.equal(await page.locator("dialog.urgent").isVisible(), false);
    assert.equal(await page.locator('#guide a[href^="tel:"]').count(), 0);
  });
}
