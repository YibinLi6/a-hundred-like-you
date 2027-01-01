// What holds for every page: on a wide screen and on a phone, by keyboard, on paper.

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { gzipSync } from "node:zlib";
import {
  FINGER,
  FROM_RECORDS,
  isRegions,
  NARROW,
  PAGES,
  PAPER,
  PHONE,
  TABLET,
  TOUCH,
  unfoldAll,
  visit,
  when,
  WIDE,
} from "../helpers/browser.mjs";
import { brokenWords, cutOff, hardToRead, touching } from "../helpers/reading.mjs";

/**
 * Kilobytes that a page may load by itself, compressed and without the fonts. The largest is the evidence
 * desk with 241. About 50 of them draw the people, and 100 are the guide, among them the words for signs that
 * need help now. The other 90 are the page itself with its cards, styles and buttons. What reads a question at
 * a hospital's desk comes after that, while the first one stands on its button. That is 133, nearly all of it the words
 * that people ask with.
 */
const MOST = 250,
  MOST_TO_READ = 140;
/** What a page in Spanish or Chinese may have besides: the words of the guide there. */
const ITS_WORDS = 14;

/** Pages that nobody can write to. */
const NO_GUIDE = ["the notes of the evidence desk", "a region"];

/** Most of a desk's page is behind lines that unfold. So there we look twice. */
async function foldedAndNot(page, look) {
  await look();
  if (await unfoldAll(page)) await look();
}

for (const name of Object.keys(PAGES)) {
  describe(name, isRegions(name) ? FROM_RECORDS : when, () => {
    test("on a phone everything to tap is large enough", () =>
      visit(
        name,
        PHONE,
        (page) =>
          foldedAndNot(page, async () => {
            const small = await page.locator("button, .btn, summary, label, textarea, a").evaluateAll((all, touch) => {
              // In some lists a finger can tap anywhere in the line.
              const partToTap = (one) =>
                getComputedStyle(one).position === "static" && getComputedStyle(one, "::after").position === "absolute"
                  ? one.offsetParent
                  : one;
              return all
                .filter(
                  (one) =>
                    one.checkVisibility() &&
                    !one.closest(".skip, .ears, .map") &&
                    getComputedStyle(one).display !== "inline",
                )
                .map((one) => ({
                  what: one.textContent.trim().slice(0, 30),
                  height: Math.round(partToTap(one).getBoundingClientRect().height),
                }))
                .filter(({ height }) => height < touch);
            }, TOUCH);
            assert.deepEqual(small, []);
          }),
        FINGER,
      ));

    for (const [size, viewport] of Object.entries({
      "wide screen": WIDE,
      tablet: TABLET,
      phone: PHONE,
      "small phone": NARROW,
    })) {
      test(`${size}: nothing runs off the side, and every word is easy to read`, () =>
        visit(name, viewport, (page) =>
          foldedAndNot(page, async () => {
            assert.ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth));
            assert.deepEqual(await page.evaluate(cutOff), []);
            assert.deepEqual(await page.evaluate(brokenWords), []);
            assert.deepEqual(await page.evaluate(hardToRead, 18), []);
            assert.deepEqual(await page.evaluate(touching), []);
          }),
        ));
    }

    for (const [who, viewport, change] of [
      [
        "with letters twice as large on a phone",
        PHONE,
        async (page) =>
          (await page.context().newCDPSession(page)).send("Page.setFontSizes", {
            fontSizes: { standard: 32, fixed: 32 },
          }),
      ],
      [
        "with the wide spacing that some readers need",
        WIDE,
        (page) =>
          page.addStyleTag({
            content:
              "* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; }",
          }),
      ], // as WCAG 1.4.12 has it
    ]) {
      test(`${who} no word is cut off`, () =>
        visit(name, viewport, async (page) => {
          await change(page);
          await foldedAndNot(page, async () => assert.deepEqual(await page.evaluate(cutOff), []));
        }));
    }

    test("on paper: dark words on white, and nothing to press", () =>
      visit(name, PAPER, async (page) => {
        await page.emulateMedia({ media: "print" });
        await page.addStyleTag({ content: "*, ::before, ::after { background: none !important; }" }); // browsers don't print it
        assert.ok((await page.evaluate(() => document.body.innerText.length)) > 1000, "hardly a word is printed");
        await foldedAndNot(page, async () => {
          assert.deepEqual(await page.evaluate(hardToRead, 14), []);
          assert.deepEqual(await page.evaluate(brokenWords), []);
          assert.equal(await page.locator("button:visible, .btn:visible, textarea:visible").count(), 0);
          assert.ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth));
        });
      }));

    test("every stop of the Tab key is in view and marked", () =>
      visit(name, WIDE, async (page) => {
        await page.keyboard.press("Tab");
        assert.match(
          await page.evaluate(() => document.activeElement.textContent),
          /^(?:Skip to the (?:text|cards)|Ir al texto|Ir a las fichas|跳到正文|跳到卡片)$/,
        );
        for (let i = 0; i < 25; i += 1) {
          await page.keyboard.press("Tab");
          const stop = await page.evaluate(() => {
            const node = document.activeElement,
              { top, bottom } = node.getBoundingClientRect(),
              shown = node.matches("input[type=radio]") ? node.nextElementSibling : node;
            return {
              what: `${node.tagName} ${node.textContent.trim().slice(0, 40)}`,
              inside: bottom > 0 && top < innerHeight,
              marked: node === document.body || getComputedStyle(shown).outlineStyle !== "none",
            };
          });
          assert.ok(stop.inside && stop.marked, `stop ${i + 2}: ${JSON.stringify(stop)}`);
        }
      }));

    test("the message box is a few keys away", { skip: NO_GUIDE.includes(name) }, () =>
      visit(name, WIDE, async (page) => {
        const isThere = () => page.evaluate(() => document.activeElement.id === "guide-box");
        await page.locator("#guide-box").waitFor();
        await page.locator(".skip[href='#guide']").press("Enter");
        for (let keys = 0; keys < 2 && !(await isThere()); keys += 1) await page.keyboard.press("Tab"); // a hospital's desk has a question to begin with first
        assert.ok(await isThere());
      }),
    );

    test("it loads little, and only from here", () =>
      visit(name, WIDE, async (page) => {
        const loading = [],
          elsewhere = [],
          address = page.url(),
          here = new URL(address).origin;
        const [, reads = ""] =
          /<template id="reads">(.*?)<\/template>/s.exec(await (await page.request.get(address)).text()) ?? [];
        const toRead = [...reads.matchAll(/href="([^"]+)"/g)].map(([, file]) => new URL(file, address).href);
        await page.goto("about:blank");
        page.on("response", (response) => {
          const url = response.url();
          if (new URL(url).origin !== here) elsewhere.push(url);
          if (!url.endsWith(".woff2"))
            loading.push(
              response.body().then((body) => ({ later: toRead.includes(url), size: gzipSync(body).length })),
            );
        });
        const read = Promise.all(toRead.map((file) => page.waitForResponse(file))); // a moment after the page stands
        await page.goto(address, { waitUntil: "networkidle" });
        await read;
        const files = await Promise.all(loading),
          weight = (later) => files.reduce((sum, file) => sum + (file.later === later ? file.size : 0), 0) / 1000;
        assert.ok(
          weight(false) < MOST + (/ in (?:Spanish|Chinese)$/.test(name) ? ITS_WORDS : 0) && weight(true) < MOST_TO_READ,
          `${Math.round(weight(false))} KB, and ${Math.round(weight(true))} to read a question`,
        );
        assert.deepEqual(elsewhere, []);
      }));
  });
}

test("figures that are too wide for one line stand below each other", FROM_RECORDS, () =>
  visit("a hospital with wide ranges", WIDE, async (page) => {
    assert.ok(await page.locator(".range", { hasText: "to 100" }).count(), "no range as wide as it can get");
    for (const width of [NARROW.width, PHONE.width, 740, 1000, 1100, 1240, WIDE.width]) {
      await page.setViewportSize({ width, height: WIDE.height });
      for (const open of [true, false]) {
        await page.evaluate((open) => {
          for (const line of document.querySelectorAll(".fold")) line.open = open;
        }, open);
        assert.deepEqual(await page.evaluate(cutOff), [], `${width} pixels wide, ${open ? "unfolded" : "folded"}`);
      }
    }
  }),
);

test("words that go on below the hidden table keep to the margin", FROM_RECORDS, () =>
  visit("a small hospital with a note at the top", WIDE, async (page) => {
    const bottom = (selector) => page.locator(selector).evaluate((node) => node.getBoundingClientRect().bottom);
    assert.ok((await bottom(".own-desk")) > (await bottom(".hidden-table")) + 100, "they don't go on below it");
    assert.deepEqual(await page.evaluate(cutOff), []);
  }),
);

test("the longest word in a hospital's name has room on the smallest phone", FROM_RECORDS, () =>
  visit("a hospital with a long word in its name", NARROW, async (page) => {
    assert.match(await page.locator("h1").textContent(), /Buckinghamshire/);
    assert.deepEqual(await page.evaluate(brokenWords), []);
  }),
);
