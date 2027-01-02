// The sheet for the appointment, on the screen and on paper.

import assert from "node:assert/strict";
import test from "node:test";
import { lettersOf } from "../helpers/looks.mjs";
import { boxes, openPage, ready, scene, textOf } from "../helpers/window.mjs";
import { facts, questions, visitWith } from "../helpers/visits.mjs";
import { remember } from "./languages.mjs";

const SHEET = { scene: "sheet" };
const KNEE = ["knee-kneel", "knee-night", "knee-walk", "knee-stairs", "knee-work", "knee-pain"];
const HIP = ["hip-socks", "hip-walk", "hip-shop", "hip-sudden", "hip-pain", "hip-wash"];
const DANCING = { quote: "dance at my granddaughter's wedding", closest: ["knee-walk"] };
/** The visitor of our example. */
const HER = { sex: "woman", disability: "yes" };

/** Waits until every goal with a figure has it, and nothing comes from the desks any more. */
async function whole(page, figures) {
  await scene(page, "sheet");
  await page.waitForFunction(
    (figures) => document.querySelectorAll("#sheet .table .paper img.deep").length === figures,
    figures,
  );
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const rest = () => setTimeout(resolve, 800);
        let timer = rest();
        new MutationObserver(() => {
          clearTimeout(timer);
          timer = rest();
        }).observe(document.querySelector("#sheet .table"), { childList: true, subtree: true });
      }),
  );
}

/** How many pages come out of the printer. */
export const pagesOf = (pdf) => (pdf.toString("latin1").match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length;
const idsOn = (page) =>
  page.locator("#sheet .table .asks > ul > li").evaluateAll((all) => all.map((one) => one.dataset.id));
/** What the sheet says. In print its apostrophes are curly ones, and here they are straight. */
const paperOf = (page) => textOf(page, "#sheet .table .paper").then((text) => text.replaceAll("’", "'"));
/** One question on the sheet, or one that waits below. */
const line = (page, id) => page.locator(`#sheet .table [data-id="${id}"]`);
/** "88 of 100 had less pain than before the operation. For 10 it was the same, and 2 had more pain." */
const lessPain = (joint) =>
  `${facts[`${joint}-pain-less`].text} had less pain than before the operation. For ${facts[`${joint}-pain-same`].value} it was the same, and ${facts[`${joint}-pain-more`].value} had more pain.`;

export function sheet(world) {
  for (const [name, all] of Object.entries({ knee: KNEE, hip: HIP })) {
    test(`one to six goals about a ${name} fit on one page of either size, in letters that can be read`, async (t) => {
      for (let n = 1; n <= 6; n++) {
        // The first is something they can do already, and from the third on one is something nobody was asked about.
        const goals = n < 3 ? all.slice(0, n) : [...all.slice(0, n - 1), { ...DANCING, closest: [`${name}-walk`] }];
        const page = await openPage(t, world.sites, {
          kept: visitWith(goals, {
            taps: { [`now:${all[0]}`]: questions.get(all[0]).levels.at(-1) },
            asked: all.slice(0, n),
          }),
          place: SHEET,
        });
        await whole(page, goals.length - (n < 3 ? 0 : 1));
        for (const format of ["A4", "Letter"])
          assert.equal(pagesOf(await page.pdf({ format })), 1, `${n} goals on ${format}`);
        await page.emulateMedia({ media: "print" });
        const points = await page
          .locator("#sheet .table .paper")
          .evaluate((paper) =>
            [".goals p", ".asks li p", ".fine"].map(
              (part) => parseFloat(getComputedStyle(paper.querySelector(part)).fontSize) * 0.75,
            ),
          );
        const [sentence, question, small] = points,
          [large, least] = n < 4 ? [11.5, 8.9] : n < 6 ? [10.4, 8.9] : [9.7, 8];
        assert.ok(
          sentence >= large && question >= large && small >= least,
          `${n} goals are printed at ${points.map((size) => size.toFixed(1)).join(", ")} points`,
        );
      }
    });
  }

  for (const letters of [16, 32]) {
    test(`what the page has left is room for writing, on A4 and on Letter, with letters of ${letters} pixels on the screen`, async (t) => {
      const page = await openPage(t, world.sites, {
        kept: visitWith(["knee-kneel", "knee-night"], { taps: HER }),
        place: SHEET,
        before: (page) => lettersOf(page, letters),
      });
      await whole(page, 2);
      await page.emulateMedia({ media: "print" });
      // The window stands in for what the margins leave of a page, in millimetres.
      for (const [width, height] of [
        [188, 275],
        [193.9, 257.4],
      ]) {
        await page.setViewportSize({
          width: Math.round((width * 96) / 25.4),
          height: Math.round((height * 96) / 25.4),
        });
        const [used, room] = await page.evaluate(() =>
          [document.querySelector("#sheet .table .paper"), document.querySelector("#sheet .table .answer-line")].map(
            (one) => (one.getBoundingClientRect().height * 25.4) / 96,
          ),
        );
        assert.ok(used <= height && used > height - 6, `${used.toFixed(1)} of ${height} mm are used`);
        assert.ok(room > 7, `an answer has ${room.toFixed(1)} mm`);
      }
    });
  }

  test("on a phone the sheet itself is in the first look, below the ways to take it along, and what changes it stands below", async (t) => {
    for (const [width, height] of [
      [390, 664],
      [390, 844],
      [360, 640],
      [320, 568],
    ]) {
      const page = await openPage(t, world.sites, {
        width,
        height,
        kept: visitWith(["knee-kneel", "knee-night"], { taps: HER }),
        place: SHEET,
      });
      await whole(page, 2);
      const [[paper], [bar], ways, [change]] = await Promise.all(
        ["#sheet .table > .paper", "#guide", "#sheet .do button", "#sheet .beneath .btn"].map((part) =>
          boxes(page, part),
        ),
      );
      const what = `${width}x${height}: ${JSON.stringify({ paper, bar, ways, change })}`;
      assert.ok(Math.min(paper.bottom, bar.top) - paper.top >= height / 3, what);
      assert.ok(ways.length >= 2 && ways.every(({ top, bottom }) => top > 0 && bottom <= paper.top), what);
      assert.ok(change.top >= paper.bottom, what);
      await page.close();
    }
  });

  for (const code of ["en", "es", "zh"]) {
    test(`${code}: in a low window Print stays beside the sheet while somebody reads it, and the last button comes at the end`, async (t) => {
      const page = await openPage(t, world.sites, {
        width: 1280,
        height: 600,
        kept: visitWith(["knee-kneel", "knee-night"], { taps: HER }),
        place: SHEET,
        before: (page) => (code === "en" ? null : remember(page, code)),
      });
      await whole(page, code === "en" ? 2 : 4); // in other languages the same sheet stands there in English, too
      const inSight = async (part, what) => {
        const [[button], [bar]] = [await boxes(page, part), await boxes(page, "#guide")];
        assert.ok(
          button.top >= 0 && button.bottom <= bar.top + 1,
          `${what}: ${button.top} to ${button.bottom}, and the bar begins at ${bar.top}`,
        );
      };
      for (const height of [600, 720, 768]) {
        await page.setViewportSize({ width: height === 768 ? 1366 : 1280, height });
        await page.evaluate(() => scrollTo(0, 500));
        await inSight("#sheet .takes .btn", `Print at ${height}`);
        await page.evaluate(() => {
          const end = [...document.querySelectorAll("#sheet .table .paper")].at(-1).getBoundingClientRect().bottom;
          scrollBy(0, end - document.getElementById("guide").getBoundingClientRect().top);
        });
        await inSight("#sheet .again button", `the last button at ${height}`);
      }
    });
  }

  test("a sheet that gets its figures while the printer has it fits on one page, too", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel", "knee-night"]),
      place: SHEET,
      before: (page) => page.emulateMedia({ media: "print" }),
    });
    await whole(page, 2);
    for (const format of ["A4", "Letter"]) assert.equal(pagesOf(await page.pdf({ format })), 1, format);
  });

  test("the longest sheet fits on one page, and one that needs a second says so before it is printed", async (t) => {
    // Six things somebody can do already: every one of them has more to say about it.
    const page = await openPage(t, world.sites, {
      kept: visitWith(KNEE, { start: -1, taps: HER, asked: KNEE }),
      place: SHEET,
    });
    await whole(page, 6);
    const warning = page
      .locator("#sheet")
      .getByText("This may need a second page. Leave something out to get it back on one.");
    for (const format of ["A4", "Letter"]) assert.equal(pagesOf(await page.pdf({ format })), 1, format);
    assert.equal(await warning.count(), 0);

    // What the visitor puts on the page stays there, also when it gets too long.
    const put = [];
    while (!(await warning.count())) {
      const waiting = page.locator("#sheet .table details");
      if ((await waiting.getAttribute("open")) === null) await waiting.locator("summary").click();
      put.push(await waiting.locator("li").first().getAttribute("data-id"));
      await waiting.locator("li button").first().click();
    }
    assert.ok(
      put.every((id) => id),
      "nothing was left to put on",
    );
    const on = await idsOn(page);
    assert.ok(put.every((id) => on.includes(id)));
    // The page is tried out a hair smaller than it is.
    assert.ok(pagesOf(await page.pdf({ format: "Letter" })) === 2 || put.length > 1);
    await line(page, put.at(-1))
      .getByRole("button", { name: /^Leave this out: / })
      .click();
    await warning.waitFor({ state: "detached" });
    assert.equal(pagesOf(await page.pdf({ format: "Letter" })), 1);
  });

  test("the sheet carries the visitor's own figure first, what became of the others, and how sure it is", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel", "knee-walk", "knee-shop", DANCING], { taps: HER }),
      place: SHEET,
    });
    await whole(page, 3);
    const paper = await paperOf(page),
      { example, "example-next": next, "example-last": last, "example-low": low, "example-high": high } = facts;
    assert.match(paper, /^For my appointment About a new knee/);
    assert.ok(
      paper.includes(
        `${example.value} of 100 people like me could kneel down and get up again with little or no difficulty. ${example.value + next.value} if you count those who found it harder. ${last.value} could not. Give or take a few: ${low.value} to ${high.value} of 100. Everyone: ${facts["knee-kneel-everyone"].value}. Counted from ${facts["example-people"].text} women with a disability`,
      ),
      paper,
    );
    assert.ok(
      paper.includes(questions.get("knee-shop").note),
      "what goes with a figure on the page is missing on paper",
    );
    // A figure that is about one point too low is still inside the range beside it. The page says so, and the paper need not.
    assert.match(questions.get("knee-walk").note, /about one point higher/);
    assert.ok(!paper.includes("about one point higher"), paper);
    assert.match(paper, /dance at my granddaughter's wedding[”"]? Nobody has counted this, so I am asking you\./);
    assert.match(paper, /These are other people's results, not a forecast for me\./);
    // Here the visitor speaks. Only a question can say "you", to the surgeon.
    for (const part of [".goals", ".all", "footer"])
      assert.doesNotMatch(
        (await textOf(page, `#sheet .table ${part}`)).replace(
          /so I am asking you|A Hundred Like You|if you count/g,
          "",
        ),
        /\byou\b/i,
      );
    // It is read in this order.
    const order = [
      "What matters to me",
      "Everyone with a new knee",
      "What I want to ask",
      "These are other people's results",
    ].map((words) => paper.indexOf(words));
    assert.ok(
      order.every((at, i) => at > (order[i - 1] ?? 0)),
      `it is read in another order: ${order}`,
    );
  });

  test("the little people on paper are black, grey and empty, as many as the sentences say", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"], { taps: HER }), place: SHEET });
    await whole(page, 1);
    const { example, "example-next": next, "example-last": last } = facts;
    for (const kind of ["deep", "flat"]) {
      const svg = decodeURIComponent(await page.locator(`#sheet .table img.${kind}`).getAttribute("src")),
        count = (part) => svg.match(part)?.length ?? 0;
      const drawn = {
        black: count(/<path paint-order="stroke" fill="#000000"/g),
        grey: count(/<path paint-order="stroke" fill="#9A9A9A"/g),
        empty: count(/<path paint-order="stroke" fill="#FFFFFF"/g),
      };
      assert.deepEqual(drawn, { black: example.value, grey: next.value, empty: last.value }, kind);
    }
  });

  test("less pain and what went wrong stand there once, for everyone", async (t) => {
    const everyone = async (goals, options) => {
      const page = await openPage(t, world.sites, { kept: visitWith(goals, options), place: SHEET });
      await whole(page, goals.length);
      return [await textOf(page, "#sheet .table .all"), await paperOf(page)];
    };
    for (const [joint, goal] of [
      ["knee", "knee-kneel"],
      ["hip", "hip-socks"],
    ]) {
      const [all] = await everyone([goal]);
      assert.ok(
        all.startsWith(
          `Everyone with a new ${joint} ${lessPain(joint)} What people said went wrong, of 100 (one person can have several):`,
        ),
        all,
      );
      for (const [id, words] of Object.entries({
        wound: "trouble with the wound",
        urine: "trouble passing water",
        allergy: "a reaction to a drug",
        bleeding: "bleeding",
        readmitted: "back in hospital",
        again: `another operation on the same ${joint}`,
      })) {
        assert.ok(all.includes(`${facts[`${joint}-${id}-everyone`].value} ${words}`), `${joint}: ${words} in ${all}`);
      }
    }
    // Whoever has pain as a goal has a figure of their own for it.
    const [all, paper] = await everyone(["knee-pain", "knee-kneel"]);
    assert.doesNotMatch(all, /pain/);
    assert.equal(paper.match(/had less pain than before the operation/g).length, 1);
    // And somebody without pain can't have less.
    const [, without] = await everyone(["knee-pain"], { start: -1 });
    assert.doesNotMatch(without, /had less pain|pain than before/);
  });

  test("a question is left out and put back on, and a reload remembers it", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel", "knee-night"], { asked: ["knee-kneel", "knee-night"] }),
      place: SHEET,
    });
    await whole(page, 2);
    const before = await idsOn(page);
    // The first stands there once for both goals, and "risks" is the page's own.
    assert.equal(before.length, new Set(before).size);
    for (const id of [before[0], "risks"]) {
      const words = await line(page, id).locator(".asks li p, p").first().innerText();
      await line(page, id)
        .getByRole("button", { name: `Leave this out: ${words}` })
        .press("Enter");
      assert.deepEqual(
        await idsOn(page),
        before.filter((one) => one !== id),
      );
      // The button moved with its question, and so did the keyboard. While nobody has opened the others, the line there says that it is gone.
      const isOpen = await page.locator("#sheet .table details").evaluate(({ open }) => open);
      assert.match(
        await page.evaluate(() => document.activeElement.computedName),
        isOpen ? /^Put it on: / : /^Left out\. \d+ more you could ask$/,
      );
      await page.reload();
      await ready(page);
      await whole(page, 2);
      assert.deepEqual(
        await idsOn(page),
        before.filter((one) => one !== id),
      );
      await page.locator("#sheet .table details summary").click();
      await line(page, id)
        .getByRole("button", { name: `Put it on: ${words}` })
        .click();
      assert.deepEqual(await idsOn(page), before);
    }
    assert.equal(pagesOf(await page.pdf({ format: "A4" })), 1);
  });

  test("somebody who lives alone gets that question, with one line of the recovery desk's advice", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel", "knee-night"], {
        words: ["I live alone and want to kneel and sleep"],
        cards: ["H04"],
        taps: HER,
      }),
      place: SHEET,
    });
    await whole(page, 2);
    assert.match(
      (await line(page, "H04").innerText()).replace(/\s+/g, " "),
      /^The first weeks I live alone\. What must be in place before you send me home, and who will arrange it\? The NHS says it is good to have an adult there to help for at least the first 24 hours after surgery\. Leave this out$/,
    );
    assert.equal(await page.locator("#sheet .table .asks li .fine").count(), 1);
  });

  test("that line and its source are about the visitor's own joint, also when the card begins with the other one", async (t) => {
    for (const [joint, says] of [
      ["hip", "With a new hip, don't lift anything heavy until your hospital says that you can."],
      ["knee", "With a new knee, the NHS says not to lift or move heavy things for the first 3 months."],
    ]) {
      const page = await openPage(t, world.sites, {
        kept: visitWith([`${joint}-shop`], { cards: ["H18"], taps: HER }),
        place: SHEET,
      });
      await whole(page, 1);
      assert.equal((await textOf(page, '#sheet .table [data-id="H18"] .fine')).replaceAll("’", "'"), says);
      assert.match(
        await paperOf(page),
        new RegExp(`Questions by an AI, from: NHS, Recovering from a ${joint} replacement\\b`),
      );
    }
  });

  /** The words that are taken along have to stand on the paper, all of them, in the same order. */
  async function isOnPaper(page, text) {
    const letters = (words) => words.replace(/[^\p{L}\d]/gu, "");
    const paper = letters(await page.locator("#sheet .table .paper").evaluate((one) => one.textContent));
    let at = 0;
    for (const line of text.split("\n").filter(Boolean)) {
      const found = paper.indexOf(letters(line), at);
      assert.ok(found >= 0, `"${line}" is not on the paper, or not there`);
      at = found;
    }
    for (const part of [
      "What people said went wrong",
      "It can be something small or something serious.",
      "What I want to ask",
      "not a forecast for me",
      "Counted from answers",
      "Made with",
    ])
      assert.ok(text.includes(part), `"${part}" is missing`);
  }

  test("on a computer the words of the sheet can be copied", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel", "knee-night"], { taps: HER, asked: ["knee-kneel", "knee-night"] }),
      place: SHEET,
      permissions: ["clipboard-read", "clipboard-write"],
    });
    await whole(page, 2);
    await page.getByRole("button", { name: "Copy the words" }).click();
    await page.getByText("The words are copied. Paste them where you want them.").waitFor();
    const text = (await page.evaluate(() => navigator.clipboard.readText())).replaceAll("\r\n", "\n");
    assert.match(text, /^For my appointment\nAbout a new knee, \d+ \w+ \d{4}\n\nWhat matters to me/);
    assert.ok(text.includes(`${facts.example.value} of 100 people like me could kneel down`));
    assert.match(text, /\n- What can go wrong: What is my own risk of these\?\n/);
    await isOnPaper(page, text);
  });

  test("on a phone its own menu gets the words of the sheet, and nothing else", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"], { taps: HER }),
      place: SHEET,
      width: 390,
      height: 844,
      hasTouch: true,
      isMobile: true,
      before: (page) =>
        page.addInitScript(() => {
          navigator.share = async (given) => {
            window.given = given;
          };
        }),
    });
    await whole(page, 1);
    assert.equal(await page.getByRole("button", { name: "Copy the words" }).count(), 0);
    assert.match(
      await textOf(page, "#sheet .takes"),
      /^Take this with you\. Save or share it Print One for the fridge, too We don't get a copy\./,
    );
    await page.getByRole("button", { name: "Save or share it" }).tap();
    const given = await page.evaluate(() => window.given);
    assert.deepEqual(Object.keys(given), ["text"]);
    await isOnPaper(page, given.text);
  });
}
