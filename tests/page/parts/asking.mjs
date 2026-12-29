// The list of what the visitor said, and the short questions that follow from it.

import assert from "node:assert/strict";
import test from "node:test";
import {
  answerWith,
  boxes,
  caption,
  openPage,
  scene,
  textOf,
  titleOf,
  untilNextClick,
  wayOn,
  withoutAi,
} from "../helpers/window.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { remember, turned } from "./languages.mjs";
import { answered } from "./walk.mjs";

const LIST = { place: { scene: "heard" } };
const STAYS = "Your answer stays on this page.";
const GOALS = [
  { quote: "kneel in my garden again", question: "knee-kneel" },
  { quote: "sleep through the night", question: "knee-night" },
  { quote: "climb the stairs to my flat", question: "knee-stairs" },
  { quote: "do my own shopping", question: "knee-shop" },
];
const PHONE = { hasTouch: true, isMobile: true };
/** Three goals and the joint, so that the guide has something to say about them and nothing to ask. */
const THREE = {
  en: "I'm getting a new knee. I want to kneel in my garden again, sleep through the night and climb the stairs.",
  es: "Me van a poner una rodilla nueva. Quiero volver a arrodillarme en mi jardín, dormir toda la noche y subir las escaleras.",
  zh: "我要换膝关节。我想重新在花园里跪下，想一觉睡到天亮，还想能上楼梯。",
};
/** A visit in which nothing has been answered yet. */
function fresh(goals, state = "heard") {
  const kept = visitWith(goals, { state });
  kept.visit.taps = [];
  return kept;
}
const inWindow = ({ top, bottom }, height) => top >= 0 && bottom <= height + 1;

export function asking(world) {
  test("the button on the list says how many questions come, and so many come", async (t) => {
    for (const [goals, count] of [
      [["knee-urine"], 1],
      [["knee-kneel"], 3],
      [["knee-kneel", "knee-night"], 4],
      [["hip-socks", "hip-stairs", "hip-pain"], 6],
    ]) {
      const page = await openPage(t, world.sites, { kept: fresh(goals), ...LIST });
      assert.equal(
        await wayOn(page).innerText(),
        `Yes, go on: ${count} short ${count === 1 ? "question" : "questions"}`,
      );
      await wayOn(page).click();
      for (let i = 1; i <= count; i += 1) {
        await page.waitForFunction(
          (nth) => document.querySelector("#about .nth").textContent === nth,
          `${i} of ${count}`,
        );
        await answerWith(page);
      }
      await answered(page);
      await page.goBack();
      await scene(page, "about");
    }
  });

  test("what needs no question says why, and what nobody was asked about leads to the page for the appointment", async (t) => {
    for (const [goals, reason] of [
      [["knee-wound"], "this number was"],
      [["knee-wound", "knee-bleeding"], "these numbers were"],
    ]) {
      const page = await openPage(t, world.sites, { kept: fresh(goals), ...LIST });
      assert.equal(await wayOn(page).innerText(), "Yes, show me how it went");
      assert.match(
        await textOf(page, "#heard .foot"),
        new RegExp(`No questions this time\\. Whatever people said before the operation, ${reason} much the same\\.$`),
      );
      await wayOn(page).click();
      await answered(page);
    }
    const kept = fresh([{ quote: "ride my motorbike", closest: [] }]);
    kept.visit.joint = "knee";
    const page = await openPage(t, world.sites, { kept, ...LIST });
    assert.equal(await wayOn(page).innerText(), "Make a page for my appointment");
    await wayOn(page).click();
    await scene(page, "sheet");
  });

  test("on a computer the list is in sight with both ways on, or the foot says how much is below it", async (t) => {
    for (const [width, height] of [
      [1440, 900],
      [1366, 650],
      [1024, 768],
    ]) {
      for (let n = 1; n <= GOALS.length; n += 1) {
        const page = await openPage(t, world.sites, { width, height, kept: fresh(GOALS.slice(0, n)), ...LIST });
        const [foot] = await boxes(page, "#heard .foot"),
          [bar] = await boxes(page, "#guide"),
          name = `${n} goals at ${width} x ${height}`;
        for (const box of await boxes(page, "#heard .foot .btn")) assert.ok(inWindow(box, bar.top), name);
        const covered = (await boxes(page, "#heard .band .said")).filter(({ bottom }) => bottom > foot.top + 1).length; // of the others only the picture is
        const below = page.locator("#heard .foot .words");
        assert.equal(await below.isVisible(), covered > 0, name);
        if (covered === 0) continue;
        assert.equal(await below.innerText(), `${covered} more below`, name);
        for (let left = covered - 1; left >= 0; left -= 1) {
          await below.click();
          if (left === 0) await below.waitFor({ state: "hidden" });
          else
            await page.waitForFunction(
              (text) => document.querySelector("#heard .foot .words").textContent === text,
              `${left} more below`,
            );
          await untilNextClick(page);
        }
        const [last] = await boxes(page, "#heard .band:last-child"),
          [under] = await boxes(page, "#heard .foot");
        assert.ok(last.bottom <= under.top + 1, name);
      }
    }
  });

  test("on a phone two goals and what comes next are in sight, and a longer list goes on below", async (t) => {
    for (let n = 1; n <= GOALS.length; n += 1) {
      const page = await openPage(t, world.sites, {
        width: 390,
        height: 844,
        ...PHONE,
        kept: fresh(GOALS.slice(0, n)),
        ...LIST,
      });
      const [bar] = await boxes(page, "#guide"),
        bands = await boxes(page, "#heard .band");
      assert.ok(
        bands.slice(0, 2).every((box) => inWindow(box, bar.top)),
        `${n} goals`,
      );
      if (n === 1)
        assert.equal(
          await page.locator("#heard .foot .words").isVisible(),
          false,
          "one goal, and it says that more are below",
        );
      assert.ok(
        (await boxes(page, "#heard .band h2")).every((box) => inWindow(box, bar.top)),
        `${n} goals: the last one is there, or its first words show that the list goes on`,
      );
      assert.equal(await wayOn(page).innerText(), `Yes, go on: ${[3, 4, 6, 8][n - 1]} short questions`);
      await page.locator("#heard .foot").scrollIntoViewIfNeeded();
      assert.deepEqual(await page.locator("#heard .foot .btn").allInnerTexts(), ["Something else"]);
    }
  });

  // The guide has just said what it heard, and the list is longer than the window. The bar at its foot is all
  // that stays in sight, so it has the button. But nobody goes on before they have seen what was heard. So the
  // bar takes a third of the window at most, and the first two goals stand above it, at least in the visitor's
  // own words. Without an AI the message has turned the page, and the line about the translation is there, too.
  for (const [code, words] of Object.entries(THREE))
    for (const hasAi of [true, false]) {
      test(`${code}: on a phone the first two goals and what comes next are in sight from the first moment, with${hasAi ? "" : "out"} an AI`, async (t) => {
        const page = await openPage(t, world.sites, {
          width: 390,
          height: 844,
          ...PHONE,
          before: hasAi ? (page) => remember(page, code) : withoutAi,
        });
        if (hasAi) await page.waitForFunction((code) => document.documentElement.lang === code, code);
        await page.locator("#say").fill(words);
        await page.keyboard.press("Enter");
        await scene(page, "heard");
        assert.ok((await caption(page)).length > 15);
        await page.waitForFunction((code) => document.documentElement.lang === code, code);
        assert.equal(await page.locator("#turned").isVisible(), !hasAi && code !== "en");
        assert.equal(await page.locator("#heard .band").count(), 3);
        for (const [width, height] of [
          [390, 844],
          [390, 664],
          [360, 640],
          [320, 568],
        ]) {
          await page.setViewportSize({ width, height });
          await page.evaluate(() => scrollTo(0, 0));
          await page.waitForTimeout(150);
          const [bar] = await boxes(page, "#guide"),
            [button] = await boxes(page, "#guide .guide-step .btn"),
            goals = await boxes(page, "#heard .band h2");
          const at = `${width}x${height}: ${JSON.stringify({ bar, button, goals })}`;
          assert.ok(await page.locator("#guide .caption").isVisible(), at);
          assert.ok(button.top >= bar.top && button.bottom <= height && button.height >= 56, at);
          assert.ok(bar.height <= height / 3 + 4, `${at}: the bar takes more than a third`);
          assert.ok(
            goals.slice(0, 2).every(({ top, bottom }) => top > 0 && bottom <= bar.top),
            `${at}: a goal is not in sight`,
          );
          await wayOn(page).click({ trial: true }); // nothing lies over it
        }
        await wayOn(page).click();
        await scene(page, "about");
        assert.equal(await page.locator("#guide .guide-step").isVisible(), false);
      });
    }

  test("with keys alone what comes next follows right after the list, in the bar as well as in the page", async (t) => {
    for (const [width, height] of [
      [320, 568],
      [1440, 900],
    ]) {
      // the first is a computer whose window is enlarged four times
      const page = await openPage(t, world.sites, { width, height, kept: fresh(GOALS), ...LIST });
      await page.getByRole("button", { name: "Not this" }).last().focus();
      const names = [];
      while (!names.at(-1)?.startsWith("Yes") && names.length < 5) {
        await page.keyboard.press("Tab");
        names.push(await page.evaluate(() => document.activeElement.innerText));
      }
      assert.deepEqual(
        names,
        width > 1000 ? ["Yes, go on: 8 short questions"] : ["Something else", "Yes, go on: 8 short questions"],
      );
      await page.keyboard.press("Enter");
      await scene(page, "about");
    }
  });

  test("the way on goes to where it is in sight when the window changes, and keeps the focus", async (t) => {
    const page = await openPage(t, world.sites, { width: 390, height: 664, kept: fresh(GOALS), ...LIST });
    await wayOn(page).focus();
    for (const [width, height, place] of [
      [1440, 900, "foot"],
      [390, 664, "guide-step"],
      [844, 390, "foot"],
      [390, 844, "guide-step"],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction((place) => document.activeElement.matches(`.${place} > .btn`), place);
      const [button] = await boxes(page, ":focus");
      assert.ok(inWindow(button, height), `${width}x${height}: ${JSON.stringify(button)}`);
    }
    for (let left = GOALS.length; left > 0; left -= 1)
      await page.getByRole("button", { name: "Not this" }).first().press("Enter");
    assert.equal(await wayOn(page).filter({ hasText: "Yes" }).count(), 0, "there is nothing to go on with");
    await page.getByRole("button", { name: "Put it back" }).first().click();
    assert.equal(await page.locator("#guide .guide-step .btn").innerText(), "Yes, go on: 3 short questions");
  });

  test("whoever goes through the list by keyboard always sees where they are", async (t) => {
    const page = await openPage(t, world.sites, { width: 1024, height: 600, kept: fresh(GOALS), ...LIST });
    const buttons = await page.locator("#heard .band button").count();
    await page.locator("#heard .band button").first().focus();
    for (let i = 0; i < buttons; i += 1) {
      const hidden = await page.evaluate(() => {
        const { bottom } = document.activeElement.getBoundingClientRect();
        return bottom > document.querySelector("#heard .foot").getBoundingClientRect().top
          ? document.activeElement.textContent
          : "";
      });
      assert.equal(hidden, "", `button ${i + 1}`);
      await page.keyboard.press("Tab");
    }
  });

  test("the first question says why these are asked, and one tap says more", async (t) => {
    const page = await openPage(t, world.sites, { kept: fresh(["knee-kneel"]), ...LIST });
    await wayOn(page).click();
    await scene(page, "about");
    assert.equal(
      await textOf(page, "#about .promise"),
      `We ask what changes the number most. Age changes it less. Why these? ${STAYS}`,
    );
    const why = page.getByRole("button", { name: "Why these?" }),
      more = page.locator("#because");
    assert.equal(await more.isVisible(), false);
    await why.focus();
    await page.keyboard.press("Enter");
    assert.match(
      await more.innerText(),
      /^We tried several things people tell the NHS .*three for each goal at most\. Age is not one of them/,
    );
    assert.equal(await why.getAttribute("aria-expanded"), "true");
    await page.keyboard.press("Enter");
    assert.equal(await more.isVisible(), false);
    await why.click();
    await answerWith(page);
    await page.waitForFunction(() => document.querySelector("#about .nth").textContent === "2 of 3");
    assert.equal(await textOf(page, "#about .promise"), STAYS);
    assert.equal(await more.isVisible(), false);
  });

  test("what others said stands above the guide's bar on every phone, whole and in front of the people", async (t) => {
    const says = {
      en: /^“.+” Before their new hip, (?:\d+|fewer than 1) of 100 people said the same\.$/,
      es: /^«.+»\. Antes de su prótesis de cadera, (?:\d+|menos de 1) de cada 100 personas (?:dijeron|dijo) lo mismo\.$/,
      zh: /^“.+”换髋关节之前，每100人中有(?:\d+|不到1)人也是这样回答的。$/,
    };
    for (const [width, height] of [
      [390, 844],
      [360, 800],
      [375, 667],
    ])
      for (const [code, same] of Object.entries(says)) {
        const page = await openPage(t, world.sites, {
          kept: fresh(["hip-socks", "hip-walk"]),
          ...LIST,
          width,
          height,
          before: (page) => (code === "en" ? null : remember(page, code)),
        });
        if (code !== "en") await turned(page, code); // or the title changes because of that
        await wayOn(page).click();
        await scene(page, "about");
        for (const nth of [2, 3, 4]) {
          const last = await titleOf(page);
          await answerWith(page);
          await page.waitForFunction(
            (last) => document.querySelector("#about h1").innerText.replace(/\s+/g, " ").trim() !== last,
            last,
          );
          await page.waitForFunction(() => /\d/.test(document.querySelector("#about .same").innerText)); // it is counted first
          const at = `${code}, question ${nth} at ${width} by ${height}`,
            [words, bar, answers] = await page.evaluate(() =>
              ["#about .same", "#guide", "#about .ballot"].map((one) => {
                const { top, bottom } = document.querySelector(one).getBoundingClientRect();
                return { top, bottom }; // all at once: letters that come late move everything
              }),
            );
          assert.match(await textOf(page, "#about .same"), same, at);
          assert.ok(answers.bottom <= words.top + 1, `${at}: it lies on the answers`);
          assert.ok(words.bottom <= bar.top + 1, `${at}: it ends at ${words.bottom}, and the bar begins at ${bar.top}`);
        }
      }
  });

  test("whoever taps an answer just as the page turns into another language still reads what others said", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: fresh(["hip-socks"]),
      ...LIST,
      before: (page) => remember(page, "es"),
    });
    await turned(page, "es");
    await wayOn(page).click();
    await scene(page, "about");
    await page.evaluate(() => {
      new MutationObserver((_, watch) => {
        watch.disconnect();
        document.getElementById("language").click(); // what others said is there now, and the next question not yet
      }).observe(document.querySelector("#about .same"), { childList: true });
      document.querySelector("#about .ballot button").click();
    });
    await turned(page, "en");
    await page.waitForFunction(() => /^2 of /.test(document.querySelector("#about .nth").textContent));
    assert.match(await textOf(page, "#about .same"), /^“.+” Before their new hip, \d+ of 100 people said the same\.$/);
  });

  test("whoever wonders whether they count as having a disability reads whose view counts", async (t) => {
    for (const [quote, says] of [
      ["kneel in my garden again", "Your own view counts. The others were asked the same."],
      ["My mum wants to kneel in her garden", "Their own view counts. The others were asked the same."],
    ]) {
      const page = await openPage(t, world.sites, { kept: fresh([{ quote, question: "knee-kneel" }]), ...LIST });
      await wayOn(page).click();
      await scene(page, "about");
      const notes = [];
      for (const nth of [1, 2, 3]) {
        await page.waitForFunction((nth) => document.querySelector("#about .nth").textContent === `${nth} of 3`, nth);
        notes.push(await textOf(page, "#about .more"));
        if (nth < 3) await answerWith(page);
      }
      assert.deepEqual(notes, ["", says, "The records hold only these two."]);
    }
  });

  test("letters twice as large lie over nothing on the way to the answer", async (t) => {
    // Larger letters come in two ways: the whole page grows, so its window gets smaller, or only the letters do.
    for (const [width, height, size] of [
      [390, 844, 130],
      [390, 844, 200],
      [300, 649, 100],
      [195, 422, 100],
    ]) {
      const kept = visitWith([{ quote: "Mum wants to kneel again", question: "knee-kneel" }], { state: "heard" });
      kept.visit.taps = [];
      const page = await openPage(t, world.sites, {
        width,
        height,
        kept,
        ...LIST,
        before: (page) =>
          page.addInitScript(
            (size) =>
              document.addEventListener("DOMContentLoaded", () => {
                document.documentElement.style.fontSize = `${size}%`;
              }),
            size,
          ),
      });
      const name = `${width} x ${height}, letters at ${size}%`;
      const covered = () =>
        page.evaluate(() =>
          [...document.querySelectorAll("main > section:not([hidden]) button, #guide .guide-step button")]
            .filter((button) => {
              if (!button.checkVisibility()) return false;
              button.scrollIntoView({ block: "center" });
              const { left, top, width, height } = button.getBoundingClientRect();
              return !button.contains(document.elementFromPoint(left + width / 2, top + height / 2));
            })
            .map((button) => button.textContent),
        );
      const crossed = () =>
        page.evaluate(() => {
          // words that stand on other words
          const parts = [
            ...document.querySelectorAll("#about :is(.nth, .theirs > *, h1, .ballot, .ways > *, .promise)"),
          ].filter((part) => part.checkVisibility());
          const boxOf = (part) => {
            const range = document.createRange();
            range.selectNodeContents(part);
            return range.getBoundingClientRect();
          };
          return parts.flatMap((one, i) =>
            parts
              .slice(i + 1)
              .filter((other) => {
                const [a, b] = [boxOf(one), boxOf(other)];
                return (
                  !one.contains(other) &&
                  a.left < b.right - 1 &&
                  b.left < a.right - 1 &&
                  a.top < b.bottom - 8 &&
                  b.top < a.bottom - 8
                );
              })
              .map((other) => `${one.textContent} / ${other.textContent}`),
          );
        });
      assert.deepEqual(await covered(), [], name);
      await wayOn(page).evaluate((button) => button.click());
      await scene(page, "about");
      assert.match(await titleOf(page), /^Can you kneel/);
      assert.deepEqual(await covered(), [], name);
      assert.deepEqual(await crossed(), [], name);
    }
  });
}
