// The words of a page come first, and its guide a while later. What somebody presses in between counts,
// and a guide that can't come says so.

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { FINGER, FROM_RECORDS, isRegions, PHONE, visit, when, WIDE } from "../helpers/browser.mjs";

/** The pages with a guide, and the script of their own that opens it. */
const GUIDED = {
  "the evidence desk": "js/page/evidence.js",
  "the recovery desk": "js/page/recovery.js",
  "a large hospital's desk": "js/page/desk.js",
};
const GUIDE = "js/page/voice.js",
  FIRST = "js/page/early.js",
  DEEP = "agents/agents.js";
const NOT_HERE = "Everything on this page can be read without it. Try again";

const line = (page) => page.locator(".no-guide");
/** Waits until the line says something, and compares all of it. */
const says = async (page, words) => {
  await page.locator(".no-guide", { hasText: words.slice(0, words.indexOf(".")) }).waitFor();
  assert.equal((await line(page).innerText()).replace(/\s+/g, " ").trim(), words);
};
const missing = (file) => (page) => page.route(`**/${file}`, (route) => route.abort());

for (const [name, script] of Object.entries(GUIDED))
  describe(`${name}, before its guide is there`, isRegions(name) ? FROM_RECORDS : when, () => {
    for (const file of [script, GUIDE])
      test(`a press on "Set up the AI guide" counts while ${file} is on its way`, async () => {
        let bring;
        const kept = new Promise((resolve) => {
          bring = resolve;
        });
        await visit(
          name,
          PHONE,
          async (page) => {
            const button = page.locator("#ai");
            await button.tap();
            await button.tap(); // nobody sees yet what it did
            assert.equal(await button.getAttribute("class"), "held");
            await says(page, "One moment. The guide is still on its way.");
            bring();
            await page.locator("dialog[open]", { hasText: "Which AI should answer you?" }).waitFor();
            assert.equal(await button.getAttribute("class"), "");
            assert.equal(await line(page).count(), 0, "the guide has taken its place");
            await page.keyboard.press("Escape");
            assert.equal(await page.locator("dialog[open]").count(), 0, "two presses are one");
          },
          {
            ...FINGER,
            without: (page) =>
              page.route(`**/${file}`, async (route) => {
                await kept;
                await route.continue();
              }),
          },
        );
      });

    for (const viewport of [WIDE, PHONE])
      test(`its box has a place from the start, ${viewport.width} wide, so that no words disappear behind it when it comes`, async () => {
        let bring;
        const kept = new Promise((resolve) => {
          bring = resolve;
        });
        await visit(
          name,
          viewport,
          async (page) => {
            const look = (one) =>
              page.evaluate(
                (one) => [
                  Math.round(document.querySelector(one).getBoundingClientRect().top),
                  getComputedStyle(document.getElementById("guide")).backgroundColor,
                ],
                one,
              );
            await page.waitForLoadState();
            const before = await look("#guide");
            assert.equal(await line(page).isVisible(), false);
            bring();
            await page.locator("#guide form").waitFor();
            await page.waitForTimeout(300);
            assert.deepEqual(await look("#guide form"), before);
          },
          {
            without: (page) =>
              page.route(`**/${GUIDE}`, async (route) => {
                await kept;
                await route.continue();
              }),
          },
        );
      });

    for (const file of [script, GUIDE, DEEP])
      test(`when ${file} can't be loaded, one line says so, and one can try again`, () =>
        visit(
          name,
          WIDE,
          async (page) => {
            await says(page, `The guide could not be loaded. ${NOT_HERE}`);
            await page.evaluate(() => {
              scrollTo(0, document.body.scrollHeight);
              location.hash = "main";
              scrollTo(0, document.body.scrollHeight);
            });
            assert.ok(
              await page.evaluate(
                () =>
                  document.querySelector("main").getBoundingClientRect().bottom <=
                  document.querySelector(".no-guide").getBoundingClientRect().top + 1,
              ),
              "it covers the end of the page",
            );
            await page.click("#ai");
            assert.equal(
              await page.evaluate(() => document.activeElement.textContent),
              "Try again",
              "the button leads to the way out",
            );
            await page.unroute(`**/${file}`);
            await page.keyboard.press("Enter");
            await page.locator("#guide form").waitFor();
            assert.equal(await line(page).count(), 0);
            assert.equal(new URL(page.url()).hash, "#main", "the place on the page is kept");
          },
          { without: missing(file) },
        ));

    // Firefox and Safari stop what is still loading as soon as somebody goes to another page. Chrome goes on
    // with it, so this test does what they do.
    test("somebody who leaves the page before the guide is there reads nothing of a fault, unless they come back", async () => {
      let begin, stop;
      const begun = new Promise((resolve) => {
          begin = resolve;
        }),
        stopped = new Promise((resolve) => {
          stop = resolve;
        });
      await visit(
        name,
        WIDE,
        async (page) => {
          const logged = [];
          page.on("console", (message) => {
            if (!message.text().startsWith("Failed to load resource")) logged.push(message.text());
          });
          const tell = (event, persisted = true) =>
            page.evaluate(
              ([kind, options]) => {
                dispatchEvent(new PageTransitionEvent(kind, options));
              },
              [event, { persisted }],
            );
          await begun;
          await tell("beforeunload");
          stop();
          await page.waitForTimeout(500);
          await tell("pagehide");
          assert.deepEqual([await line(page).isVisible(), logged], [false, []]);
          await tell("pageshow");
          await says(page, `The guide could not be loaded. ${NOT_HERE}`);
          await page.unroute(`**/${GUIDE}`);
          await page.click("text=Try again");
          await page.locator("#guide form").waitFor();
        },
        {
          without: (page) =>
            page.route(`**/${GUIDE}`, async (route) => {
              begin();
              await stopped;
              await route.abort();
            }),
        },
      );
    });

    // Then no script can say anything. The line comes by itself, but not before the scripts had their time.
    for (const reducedMotion of ["no-preference", "reduce"])
      test(`when nothing of it can run, the line comes by itself (movement: ${reducedMotion})`, () =>
        visit(
          name,
          WIDE,
          async (page) => {
            await page.waitForLoadState();
            assert.equal(await line(page).isVisible(), false);
            assert.deepEqual(
              await line(page).evaluate((node) =>
                node.getAnimations().map((one) => {
                  one.finish();
                  return one.effect.getTiming().delay;
                }),
              ),
              [15000],
            );
            await says(page, `The guide hasn't loaded. ${NOT_HERE}`);
            await page.unroute(`**/${FIRST}`);
            await page.click("text=Try again");
            await page.locator("#guide form").waitFor();
          },
          { reducedMotion, without: missing(FIRST) },
        ));
  });
