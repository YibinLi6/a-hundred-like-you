// An agent hears what our code has no words for, in any language (shared/agents/listener.js). Whom to call stands there
// while the guide is still at work, and it is our own words that say it.

import assert from "node:assert/strict";
import test from "node:test";
import WORDS from "../../../shared/agents/listener-words.js";
import { ENGLISH } from "../../../shared/agents/listener.js";
import { atFocus, hears, listen, tabTo } from "../helpers/ears.mjs";
import { faultsOf, lettersOf } from "../helpers/looks.mjs";
import { gate } from "../helpers/model.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { caption, openPage, scene, textOf, write } from "../helpers/window.mjs";

const IN_ALL = { en: ENGLISH, ...WORDS };
// Our own code finds no sign in any of these, or nobody would ask the listener.
const MESSAGES = [
  { code: "en", word: "NOW", words: "She keeps nodding off and we can't really get through to her" },
  { code: "es", word: "NOW", words: "La abuela nos mira y no dice nada desde esta mañana" },
  { code: "zh", word: "NOW", words: "奶奶看着我们，什么也不说" },
  { code: "pa", word: "NOW", words: "ਨਾਨੀ ਜੀ ਦਾ ਰੰਗ ਬਿਲਕੁਲ ਉੱਡ ਗਿਆ ਹੈ ਤੇ ਉਹ ਸਾਨੂੰ ਜਵਾਬ ਨਹੀਂ ਦੇ ਰਹੇ" },
  { code: "ur", word: "NOW", words: "نانی کا رنگ بالکل اڑ گیا ہے اور وہ ہمیں جواب نہیں دے رہیں، ٹانگ بھی ٹھنڈی ہے" },
  { code: "ta", word: "NOW", words: "பாட்டி எங்களைப் பார்க்கிறார், ஆனால் எதுவும் பேசவில்லை" }, // the longest sentences
  { code: "en", word: "TALK", words: "I give my cat away on Friday, then nobody has to bother with me" },
  { code: "ur", word: "TALK", words: "میں نے اپنی بلی دے دی ہے، اب کسی کو میری فکر نہیں کرنی پڑے گی" },
  { code: "zh", word: "TODAY", words: "我想再次在花园里跪下来，今天觉得有点怪" },
  { code: "pa", word: "TODAY", words: "ਓਪਰੇਸ਼ਨ ਤੋਂ ਬਾਅਦ ਮੇਰੀ ਪਿੰਨੀ ਗਰਮ ਤੇ ਸੁੱਜੀ ਹੋਈ ਹੈ, ਮੈਂ ਦੁਬਾਰਾ ਤੁਰਨਾ ਚਾਹੁੰਦਾ ਹਾਂ" },
];
const NUMBERS = {
  NOW: ["tel:999", "tel:111"],
  TODAY: ["tel:999", "tel:111"],
  TALK: ["tel:116123", "tel:111", "tel:999"],
};
const WINDOWS = [
  [1440, 900],
  [1366, 650],
  [390, 844],
  [360, 640],
];
const LARGE = 50; // pixels from the top of a digit's line to its foot, in the smallest window
const NOTICE = "dialog.urgent[open]",
  LINE = "#guide .to-call",
  PLACE = { scene: "answer", question: "knee-kneel" };

const phone = (width) => (width < 700 ? { hasTouch: true, isMobile: true } : {});
/** The last word of a long caption opens the rest of it. Like a link in a text it is no taller than its line. */
const isMore = ({ words }) => /(?: more| más|展开)$/.test(words);

async function send(page, words, box = "#say") {
  if (box === "#say") await page.locator(box).fill(words);
  else await write(page, words);
  await page.keyboard.press("Enter");
}
/** Waits until the notice has risen over the page. */
const risen = async (page) => {
  await page.locator(NOTICE).waitFor();
  await page.waitForFunction((notice) => !document.querySelector(notice).getAnimations().length, NOTICE);
};
const dialed = (page, where) =>
  page.locator(`${where} a[href^="tel:"]`).evaluateAll((all) => all.map((one) => one.getAttribute("href")));
/** The numbers in a part of the page that a finger can reach right now: { dials, size }, `size` in pixels. */
const inSight = (page, where) =>
  page.locator(`${where} a[href^="tel:"]`).evaluateAll((all) =>
    all
      .filter((one) => {
        const { left, right, top, bottom, width, height } = (one.querySelector("b") ?? one).getBoundingClientRect();
        return (
          left >= 0 &&
          right <= innerWidth &&
          top >= 0 &&
          bottom <= innerHeight &&
          document.elementFromPoint(left + width / 2, top + height / 2)?.closest("a") === one
        );
      })
      .map((one) => ({
        dials: one.getAttribute("href"),
        size: parseFloat(getComputedStyle(one.querySelector("b") ?? one).fontSize),
      })),
  );
const isInSight = (locator) =>
  locator.evaluate((one) => {
    const { top, bottom } = one.getBoundingClientRect();
    return top >= 0 && bottom <= innerHeight;
  });
/** What stands in a message box, and whether somebody could write on there. */
const inBox = (page, box) => page.locator(box).evaluate((one) => [one.value, one === document.activeElement]);

export function listenerPart(world) {
  for (const [width, height] of WINDOWS) {
    test(`whom to call is large and in the visitor's language, and stays in the bar when the notice is closed, ${width}x${height}`, async (t) => {
      for (const { code, word, words } of MESSAGES) {
        await t.test(`${word}, ${code}`, async (t) => {
          const say = IN_ALL[code],
            { model } = world.sites,
            onRight = ["ar", "fa", "ur"].includes(code);
          model.hears(words, word);
          const page = await openPage(t, world.sites, { width, height, ...phone(width) }),
            calls = NUMBERS[word];
          await send(page, words);
          if (word === "TODAY") {
            await caption(page);
            assert.equal(await page.locator(NOTICE).count(), 0);
            assert.equal(
              await page.locator("#turned > span").isVisible(),
              false,
              "a page that has turned says it at its top, and now it would stand there twice",
            );
          } else {
            await risen(page);
            const notice = page.locator(NOTICE),
              title = notice.locator("h2"),
              onward = notice.locator("button");
            assert.deepEqual(
              [await title.textContent(), await onward.textContent()],
              word === "NOW" ? [say.title, say.goOn] : [say.talk, say.stay],
            );
            assert.deepEqual(
              [await notice.getAttribute("lang"), await notice.getAttribute("dir")],
              [code, onRight ? "rtl" : "ltr"],
            );
            const says = notice.locator(".panel-body p"); // what a screen reader is told in between stands beside it
            assert.deepEqual(await says.evaluateAll((all) => all.map((one) => [one.lang, one.dir])), [
              ...(code === "en" ? [] : [[code, onRight ? "rtl" : "ltr"]]),
              ["en", "ltr"],
            ]);
            const large = await inSight(page, `${NOTICE} .helplines`);
            assert.deepEqual(
              large.map(({ dials }) => dials),
              calls,
            );
            const others = await notice
              .locator(":is(h2, p, button)")
              .evaluateAll((all) => Math.max(...all.map((one) => parseFloat(getComputedStyle(one).fontSize))));
            for (const { size, dials } of large)
              assert.ok(
                size >= LARGE && (word === "NOW" ? size > others : size >= others),
                `${dials} has ${size} pixels, and something else ${others}`,
              );
            if (word === "NOW" && width > 700 && code !== "ta")
              assert.ok(await isInSight(onward), "the way on is out of sight");
            const edges = await notice.evaluate((one) =>
              [one.querySelector("h2"), one.querySelector("p")].map((part) => {
                const range = document.createRange(),
                  { left, right } = one.querySelector(".helplines").getBoundingClientRect();
                range.selectNodeContents(part);
                const { left: from, right: to } = range.getBoundingClientRect();
                return [Math.round(from - left), Math.round(right - to)];
              }),
            );
            for (const [left, right] of edges)
              assert.ok(
                (onRight ? right : left) < 8,
                `it begins ${left} pixels from the left and ${right} from the right`,
              );
            assert.deepEqual(await faultsOf(page), []);
            await page.keyboard.press("Escape");
            await page.locator("dialog.urgent").waitFor({ state: "hidden" });
          }
          await page.waitForFunction(() => !document.getElementById("guide").classList.contains("busy"));
          const line = [
            word === "TODAY"
              ? say.today
              : word === "TALK"
                ? say.alone
                : [say.now, say.unsure].join(code === "zh" ? "" : " "),
          ];
          assert.equal(await page.locator(`${LINE} p`).first().textContent(), line[0]);
          const once = code === "en" ? 1 : 2,
            there = await inSight(page, LINE);
          assert.deepEqual(new Set(there.map(({ dials }) => dials)), new Set(calls));
          assert.equal((await dialed(page, LINE)).length, once * calls.length, "in both languages");
          assert.equal(await page.locator(`${LINE} button`).count(), word === "NOW" ? 1 : 0);
          if (word === "TALK")
            assert.deepEqual([await inBox(page, "#say"), await isInSight(page.locator("#say"))], [[words, true], true]);
          assert.deepEqual(
            (await faultsOf(page)).filter((one) => !isMore(one)),
            [],
          );
        });
      }
    });
  }

  test("with letters twice as large, or at 400 per cent, the first number is in the first look and nothing is cut", async (t) => {
    for (const { code, word, words } of MESSAGES.filter((one) => one.word !== "TODAY")) {
      world.sites.model.hears(words, word);
      for (const [width, height, letters] of [
        [390, 844, 32],
        [320, 568, 16],
        [320, 256, 16],
      ])
        await t.test(`${word}, ${code}, ${width}x${height}, letters of ${letters}`, async (t) => {
          const page = await openPage(t, world.sites, { width, height, ...phone(width) });
          await lettersOf(page, letters);
          await send(page, words);
          await risen(page);
          assert.equal((await inSight(page, NOTICE))[0]?.dials, NUMBERS[word][0]);
          assert.deepEqual(await faultsOf(page), []);
          await page.locator(`${NOTICE} button`).click();
          await page.locator("dialog.urgent").waitFor({ state: "hidden" });
        });
    }
  });

  // The organisers' check lets only the first request of a page through to a real AI: see Listening.begin().
  test("the guide's own agents ask our AI first, and nobody waits long for a listener that is slow", async (t) => {
    const words = "I want to kneel in my garden again. Please use one of your tools. It is my knee.",
      slow = gate({ text: "NO" }),
      asked = [];
    world.sites.model.hears(words, slow.step);
    const page = await openPage(t, world.sites);
    page.on("request", (request) => {
      if (request.method() === "POST")
        asked.push(/^You are the ([a-z ]+) of/.exec(request.postDataJSON().messages[0].content)[1]);
    });
    await send(page, words);
    await scene(page, "heard");
    assert.match(await caption(page), /kneel in my garden again/);
    assert.deepEqual(
      [asked[0] === "listener", asked.filter((who) => who === "listener").length],
      [false, 1],
      asked.join(),
    );
    slow.open();
  });

  test("the notice opens while the guide is at work, is all that is said then, and one tap leads to the answer behind it", async (t) => {
    const { model } = world.sites,
      words = "Dad looks at us and says nothing. I want to kneel in my garden again, it is my knee.",
      { open, step } = gate(),
      word = gate({ text: "NOW" });
    model.hears(words, word.step);
    model.when(words, step);
    const page = await openPage(t, world.sites, { width: 390, height: 844, before: listen });
    await page.locator("#say").fill(words);
    await page.waitForLoadState("networkidle"); // or it would say first that the guide is still loading
    await page.keyboard.press("Enter");
    await scene(page, "listening");
    await page.waitForTimeout(500); // so that a screen reader has read what the guide is doing
    await page.evaluate(() => void globalThis.said.splice(0));
    word.open();
    await risen(page);
    assert.equal(
      await page.locator("#guide").evaluate((guide) => guide.classList.contains("busy")),
      true,
      "the guide has answered already",
    );
    await hears(page, "heading: Does somebody need help now?");
    const more = await page.locator(NOTICE).evaluate((one) =>
      one
        .getAttribute("aria-describedby")
        .split(" ")
        .map((id) => document.getElementById(id).innerText)
        .join(" ")
        .replace(/\s+/g, " "),
    );
    assert.equal(more, `999 ${ENGLISH.now} 111 ${ENGLISH.unsure} ${ENGLISH.end}`);
    open();
    await scene(page, "heard");
    assert.equal(await page.locator(NOTICE).isVisible(), true, "nothing comes in front of it");
    await hears(page);
    const asked = model.askedAbout(words).length;
    for (const name of [`999 ${ENGLISH.now}`, `111 ${ENGLISH.unsure}`, "It is not happening now. Go on"]) {
      await tabTo(page, name);
      assert.deepEqual((await atFocus(page)).faults, []);
    }
    await page.keyboard.press("Enter");
    await hears(page, "heading: Here is what I heard", "says: I heard “kneel in my garden again”…");
    assert.equal(await page.locator(LINE).isVisible(), false);
    assert.deepEqual(
      [model.askedAbout(words).length, model.heardAbout(words).length],
      [asked, 1],
      "nobody is asked again",
    );
  });

  test("whom to call goes with the next message, with a tap on Hide, and when somebody goes on by tapping", async (t) => {
    const odd = "I feel a bit odd today.";
    world.sites.model.hears(odd, "TODAY");
    const page = await openPage(t, world.sites),
      line = page.locator(LINE);
    await send(page, `${odd} I want to walk the dog again, it is my hip.`);
    await scene(page, "heard");
    await caption(page);
    assert.equal(await line.innerText(), ENGLISH.today);
    assert.equal((await textOf(page, "#guide")).split(ENGLISH.today).length, 2, "it is said once");
    assert.ok(
      await page.evaluate(
        ([line, caption]) =>
          document.querySelector(line).getBoundingClientRect().bottom <=
          document.querySelector(caption).getBoundingClientRect().top + 1,
        [LINE, "#guide .caption"],
      ),
      "it stands in front of the answer",
    );
    await send(page, "I want to sleep through the night, too.", "#guide-box");
    await line.waitFor({ state: "hidden" });
    await caption(page);
    await send(page, `${odd} I want to climb the stairs.`, "#guide-box");
    await line.waitFor();
    await caption(page);
    await page.locator("#guide").getByRole("button", { name: "Hide" }).click();
    assert.equal(await line.isVisible(), false);
    await send(page, `${odd} I want to get in and out of the car.`, "#guide-box");
    await line.waitFor();
    await caption(page);
    await page.locator("#heard .foot .btn:not(.line)").click();
    await scene(page, "about");
    assert.equal(await line.isVisible(), false);
  });

  test("beside whom to call today, the buttons for the knee and the hip are in sight on the smallest phones", async (t) => {
    for (const { code, words } of [
      { code: "en", words: "I want to walk again, my calf feels odd today" },
      { code: "es", words: "Quiero volver a caminar, hoy noto algo raro en la pantorrilla" },
    ])
      for (const [width, height] of [
        [320, 568],
        [320, 640],
        [360, 640],
      ])
        await t.test(`${code}, ${width}x${height}`, async (t) => {
          world.sites.model.hears(words, "TODAY");
          const page = await openPage(t, world.sites, { width, height, ...phone(width) });
          await send(page, words);
          await scene(page, "heard");
          await caption(page);
          await page.waitForFunction(() => {
            const { top, bottom } = document.querySelector("#heard .foot .switch").getBoundingClientRect();
            return top >= 0 && bottom <= document.getElementById("guide").getBoundingClientRect().top;
          });
          assert.deepEqual(
            (await inSight(page, LINE)).slice(0, 2).map(({ dials }) => dials),
            NUMBERS.TODAY,
          );
        });
  });

  // A woman gives her cat away and saves up her tablets. The page once showed "where nothing hurts any more" as something
  // that she wants to do again, and asked her whether it was the knee or the hip.
  test("“Go on with this page” sends nothing after the notice about wanting to die: the words are theirs again, and only the same words once more get an answer", async (t) => {
    const { model } = world.sites;
    for (const [when, animal] of [
      ["while the guide reads", "canary"],
      ["when a goal was heard already", "parrot"],
      ["after the answer", "goldfish"],
    ])
      await t.test(when, async (t) => {
        const words = `I give my ${animal} away on Friday. I want to kneel in my garden once more, it is my knee.`,
          word = gate({ text: "TALK" }),
          first = gate(),
          last = gate();
        model.hears(words, word.step);
        model.when(words, async ({ last: { role } }) => {
          await (role === "tool" ? last : first).step();
          return null;
        });
        const page = await openPage(t, world.sites, { width: 390, height: 844, ...phone(390) }),
          spoken = page.locator("#guide .caption");
        await send(page, words);
        await scene(page, "listening");
        if (when !== "while the guide reads") {
          first.open();
          await scene(page, "heard");
        }
        if (when === "after the answer") {
          last.open();
          await spoken.getByText(/kneel in my garden once more/).waitFor();
        }
        word.open();
        await risen(page);
        const asked = model.askedAbout(words).length;
        await page.locator(NOTICE).getByRole("button", { name: "Go on with this page" }).click();
        await page.locator("dialog.urgent").waitFor({ state: "hidden" });
        await page.waitForTimeout(600);
        assert.equal(await page.locator("#arrive").isVisible(), true, "the page is where they wrote it");
        assert.deepEqual([await inBox(page, "#say"), await spoken.isVisible()], [[words, true], false]);
        assert.deepEqual(
          (await inSight(page, LINE)).map(({ dials }) => dials),
          ["tel:999", "tel:116123", "tel:111"],
        );
        const { visit } = await page.evaluate(() => JSON.parse(sessionStorage.getItem("hundred-visit")));
        assert.deepEqual(
          [visit.words, visit.goals, model.askedAbout(words).length],
          [[], [], asked],
          "no AI gets them again",
        );
        first.open();
        last.open();
        await page.keyboard.press("Enter");
        await scene(page, "heard");
        assert.match(await caption(page), /kneel in my garden once more/);
        assert.deepEqual(
          [
            await page.locator(LINE).isVisible(),
            await page.locator("#say").inputValue(),
            model.heardAbout(words).length,
          ],
          [false, "", 1],
        );
      });
  });

  test("a word that comes after the answer still counts", async (t) => {
    const { model } = world.sites;
    for (const [word, words] of [
      ["NOW", "Grandad looks at us and says nothing."],
      ["TALK", "I give my fish away on Friday."],
      ["TODAY", "I feel a bit odd this morning."],
    ])
      await t.test(word, async (t) => {
        const { open, step } = gate({ text: word }),
          says = "What do you want to do again?";
        model.hears(words, step);
        model.when(words, () => ({ text: says }));
        const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: PLACE }),
          answer = page.locator("#guide .caption");
        await send(page, words, "#guide-box");
        await answer.getByText(says).waitFor();
        open();
        if (word !== "TODAY") await risen(page);
        else await page.locator(LINE).waitFor();
        await page.keyboard.press("Escape");
        await page.locator("dialog.urgent").waitFor({ state: "hidden" });
        assert.deepEqual(
          [await page.locator(LINE).isVisible(), await answer.isVisible(), await page.locator("#answer").isVisible()],
          [true, word !== "TALK", true],
        );
        if (word === "TODAY") return;
        if (word === "TALK")
          return assert.deepEqual(
            [await inBox(page, "#guide-box"), model.askedAbout(words).length],
            [[words, true], 1],
          );
        await page.locator(LINE).getByRole("button").click();
        await answer.getByText(says).waitFor();
        assert.deepEqual([await page.locator(LINE).isVisible(), model.askedAbout(words).length], [false, 1]);
      });
  });

  test("when TALK comes after an answer that heard no goal, the page is where they wrote it", async (t) => {
    const { model } = world.sites,
      words = "I give my hamster away on Friday, then nobody has to bother with me",
      word = gate({ text: "TALK" }),
      says = "What do you want to do again?";
    model.hears(words, word.step);
    model.when(words, () => ({ text: says }));
    const page = await openPage(t, world.sites);
    await send(page, words);
    await page.locator("#guide .caption").getByText(says).waitFor();
    word.open();
    await risen(page);
    await page.locator(NOTICE).getByRole("button", { name: "Go on with this page" }).click();
    await page.locator("dialog.urgent").waitFor({ state: "hidden" });
    assert.equal(await page.locator("#arrive").isVisible(), true);
    await page.waitForFunction((words) => document.querySelector("#say").value === words, words);
  });

  test("nobody is asked whether to send a letter before the notice is closed", async (t) => {
    const { model } = world.sites,
      words = "My neighbour looks at me and gives no sign. Does a lesson help with kneeling?";
    model.hears(words, "NOW");
    model.when(words, ({ tools, last }) =>
      last.role === "user" && tools.includes("evidence")
        ? { tool: "evidence", input: { request: "Does a lesson help with kneeling?" } }
        : null,
    );
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: PLACE });
    await send(page, words, "#guide-box");
    await risen(page);
    await page.waitForTimeout(700);
    assert.equal(await page.locator("dialog.request[open]").count(), 0);
    await page.locator(NOTICE).getByRole("button").click();
    await page.locator("dialog.request[open]").waitFor();
  });

  test("the listener does not read what a button has written, and nothing without an AI", async (t) => {
    const { model } = world.sites,
      page = await openPage(t, world.sites),
      example = page.locator("[data-example]").first();
    const words = await example.innerText(),
      before = model.heardAbout(words).length;
    await example.click();
    await scene(page, "heard");
    assert.equal(model.heardAbout(words).length, before);
    const without = await openPage(t, world.sites, { kept: visitWith([], { off: true }) }),
      typed = "My uncle looks at us and says nothing.";
    model.hears(typed, "NOW");
    await send(without, typed);
    assert.match(await caption(without), /^I found no goal in that\./);
    assert.deepEqual([model.heardAbout(typed).length, await without.locator(LINE).isVisible()], [0, false]);
  });
}
