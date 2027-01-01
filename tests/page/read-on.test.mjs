// Nobody can say yes to words that they haven't had in sight: neither to the two letters in the guide's bar nor to the
// one on the sheet that asks before it goes. On a small phone a part of them is behind the buttons (shared/ui/read-on.js).
//
// A watch goes along in the page. At every picture that the browser draws it writes down which letters of these words can
// be seen, whole and with nothing over them, and whether the yes stood there before the last of them had been seen.

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { NEEDS_DATA } from "../needs.mjs";
import { hears, listen } from "./helpers/ears.mjs";
import { handOn } from "./helpers/hands.mjs";
import { goTo } from "./helpers/looks.mjs";
import { offer, openSlips } from "./helpers/offers.mjs";
import { openSites } from "./helpers/sites.mjs";
import { visitWith } from "./helpers/visits.mjs";
import { browser, openPage } from "./helpers/window.mjs";
import { remember, turned } from "./parts/languages.mjs";
import { tapTwice } from "./parts/twice.mjs";

const skip = NEEDS_DATA || (browser ? false : "needs Google Chrome");
const PHONES = [
    [320, 568],
    [360, 640],
    [375, 553],
    [390, 664],
  ],
  LAPTOP = [1366, 650],
  PHONE = { isMobile: true, hasTouch: true };
// A phone on its side, and other windows where hardly anything fits.
const LOW = [
  [664, 390],
  [568, 320],
  [1024, 500],
  [1100, 380],
];
const TOO_SOON = 1600; // ms. Before that a tap was meant for what stood there before

// What they told of their life, so that both desks know something. The page words both letters.
const TOLD = [
  ["alone", "I have lived on my own for eleven years, since my sister moved out, and I manage"],
  ["upstairs", "the only bathroom we have is up a very steep flight of fourteen stairs at the back"],
];
// A letter that an AI has written, as long as one of the page's own can be.
const ASKS = "The skin beside the scar is numb. Has anybody found out how to kneel again?";
const WRITTEN = {
  en: "What should somebody who lives alone, sleeps upstairs and has a stiff ankle on the other side get ready before the operation, and who can help with washing, shopping and the stockings after it?",
  es: "¿Qué debe tener preparado antes de la operación una persona que vive sola, duerme en el piso de arriba y tiene el otro tobillo rígido, y quién puede ayudarle después a lavarse, comprar y ponerse las medias?",
  zh: "一个人住、睡在楼上、另一只脚踝又很僵硬的人，手术之前应该准备好哪些东西？手术以后，洗澡、买菜、做饭、穿压力袜这些事情，可以请谁来帮忙，大约要帮多久？还有，跪下来种花之前应该先练习什么？",
};

let sites;
before(async () => {
  if (!skip) sites = await openSites();
});
after(async () => {
  await browser?.close();
  await sites?.close();
});

/** The two places where the page asks for a yes: how to get there, where the words are and which buttons there are. */
const PLACES = {
  "the two letters in the guide's bar": {
    says: "Preguntar a las dos",
    words: "#guide .offer .slips blockquote",
    yes: "#guide .offer .yes",
    on: "#guide .offer .on",
    no: "#guide .offer .btn.line",
    box: "#guide .offer",
    async open(t, code, [width, height], options = {}) {
      const page = await openPage(t, sites, {
        kept: visitWith(["knee-kneel"], { told: TOLD }),
        place: { scene: "answer", question: "knee-kneel" },
        width,
        height,
        ...options,
        before: beforeIt(code, options),
      });
      await turned(page, code);
      await offer(page).waitFor();
      await watch(page, this);
      await openSlips(page);
      return page;
    },
  },
  "the letter on the sheet that asks": {
    isSheet: true,
    says: "Enviar",
    words: "dialog.request #request-words, dialog.request #request-to",
    yes: "dialog.request .yes-place > :not(.on)",
    on: "dialog.request .on",
    no: "dialog.request .yes-no > .line",
    box: "dialog.request",
    async open(t, code, [width, height], options = {}) {
      sites.model.when(ASKS, ({ tools, last }) =>
        last.role === "user" && tools.includes("evidence")
          ? { tool: "evidence", input: { request: WRITTEN[code] } }
          : null,
      );
      const page = await openPage(t, sites, {
        kept: visitWith(["knee-kneel"]),
        place: { scene: "answer", question: "knee-kneel" },
        width,
        height,
        ...options,
        before: beforeIt(code, options),
      });
      await turned(page, code);
      await page.locator("#ai[data-on]").waitFor();
      await page.locator("#guide-box").fill(ASKS);
      await page.keyboard.press("Enter");
      await page.locator("dialog.request[open]").waitFor();
      await watch(page, this);
      return page;
    },
  },
};
const beforeIt = (code, options) => async (page) => {
  await options.before?.(page);
  await remember(page, code);
};

/** Begins to watch. It begins anew with other words, in another window, and when the words are shown again. */
const watch = (page, { words, yes }) =>
  page.evaluate(
    ([words, yes]) => {
      const range = document.createRange(),
        seen = new Set(),
        state = (globalThis.watched = { isYes: false, hidden: "", early: [] });
      const isInReach = (button) => {
        if (!button?.checkVisibility({ visibilityProperty: true })) return false;
        const { left, width, top, height } = button.getBoundingClientRect();
        return button.contains(document.elementFromPoint(left + width / 2, top + height / 2));
      };
      let now = "";
      function look() {
        const all = [...document.querySelectorAll(words)],
          next = [innerWidth, innerHeight, ...all.map(({ textContent }) => textContent)].join(" ");
        if (next !== now || !all.some((one) => one.checkVisibility())) seen.clear();
        [now, state.hidden] = [next, ""];
        for (const one of all) {
          const texts = document.createTreeWalker(one, NodeFilter.SHOW_TEXT);
          while (texts.nextNode()) {
            const { data } = texts.currentNode;
            for (let i = 0; i < data.length; i += 1) {
              const key = `${all.indexOf(one)} ${[...one.childNodes].length} ${data} ${i}`;
              if (seen.has(key) || !data[i].trim()) continue;
              range.setStart(texts.currentNode, i);
              range.setEnd(texts.currentNode, i + 1);
              const { left, width, top, height } = range.getBoundingClientRect();
              if (!width) continue; // it is shown in other windows only
              if (
                [0.15, 0.85].every((part) =>
                  one.contains(document.elementFromPoint(left + width / 2, top + part * height)),
                )
              )
                seen.add(key);
              else state.hidden += data[i];
            }
          }
        }
        state.isYes = isInReach(document.querySelector(yes));
        if (state.hidden && state.isYes) state.early.push(`${now}: ${state.hidden}`);
        requestAnimationFrame(look);
      }
      look();
    },
    [words, yes],
  );
/** Whether there is a yes just now, what nobody has seen so far, and what the yes came too early for. */
const watched = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve(structuredClone(watched)))),
      ),
  );

/** Whether a button can be seen whole and pressed, and where it is. */
const stands = (page, selector) =>
  page.locator(selector).evaluate((button) => {
    const { left, right, top, bottom } = button.getBoundingClientRect();
    return {
      isInReach:
        top >= 0 &&
        bottom <= innerHeight &&
        button.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2)),
      left,
      top,
    };
  });
/** At the end of the sheet the row comes to rest a little higher, on its own place. */
const REST = 30; // px

/** Taps "Read on" until there is a yes. Returns how often that was. */
async function readAll(page, place, at) {
  const no = await stands(page, place.no);
  for (let taps = 0; ; taps += 1) {
    const { isInReach, left, top } = await stands(page, place.no);
    assert.ok(
      isInReach && Math.abs(left - no.left) < 1 && top <= no.top + 1 && top > no.top - (place.isSheet ? REST : 1),
      `${at}, after ${taps} taps "No" has gone from ${JSON.stringify(no)} to ${JSON.stringify({ isInReach, left, top })}`,
    );
    const { isYes, hidden, early } = await watched(page);
    assert.deepEqual(early, [], `${at}: a yes to words that nobody has seen`);
    assert.equal(isYes, hidden === "", `${at}, after ${taps} taps these are hidden: ${hidden}`);
    assert.equal(await page.locator(place.on).isVisible(), !isYes, `${at}: one of the two buttons`);
    assert.ok((await stands(page, isYes ? place.yes : place.on)).isInReach, `${at}: the way on is out of reach`);
    if (isYes) return taps;
    await page.waitForTimeout(TOO_SOON);
    const { x, y, width, height } = await page.locator(place.on).boundingBox();
    await page.mouse.click(x + width / 2, y + height / 2); // locator.click() may push the words on first
  }
}

/** Whether the words are still there to be agreed to. */
const isAsked = (page, place) => page.locator(place.yes).isVisible();
const nameAtFocus = (page) => page.evaluate(() => document.activeElement.innerText);

describe("nobody says yes to words that they haven't had in sight", { concurrency: 2, skip }, () => {
  for (const [name, place] of Object.entries(PLACES)) {
    for (const code of ["en", "es", "zh"])
      test(`${name}, ${code}: one or two taps on "Read on" bring all of them, on any phone`, async (t) => {
        // In English the offer is so short that the bar has room for all of it on the smallest phone. A lower window hides some.
        const smallest = code === "en" && !place.isSheet ? [320, 480] : PHONES[0];
        const page = await place.open(t, code, smallest),
          taps = [];
        for (const [width, height] of [smallest, ...PHONES.slice(1), LAPTOP]) {
          await page.setViewportSize({ width, height }); // which is decided anew
          await page.waitForTimeout(300);
          taps.push(await readAll(page, place, `${width}x${height}`));
        }
        t.diagnostic(taps.join(" "));
        assert.ok(Math.max(...taps) <= 2, `${taps} taps`);
        assert.ok(taps[0] > 0, "on the smallest phone nothing was hidden, so this proves nothing");
        assert.equal(taps.at(-1), 0, "a laptop has room for all of it");
      });

    test(`${name}: the same in a low window`, async (t) => {
      const page = await place.open(t, "es", LOW[0]),
        taps = [];
      for (const [width, height] of LOW) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(300);
        if (!place.isSheet) {
          await page.locator("#guide").focus(); // on a phone on its side the bar stands at the end of the page, and comes when somebody turns to it
          await openSlips(page);
        }
        taps.push(await readAll(page, place, `${width}x${height}`));
      }
      t.diagnostic(taps.join(" "));
      assert.ok(Math.max(...taps) <= 2, `${taps} taps`);
    });

    test(`${name}: a slow second tap on "Read on" agrees to nothing, and one that comes after reading does`, async (t) => {
      const page = await place.open(t, "es", [375, 553], { ...PHONE, still: false }); // the words glide
      await page.waitForTimeout(TOO_SOON);
      await tapTwice(page, page.locator(place.on), 1200);
      await page.waitForTimeout(500);
      assert.ok(await isAsked(page, place), "it went out unread");
      assert.deepEqual(await watched(page), { isYes: true, hidden: "", early: [] });
      await page.waitForTimeout(TOO_SOON);
      await page.locator(place.yes).tap();
      await page.locator(place.yes).waitFor({ state: "hidden" });
    });

    test(`${name}: a finger that pushes the words on finds the yes after the last line`, async (t) => {
      const page = await place.open(t, "es", [390, 553], PHONE);
      let now = await watched(page);
      assert.ok(now.hidden, "nothing was hidden, so this proves nothing");
      for (let i = 0; i < 12 && !now.isYes; i += 1) {
        await (await handOn(page, { isFinger: true })).push({ x: 195, y: 330 }, 60, 0);
        now = await watched(page);
        assert.equal(now.isYes, now.hidden === "", `after ${i + 1} pushes these are hidden: ${now.hidden}`);
      }
      assert.deepEqual(now, { isYes: true, hidden: "", early: [] });
    });

    test(`${name}: with the keys the focus goes on to the yes, and a screen reader hears its name once`, async (t) => {
      const page = await place.open(t, "es", [375, 553], { before: listen }),
        forget = () =>
          page.evaluate(() => {
            said.length = 0;
          });
      await page.locator(place.on).focus();
      await page.waitForTimeout(TOO_SOON);
      await forget();
      await page.keyboard.press("Enter");
      await hears(page, `button: ${place.says}`);
      assert.equal(await nameAtFocus(page), place.says);

      // Line by line, and from the beginning because the phone was turned.
      await page.setViewportSize({ width: 320, height: 568 });
      await page.waitForFunction((on) => document.querySelector(on), place.on);
      assert.equal(await nameAtFocus(page), "Seguir leyendo");
      await forget();
      for (let i = 0; i < 40 && !(await isAsked(page, place)); i += 1) await page.keyboard.press("ArrowDown");
      await hears(page, `button: ${place.says}`);
      assert.deepEqual(await watched(page), { isYes: true, hidden: "", early: [] });
    });
  }

  test("whoever jumps to the end has not read what is between, and gets it with the next tap", async (t) => {
    const place = PLACES["the two letters in the guide's bar"],
      page = await place.open(t, "es", PHONES[0]);
    await page.locator(place.on).focus();
    await page.locator(place.box).evaluate((box) => {
      box.scrollTop = box.scrollHeight;
    }); // as with the bar at its side
    await page.waitForTimeout(300);
    const { hidden } = await watched(page),
      at = () => page.locator(place.box).evaluate(({ scrollTop }) => scrollTop),
      end = await at();
    assert.ok(hidden, "nothing was between, so this proves nothing");
    assert.equal(await isAsked(page, place), false);
    await page.waitForTimeout(TOO_SOON);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);
    assert.ok((await at()) < end, "it goes back");
    assert.ok((await readAll(page, place, "from there")) <= 2);
  });

  test("in another language, and when they are asked again later, the letters are there to be read again", async (t) => {
    const place = PLACES["the two letters in the guide's bar"],
      page = await place.open(t, "es", [390, 664]);
    assert.equal(await readAll(page, place, "in Spanish"), 1);
    await goTo(page, { scene: "sheet" });
    await offer(page).waitFor({ state: "hidden" });
    await goTo(page, { scene: "answer", question: "knee-kneel" });
    await openSlips(page);
    assert.equal(await readAll(page, place, "asked again"), 1);
    for (const code of ["en", "es"]) {
      await page.locator("#language").press("Enter");
      await turned(page, code);
      await openSlips(page);
      assert.equal(await readAll(page, place, `turned to ${code}`), code === "en" ? 0 : 1);
    }
  });
});
