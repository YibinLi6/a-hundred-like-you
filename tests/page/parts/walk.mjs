// One visit from the first screen to the sheet, the way different people go through it.

import assert from "node:assert/strict";
import test from "node:test";
import { tabTo } from "../helpers/ears.mjs";
import { answerRequest, askHere, letter } from "../helpers/offers.mjs";
import {
  answerWith,
  caption,
  openPage,
  ready,
  scene,
  textOf,
  titleOf,
  untilNextClick,
  wayOn,
  write,
} from "../helpers/window.mjs";
import { facts, questions, visitWith } from "../helpers/visits.mjs";

const KNEELING = { scene: "answer", question: "knee-kneel" };

/** Waits until the desks have answered and the result stands. */
export const answered = (page) => page.locator("#answer:not([hidden]):not(.asking) .whom:not(:empty)").waitFor();
/** Waits for what comes a moment after the number, too: the line about the pain, what the missing people could change, why there are so many hospitals, and the page's own letters. */
export async function wholeAnswer(page) {
  await answered(page);
  const {
    place: { question },
  } = await page.evaluate(() => history.state);
  await page.waitForFunction(
    (hasMissing) => {
      const pain = document.querySelector("#answer .pain"),
        missing = document.querySelector("#limits .points li[hidden]"),
        many = document.getElementById("many");
      return (
        (pain.hidden || !pain.classList.contains("later")) &&
        !(hasMissing && missing) &&
        (many.hidden || many.children.length > 1)
      );
    },
    `${question}-if-worse` in facts,
  );
  await page.evaluate(() => document.fonts.ready.then(() => {}));
}

export function walk(world) {
  test("somebody without a mouse gets from the first screen to a printed sheet", async (t) => {
    const page = await openPage(t, world.sites, {
      before: (page) =>
        page.addInitScript(() => {
          window.printed = 0;
          window.print = () => {
            window.printed += 1;
          };
        }),
    });
    const press = async (name, key = "Enter") => {
      await tabTo(page, name);
      await page.keyboard.press(key);
    };
    const lands = async (id) => {
      await scene(page, id);
      assert.equal(
        await page.evaluate(() => document.activeElement.tagName),
        "H1",
        `the focus is not on the title of ${id}`,
      );
    };
    await press("My knee");
    await lands("pictures");
    await press(questions.get("knee-kneel").name, " ");
    await press(questions.get("knee-night").name, " ");
    await press("Go on");
    await lands("about");
    for (const answer of ["No, not at all", "Every night", "Yes", "A woman"]) {
      await press(answer);
      await page.waitForFunction((answer) => !document.activeElement.textContent.includes(answer), answer);
    }
    await lands("answer");
    await answered(page);
    await press("Next: sleep");
    await answered(page);
    await press("Make a page for my appointment");
    await lands("sheet");
    await press("Print");
    assert.equal(await page.evaluate(() => window.printed), 1);
  });

  test("the example of docs/PRODUCT.md shows the numbers that were counted without this page", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"], { taps: { sex: "woman", disability: "yes" } }),
      place: KNEELING,
    });
    await answered(page);
    assert.match(await titleOf(page), new RegExp(`^${facts.example.value} of 100 people like you could kneel`));
    const info = await textOf(page, "#answer .info");
    for (const id of ["example-people", "example-low", "example-high"])
      assert.ok(info.includes(facts[id].text), `${id} is not in: ${info}`);
    assert.equal(
      await textOf(page, "#answer .switch"),
      `People like you ${facts.example.value} of 100 Everyone ${facts["knee-kneel-everyone"].value} of 100`,
    );
    await page
      .locator("#answer .switch")
      .getByRole("button", { name: /^Everyone/ })
      .click();
    assert.match(await titleOf(page), new RegExp(`^${facts["knee-kneel-everyone"].value} of 100 people`));
    assert.ok((await textOf(page, "#answer .info")).includes(facts["knee-kneel-people"].text));
    assert.match(await textOf(page, "#asked"), new RegExp(`\\b${facts.desks.text} websites, one for each hospital$`));
  });

  test("an answer about the visitor can be tried differently right in the sentence", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"], { taps: { sex: "woman", disability: "yes" } }),
      place: KNEELING,
    });
    await answered(page);
    const before = await titleOf(page);
    await page.locator('#answer .whom [data-trait="now"]').click();
    const tries = page.locator("#answer dialog.tries");
    assert.equal(await tries.locator('[aria-pressed="true"]').innerText(), "No, not at all");
    await page.keyboard.press("Escape");
    assert.equal(await tries.isVisible(), false);
    assert.equal(await titleOf(page), before);
    await page.locator('#answer .whom [data-trait="now"]').click();
    await tries.getByRole("button", { name: "Yes, easily" }).click();
    await page.waitForFunction(
      (before) => document.querySelector("#answer h1").innerText.replace(/\s+/g, " ").trim() !== before,
      before,
    );
    // Who can kneel already has something to lose, and the page says how many did.
    assert.match(
      await textOf(page, "#answer .still"),
      /^You can do this now\. Afterwards, \d+ of 100 people like you could not/,
    );
    assert.equal(await page.evaluate(() => document.activeElement.dataset.trait), "now");
  });

  test("a wider group is one tap away under the limits, and whoever turns the tablet keeps their place on the keyboard", async (t) => {
    const page = await openPage(t, world.sites, {
      width: 1440,
      height: 900,
      kept: visitWith(["knee-kneel"], { taps: { sex: "woman", disability: "yes" } }),
      place: KNEELING,
    });
    await answered(page);
    const groups = page.locator("#limits .groups button");
    const rows = (await groups.allInnerTexts()).map((text) => text.replace(/\s+/g, " "));
    assert.equal(rows.length, 4);
    assert.ok(
      rows[0].startsWith(`${facts["example-people"].text} women with a disability`) &&
        rows[0].endsWith(facts.example.text),
      rows[0],
    );
    assert.ok(rows[2].startsWith(facts["example-could-not-kneel"].text), rows[2]);
    assert.ok(
      rows[3].startsWith(facts["knee-kneel-people"].text) && rows[3].endsWith(facts["knee-kneel-everyone"].text),
      rows[3],
    );
    assert.equal(await groups.first().getAttribute("aria-pressed"), "true");
    await groups.nth(2).focus();
    await page.keyboard.press("Enter");
    const [figure] = /\d+ of 100$/.exec(rows[2]);
    await page.waitForFunction(
      (figure) => document.querySelector("#answer h1").innerText.replace(/\s+/g, " ").trim().startsWith(figure),
      figure,
    );
    assert.equal(await page.evaluate(() => document.activeElement.id), "answer-title");
    assert.ok((await textOf(page, "#answer .whom")).includes(facts["example-could-not-kneel"].text));
    await page.locator('#answer .whom [data-trait="now"]').focus();
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.trait), "now");
  });

  test("fewer goals bring fewer questions, and with none the way leads back to the pictures", async (t) => {
    const kept = visitWith(["knee-kneel", "knee-night"], { state: "heard" });
    kept.visit.taps = [];
    const page = await openPage(t, world.sites, { kept, place: { scene: "heard" } });
    const on = page.locator("#heard .foot .btn").first();
    assert.equal(await on.innerText(), "Yes, go on: 4 short questions");
    await page.getByRole("button", { name: "Not this" }).last().click();
    assert.equal(await on.innerText(), "Yes, go on: 3 short questions");
    await page.getByRole("button", { name: "Not this" }).click();
    assert.deepEqual(await page.locator("#heard .btn:visible").allInnerTexts(), ["Something else"]);
    await page.getByRole("button", { name: "Put it back" }).first().click();
    assert.equal(await on.innerText(), "Yes, go on: 3 short questions");
    await page.getByRole("button", { name: "Not this" }).click();
    await on.click();
    await scene(page, "pictures");
  });

  test("a goal left out takes its questions along, wherever the browser's own buttons lead", async (t) => {
    const kept = visitWith(["knee-kneel", "knee-night"], { state: "heard" });
    kept.visit.taps = [];
    const page = await openPage(t, world.sites, { kept, place: { scene: "heard" } });
    const asks = async (nth, words) => {
      await page.waitForFunction(
        (nth) => document.querySelector("#about:not([hidden]) .nth")?.textContent === nth,
        nth,
      );
      assert.ok((await titleOf(page)).startsWith(words), await titleOf(page));
    };
    const [kneeling, sleeping] = ["knee-kneel", "knee-night"].map(
      (id) => questions.get(id).nowQuestion.split(/(?<=\?)/)[0],
    );
    await page.getByRole("button", { name: "Yes, go on: 4 short questions" }).click();
    await asks("1 of 4", kneeling);
    await page.getByRole("button", { name: "No, not at all" }).click();
    await asks("2 of 4", sleeping);
    for (const id of ["about", "heard"]) {
      await page.goBack();
      await scene(page, id);
    }
    await page.getByRole("button", { name: "Not this" }).last().click();
    await page.goForward();
    await asks("1 of 4", kneeling);
    assert.equal(await textOf(page, '#about .ballot [aria-pressed="true"]'), "No, not at all");
    await page.goForward();
    await asks("1 of 2", "Do you consider yourself to have a disability?");

    await page.goBack();
    await page.goBack();
    await scene(page, "heard");
    await page.getByRole("button", { name: "Not this" }).click();
    for (const goOn of ["goForward", "reload"]) {
      await page[goOn]();
      await ready(page);
      await scene(page, "heard");
      assert.match(
        await textOf(page, "#heard"),
        /Left out: Kneel down and get up again Put it back Left out: Sleep without pain Put it back/,
      );
    }
  });

  test("whoever types that it is the other joint sees their goals for that one, and nothing leads back to the first", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel", "knee-stairs"], { off: true }),
      place: KNEELING,
    });
    await answered(page);
    await page.getByRole("button", { name: "Next: stairs" }).first().click();
    await page.waitForFunction(() => /stairs/.test(document.querySelector("#answer h1").textContent));
    await write(page, "Sorry, it's my hip, not my knee.");
    await page.locator("#guide-box").press("Enter");
    await scene(page, "heard");
    // Kneeling was tapped, and nobody with a new hip was asked about it.
    assert.deepEqual(await page.locator("#heard .band h2").allInnerTexts(), [questions.get("hip-stairs").name]);
    await page.goBack();
    await scene(page, "about");
    assert.ok(
      questions.get("hip-stairs").nowQuestion.startsWith(await titleOf(page)),
      "the way back leads to an answer about the knee",
    );
    await page.goBack();
    await scene(page, "heard");
  });

  test("whoever says in the middle of the questions that it is the other joint is asked no old one again", async (t) => {
    const kept = visitWith(["knee-kneel", "knee-night"], { state: "heard", off: true });
    kept.visit.taps = [];
    const page = await openPage(t, world.sites, { kept, place: { scene: "heard" } });
    const nth = (words) =>
      page.waitForFunction(
        (words) => document.querySelector("#about:not([hidden]) .nth")?.textContent === words,
        words,
      );
    await page.getByRole("button", { name: "Yes, go on: 4 short questions" }).click();
    for (const [i, answer] of ["No, not at all", "Every night"].entries()) {
      await nth(`${i + 1} of 4`);
      await page.getByRole("button", { name: answer }).click();
    }
    await nth("3 of 4");
    await write(page, "Sorry, it's my hip, not my knee.");
    await page.locator("#guide-box").press("Enter");
    await scene(page, "heard");
    for (const old of ["3 of 4", "2 of 4", "1 of 4"]) {
      await page.evaluate(
        () =>
          new Promise((there) => {
            addEventListener("popstate", () => setTimeout(there), { once: true });
            history.back();
          }),
      );
      assert.equal(await textOf(page, "#about .nth"), "1 of 3", `where ${old} was`);
      assert.ok(questions.get("hip-night").nowQuestion.startsWith(await titleOf(page)), await titleOf(page));
    }
    await untilNextClick(page); // the same place was clicked a moment ago
    await page.getByRole("button", { name: "Every night" }).click();
    await nth("2 of 3");
  });

  test("cards about the first joint are on no page of the other one", async (t) => {
    const taps = { "now:hip-stairs": questions.get("hip-stairs").levels[0] };
    const kept = visitWith(["knee-kneel", "knee-stairs"], { off: true, taps, cards: ["E01", "E08"] });
    const page = await openPage(t, world.sites, { kept, place: { scene: "heard" } });
    const marks = page.locator("#heard .brought");
    await marks.nth(1).waitFor();
    await write(page, "Sorry, it's my hip, not my knee.");
    await page.locator("#guide-box").press("Enter");
    await page.waitForFunction(
      (name) => [...document.querySelectorAll("#heard .band h2")].map((title) => title.innerText).join() === name,
      questions.get("hip-stairs").name,
    );
    assert.equal(await marks.count(), 0);
    await page.getByRole("button", { name: "Yes, show me how it went" }).click();
    await answered(page);
    await letter(page, "#help").waitFor(); // about the hip nobody has been asked yet
    const way = page.locator("#answer .down button", { hasText: "What might help?" });
    await page.waitForTimeout(3000);
    assert.equal(await page.locator("#guide .offer").isVisible(), false);
    assert.equal(await way.innerText(), "What might help?", "the guide offers nothing here, and no card is the knee's");
    await askHere(page, "#help");
    const cards = page.locator("#help article");
    await cards.first().waitFor();
    const count = await cards.count();
    assert.equal(await way.innerText(), `What might help? ${count} ${count === 1 ? "card" : "cards"}`);
  });

  test("where the other joint leaves no goal, the pictures for that joint are there", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"], { off: true }), place: KNEELING });
    await answered(page);
    await write(page, "It's my hip.");
    await page.locator("#guide-box").press("Enter");
    await scene(page, "pictures");
    assert.equal(await textOf(page, '#pictures .switch [aria-pressed="true"]'), "My hip");
    assert.ok(await page.locator('.tile[data-id="hip-socks"]').isVisible());
    assert.match(
      await caption(page),
      /^People with a new hip were not asked about kneeling\. What else matters to you\?/,
    );
  });

  test("a word about another joint takes nobody's number away", async (t) => {
    const kept = visitWith([{ quote: "kneel in my garden again after my new knee", question: "knee-kneel" }], {
      off: true,
    });
    const page = await openPage(t, world.sites, { kept, place: KNEELING });
    await answered(page);
    const number = await titleOf(page);
    const say = async (words, answer = async () => {}) => {
      await write(page, words);
      await page.locator("#guide-box").press("Enter");
      await answer();
      await page.waitForFunction(
        (words) => JSON.parse(sessionStorage.getItem("hundred-visit")).visit.words.at(-1) === words,
        words,
      );
      await caption(page);
    };
    await say("I had my hip done last year. Does that change anything?");
    assert.equal(await titleOf(page), number);
    // Our recovery desk knows that. It is asked only after a yes, and what came would take the number's place.
    await say("My sister had a new hip last year. How long was she in hospital?", () =>
      answerRequest(page, "Don't send"),
    );
    assert.equal(await titleOf(page), number);
  });

  test("an answer that still needs a tap asks for it first", async (t) => {
    const kept = visitWith(["knee-kneel", "knee-night"]);
    kept.visit.taps = kept.visit.taps.filter(([name]) => name !== "now:knee-night");
    const page = await openPage(t, world.sites, { kept, place: KNEELING });
    await answered(page);
    await page.getByRole("button", { name: "Next: sleep" }).first().click();
    await scene(page, "about");
    assert.equal(await textOf(page, "#about .nth"), "1 of 1");
    assert.ok(questions.get("knee-night").nowQuestion.startsWith(await titleOf(page)));
    await page.getByRole("button", { name: "Every night" }).click();
    await answered(page);
    assert.match(
      await titleOf(page),
      /^\d+ of 100 people like you had no knee pain in bed at night, or only on one or two nights/,
    );
    await page.goBack();
    await scene(page, "about");
    await page.goBack();
    await answered(page);
    assert.match(await titleOf(page), /could kneel/);
  });

  test("loading the page again loses nothing, and back leads back", async (t) => {
    const page = await openPage(t, world.sites);
    const titles = [];
    const again = async (id) => {
      const whole = id === "answer" ? () => wholeAnswer(page) : () => scene(page, id);
      await whole();
      await page.waitForFunction(() => !document.querySelector("main").innerText.includes("One moment."));
      titles.push(await titleOf(page));
      const before = await textOf(page, "main");
      await page.reload();
      await ready(page);
      await whole();
      await page
        .waitForFunction((length) => document.querySelector("main").innerText.length >= length, before.length)
        .catch(() => {});
      assert.equal(await textOf(page, "main"), before);
    };
    await page.getByRole("button", { name: "My hip" }).click();
    await scene(page, "pictures");
    await page.locator('.tile[data-id="hip-socks"]').click();
    await again("pictures");
    await page.getByRole("button", { name: "Go on", exact: true }).click();
    for (const answer of ["No, not at all", "No", "None of them"]) {
      await again("about");
      const title = await page.locator("#about h1").innerText();
      await page.getByRole("button", { name: answer, exact: true }).click();
      await page.waitForFunction(
        (title) => document.querySelector("main > section:not([hidden]) h1").innerText !== title,
        title,
      );
    }
    await again("answer");
    await page.getByRole("button", { name: "Make a page for my appointment" }).first().click();
    await again("sheet");
    for (const title of titles.slice(0, -1).reverse()) {
      await page.goBack();
      await page.waitForFunction(
        (title) =>
          document
            .querySelector("main > section:not([hidden]) h1")
            .innerText.replace(/\s+/g, " ")
            .trim()
            .startsWith(title.slice(0, 12)),
        title.startsWith("0") ? "" : title,
      );
    }
    await page.goBack();
    await scene(page, "arrive");
    assert.match(await textOf(page, "#again"), /You were here before, in this tab\. Go on where you were Start again/);
    await page.getByRole("button", { name: "Start again" }).click();
    await page.getByRole("button", { name: "Keep it" }).click();
    await page.getByRole("button", { name: "Go on where you were" }).click();
    await scene(page, "heard");
    assert.match(await textOf(page, "#heard"), /Here is what you chose/);
  });

  test("Start again takes two taps and leaves nothing behind", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel", { quote: "dance the polka", closest: ["knee-walk"] }]),
      place: { scene: "sheet" },
    });
    await scene(page, "sheet");
    await page.getByRole("button", { name: "Start again" }).click();
    await page.getByRole("button", { name: "Keep it" }).click();
    assert.match(await textOf(page, "#sheet .paper"), /dance the polka/);
    await page.getByRole("button", { name: "Start again" }).click();
    await page.getByRole("button", { name: "Clear it" }).click();
    await scene(page, "arrive");
    await ready(page);
    assert.equal(await page.locator("#again").isVisible(), false);
    assert.doesNotMatch(await page.evaluate(() => JSON.stringify(sessionStorage)), /polka|knee-kneel/);
    await page.goBack().catch(() => {});
    assert.doesNotMatch(await page.locator("body").innerText(), /polka/);
  });

  test("whoever has had the operation already is asked how it was just before it", async (t) => {
    const BEFORE = "Already had the operation? Please answer as it was just before it.";
    for (const [words, isDone] of [
      ["Day 20 after my new knee. I want to kneel in church again", true],
      ["I get my new knee in March. I want to kneel in church again", false],
    ]) {
      const page = await openPage(t, world.sites, { kept: visitWith([], { off: true }) });
      await page.locator("#say").fill(words);
      await page.keyboard.press("Enter");
      await scene(page, "heard");
      await wayOn(page).click();
      await scene(page, "about");
      const said = new Map();
      while (await page.locator("#about").isVisible()) {
        const title = await titleOf(page);
        said.set(title, await textOf(page, "#about .more"));
        await answerWith(page);
        await page.waitForFunction(
          (title) => document.querySelector("#about").hidden || document.querySelector("#about h1").innerText !== title,
          title,
        );
      }
      assert.ok(said.size > 2);
      for (const [title, more] of said)
        assert.equal(more.includes(BEFORE), isDone && title !== "Are you a woman or a man?", `${words}: ${title}`);
      await page.close();
    }
  });

  test("skipping every question still leads to an answer", async (t) => {
    const page = await openPage(t, world.sites, { path: "#knee-stairs" });
    for (let left = 5; left > 0 && (await page.locator("#about").isVisible()); left--) {
      const title = await page.locator("#about h1").innerText();
      await page.getByRole("button", { name: "Skip this one" }).press("Enter");
      await page.waitForFunction(
        (title) => document.querySelector("#about").hidden || document.querySelector("#about h1").innerText !== title,
        title,
      );
    }
    await answered(page);
    assert.match(await titleOf(page), /^\d+ of 100 people/);
    assert.equal(await page.locator("#answer .switch").isVisible(), false);
  });
}
