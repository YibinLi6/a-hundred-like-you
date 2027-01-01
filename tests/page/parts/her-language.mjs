// The second language: somebody writes in Punjabi or Urdu, the page stays English, and below the few sentences that matter
// the same ones stand in theirs. tests/page/her-language.test.mjs compares the sentences themselves.

import assert from "node:assert/strict";
import test from "node:test";
import { inRoot, readJson } from "../../../tools/files.mjs";
import { FIRST_WORDS } from "../fixtures/her-language.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { answerWith, boxes, openPage, scene, textOf, titleOf, wayOn } from "../helpers/window.mjs";
import { lettersOf } from "../helpers/looks.mjs";
import { remember, turned } from "./languages.mjs";
import { cutAtRest, lookAround, lookCloser } from "./looks.mjs";
import { answered } from "./walk.mjs";

const PROPOSE = "website_propose_goals";
const LARGE = { width: 1440, height: 900 },
  PHONE = { width: 390, height: 844 };
const WINDOWS = [
  [1440, 900],
  [1280, 720],
  [390, 844],
  [360, 640],
];
const KNEELING = { scene: "answer", question: "knee-kneel" };
const CODES = Object.keys(FIRST_WORDS);
const FROM_THE_RIGHT = ["ar", "ur"];
const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));

/** What the file of a language says for an English sentence. */
const linesOf = async (code) => (await import(`../../../sites/main/js/page/hers/${code}.js`)).default.sentences;

/** A visit that began with these words. `start` is how well they can do it now: 0 for not at all, 4 for easily. */
const begunIn = (code, { start = 0, question = "knee-kneel", ...more } = {}) =>
  visitWith([{ quote: FIRST_WORDS[code][0], question }], { off: true, start, ...more });

/** The second lines in sight: [{ text, lang, dir }]. */
const secondLines = (page) =>
  page
    .locator("main > section:not([hidden]) .hers, dialog[open] .hers")
    .evaluateAll((all) =>
      all
        .filter((one) => one.checkVisibility())
        .map((one) => ({ text: one.textContent, lang: one.lang, dir: getComputedStyle(one).direction })),
    );

async function speaks(page, code) {
  await page.locator("main > section:not([hidden]) .hers").first().waitFor();
  const lines = await secondLines(page);
  for (const { text, lang, dir } of lines) {
    assert.equal(lang, code, text);
    assert.equal(dir, FROM_THE_RIGHT.includes(code) ? "rtl" : "ltr", text);
  }
  assert.equal(await page.locator("html").getAttribute("lang"), "en", "the page itself stays English");
  assert.equal(
    await page.locator("main > section:not([hidden]) .made-by").count(),
    1,
    "each screen says once who translated it",
  );
  return lines.map(({ text }) => text);
}

export function herLanguagePart(world) {
  for (const code of ["pa", "ur"])
    for (const [what, window] of Object.entries({ "a large screen": LARGE, "a phone": PHONE }))
      test(`somebody writes in ${code === "pa" ? "Punjabi" : "Urdu"} on ${what}, and every sentence that matters is there in both languages`, async (t) => {
        const [words] = FIRST_WORDS[code],
          lines = await linesOf(code);
        world.sites.model.when(words, ({ tools, last }) =>
          last.role !== "tool" && tools[0] === PROPOSE
            ? {
                tool: PROPOSE,
                input: { joint: "knee", goals: [{ quote: words, question: "knee-kneel" }], unasked: [] },
              }
            : null,
        );
        const page = await openPage(t, world.sites, window);
        await page.locator("#say").fill(words);
        await page.keyboard.press("Enter");
        await scene(page, "heard");
        const heard = await speaks(page, code);
        assert.ok(heard.includes(lines["Can you kneel down and get up again?"]), heard.join("\n"));
        assert.match(await textOf(page, "#heard .band"), /Can you kneel down and get up again\?/);
        assert.match(
          await textOf(page, "#heard .made-by"),
          /^An AI translated this\. No person has checked it\./,
          "in English, too",
        );

        await wayOn(page).click();
        await scene(page, "about");
        assert.equal(await titleOf(page), "Can you kneel down and get up again now?");
        const asked = await speaks(page, code);
        for (const english of ["Can you kneel down and get up again now?", "No, not at all", "Yes, easily"])
          assert.ok(asked.includes(lines[english]), `${english}\n${asked.join("\n")}`);
        const count = Number((await textOf(page, "#about .nth")).split(" ").at(-1));
        for (let i = 1; i <= count; i += 1) {
          await page.waitForFunction(
            (nth) => document.querySelector("#about .nth").textContent === nth,
            `${i} of ${count}`,
          );
          assert.equal(
            await page.locator("#about .ballot .hers").count(),
            await page.locator("#about .ballot button").count(),
            "each answer is there in both",
          );
          await answerWith(page);
        }
        await answered(page);
        const told = await speaks(page, code),
          number = await textOf(page, "#answer .t-number");
        assert.match(told[0], new RegExp(`(?<!\\d)${number}(?!\\d)`), "the number is the one that stands there large");
        assert.match(told[0], /(?<!\d)100(?!\d)/);
        const others = (await textOf(page, "#answer .others")).match(/\d+/g);
        assert.deepEqual(told[1].match(/\d+/g), others, "and so are those of the others");
        assert.ok(told[1].endsWith(lines["It is what happened to other people, not a forecast for you."]), told[1]);

        await page.locator("#answer .switch button").last().click();
        await page.waitForFunction(
          (was) => document.querySelector("#answer .second .main").textContent !== was,
          told[0],
        );
        assert.match(
          await textOf(page, "#answer .second .main"),
          new RegExp(`(?<!\\d)${await textOf(page, "#answer .t-number")}(?!\\d)`),
          "it changes with the switch",
        );
        await page.reload();
        await answered(page);
        await speaks(page, code);
      });

  test("whoever writes in English gets no second line and loads none of it", async (t) => {
    const loaded = [];
    const page = await openPage(t, world.sites, {
      kept: visitWith([{ quote: "I want to kneel in the gurdwara again", question: "knee-kneel" }], { off: true }),
      place: KNEELING,
      before: (page) => page.on("request", (request) => loaded.push(request.url())),
    });
    await answered(page);
    assert.deepEqual(await secondLines(page), []);
    assert.deepEqual(
      loaded.filter((url) => /\/her-language|\/hers\/|hers\.css/.test(url)),
      [],
    );
  });

  test("when the whole page turns into Spanish, no second language stands on it", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: begunIn("pa"),
      place: KNEELING,
      before: (page) => remember(page, "es"),
    });
    await turned(page, "es");
    await answered(page);
    assert.deepEqual(await secondLines(page), []);
  });

  test("in all thirteen languages the number, its sentence in both, people and the next step are in the first look", async (t) => {
    for (const code of CODES) {
      for (const start of [0, 4]) {
        const page = await openPage(t, world.sites, { kept: begunIn(code, { start }), place: KNEELING });
        await answered(page);
        await speaks(page, code);
        for (const [width, height] of WINDOWS) {
          await page.setViewportSize({ width, height });
          await page.evaluate(() => scrollTo(0, 0));
          const at = `${code}, ${start ? "easily" : "not at all"}, ${width}x${height}`;
          assert.deepEqual(await cutAtRest(page), [], at);
          const [[bar], [sentence], [people], [sides], [next]] = await Promise.all(
            ["#guide", "#answer .second .main", "#answer .stand", "#answer .switch", "#answer .next .btn"].map((part) =>
              boxes(page, part),
            ),
          );
          const isLow = height < 700;
          const sizes = `the sentence has ${sentence.height} pixels, people have ${people.height}`;
          assert.ok(sentence.bottom <= people.top + 2, `${at}: the sentence ends at ${sentence.bottom}`);
          assert.ok(
            people.bottom <= bar.top + 2,
            `${at}: people end at ${people.bottom}, the bar begins at ${bar.top}`,
          );
          assert.ok(people.height >= (width < 500 ? 105 : 150), `${at}: people have ${people.height} pixels`);
          assert.ok(sides.bottom <= bar.top, `${at}: the switch ends at ${sides.bottom}`);
          if (width === 1440 && start === 0) {
            const [info] = await boxes(page, "#answer .info"); // who was counted stays beside the number, or the top right would be empty
            assert.ok(
              info.left > width / 2 && info.bottom <= sentence.top,
              `${at}: who was counted stands at ${info.left}, ${info.top}`,
            );
          }
          if (!isLow) assert.ok(next.bottom <= bar.top, `${at}: the next step ends at ${next.bottom}, ${sizes}`); // on the lowest phone it waits below, in English, too
        }
        await page.context().close();
      }
    }
  });

  test("a low laptop window keeps people above the guide's bar, also where the system's Urdu letters are wider", async (t) => {
    const page = await openPage(t, world.sites, { kept: begunIn("ur"), place: KNEELING, width: 1280, height: 720 });
    await answered(page);
    await speaks(page, "ur");
    await page.addStyleTag({ content: "#answer .second .hers { word-spacing: .3em !important; }" });
    assert.deepEqual(await cutAtRest(page), []);
    const [[people], [bar]] = [await boxes(page, "#answer .stand"), await boxes(page, "#guide")];
    assert.ok(people.bottom <= bar.top + 2, `people end at ${people.bottom}, the bar begins at ${bar.top}`);
    assert.ok(people.height >= 150, `people have ${people.height} pixels`);
  });

  for (const code of ["pa", "ur", "ta", "pl"])
    test(`${code}: in every window both languages are whole and clear, and the controls easy to hit`, async (t) => {
      for (const place of [KNEELING, { scene: "about", question: "knee-kneel" }, { scene: "heard" }]) {
        const kept = begunIn(code);
        if (place.scene !== "answer") kept.visit.taps = [];
        if (place.scene === "heard") kept.visit.goals[0].state = "heard";
        const page = await openPage(t, world.sites, { kept, place });
        await scene(page, place.scene);
        if (place.scene === "answer") await answered(page);
        await speaks(page, code);
        await lookAround(page, WINDOWS, `${code}, ${place.scene}`);
        await lookCloser(page, `${code}, ${place.scene}`);
      }
    });

  test("a word that is longer than its line never pushes the page sideways, whatever the font", async (t) => {
    const page = await openPage(t, world.sites, { kept: begunIn("ta"), place: KNEELING, width: 320, height: 568 });
    await answered(page);
    await speaks(page, "ta");
    await lettersOf(page, 32);
    // A wider font than the one of this computer, whichever that is.
    await page.addStyleTag({ content: "#answer .made-by > * { font-size: 3rem !important; }" });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  });

  test("the list of illnesses is there in both languages, and so is what stands below a question", async (t) => {
    const question = catalogue.questions.find(({ traits }) => traits.includes("conditions"));
    const kept = begunIn("pl", { question: question.id });
    kept.visit.taps = [];
    const page = await openPage(t, world.sites, { kept, place: { scene: "about", question: question.id } });
    await scene(page, "about");
    for (let i = 1; !(await page.locator("#about .conditions").count()); i += 1) {
      await page.waitForFunction((nth) => document.querySelector("#about .nth").textContent.startsWith(nth), `${i} of`);
      if (await page.locator("#about .conditions").count()) break;
      await answerWith(page);
    }
    const lines = await linesOf("pl"),
      { list } = catalogue.traits.conditions;
    await page.locator("#about .conditions .hers").first().waitFor();
    assert.deepEqual(
      await page.locator("#about .conditions .hers").allTextContents(),
      list.map((name) => lines[name]),
    );
    await lookAround(page, WINDOWS, "the list of illnesses");
  });

  test("the notice that our code has opened says it in their language, too, on its button as well", async (t) => {
    for (const [words, code, number] of [
      ["Od wczoraj boli mnie w klatce piersiowej", "pl", "999"],
      ["Ich möchte wieder knien, aber ich habe starke Schmerzen in der Brust", "de", "999"],
    ]) {
      const page = await openPage(t, world.sites, { kept: visitWith([], { off: true }), ...PHONE });
      await page.locator("#say").fill(words);
      await page.keyboard.press("Enter");
      const notice = page.locator("dialog.urgent[open]"),
        lines = await linesOf(code);
      await notice.locator("h2 .hers").waitFor();
      assert.equal(await notice.locator("h2 .hers").textContent(), lines["Call {1} now"].replace("{1}", number));
      assert.match(await textOf(page, "dialog.urgent h2"), new RegExp(`^Call ${number} now`));
      assert.equal(await notice.locator("button .hers").count(), 1);
      await lookAround(page, WINDOWS, `the notice, ${code}`);
    }
  });

  test("somebody who wrote in Punjabi first and then in English gets the notice in both", async (t) => {
    const page = await openPage(t, world.sites, { kept: begunIn("pa"), place: KNEELING, ...PHONE });
    await answered(page);
    await page.locator("#guide-box").fill("I have chest pain right now");
    await page.keyboard.press("Enter");
    const notice = page.locator("dialog.urgent[open]");
    await notice.locator("h2 .hers").waitFor();
    assert.equal(await notice.locator(".hers[lang=pa]").count(), 3, "the number, what to do, and the way on");
    assert.match(await notice.locator(".hers.t-lead").textContent(), /999/);
  });
}
