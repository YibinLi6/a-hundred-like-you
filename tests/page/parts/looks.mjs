// What a reader sees: people in sight, words that stand clear of each other, and controls that can be hit.

import assert from "node:assert/strict";
import test from "node:test";
import { isDeepStrictEqual } from "node:util";
import { cutByBar, faultsOf, goTo, lettersOf, spaceOut } from "../helpers/looks.mjs";
import { gate } from "../helpers/model.mjs";
import { letter } from "../helpers/offers.mjs";
import { catalogue, facts, THEIRS, visitWith } from "../helpers/visits.mjs";
import { answerWith, boxes, caption, openPage, ready, scene, textOf, write } from "../helpers/window.mjs";
import { remember, turned } from "./languages.mjs";
import { answered, wholeAnswer } from "./walk.mjs";

const GOALS = [
  { quote: "kneel in my garden again", question: "knee-kneel" },
  { quote: "sleep through the night without waking up", question: "knee-night" },
  { quote: "dance at my granddaughter's wedding", closest: ["knee-walk", "knee-stand"] },
];
/** Nobody can tell from these words whom they are about, so the page asks. */
const OPEN = [{ quote: "Mum and dad can't walk far", question: "knee-walk" }];
const SCENES = {
  arrive: { scene: "arrive" },
  pictures: { scene: "arrive", view: "pictures" },
  "pictures for somebody": { scene: "arrive", view: "pictures" },
  heard: { scene: "heard" },
  "heard for somebody": { scene: "heard" },
  "knee or hip": { scene: "heard" },
  about: { scene: "about", question: "knee-kneel" },
  answer: { scene: "answer", question: "knee-kneel" },
  pain: { scene: "answer", view: "pain", question: "knee-kneel" },
  found: { scene: "answer", view: "found", refs: ["E01"], question: "knee-kneel" },
  "signs that need a call": { scene: "answer", view: "found", refs: ["H01"], question: "knee-kneel" },
  "another team's words": { scene: "answer", view: "found", refs: ["H21", "reply:1"], question: "knee-kneel" },
  hospital: { scene: "answer", view: "found", refs: ["RTG:knee-kneel"], question: "knee-kneel" },
  "a small hospital": { scene: "answer", view: "found", refs: ["NT215:knee-kneel"], question: "knee-kneel" },
  sheet: { scene: "sheet" },
};
/** Phones upright and on their side, tablets, laptops with little height, large screens, and pages zoomed to twice their size.
    The first two are phones on which somebody has made the page larger by a half. */
export const WINDOWS = [
  [260, 563],
  [280, 653],
  [320, 568],
  [360, 640],
  [375, 553],
  [390, 664],
  [390, 844],
  [430, 932],
  [540, 720],
  [640, 900],
  [641, 700],
  [768, 1024],
  [834, 1194],
  [900, 700],
  [960, 600],
  [1000, 800],
  [1024, 768],
  [1180, 820],
  [1240, 800],
  [1280, 600],
  [1280, 720],
  [1366, 768],
  [1440, 760],
  [1440, 900],
  [1920, 950],
  [1920, 1080],
  [2560, 1300],
  [667, 375],
  [844, 390],
  [932, 430],
  [720, 450],
];
/** A phone on which somebody has made the page twice as large. */
export const LARGE = [195, 422];
/** Phones on which only the letters are twice as large. That is another thing for a page. */
const PHONES = [
  [390, 844],
  [320, 568],
];
/** So many pixels of people have to be in sight for a crowd. */
const CROWD = 88;

/** How much of the place for people is in sight, above the guide's bar. */
const peopleIn = (page) =>
  page.evaluate(() => {
    const { top, bottom } = document.querySelector("main > section:not([hidden]) .stand").getBoundingClientRect(),
      bar = document.getElementById("guide");
    return Math.round(
      Math.min(
        bottom,
        innerHeight,
        bar.offsetHeight && getComputedStyle(bar).position === "fixed" ? bar.getBoundingClientRect().top : innerHeight,
      ) - top,
    );
  });

/** Two pictures of the page, so that everything has found its place. */
const settled = (page) =>
  page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

/**
 * The box of an element once it stands still. After a window has changed its size, the page measures itself and moves again,
 * and on a busy computer each picture of it takes a while.
 */
async function atRest(page, selector) {
  let last = null;
  for (let i = 0; i < 25; i += 1) {
    await page.waitForTimeout(80);
    await settled(page);
    const [now] = await boxes(page, selector);
    if (isDeepStrictEqual(now, last)) break;
    last = now;
  }
  return last;
}

/** What the guide's bar cuts in two, once the last words have come. While they change nothing moves. */
export async function cutAtRest(page) {
  let cut = [];
  for (let i = 0; i < 8; i += 1) {
    await settled(page);
    cut = await cutByBar(page);
    if (!cut.length) break;
    await page.waitForTimeout(250);
  }
  return cut;
}

/** Looks at the same scene or panel in one window after the other. */
export async function lookAround(page, windows, what = "") {
  for (const [width, height] of windows) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(120);
    await settled(page);
    assert.deepEqual(await faultsOf(page), [], `${what} at ${width} by ${height}`);
  }
}

/** The same with letters twice as large, first as it comes and then with everything unfolded. */
export async function lookCloser(page, what) {
  await lettersOf(page, 32);
  await lookAround(page, PHONES, `${what} with large letters`);
  await page.locator("main > section:not([hidden]) details, dialog[open] details").evaluateAll((all) => {
    for (const one of all) one.open = true;
  });
  await page.locator(".folded").evaluateAll((all) => {
    for (const one of all) one.classList.remove("folded");
  });
  await lookAround(page, PHONES, `${what} with large letters and unfolded`);
  await lettersOf(page, 16);
}

export function looks(world) {
  for (const [name, place] of Object.entries(SCENES)) {
    test(`in every window the words of "${name}" are whole and clear, and its controls easy to hit`, async (t) => {
      const [code, ofHospital] = place.refs?.[0].split(":") ?? [];
      const kept = visitWith(name === "arrive" ? [] : name.endsWith(" for somebody") ? OPEN : GOALS, {
        cards: ["E01", "E02", "H01", "H21"],
        log: [THEIRS],
        ...(ofHospital && { hospital: code, figures: place.refs }),
      });
      if (name === "about") kept.visit.taps = [];
      if (name === "knee or hip") kept.visit.joint = null;
      const page = await openPage(t, world.sites, { kept, place });
      await scene(page, place.view ?? place.scene);
      if (name === "answer") {
        await wholeAnswer(page);
        await page.locator("#weeks .sowing").waitFor(); // the last one to come
        await letter(page, "#help").waitFor(); // about this goal nobody has been asked yet
      }
      if (name === "sheet") await letter(page, "#sheet .other-sites").waitFor();
      if (place.refs) await page.locator("#found h2").first().waitFor();
      if (name.endsWith(" for somebody")) await page.getByRole("button", { name: "It's for somebody else" }).waitFor();
      await lookAround(page, [LARGE, ...WINDOWS], name);
      await lookCloser(page, name);
    });
  }

  // The page for the fridge is a paper like the sheet, and what stands on the first page is not the guide's.
  const { arrive, ...behindTheBar } = { ...SCENES, fridge: { scene: "sheet", view: "fridge" } };
  for (const [name, place] of Object.entries(behindTheBar)) {
    test(`when "${name}" opens, the guide's bar cuts no line of words and no button in two, in any language`, async (t) => {
      await Promise.all(
        ["en", "es", "zh"].map(async (code) => {
          const [desk, ofHospital] = place.refs?.[0].split(":") ?? [];
          const kept = visitWith(GOALS, {
            cards: ["E01", "E02", "H01", "H21"],
            log: [THEIRS],
            ...(ofHospital && { hospital: desk, figures: place.refs }),
          });
          if (name === "about") kept.visit.taps = [];
          if (name === "knee or hip") kept.visit.joint = null;
          const page = await openPage(t, world.sites, { kept, place, before: (page) => remember(page, code) });
          await turned(page, code);
          await scene(page, place.view ?? place.scene);
          if (name === "answer") await wholeAnswer(page);
          if (name === "pain") await page.locator("#pain .whom:not(:empty)").waitFor();
          if (name === "sheet") await letter(page, "#sheet .other-sites").waitFor();
          if (place.refs) await page.locator("#found h2").first().waitFor();
          // The button and what goes out come when it is known who can be asked, and make the page higher.
          if (name === "fridge") await page.locator("#fridge .goes-out p").first().waitFor();
          for (const [width, height] of [
            [1440, 900],
            [1280, 720],
            [390, 844],
            [360, 640],
          ]) {
            await page.setViewportSize({ width, height });
            await page.waitForTimeout(300);
            assert.deepEqual(await cutAtRest(page), [], `${code}, ${width} by ${height}`);
            if (name !== "pain" || width > 1000) continue;
            const [[answers], [bar]] = [await boxes(page, "#pain .degrees"), await boxes(page, "#guide")];
            assert.ok(
              answers.bottom <= bar.top || answers.top >= bar.top - 1,
              `${code}, ${width} by ${height}: the answers stand from ${answers.top} to ${answers.bottom}, the bar begins at ${bar.top}`,
            );
          }
          if ((await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)) < 20) return; // the whole scene is in sight
          await page.mouse.wheel(0, 200);
          await page.waitForFunction(() => scrollY > 10); // some scenes are hardly higher than the window
          const high = await page.evaluate(() => document.documentElement.scrollHeight);
          await page.evaluate(() => dispatchEvent(new Event("resize")));
          await page.waitForTimeout(150);
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollHeight),
            high,
            "nothing moves for somebody who has begun to scroll",
          );
        }),
      );
    });
  }

  test("on a phone the question with a list of illnesses shows all its answers above the bar, in any language", async (t) => {
    // In Spanish the list alone is higher than a low phone, and goes on behind the bar.
    await Promise.all(
      [
        ["en", 390, 844],
        ["es", 390, 844],
        ["zh", 390, 844],
        ["en", 360, 640],
        ["zh", 360, 640],
      ].map(async ([code, width, height]) => {
        const kept = visitWith(["knee-stairs"]);
        kept.visit.taps = [];
        const page = await openPage(t, world.sites, {
          width,
          height,
          kept,
          place: { scene: "about", question: "knee-stairs" },
          before: (page) => remember(page, code),
        });
        await turned(page, code);
        while (!(await page.locator("#about .conditions").isVisible())) {
          const title = await textOf(page, "#about h1");
          await answerWith(page);
          await page.waitForFunction(
            (title) => document.querySelector("#about h1").innerText.replace(/\s+/g, " ").trim() !== title,
            title,
          );
        }
        await settled(page);
        const [[ballot], [bar]] = [await boxes(page, "#about .ballot"), await boxes(page, "#guide")];
        assert.ok(
          ballot.top > 0 && ballot.bottom < bar.top,
          `${code}, ${width} by ${height}: the answers end at ${ballot.bottom}, and the bar begins at ${bar.top}`,
        );
        assert.deepEqual(await cutAtRest(page), [], `${code}, ${width} by ${height}`);
        assert.deepEqual(await faultsOf(page), [], `${code}, ${width} by ${height}`);
      }),
    );
  });

  for (const [width, height] of PHONES) {
    test(`a whole visit with letters twice as large, ${width} by ${height}`, async (t) => {
      const page = await openPage(t, world.sites, {
        width,
        height,
        async before(page) {
          await lettersOf(page, 32);
          await page.addInitScript(() => {
            window.printed = 0;
            window.print = () => {
              window.printed += 1;
            };
          });
        },
      });
      /**
       * Presses a button, and looks at the scene that comes, by the words in its title. What comes next can stand in the guide's bar.
       * With a key, because a test is quicker than anybody, and the page takes a second click in the same place for one with the first (once.js).
       */
      const tap = async (name, title) => {
        await page.locator("main, #guide .guide-step").getByRole("button", { name }).first().press("Enter");
        await page.locator("h1:focus", { hasText: title }).waitFor();
        await lookAround(page, [[width, height]], `"${title}"`);
      };
      await page.locator("#say").fill("I want to kneel in my garden again and sleep through the night. It is my knee.");
      await tap("Find people like me", "I heard two things");
      await tap("Yes, go on: 4 short questions", "Can you kneel down");
      await tap("No, not at all", "how often did knee pain bother you");
      await tap("Every night", "disability");
      await tap("Yes", "a woman or a man");
      await tap("A woman", `${facts.example.value} of 100 people like you`);
      await tap("Knee pain?", "less pain than before");
      await tap("Back to kneeling", `${facts.example.value} of 100 people like you`);
      await tap("Next: sleep", "no knee pain in bed at night");
      await tap("Make a page for my appointment", "For my appointment");
      await page.getByRole("button", { name: "Print" }).click();
      assert.equal(await page.evaluate(() => window.printed), 1);
    });
  }

  test("with the wide spacing that some readers need nobody has to push a phone's page sideways, and the names at the top are whole", async (t) => {
    const page = await openPage(t, world.sites, {
      width: 390,
      height: 844,
      kept: visitWith(GOALS, { log: [THEIRS] }),
      place: SCENES.answer,
    });
    await answered(page);
    await page.locator("#ai", { hasText: "AI guide: on" }).waitFor();
    const tops = (await boxes(page, ".top > *")).filter(({ width }) => width > 0).map(({ top }) => top);
    assert.deepEqual(
      [tops.length, Math.max(...tops) - Math.min(...tops) < 4],
      [3, true],
      "without it all three stand side by side",
    );
    await spaceOut(page);
    for (const [width, height] of [
      [390, 844],
      [360, 640],
    ]) {
      await page.setViewportSize({ width, height });
      const faults = await faultsOf(page),
        isName = ({ words }) => /desks|website|guide/.test(words);
      assert.deepEqual(
        faults.filter((one) => one.fault === "wide" || one.fault === "over" || (one.fault === "broken" && isName(one))),
        [],
        `at ${width} by ${height}`,
      );
    }
    await page.setViewportSize({ width: 320, height: 568 });
    assert.ok(
      (await boxes(page, "#answer .switch button")).every(({ left, right }) => left >= 0 && right <= 320),
      "on the smallest phone the switch breaks its words",
    );
  });

  test("on every phone the three at the top stand side by side, whomever the page has asked", async (t) => {
    const anAi = {
      id: 1,
      at: "2026-12-22T09:30:00.000Z",
      kind: "model",
      agent: "guide",
      what: [{ role: "user", content: "Can I kneel?" }],
      tools: [],
      size: 4000,
      ms: 900,
      reply: { text: "Some can.", calls: [] },
    };
    for (const [name, log, place] of [
      ["Who did what", [anAi], { scene: "heard" }],
      ["256 websites", [], SCENES.answer],
      ["257 websites", [THEIRS], SCENES.answer],
    ]) {
      const page = await openPage(t, world.sites, { width: 390, height: 844, kept: visitWith(GOALS, { log }), place });
      await page.locator("#ai", { hasText: "AI guide: on" }).waitFor();
      await page.locator("#asked", { hasText: name }).waitFor();
      for (const width of [320, 344, 360, 375, 385, 390, 402, 412, 430, 480]) {
        await page.setViewportSize({ width, height: 844 });
        const shown = (await boxes(page, ".top > *")).filter((one) => one.width > 0),
          tops = shown.map(({ top, bottom }) => (top + bottom) / 2);
        assert.equal(shown.length, 3);
        assert.ok(
          shown.slice(1).every(({ left }, at) => left >= shown[at].right) && Math.max(...tops) - Math.min(...tops) < 12,
          `${name}, ${width} wide: ${JSON.stringify(shown.map(({ left, right, top, bottom }) => [left, right, top, bottom].map(Math.round)))}`,
        );
      }
    }
  });

  // One question stands beside the desk it goes to. Of two each says itself where it goes.
  for (const [what, told, windows] of [
    ["two questions", [["alone", "I live alone"]], WINDOWS],
    ["one question", [], [[260, 563], ...PHONES, [1280, 720]]],
  ]) {
    test(`an offer of ${what} is whole and clear, as it comes and with its slips`, async (t) => {
      const page = await openPage(t, world.sites, {
        width: 390,
        height: 844,
        kept: visitWith(GOALS, { told }),
        place: SCENES.answer,
      });
      await page.locator("#guide .offer").waitFor();
      assert.equal(await page.locator("#guide .slips li").count(), told.length + 1);
      await lookAround(page, [LARGE, ...windows], "an offer");
      await lookCloser(page, "an offer");
      await page.setViewportSize({ width: 390, height: 664 }); // there its slips come with one more tap
      await page.waitForTimeout(800);
      await page.locator("#guide .offer .what").click();
      await lookAround(page, [LARGE, ...windows], "its slips");
      await lookCloser(page, "its slips");
    });
  }

  test("the visitor's own words fit into every window, also when they are long", async (t) => {
    for (const words of [
      "I want to dance at my granddaughter's wedding",
      "Ich will wieder Spaziergänge mit meinen Urgroßenkelkindern machen",
    ]) {
      const { open, step } = gate();
      world.sites.model.when(words, step);
      const page = await openPage(t, world.sites);
      await page.locator("#say").fill(words);
      await page.keyboard.press("Enter");
      await scene(page, "listening");
      await lookAround(page, WINDOWS, "while the AI reads");
      await lookCloser(page, "while the AI reads");
      open();
      const later = await openPage(t, world.sites, {
        kept: visitWith([
          { quote: words, question: "knee-kneel" },
          { quote: words, closest: ["knee-walk"] },
        ]),
        place: SCENES.heard,
      });
      await lookAround(
        later,
        WINDOWS.filter(([width]) => width >= 360),
        "as a goal",
      );
    }
  });

  test("a long caption is cut, the word at its end is easy to hit in every window, and nothing in it has to be moved", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith(GOALS), place: SCENES.answer }),
      short = "You are welcome.";
    await answered(page);
    // No desk has anything to say to these words, and the guide answers by itself.
    for (const [words, text] of Object.entries({
      "Thank you, that is kind.": short,
      "Thank you, that is good to know.":
        `Take your time with it, ${"and read it again tomorrow with somebody who knows you well, ".repeat(5)}because two see more than one. ` +
        `Take the page along when you see your surgeon, ${"or a list of your own with all that you want to ask, ".repeat(5)}because it is easier to ask when the words are already there.`,
    })) {
      world.sites.model.when(words, () => ({ text }));
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.locator("#guide-box").fill(words);
      await page.keyboard.press("Enter");
      const whole = await page
        .locator(".voice p", { hasText: text.slice(0, 16) })
        .last()
        .textContent(); // two sentences at most (shared/agents/caption.js)
      assert.ok(text.startsWith(whole), whole);
      await caption(page);
      const cut = [];
      for (const [width, height] of WINDOWS) {
        await lookAround(page, [[width, height]], `a caption of ${text.length} letters`);
        const { more, said, over } = await page.locator("#guide .caption").evaluate((all) => {
          const line = all.querySelector(".sub"),
            more = line.querySelector("button")?.textContent ?? "";
          return {
            more,
            said: line.textContent.slice(0, line.textContent.length - more.length),
            over: [all.scrollWidth - all.clientWidth, all.scrollHeight - all.clientHeight],
          };
        });
        assert.equal(more, said.trim() === whole ? "" : "more", `at ${width} by ${height} it says: ${said}`);
        assert.ok(Math.max(...over) <= 0, `${over} pixels of it are out of sight at ${width} by ${height}`);
        if (more) cut.push([width, height]);
      }
      // Two tall tablets and the three largest screens have room for all of it.
      if (text === short) assert.deepEqual(cut, []);
      else assert.ok(cut.length >= WINDOWS.length - 5, `it is cut only at ${cut.join(" and ")}`);
    }
  });

  test("with letters twice as large a caption and the buttons below it are whole, and nothing in it has to be moved", async (t) => {
    const page = await openPage(t, world.sites, {
      width: 390,
      height: 844,
      kept: visitWith(GOALS),
      place: SCENES.answer,
      before: (page) => lettersOf(page, 32),
      expected: /Failed to load resource/,
    });
    await answered(page);
    for (const [words, reply, says] of [
      [
        "Thank you, that is really good to know.",
        {
          text: `Take your time with it, ${"and read it again tomorrow with somebody who knows you well, ".repeat(5)}because two see more than one.`,
        },
        "Take your time",
      ],
      ["Thank you, that is really kind.", { status: 429, says: "3040: no capacity" }, "busy just now"],
      [
        "Thank you, that is really kind of you.",
        { status: 429, says: "3036: daily free allocation" },
        "allowance for today is used up",
      ],
    ]) {
      world.sites.model.when(words, () => reply);
      await page.locator("#guide-box").fill(words);
      await page.keyboard.press("Enter");
      await page.locator(".voice p", { hasText: says }).waitFor({ state: "attached" });
      await caption(page);
      for (const [width, height] of PHONES) {
        await lookAround(page, [[width, height]], `"${says}"`);
        const over = await page
          .locator("#guide .caption")
          .evaluate((all) => [all.scrollWidth - all.clientWidth, all.scrollHeight - all.clientHeight]);
        assert.ok(Math.max(...over) <= 0, `"${says}": ${over} pixels are out of sight at ${width} by ${height}`);
      }
    }
  });

  test("the visitor's words are the poster: a sentence is a line, lines don't touch, and people listen", async (t) => {
    // Wishes: an AI reads those. A question such as "Will I be able to kneel again?" the page answers at once. And more than
    // 70 letters: fewer get larger ones, and then the sentences follow each other in one line.
    const said = {
      "They've offered me a new knee. I'd like to kneel in my own garden again.": [
        "They've offered me a new knee.",
        "I'd like to kneel in my own garden again.",
      ],
      "Dr. Smith says I need a new hip. I'd like to put on my own socks again.": [
        "Dr. Smith says I need a new hip.",
        "I'd like to put on my own socks again.",
      ],
      "I'm 72. I live alone. I garden. I walk the dog. I climb stairs. I kneel. I dance. Will all of that come back after the operation?":
        null,
    };
    for (const [words, lines] of Object.entries(said)) {
      for (const [width, height] of [
        [1440, 900],
        [390, 844],
        [390, 664],
        [844, 390],
      ]) {
        const { open, step } = gate();
        world.sites.model.when(words, step);
        const page = await openPage(t, world.sites, { width, height });
        await page.locator("#say").fill(words);
        await page.keyboard.press("Enter");
        await scene(page, "listening");
        await settled(page);
        const at = `${words.slice(0, 12)} at ${width} by ${height}`;
        const { spans, space } = await page.locator("#listening h1").evaluate((title) => {
          const { lineHeight, fontSize } = getComputedStyle(title.querySelector("q"));
          return {
            spans: [...title.querySelectorAll("span")].map((one) => one.textContent.trim()),
            space: parseFloat(lineHeight) / parseFloat(fontSize),
          };
        });
        assert.equal(spans.join(" "), words, at);
        if (lines && width >= 844) assert.deepEqual(spans, lines, at);
        assert.ok(space >= 1.05, at);
        assert.ok((await peopleIn(page)) >= CROWD, `${at}: ${await peopleIn(page)} pixels of people`);
        open();
      }
    }
  });

  test("in every window the panels are whole and clear, and their controls easy to hit", async (t) => {
    const words = "Has anybody found out how to kneel again?",
      request = "What helps people kneel down and get up again after a new knee replacement?";
    const there = "I'm going to have it done in Derby. How did it go there?",
      { model } = world.sites;
    model.when(words, ({ tools, last }) =>
      last.role === "user" && tools.includes("evidence") ? { tool: "evidence", input: { request } } : null,
    );
    model.when(there, ({ tools, last }) =>
      last.role === "user" && tools.includes("my_hospital_desk")
        ? { tool: "my_hospital_desk", input: { request: "How did kneeling go there?" } }
        : null,
    );
    const page = await openPage(t, world.sites, { kept: visitWith(GOALS), place: SCENES.answer });
    await answered(page);
    const panels = {
      tries: () => page.locator("#answer .whom [data-trait]").first().click(),
      setup: () => page.locator("#ai").click(),
      asked: () => page.locator("#asked").click(),
      request: async () => {
        await write(page, words);
        await page.keyboard.press("Enter");
      },
      "guide-all": async () => {
        await caption(page);
        await page.getByRole("button", { name: "Everything said so far" }).click();
      },
      which: async () => {
        await page.locator("#guide-box").fill(there);
        await page.keyboard.press("Enter");
        await page.locator("dialog.which .names button").nth(1).waitFor();
      },
    };
    for (const [name, open] of Object.entries(panels)) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await open();
      await page.locator(`dialog.${name}[open]`).waitFor();
      await lookAround(page, WINDOWS, name);
      await lookCloser(page, name);
      await page.keyboard.press("Escape");
    }
  });

  test("people are in sight in the first look of the first screen, of an answer and of the pain behind it", async (t) => {
    const first = await openPage(t, world.sites);
    const [later, pain, offered] = await Promise.all(
      [[SCENES.answer], [SCENES.pain], [SCENES.answer, { told: [["alone", "I live alone"]] }]].map(([place, told]) =>
        openPage(t, world.sites, { kept: visitWith(GOALS, told), place }),
      ),
    );
    await answered(later);
    await pain.locator("#pain .stand").waitFor();
    await offered.locator("#guide .offer").waitFor();
    for (const [width, height] of [
      [1440, 900],
      [1920, 1080],
      [1366, 650],
      [1280, 600],
      [1024, 768],
      [768, 1024],
      [390, 844],
      [390, 664],
      [360, 640],
      [844, 390],
      [720, 450],
    ]) {
      for (const [name, page] of Object.entries({ first, later, pain, offered })) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(120);
        await settled(page);
        const least = height < 460 ? 60 : CROWD; // on a phone on its side there is little of anything
        assert.ok((await peopleIn(page)) >= least, `${name}, ${width} by ${height}: ${await peopleIn(page)} pixels`);
        const wide = await page.evaluate(
          () => document.querySelector("main > section:not([hidden]) .stand").offsetWidth,
        );
        assert.ok(wide >= width * 0.4, `${name}, ${width} by ${height}: people have ${wide} pixels from side to side`);
      }
    }
  });

  test("on the smallest phones the bar hides nobody whose knee hurts less, and in Chinese no button at the top is torn", async (t) => {
    await Promise.all(
      ["en", "es", "zh"].map(async (code) => {
        const page = await openPage(t, world.sites, {
          width: 320,
          height: 568,
          kept: visitWith(["knee-kneel"]),
          place: SCENES.pain,
          before: (page) => remember(page, code),
        });
        await turned(page, code);
        await page.locator("#pain .whom:not(:empty)").waitFor();
        await settled(page);
        const [[people], [bar]] = [await boxes(page, "#pain .stand"), await boxes(page, "#guide")];
        assert.ok(
          people.height >= 110 && people.bottom <= bar.top + 1,
          `${code}: they stand from ${people.top} to ${people.bottom}, the bar begins at ${bar.top}`,
        );
        if (code !== "zh") return;
        const torn = await page.locator(".top button:visible").evaluateAll((all) =>
          all
            .filter((one) => {
              const words = document.createRange();
              words.selectNodeContents(one);
              const boxes = [...words.getClientRects()].filter(({ width }) => width > 1);
              return Math.min(...boxes.map(({ bottom }) => bottom)) <= Math.max(...boxes.map(({ top }) => top)); // one stands wholly below another
            })
            .map((one) => one.innerText),
        );
        assert.deepEqual(torn, []);
      }),
    );
  });

  test("however little is left of what was heard, people stand on the guide's bar", async (t) => {
    for (const [width, height] of [
      [1440, 900],
      [768, 1024],
      [390, 844],
    ]) {
      const page = await openPage(t, world.sites, {
        width,
        height,
        kept: visitWith(["knee-kneel", "knee-night"], { state: "heard" }),
        place: { scene: "heard" },
      });
      for (const left of [2, 1, 0]) {
        const [people] = await boxes(page, "#heard .stand"),
          [bar] = await boxes(page, "#guide");
        assert.ok(
          people.bottom >= bar.top - 1,
          `${left} goals at ${width} by ${height}: people end at ${people.bottom}, the bar begins at ${bar.top}`,
        );
        if (left) await page.getByRole("button", { name: "Not this" }).first().click();
      }
    }
  });

  test("below what was heard people show at least their heads above the guide's bar, or nothing, and whoever scrolls sees them whole", async (t) => {
    for (const goals of [["knee-kneel"], ["knee-kneel", "knee-night"], ["knee-kneel", "knee-night", "knee-walk"]]) {
      const page = await openPage(t, world.sites, {
        kept: visitWith(goals, { state: "heard" }),
        place: { scene: "heard" },
      });
      for (const [width, height] of [
        [1440, 900],
        [1366, 768],
        [1366, 650],
        [768, 1024],
        [390, 844],
        [360, 640],
      ]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(400);
        const { heads, feet, bar, ground } = await page.evaluate(() => {
          const stage = document.getElementById("stage"),
            { top, bottom } = stage.getBoundingClientRect(),
            topOf = (part) => document.querySelector(part).getBoundingClientRect();
          return {
            heads: top + parseFloat(/inset\(([\d.]+)/.exec(stage.style.clipPath)?.[1] ?? 0),
            feet: bottom,
            bar: topOf("#guide").top,
            ground: topOf("#heard .stand").bottom,
          };
        });
        const at = `${goals.length} goals at ${width} by ${height}: heads at ${heads}, feet at ${feet}, the bar at ${bar}, the ground ends at ${ground}`;
        assert.ok(heads >= bar - 1 || bar - heads >= 44, at);
        assert.ok(feet >= Math.min(ground, bar + 0.2 * (bar - heads)) - 1, `${at}. Somebody ends in mid-air`);
      }
      await page.close();
    }
  });

  test('"Is it a knee or a hip?" comes with its two answers, then whom it is for, and the guide\'s bar covers none of them', async (t) => {
    for (const [code, words] of Object.entries({
      en: "Mum can't get her socks on",
      es: "Mi madre no puede ponerse los calcetines",
      zh: "我妈妈自己穿不了袜子",
    })) {
      const page = await openPage(t, world.sites, {
        width: 360,
        height: 640,
        kept: visitWith([], { off: true }),
        before: (page) => remember(page, code),
      });
      if (code !== "en") await turned(page, code);
      await page.locator("#say").fill(words);
      await page.keyboard.press("Enter");
      await scene(page, "heard");
      for (const [width, height] of [
        [360, 640],
        [390, 844],
        [1366, 650],
        [1440, 900],
      ]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(400);
        const at = `${code}, ${width} by ${height}`,
          rows = await Promise.all(
            ["h1", ".huge button", ".for-whom p", ".for-whom button"].map((part) => boxes(page, `#heard ${part}`)),
          );
        const [title, joints, question, whom] = rows.map((row) => ({
            top: Math.min(...row.map(({ top }) => top)),
            bottom: Math.max(...row.map(({ bottom }) => bottom)),
          })),
          [bar] = await boxes(page, "#guide");
        assert.ok(
          title.bottom <= joints.top + 1 && joints.bottom <= Math.min(question.top, whom.top) + 1,
          `${at}: ${JSON.stringify([title, joints, question, whom])}`,
        );
        assert.ok(whom.bottom <= bar.top + 1, `${at}: the buttons end at ${whom.bottom}, the bar begins at ${bar.top}`);
      }
      const order = await page
        .locator("#heard")
        .evaluate((scene) =>
          [...scene.querySelectorAll("h1, .huge, .for-whom")].map((one) => one.className || one.tagName),
        );
      assert.ok(
        order.findIndex((one) => /huge/.test(one)) < order.findIndex((one) => /for-whom/.test(one)),
        `by ear: ${order}`,
      );
      await page.close();
    }
  });

  test("whoever comes back to the first screen sees at once how to go on, and nothing moves when they want to start again", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: SCENES.arrive });
    const inSight = async (name) => {
      const { y, height } = await page.getByRole("button", { name, exact: true }).boundingBox();
      return y >= 0 && y + height <= page.viewportSize().height;
    };
    for (const [width, height] of WINDOWS) {
      await page.setViewportSize({ width, height });
      await settled(page);
      for (const name of ["Go on where you were", "Start again"])
        assert.ok(await inSight(name), `${name} at ${width} by ${height}`);
      const { x, y, width: wide, height: high } = await page.getByRole("button", { name: "Start again" }).boundingBox();
      await page.mouse.click(x + wide / 2, y + high / 2);
      for (const name of ["Clear it", "Keep it"]) assert.ok(await inSight(name), `${name} at ${width} by ${height}`);
      assert.equal(await page.evaluate(() => scrollY), 0, `${width} by ${height}`);
      await page.getByRole("button", { name: "Keep it" }).click();
      await page.evaluate(() => scrollTo(0, 0));
      assert.equal(await page.evaluate(() => document.activeElement.textContent), "Start again");
    }
    for (const [width, height] of WINDOWS) {
      await page.setViewportSize({ width, height });
      await page.locator("#say").fill("I want to climb the stairs"); // whether that is still about her knee, the page asks there, too
      await page.keyboard.press("Enter");
      await page.waitForFunction(() => document.activeElement.id === "again-says");
      for (const name of ["Yes, go on", "No, start again"])
        assert.ok(await inSight(name), `${name} at ${width} by ${height}`);
    }
  });

  test("on a phone people step forward where they can be seen, also after a reload", async (t) => {
    const page = await openPage(t, world.sites, { path: "#knee-kneel", width: 390, height: 664 });
    await scene(page, "about");
    await page.getByRole("button", { name: "No, not at all" }).click();
    await page.waitForFunction(() => document.querySelector("#about .nth").textContent.startsWith("2"));
    assert.match(await textOf(page, "#about .same"), /^“No, not at all.” Before their new knee, \d+ of 100 people/);
    assert.ok((await peopleIn(page)) >= CROWD, `${await peopleIn(page)} pixels`);
    await page.reload();
    await ready(page);
    await page.waitForFunction(() =>
      document.querySelector("#about .same").textContent.startsWith("“No, not at all.”"),
    );
    assert.ok((await peopleIn(page)) >= CROWD);
  });

  test("when somebody switches to everyone, the switch stays under the finger and people where they stand", async (t) => {
    const visits = [["knee-kneel", "knee-night", "knee-transport"], ["hip-sudden"]]; // each is about one joint
    /** So many pixels of people there are at least in the answer, in windows of all kinds. */
    const least = {
      "1920x1080": 340,
      "1440x900": 300,
      "1440x760": 240,
      "1366x650": 170,
      "1280x720": 190,
      "1180x820": 280,
      "1024x768": 220,
      "834x1194": 330,
      "768x1024": 220,
      "390x844": 205,
      "844x390": 200, // on a phone the words above them say who is like the visitor, too
    };
    for (const [ids, start] of visits.flatMap((ids) => [
      [ids, 0],
      [ids, -1],
    ])) {
      const kept = visitWith(ids.slice(0, 2), { start });
      kept.visit.taps = visitWith(ids, { start, taps: { sex: "woman", disability: "yes" } }).visit.taps;
      const page = await openPage(t, world.sites, { kept, place: { scene: "sheet" } });
      for (const id of ids) {
        await goTo(page, { scene: "answer", question: id });
        await answered(page);
        let shown = 0; // which side of the switch
        for (const [size, enough] of [...Object.entries(least), ...Object.entries(least).slice(0, 4)]) {
          const [width, height] = size.split("x").map(Number),
            at = `${id} at ${size}, ${start ? "already true" : "not yet"}, ${shown ? "from everyone" : "to everyone"}`;
          await page.setViewportSize({ width, height });
          const people = await atRest(page, "#answer .stand");
          // Whoever can do it already hears what they could lose, too, and that takes a line or two.
          // On a phone they also give up room there, so that the next step shows whole above the bar (answer.css).
          const lines = size === "390x844" ? 47 : 35;
          assert.ok(people.height >= (start ? enough - lines : enough), `${at}: people have ${people.height} pixels`);
          const places = () => Promise.all(["#answer .switch", "#answer .stand"].map((part) => boxes(page, part)));
          const before = await places();
          shown = 1 - shown;
          await page
            .locator("#answer .switch button")
            .nth(shown)
            .evaluate((one) => one.click());
          await settled(page);
          assert.deepEqual(await places(), before, at);
        }
      }
    }
  });

  test("before any tap everyone's answer has no switch, and the next step stands on the page's left line, or beside the number where the window is wide and low", async (t) => {
    const kept = visitWith(["knee-kneel"]);
    kept.visit.taps = [];
    const page = await openPage(t, world.sites, { kept, place: { ...SCENES.answer, everyone: true } });
    await answered(page);
    assert.equal(await page.locator("#answer .switch").isVisible(), false);
    for (const [width, height] of WINDOWS) {
      await lookAround(page, [[width, height]], "everyone's answer");
      const [[next], [line], [sentence]] = await Promise.all(
        ["#answer .next .btn", "#name", "#answer .rest"].map((part) => boxes(page, part)),
      );
      const at = `${width} by ${height}`;
      // There the people have all the width below the sentence, and so the button stands where it is with a switch, too.
      if (width > 1248 && height <= 800)
        assert.ok(
          next.left > sentence.right && next.top < sentence.bottom,
          `${at}: the button begins at ${next.left}, the sentence ends at ${sentence.right}`,
        );
      else
        assert.ok(
          Math.abs(next.left - line.left) < 1,
          `${at}: the button begins at ${next.left}, the page's line is at ${line.left}`,
        );
      if (next.top >= sentence.bottom && next.top < sentence.bottom + 200)
        assert.ok(next.top - sentence.bottom >= 8, `${at}: ${next.top - sentence.bottom} pixels below the sentence`);
    }
  });

  test("however much was asked, the name at the top stands in one line or two", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith(GOALS), place: SCENES.answer });
    await answered(page);
    await page.locator("#asked").evaluate((button) => {
      button.replaceChildren(
        ...["256\u00A0desks, ", "12\u00A0websites"].map((text) =>
          Object.assign(document.createElement("span"), { textContent: text }),
        ),
      );
    });
    for (const [width, height] of WINDOWS) {
      await lookAround(page, [[width, height]], "after many questions");
      const lines = await page.locator("#name").evaluate((name) => {
        const words = document.createRange();
        words.selectNodeContents(name);
        return new Set([...words.getClientRects()].map(({ top }) => Math.round(top / 6))).size;
      });
      assert.ok(lines <= 2, `${lines} lines at ${width} by ${height}`);
    }
  });

  test("the switch has room for every figure there can be", async (t) => {
    const page = await openPage(t, world.sites, {
      width: 1440,
      height: 900,
      kept: visitWith(["knee-kneel"]),
      place: { scene: "answer", question: "knee-kneel" },
    });
    await answered(page);
    for (const figures of [
      ["94", "90"],
      ["Fewer than 1", "48"],
      ["More than 99", "More than 99"],
    ]) {
      await page.locator("#answer .switch b").evaluateAll(
        (all, figures) =>
          all.forEach((one, i) => {
            one.textContent = figures[i];
          }),
        figures,
      );
      await lookAround(page, WINDOWS, figures.join(" and "));
    }
  });

  test("in every language each half of the switch is a name and a line below it, also on a small phone", async (t) => {
    for (const code of ["en", "es", "zh"]) {
      const page = await openPage(t, world.sites, {
        kept: visitWith(["knee-night"]),
        place: { scene: "answer", question: "knee-night" },
        before: (page) => remember(page, code),
      });
      await answered(page);
      await turned(page, code);
      await page.locator("#answer .switch b").evaluateAll((all) =>
        all.forEach((one) => {
          one.textContent = "94";
        }),
      );
      for (const width of [353, 360, 375, 385, 390, 430, 768, 1130, 1280, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        const lines = await page
          .locator("#answer .switch button > span")
          .evaluateAll((all) =>
            all.map((one) => Math.round(one.offsetHeight / parseFloat(getComputedStyle(one).lineHeight))),
          );
        assert.deepEqual(lines, [1, 1, 1, 1], `${width} pixels wide, ${code}`);
      }
    }
  });

  // The hundred are the answer. Whatever else there is to say, they stay large.
  for (const joint of ["knee", "hip"]) {
    test(`the hundred stay large in the answer to every question about a ${joint}`, async (t) => {
      const ids = catalogue.questions.filter((question) => question.joint === joint).map(({ id }) => id);
      const longest = { disability: "yes", anxious: "yes", conditions: "2+", long: "yes" };
      // Somebody who can do it already hears two things at once.
      for (const start of [0, -1]) {
        const kept = visitWith(ids.slice(0, 6), { start });
        kept.visit.taps = visitWith(ids, { start, taps: longest }).visit.taps;
        const page = await openPage(t, world.sites, { kept, place: { scene: "sheet" } });
        for (const id of ids) {
          await goTo(page, { scene: "answer", question: id });
          await answered(page);
          assert.ok((await peopleIn(page)) >= 300, `${id}: ${await peopleIn(page)} pixels`);
          assert.deepEqual(await faultsOf(page), [], id);
        }
      }
    });
  }

  // On the reader's own black, the black figures of those who are counted would vanish, and the white
  // outlines of the others would look like the ones who are meant.
  test("in the colours of a contrast theme a count can't be misread, and every field has an outline", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel", "knee-night"]),
      place: { scene: "sheet" },
      forcedColors: "active",
      colorScheme: "dark",
    });
    const figures = "#sheet .table .goals img.deep";
    await page.waitForFunction((which) => document.querySelectorAll(which).length === 2, figures);
    // Found and looked at in one go, because the sheet may be drawn again meanwhile.
    const behind = (images) =>
      page.evaluate(
        (which) => [...document.querySelectorAll(which)].map((one) => getComputedStyle(one).backgroundColor),
        images,
      );
    assert.deepEqual(await behind(figures), Array(2).fill("rgb(255, 255, 255)"));
    await goTo(page, { scene: "answer", question: "knee-kneel" });
    await answered(page);
    const grounds = new Set(await behind("#levels img"));
    assert.ok(
      grounds.size === 1 && !grounds.has("rgb(0, 0, 0)") && !grounds.has("rgba(0, 0, 0, 0)"),
      [...grounds].join(),
    );
    // What is chosen wears the colours that the theme has for it. A picture has a tick instead.
    const chosen = () =>
      page.evaluate(() => {
        const look = (one) => {
          const { backgroundColor, color } = getComputedStyle(one);
          return `${color} on ${backgroundColor}`;
        };
        const probe = document.body.appendChild(document.createElement("i"));
        probe.style.cssText = "forced-color-adjust: none; color: HighlightText; background: Highlight";
        return [...document.querySelectorAll('[aria-pressed="true"]:not(.tile)')]
          .filter((one) => one.checkVisibility())
          .map((one) => `${one.textContent}: ${look(one) === look(probe)}`);
      });
    await page.locator("#compare .set").first().waitFor();
    await page.locator("#answer .whom [role=button]").first().click();
    const four = await chosen();
    assert.ok(four.length === 4 && four.every((one) => one.endsWith(": true")), four.join("\n")); // the switch, the same people in a row among others and among the wider groups, and the answer that led here
    await page.keyboard.press("Escape");
    await page.locator("#ai").click();
    const open = await page
      .locator("#guide-box, .setup .field :is(input, select)")
      .evaluateAll((all) =>
        all.filter((one) => parseFloat(getComputedStyle(one).borderTopWidth) < 2).map((one) => one.id || one.name),
      );
    assert.deepEqual(open, []);
  });

  test("the wall of pictures has no gap, nobody twice, and no feet behind the bar", async (t) => {
    for (const joint of ["knee", "hip"]) {
      const page = await openPage(t, world.sites);
      await page.getByRole("button", { name: `My ${joint}` }).click();
      await scene(page, "pictures");
      const people = await page.locator(".tile img").evaluateAll((all) => all.map((one) => one.src));
      assert.equal(people.length, 12);
      assert.equal(new Set(people).size, 12, `somebody stands there twice for a ${joint}`);
      for (const [width, height] of [
        [1440, 900],
        [1920, 1080],
        [1024, 768],
        [834, 1194],
        [768, 1024],
        [540, 720],
        [390, 844],
      ]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(150);
        const tiles = await boxes(page, ".tile");
        const across = tiles.filter(({ top }) => top === tiles[0].top).length;
        assert.equal(
          tiles.length % across,
          0,
          `${tiles.length % across} pictures alone in the last row at ${width} by ${height}`,
        );
        if (width < 1440) continue;
        const [bar] = await boxes(page, "#pictures .foot"),
          feet = (await boxes(page, ".tile img")).map(({ bottom }) => bottom);
        assert.ok(
          Math.max(...feet) <= bar.top + 1,
          `the bar hides ${Math.round(Math.max(...feet) - bar.top)} pixels of somebody's feet at ${width} by ${height}, ${joint}`,
        );
      }
    }
  });
}
