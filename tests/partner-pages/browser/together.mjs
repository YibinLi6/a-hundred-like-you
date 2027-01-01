// Somebody asks a hospital's desk about women with a disability, and all desks together answer. That is
// our whole idea in one exchange, on the page of every hospital, and no AI is needed for it.

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  ask,
  askDesk,
  consent as card,
  FINGER,
  FROM_RECORDS,
  hear,
  NARROW,
  PHONE,
  press,
  sendIt,
  sites,
  TABLET,
  visit,
  WIDE,
} from "../helpers/browser.mjs";
import { brokenWords, cutOff, hardToRead } from "../helpers/reading.mjs";

const KNEELING =
  "How many women with a disability could kneel down and get up again, about six months after a new knee?";
const LARGE = "a large hospital's desk",
  SMALL = "a desk with fewer than 30 people";

const answered = async (page) => {
  await page.locator(".together").first().waitFor();
  return (await page.locator(".together").allInnerTexts()).map((text) => text.replace(/\s+/g, " "));
};
/** The visitor reads the words and says yes, with a key: so soon after the last one, a click in the same place would count as one with it (once.js). */
async function agree(page) {
  await card(page);
  await page.getByRole("button", { name: "Send it", exact: true }).press("Enter");
}
/** Presses the button that every hospital's page has from the start, and says yes. */
async function askAll(page) {
  await page.locator(".to-begin").click();
  await card(page);
  await sendIt(page);
  return answered(page);
}
/** Everything that goes to the bridge of our main site from now on. */
function sent(page) {
  const urls = [];
  page.on("request", (request) => {
    if (request.url().startsWith(`${sites.addresses.main}/bridge/`)) urls.push(request.url());
  });
  return urls;
}

describe("all desks together answer for people that one desk can't speak for", FROM_RECORDS, () => {
  for (const [name, viewport, options] of [
    [LARGE, WIDE],
    [SMALL, PHONE, FINGER],
  ])
    test(`${name}: the first button leads there, and nothing goes out before a yes`, () =>
      visit(
        name,
        viewport,
        async (page) => {
          const urls = sent(page),
            start = page.locator(".to-begin");
          assert.equal(await start.innerText(), "How many women with a disability could kneel?");
          await start.click();
          assert.deepEqual(
            await card(page),
            [
              "Shall I ask A Hundred Like You?",
              "At most hospitals too few people are like that to say it without giving somebody away, so no desk does. All of them together can.",
              "This desk",
              "on this page",
              KNEELING,
              "We send these words and nothing else.",
              "A Hundred Like You",
              "our own website, which adds up all the hospitals",
              new URL(sites.addresses.main).host,
              "Send it",
              "Don't send",
            ],
            "the card names who gets which words",
          );
          assert.deepEqual(urls, []);
          await press(page, "Send it");
          const [text] = await answered(page);
          assert.ok(urls.length > 0);
          const [, could] = /^Women with a disability (\d+) of 100 at all hospitals together /.exec(text) ?? [];
          const [, more, not] =
            /(\d+) more could, but with more difficulty\. (\d+) could not\. That is out of [\d,]+ people, added up from all 256 hospitals\./.exec(
              text,
            ) ?? [];
          assert.equal(Number(could) + Number(more) + Number(not), 100, text);
          assert.deepEqual(
            await page.locator(".together .hundred").evaluate(({ dataset }) => [dataset.count, dataset.partly]),
            [could, more],
            "the picture shows the same",
          );
          await hear(
            page,
            `All 256 hospitals added up: ${could} of 100 women with a disability could kneel down and get up again with little or no difficulty.`,
          );
          assert.match(
            await page.locator("#guide .sub").innerText(),
            /little or no difficulty\.\s*more$/,
            "what has no room is left out by whole sentences",
          );
          assert.equal(await start.count(), 0, "the button has done its work");
          // Every other website hears the same number, in words.
          const { reply } = await visit("another site", WIDE, (other) =>
            other.evaluate(askDesk, [`${sites.addresses.main}/`, "count_people_like", { request: KNEELING }]),
          );
          assert.ok(reply.includes(`${could} of 100 women with a disability could kneel down and get up again`), reply);
        },
        options,
      ));

  test("the hospital's own figure stays above it, and is not mixed up with it", () =>
    visit(LARGE, WIDE, async (page) => {
      const own = await page.locator("#knee-kneel > summary").innerText();
      await askAll(page);
      assert.equal(await page.locator("#knee-kneel > summary").innerText(), own);
      assert.match(own, /of.100 here/);
      assert.deepEqual(
        await page.locator("#knee-kneel .hundred").evaluateAll((all) => all.map(({ dataset }) => dataset.whose)),
        ["here", "england"],
      );
      assert.equal(await page.locator("#knee-kneel .together h4").innerText(), "Women with a disability");
    }));

  test("where only hips are operated on, it is about putting on socks", () =>
    visit("a hospital with new hips only", WIDE, async (page) => {
      assert.equal(
        await page.locator(".to-begin").innerText(),
        "How many people with a disability could put on their own socks?",
      );
      const [text] = await askAll(page);
      assert.match(text, /^People with a disability \d+ of 100 at all hospitals together/);
      assert.equal(await page.locator("#hip-socks .together").count(), 1);
    }));

  test("women and men stand one above the other, and the bar never offers what stands there already", () =>
    visit(LARGE, WIDE, async (page) => {
      const offers = () => page.locator(".caption .more-ways button").allInnerTexts();
      const about = () => page.locator("#knee-kneel .together h4").allInnerTexts();
      await askAll(page);
      assert.deepEqual(await offers(), ["The same for men"]);
      await press(page, "The same for men");
      await agree(page);
      const next =
        "How many people with a disability had no knee pain in bed at night, or only on one or two nights in four weeks?";
      await page.getByRole("button", { name: next }).waitFor();
      assert.deepEqual([await about(), await offers()], [["Women with a disability", "Men with a disability"], [next]]);
      await press(page, next);
      await agree(page);
      await page.locator("#knee-night .together h4", { hasText: "People with a disability" }).waitFor();
      const [last] = await offers();
      assert.ok(last !== next && /^How many people with a disability /.test(last), last);
      // Somebody who asks for the same people again finds them there once.
      await ask(page, "How many women with a disability could kneel?");
      await agree(page);
      await page.waitForFunction(
        () => document.querySelector("#knee-kneel .together:last-of-type h4").textContent === "Women with a disability",
      );
      assert.deepEqual([await about(), await offers()], [["Men with a disability", "Women with a disability"], [last]]);
      assert.equal(
        new Set(await page.locator("[id]").evaluateAll((all) => all.map(({ id }) => id))).size,
        await page.locator("[id]").count(),
        "no name is given twice",
      );
    }));

  test("a question that has no figure from here finds its place all the same", async () => {
    await visit("a hospital with answers left out", WIDE, async (page) => {
      await ask(page, "How many people with a disability said their knee gave way?");
      await card(page);
      await press(page, "Send it");
      await answered(page);
      assert.equal(await page.locator(".missing #knee-giveway .together h4").innerText(), "People with a disability");
    });
    await visit(SMALL, WIDE, async (page) => {
      await ask(page, "How many men had problems passing urine after a new knee?");
      await card(page);
      await press(page, "Send it");
      await answered(page);
      assert.equal(await page.locator("#knee-urine .together h5").innerText(), "Men");
    });
  });

  test("somebody who writes in another language is asked the same", () =>
    visit(LARGE, WIDE, async (page) => {
      await ask(page, "Wie viele Frauen mit Behinderung konnten knien?");
      assert.ok((await card(page)).includes(KNEELING));
    }));

  test("a no sends nothing, also when somebody presses Escape", async () => {
    for (const no of [(page) => press(page, "Don't send"), (page) => page.keyboard.press("Escape")])
      await visit(LARGE, WIDE, async (page) => {
        const urls = sent(page);
        await page.locator(".to-begin").click();
        await card(page);
        await no(page);
        await hear(page, "Nothing was sent. The figure on this page is for everybody operated on here.");
        assert.deepEqual([urls, await page.locator(".together").count()], [[], 0]);
        assert.equal(
          await page.getByRole("link", { name: "Look on A Hundred Like You" }).getAttribute("href"),
          `${sites.addresses.main}/#knee-kneel`,
        );
      });
  });

  test("a yes is for one question, and the visitor can read later what went out", () =>
    visit(LARGE, WIDE, async (page) => {
      await askAll(page);
      await press(page, "The same for men");
      assert.ok((await card(page)).includes(KNEELING.replace("women", "men")), "the next one is read, too");
      await agree(page);
      await page.locator(".together h4", { hasText: "Men with a disability" }).waitFor();
      await page.click("#asked");
      const list = (await page.locator("dialog[open]").innerText()).replace(/\s+/g, " ");
      assert.match(list, /1 other website .*A Hundred Like You, our own website, which adds up all the hospitals/);
      for (const words of [KNEELING, KNEELING.replace("women", "men")]) assert.ok(list.includes(words), list);
      assert.ok(list.includes("No AI took part."), list);
    }));

  test("when our main site doesn't answer, the desk says so, and one can try again", () =>
    visit(LARGE, WIDE, async (page) => {
      const bridge = `${sites.addresses.main}/bridge/**`;
      await page.route(bridge, (route) => route.abort());
      await page.locator(".to-begin").click();
      await card(page);
      await press(page, "Send it");
      await hear(
        page,
        "A Hundred Like You can’t say it right now. The figure on this page is for everybody operated on here.",
      );
      await page.unroute(bridge);
      await press(page, "Try again");
      await card(page);
      await press(page, "Send it");
      assert.match((await answered(page))[0], /^Women with a disability/);
    }));

  test("numbers that don't fit the question are not shown", () =>
    visit(LARGE, WIDE, async (page) => {
      // Our main site as it is, but it says 99 instead of what it has counted.
      await page.route(`${sites.addresses.main}/bridge/bridge-actions.js`, (route) =>
        route.fulfill({
          contentType: "text/javascript",
          headers: { "access-control-allow-origin": "*" },
          body: `import { registerActions as really } from "./bridge-actions.js?really";
        export const registerActions = ({ register }) => really({ register: (action) => register({ ...action, execute: async (...all) => {
          const said = await action.execute(...all);
          return { ...said, counted: { ...said.counted, of100: 99 } };
        } }) });`,
        }),
      );
      await page.locator(".to-begin").click();
      await card(page);
      await press(page, "Send it");
      await hear(page, "A Hundred Like You can’t say it right now.");
      assert.equal(await page.locator(".together").count(), 0);
    }));

  test("what reads a question comes while the first one stands there, and further down when somebody turns to the box", () =>
    visit(LARGE, PHONE, async (page) => {
      const desk = page.url(),
        asked = [];
      await page.goto("about:blank");
      page.on("request", (request) => asked.push(new URL(request.url()).pathname));
      await page.goto(`${desk}#hip`, { waitUntil: "networkidle" });
      const read = ["/agents/words.js", "/js/about-some.js", "/js/answers.js", "/js/other-desks.js"],
        come = () => read.filter((file) => asked.includes(file));
      assert.deepEqual(
        [await page.locator(".to-begin").isVisible(), come()],
        [false, []],
        "nobody has asked anything yet",
      );
      await page.locator("[data-agent-check=input]").focus();
      await page.waitForLoadState("networkidle");
      assert.deepEqual(come(), read);
      asked.length = 0;
      await page.goto(desk, { waitUntil: "networkidle" });
      for (let i = 0; i < 100 && come().length < read.length; i++) await page.waitForTimeout(100); // a busy computer is late
      assert.deepEqual([await page.locator(".to-begin").isVisible(), come()], [true, read]);
      await page.evaluate(() => scrollTo({ top: 0.2 * innerHeight, behavior: "instant" }));
      await page.locator(".to-begin").waitFor({ state: "hidden" }); // whoever reads on needs the room
    }));

  test("the first question is gone with the first message, and nothing goes on moving it", () =>
    visit(LARGE, PHONE, async (page) => {
      const start = await page.locator(".to-begin").elementHandle();
      await ask(page, "How many could kneel?");
      await page.waitForFunction((one) => !one.isConnected, start);
      const isMoved = await start.evaluate(async (one) => {
        one.classList.remove("passed");
        scrollTo({ top: innerHeight, behavior: "instant" });
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        return [scrollY > 0.5 * innerHeight, one.classList.contains("passed")];
      });
      assert.deepEqual(isMoved, [true, false]);
    }));

  for (const part of ["js/about-some.js", "agents/words.js"]) {
    test(`a desk without its ${part} says so, instead of giving everybody's figure as the answer`, () =>
      visit(LARGE, WIDE, async (page) => {
        await page.route(`**/${part}`, (route) => route.fulfill({ contentType: "text/javascript", body: "export {" }));
        await page.reload();
        await ask(page, "How many women with a disability could kneel?");
        await hear(
          page,
          "The part of this desk that reads your words could not be loaded. Check your connection, then load the page again.",
        );
        assert.equal(await page.evaluate(() => location.hash), "", "it leads to no figure");
      }));
  }

  test("stopped halfway, nothing comes any more", () =>
    visit(LARGE, WIDE, async (page) => {
      let go;
      const held = new Promise((resolve) => {
        go = resolve;
      });
      await page.route(`${sites.addresses.main}/bridge/action-bridge.html`, async (route) => {
        await held;
        await route.continue().catch(() => {}); // the frame may be gone
      });
      await page.locator(".to-begin").click();
      await card(page);
      await press(page, "Send it");
      await press(page, "Please stop");
      await page.locator("#guide .caption").waitFor({ state: "hidden" });
      go();
      await page.waitForTimeout(1500);
      assert.deepEqual(
        [await page.locator(".together").count(), await page.locator("#guide .caption").isVisible()],
        [0, false],
      );
    }));

  test("by keyboard one gets there, and goes on at the answer", () =>
    visit(LARGE, WIDE, async (page) => {
      const at = () => page.evaluate(() => document.activeElement.innerText.trim().split("\n")[0]);
      await page.locator(".to-begin").focus();
      await page.keyboard.press("Enter");
      await card(page);
      await page.keyboard.press("Tab");
      assert.equal(await at(), "Send it");
      await page.keyboard.press("Enter");
      await answered(page);
      await page.waitForFunction(() => document.activeElement.matches(".together"));
      await page.keyboard.press("Tab");
      assert.equal(await at(), "Go on from here on A Hundred Like You");
      await press(page, "The same for men");
      await card(page);
      await page.keyboard.press("Escape");
      await hear(page, "Nothing was sent.");
      await page.keyboard.press("Tab");
      assert.equal(await at(), "Look on A Hundred Like You");
    }));

  for (const name of [LARGE, SMALL])
    test(`${name}: the answer can be read on every screen and on paper`, async () => {
      for (const viewport of [WIDE, TABLET, PHONE, NARROW])
        await visit(name, viewport, async (page) => {
          await askAll(page);
          await page.waitForTimeout(300);
          const where = `${viewport.width} wide`,
            { bottom } = await page.locator(".together").evaluate((part) => part.getBoundingClientRect().toJSON());
          assert.ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth), where);
          for (const [found, least] of [[cutOff], [brokenWords], [hardToRead, 18]])
            assert.deepEqual(await page.evaluate(found, least), [], where);
          const bar = await page.locator("#guide").evaluate((guide) => guide.getBoundingClientRect().top);
          if (viewport === WIDE)
            assert.ok(bottom <= bar, `${where}: it ends at ${bottom}, and the guide's bar begins at ${bar}`);
          await page.emulateMedia({ media: "print" });
          assert.ok(await page.locator(".together h3, .together h4").isVisible());
          assert.equal(await page.locator("button:visible").count(), 0);
        });
    });
});
