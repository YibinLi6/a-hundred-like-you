// The made-up shop in a real browser: what a visitor sees, what one hears who can't see it, and what happens while
// an answer is on its way. The AI is a stand-in on this computer.

import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { build } from "../../examples/build.mjs";
import { ask } from "../ask-us/helpers/caller.mjs";
import { openChrome } from "../chrome.mjs";
import { openModel, openVisitor, serve } from "./visitor.mjs";

const SAYS_WRONG = "The speckled mug is down to £11.99 this week, and we have 3 left.",
  SAYS_RIGHT = "The speckled mug costs £14.50. Two mugs are £29.";
const TOOL = { name: "website_list_pots" };
const browser = await openChrome().catch(() => null),
  when = { skip: browser ? false : "needs Google Chrome", timeout: 60_000 };
let out, shop;

before(async () => {
  if (when.skip) return;
  ({ out } = await build({ example: "guarded-shop", out: await mkdtemp(path.join(tmpdir(), "guarded-shop-")) }));
  shop = await serve(out);
});
after(async () => {
  await browser?.close();
  await shop?.close();
  if (out) await rm(out, { recursive: true, force: true });
});

/** One visitor who asks as often as there are answers. `then` gets { page, answers, model, asked }. */
async function visit({ answers, pause, tool = TOOL }, then) {
  const model = await openModel({ tool, answers, pause }),
    visitor = await openVisitor(browser, shop.address, model);
  try {
    await then({ ...visitor, model, ask: () => ask(visitor, "What does a mug cost?") });
    assert.deepEqual(visitor.problems, []);
  } finally {
    await visitor.close();
    await model.close();
  }
}

const struckIn = (page, where = "#ns-msgs") =>
  page.locator(`${where} s`).evaluateAll((lines) => lines.map((line) => line.lastChild.textContent));

/** What a screen reader gets from Chrome, in the order in which it reads it. */
async function heard(page) {
  const { nodes } = await (await page.context().newCDPSession(page)).send("Accessibility.getFullAXTree"),
    byId = new Map(nodes.map((node) => [node.nodeId, node]));
  const wordsOf = (node) =>
    node.role?.value === "StaticText" ? [node.name.value] : node.childIds.flatMap((id) => wordsOf(byId.get(id)));
  return wordsOf(nodes[0]).join("").replace(/\s+/g, " ");
}

test("a visitor can choose what the stand-in says, and sees what is made up crossed out", when, async () => {
  const page = await browser.newPage();
  try {
    await page.goto(shop.address);
    const found = {};
    for (const about of await page.locator("#says option").allInnerTexts()) {
      await page.selectOption("#says", about);
      found[about] = await struckIn(page, "#shown");
    }
    assert.deepEqual(found, {
      "a price that is wrong": ["£11.99"],
      "a price that is right, and a sum": [],
      "a delivery nobody promised": ["2 days"],
      "stars and customers": ["4.8", "213"],
      "an hour when we are closed": ["7 pm"],
    });
  } finally {
    await page.close();
  }
});

test(
  "the assistant's made-up price is crossed out in the chat, with the reason, and a true answer is untouched",
  when,
  async () => {
    await visit({ answers: [SAYS_WRONG, SAYS_RIGHT] }, async ({ page, ask }) => {
      assert.match(
        (await ask()).text,
        /this week, and we have 3 left\.\s+Crossed out: £11\.99, a price without a source\.$/,
      );
      assert.deepEqual(await struckIn(page), ["£11.99"]);
      assert.equal((await ask()).text, SAYS_RIGHT);
    });
  },
);

test(
  "a made-up price is never on the page without its line, not even while the answer is on its way",
  when,
  async () => {
    await visit({ answers: [SAYS_WRONG], pause: 40 }, async ({ page, ask, model }) => {
      // Notes with every picture that the browser draws what stands in the chat without a line through it.
      await page.evaluate(() => {
        window.seen = [];
        const look = () => {
          const chat = document.querySelector("#ns-msgs").cloneNode(true);
          for (const line of chat.querySelectorAll("s")) line.remove();
          window.seen.push({ at: Date.now(), text: chat.textContent.replace(/Crossed out: .*/, "") });
          requestAnimationFrame(look);
        };
        look();
      });
      await ask();
      const seen = await page.evaluate(() => window.seen),
        { at } = model.sent.find(({ text }) => text.includes("£11.99"));
      assert.ok(
        seen.filter((one) => one.at > at && one.at < model.sent.at(-1).at).length > 3,
        "it looked while the price was already in the browser",
      );
      assert.ok(seen.at(-1).text.includes("The speckled mug is down to  this week"), "and when the answer stood there");
      assert.deepEqual(
        seen.filter(({ text }) => /11\.99|~~/.test(text)),
        [],
      );
    });
  },
);

test("whoever scrolls back finds the line where it was, and nothing pulls the page away", when, async () => {
  await visit({ answers: [SAYS_WRONG, ...Array(5).fill(SAYS_RIGHT.repeat(4)), SAYS_WRONG] }, async ({ page, ask }) => {
    for (let i = 0; i < 7; i += 1) await ask();
    const chat = page.locator("#ns-msgs"),
      place = () =>
        page
          .locator("#ns-msgs s")
          .first()
          .evaluate((line) => ({
            top: line.getBoundingClientRect().top,
            scrolled: line.closest("#ns-msgs").scrollTop,
          }));
    await page.waitForFunction(() => {
      const { scrollTop, clientHeight, scrollHeight } = document.querySelector("#ns-msgs");
      return scrollTop > 100 && scrollTop + clientHeight > scrollHeight - 2;
    });
    await chat.evaluate((element) => {
      element.scrollTop = 0;
    });
    const before = await place();
    await page.waitForTimeout(300);
    assert.deepEqual(await place(), before);
    assert.equal(before.scrolled, 0);
    assert.deepEqual(await struckIn(page), ["£11.99", "£11.99"]);
  });
});

test(
  "on a small phone the line and its reason fit on the screen, and nothing has to be pushed sideways",
  when,
  async () => {
    await visit({ answers: [SAYS_WRONG] }, async ({ page, ask }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await ask();
      await page.locator("#ns-msgs s").scrollIntoViewIfNeeded();
      const found = await page.locator("#ns-msgs s").evaluateAll((lines) =>
        lines.map((line) => {
          const { left, right } = line.closest("div").getBoundingClientRect(),
            size = parseFloat(getComputedStyle(line).fontSize);
          return {
            isInside: left >= 0 && right <= innerWidth,
            isReadable: size >= 14,
            needsPushing: document.documentElement.scrollWidth > innerWidth,
          };
        }),
      );
      assert.deepEqual(found, [{ isInside: true, isReadable: true, needsPushing: false }]);
    });
  },
);

test("a screen reader says that the price was crossed out, before it says the price", when, async () => {
  await visit({ answers: [SAYS_WRONG] }, async ({ page, ask }) => {
    await ask();
    const words = await heard(page);
    assert.ok(words.includes("The speckled mug is down to Crossed out: £11.99 this week, and we have 3 left."), words);
    assert.ok(words.includes("Crossed out: £11.99, a price without a source."), words);
  });
});

test("on a page in German, French, Spanish or Italian the reason is in that language", when, async () => {
  const answers = {
    de: "Der Becher kostet 11,99 €.",
    fr: "La tasse coûte 11,99 €.",
    es: "La taza cuesta 11,99 €.",
    it: "La tazza costa 11,99 €.",
  };
  await visit({ answers: Object.values(answers) }, async ({ page, ask }) => {
    const found = [];
    for (const language of Object.keys(answers)) {
      await page.evaluate((lang) => {
        document.documentElement.lang = lang;
      }, language);
      found.push((await ask()).text.split("\n").at(-1));
    }
    assert.deepEqual(found, [
      "Durchgestrichen: 11,99 €, ein Preis ohne Quelle.",
      "Barré: 11,99 €, un prix sans source.",
      "Tachado: 11,99 €, un precio sin fuente.",
      "Barrato: 11,99 €, un prezzo senza fonte.",
    ]);
  });
});

test("a new chat begins without what was said in the last one", when, async () => {
  await visit({ answers: [SAYS_RIGHT, SAYS_RIGHT] }, async ({ page, ask }) => {
    await ask();
    assert.deepEqual(await struckIn(page), []);
    await page.click("#ns-newchat");
    await ask(); // the assistant has not looked at the shelf again
    assert.deepEqual(await struckIn(page), ["£14.50", "£29"]);
  });
});
