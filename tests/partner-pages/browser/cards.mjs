// The evidence desk and the recovery desk.

import assert from "node:assert/strict";
import { test } from "node:test";
import { FINGER, inView, PHONE, shownCards, TABLET, TOUCH, visit, when, WIDE } from "../helpers/browser.mjs";

test("the first screen shows how sure anyone is, as people", when, async () => {
  const room = (page) =>
    page.evaluate(() => innerHeight - document.querySelector("#guide").getBoundingClientRect().height);
  await visit("the evidence desk", WIDE, async (page) => {
    const { top, bottom } = await page
      .locator(".card .people canvas")
      .first()
      .evaluate((crowd) => crowd.getBoundingClientRect().toJSON());
    assert.ok(top > 0 && bottom < (await room(page)));
  });
  // A phone has room for the choices and for the first line, which says it in words.
  await visit(
    "the evidence desk",
    PHONE,
    async (page) => {
      const { bottom } = await page
        .locator(".card .sure")
        .first()
        .evaluate((words) => words.getBoundingClientRect().toJSON());
      assert.ok(bottom < (await room(page)));
    },
    FINGER,
  );
});

test("a link to a research card shows all of it at once, with everyone who took part", when, () =>
  visit(
    "the evidence desk",
    WIDE,
    async (page) => {
      const cards = await page.evaluate(async () => {
        const seen = [];
        for (const card of document.querySelectorAll(".card")) {
          const there = new Promise((done) => {
            addEventListener("hashchange", done, { once: true });
          });
          location.hash = card.id;
          await there; // it is unfolded now
          const [first, last, bar] = ["h2", ".source", "#guide"].map((part) =>
            (card.querySelector(part) ?? document.querySelector(part)).getBoundingClientRect(),
          );
          seen.push({
            card: card.id,
            from: Math.round(first.top),
            to: Math.round(last.bottom),
            bar: Math.round(bar.top),
          });
        }
        return seen;
      });
      assert.deepEqual(
        cards.filter(({ from, to, bar }) => from < 0 || to === 0 || to > bar),
        [],
      );
    },
    { reducedMotion: "reduce" },
  ),
);

test("a card leads to our notes about it, and they lead back", when, () =>
  visit("the evidence desk", PHONE, async (page) => {
    await page.click("#E02 > summary");
    await page.click("#E02 a[href^=sources]");
    await page.waitForURL(/\/sources#E02$/);
    assert.match(await page.locator("section:target h2").innerText(), /^E02 /);
    await page.click("section:target a");
    await page.waitForURL(/\/#E02$/);
    assert.ok(await inView(page, "#E02 h2"));
  }),
);

test("a choice shows its cards, and a link to a card shows it in any case", when, () =>
  visit("the evidence desk", WIDE, async (page) => {
    const all = await shownCards(page);
    await page.locator("#sleeping").focus();
    await page.keyboard.press("Space");
    const sleeping = await shownCards(page);
    assert.ok(sleeping.length > 0 && sleeping.length < all.length);
    await page.check("#all", { force: true });
    await page.check("#for-hip", { force: true });
    const hips = await shownCards(page),
      other = all.find((id) => !hips.includes(id));
    assert.ok(hips.length > sleeping.length && hips.length < all.length);
    assert.equal(await page.locator("#count").textContent(), `A new hip: ${hips.length} cards`);
    await page.evaluate((id) => {
      location.hash = id;
    }, other);
    assert.deepEqual(await shownCards(page), all);
  }),
);

test("on a phone the first finding is on the first screen, and a tap opens the other topics", when, async () => {
  for (const viewport of [PHONE, { width: 360, height: 640 }])
    await visit(
      "the evidence desk",
      viewport,
      async (page) => {
        const topics = page.locator(".goals label:visible"),
          others = page.getByRole("button", { name: "Other topics" });
        const first = await page.locator(".card h2").first().boundingBox(),
          bar = await page.evaluate(() => document.querySelector("#guide").getBoundingClientRect().top || innerHeight);
        assert.ok(first.y + first.height < bar, `it ends at ${first.y + first.height}, and the bar begins at ${bar}`);
        assert.deepEqual(await topics.allTextContents(), ["Everything"]);
        await others.tap();
        assert.ok((await topics.count()) > 10);
        assert.equal(await others.count(), 0);
        assert.equal(await page.evaluate(() => document.activeElement.id), "all", "a keyboard goes on from there");
        await page.keyboard.press("ArrowRight");
        assert.ok((await topics.count()) > 10, "the arrow keys go through them, so they stay");
        await page.locator(".goals label", { hasText: "Sleeping" }).tap();
        assert.deepEqual(await topics.allTextContents(), ["Sleeping"]);
        assert.ok((await shownCards(page)).length > 0);
        assert.equal(await others.isVisible(), true);
      },
      FINGER,
    );
});

test("by keyboard and with a screen reader the other topics open and fold, too", when, () =>
  visit("the evidence desk", PHONE, async (page) => {
    const { keyboard } = page,
      topics = page.locator(".goals label:visible"),
      button = page.locator(".goals button");
    const state = async () => [await button.innerText(), await button.getAttribute("aria-expanded")];
    const [FOLDED, OPEN] = [
      ["Other topics", "false"],
      ["Fewer topics", "true"],
    ];
    assert.deepEqual(await state(), FOLDED);
    await page.locator("#all").focus();
    await keyboard.press("Tab");
    await keyboard.press("Enter");
    assert.deepEqual(await state(), OPEN);
    await keyboard.press("ArrowRight");
    await keyboard.press("ArrowRight");
    assert.deepEqual(await state(), OPEN, "the arrow keys go through them");
    const chosen = await page.evaluate(() => document.activeElement.labels[0].textContent);
    for (const key of ["Enter", "Space"]) {
      await keyboard.press(key);
      assert.deepEqual([await state(), await topics.allTextContents()], [FOLDED, [chosen]], key);
      await keyboard.press("Tab");
      await keyboard.press("Enter");
      assert.deepEqual(await state(), OPEN);
    }
    await button.focus();
    await keyboard.press("Enter");
    assert.deepEqual(await state(), FOLDED);
    assert.ok(await button.evaluate((one) => one === document.activeElement));
    await keyboard.press("Enter");
    await page.evaluate(() => document.getElementById("sleeping").click()); // as a screen reader does it
    assert.deepEqual([await state(), await topics.allTextContents()], [FOLDED, ["Sleeping"]]);
  }),
);

test("whoever chooses a topic with a key hears it when the others fold, also one that was chosen before", when, () =>
  visit("the evidence desk", PHONE, async (page) => {
    const button = page.locator(".goals button"),
      isOpen = () => button.getAttribute("aria-expanded");
    await button.press("Enter");
    await page.keyboard.press("ArrowRight");
    const said = await page.locator("#count").textContent();
    assert.match(said, /: \d+ cards?$/);
    await page.evaluate(() => {
      const line = document.getElementById("count");
      new MutationObserver(() => window.heard.push(line.textContent)).observe(line, { childList: true });
    });
    for (const key of ["Enter", "Space"]) {
      await page.evaluate(() => {
        window.heard = [];
      });
      await page.keyboard.press(key);
      assert.equal(await isOpen(), "false");
      await page.waitForTimeout(400);
      assert.equal(await page.evaluate(() => window.heard.filter(Boolean).join()), said, key);
      await button.press("Enter");
    }
  }),
);

test("a key on a topic that isn't chosen yet chooses it, and then the others fold", when, () =>
  visit("the evidence desk", PHONE, async (page) => {
    const button = page.locator(".goals button");
    const now = () =>
      page.evaluate(() => [
        document.querySelector(".goals :checked").id,
        document.activeElement.id,
        document.querySelector(".goals button").getAttribute("aria-expanded"),
      ]);
    for (const [key, id] of [
      ["Space", "sleeping"],
      ["Enter", "kneeling"],
    ]) {
      await button.press("Enter");
      await page.locator(`#${id}`).focus(); // a screen reader goes there without choosing it
      await page.keyboard.press(key, { delay: 100 }); // as long as a finger is on it
      assert.deepEqual(await now(), [id, id, "false"], key);
      assert.match(await page.locator("#count").textContent(), /: \d+ cards?$/, key);
    }
  }),
);

test("a tap folds the topics, also after an arrow key that was let go somewhere else", when, () =>
  visit(
    "the evidence desk",
    PHONE,
    async (page) => {
      const button = page.locator(".goals button");
      await button.tap();
      await page.keyboard.down("ArrowRight");
      await page.evaluate(() => document.activeElement.blur());
      await page.keyboard.up("ArrowRight");
      await page.locator(".goals label", { hasText: "Sleeping" }).tap();
      assert.equal(await button.getAttribute("aria-expanded"), "false");
    },
    FINGER,
  ),
);

test("a browser that translates the page puts elements around all words, and none of them goes", when, () =>
  visit("the evidence desk", PHONE, async (page) => {
    const button = page.locator(".goals button");
    await page.evaluate(() => {
      const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT),
        all = [];
      while (texts.nextNode()) all.push(texts.currentNode);
      for (const text of all.filter(({ data }) => data.trim())) {
        const [outer, inner] = [document.createElement("font"), document.createElement("font")];
        text.replaceWith(outer);
        outer.append(inner);
        inner.append(text);
      }
    });
    assert.equal(await button.innerText(), "Other topics");
    await button.press("Enter");
    assert.equal(await button.innerText(), "Fewer topics");
  }),
);

test("the numbers to call come first and leave a phone most of its first screen", when, () =>
  visit("the recovery desk", PHONE, async (page) => {
    const { height, words } = await page.evaluate(() => {
      const parts = [...document.querySelectorAll(".call p")];
      return {
        height: Math.max(...parts.map((part) => part.getBoundingClientRect().bottom)) / innerHeight,
        words: parts.map((part) => part.textContent).join(" "),
      };
    });
    assert.ok(height < 0.285, `they take ${Math.round(height * 100)}%`);
    assert.match(words, /^Call at once if.*hard to breathe.*Call 999.*wound leaks.*Call 111/s);
  }),
);

test("the weeks look like the links that they are", when, () =>
  visit("the recovery desk", PHONE, async (page) => {
    const lines = await page
      .locator(".weeks b")
      .evaluateAll((all) => all.map((one) => getComputedStyle(one).textDecorationLine));
    assert.deepEqual(lines, Array(6).fill("underline"));
  }),
);

test("when to call stays in view, wherever one reads", when, async () => {
  for (const viewport of [WIDE, PHONE]) {
    await visit("the recovery desk", viewport, async (page) => {
      const height = await page.evaluate(() => document.scrollingElement.scrollHeight);
      for (const part of [0, 0.1, 0.35, 0.6, 0.8, 1]) {
        await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), part * height);
        assert.ok(await inView(page, ".at-once b"), `${viewport.width} wide, ${part * 100}% down`);
      }
      await page.click(".at-once a[href='#urgent']");
      await page.waitForFunction(() => {
        const { top } = document.querySelector("#signs-title").getBoundingClientRect();
        return top > 0 && top < innerHeight / 2;
      });
    });
  }
});

test("with letters twice as large the strip leaves most of a phone to the page", when, () =>
  visit(
    "the recovery desk",
    PHONE,
    async (page) => {
      await (
        await page.context().newCDPSession(page)
      ).send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 32 } });
      await page.evaluate(() => scrollTo({ top: 2600, behavior: "instant" }));
      const covered = await page.evaluate(
        () =>
          [".at-once", "#guide"].reduce(
            (sum, one) => sum + document.querySelector(one).getBoundingClientRect().height,
            0,
          ) / innerHeight,
      );
      assert.ok(covered < 0.4, `${Math.round(covered * 100)}% are covered`);
    },
    FINGER,
  ),
);

test("in a small window at 400% nothing stays in place but a box that somebody writes in", when, () =>
  visit("the recovery desk", { width: 320, height: 256 }, async (page) => {
    await page.locator("#guide form").waitFor({ state: "attached" });
    await page.evaluate(() => scrollTo({ top: 900, behavior: "instant" }));
    const inSight = (one) =>
      page.locator(one).evaluate((node) => {
        const { top, bottom } = node.getBoundingClientRect();
        return bottom > 0 && top < innerHeight;
      });
    assert.deepEqual([await inSight(".at-once"), await inSight("#guide")], [false, false]);
    await page.locator("#guide textarea").focus();
    await page.evaluate(() => scrollTo({ top: 900, behavior: "instant" }));
    assert.equal(await inSight("#guide textarea"), true);
  }),
);

test("a link to a stage or a card leaves all of its picture in view", when, async () => {
  for (const viewport of [WIDE, TABLET, PHONE]) {
    await visit(
      "the recovery desk",
      viewport,
      async (page) => {
        const targets = await page.evaluate(() =>
          [...document.querySelectorAll(".stage"), ...document.querySelectorAll(".card")].map(({ id }) => id),
        );
        for (const id of targets) {
          const { strip, top } = await page.evaluate(async (id) => {
            const there = new Promise((done) => {
              addEventListener("hashchange", done, { once: true });
            });
            location.hash = id;
            await there; // a card is unfolded now
            const strips = [...document.querySelectorAll(".call, .at-once")].filter(
              (node) => getComputedStyle(node).position === "sticky" && getComputedStyle(node).display !== "contents",
            );
            return {
              strip: strips[0].getBoundingClientRect().bottom,
              top: document.getElementById(id).querySelector("svg use").getBoundingClientRect().top,
            };
          }, id);
          assert.ok(
            top >= strip,
            `${viewport.width} wide, ${id}: the picture begins at ${Math.round(top)}, and the strip ends at ${Math.round(strip)}`,
          );
        }
      },
      { reducedMotion: "reduce" },
    );
  }
});

test("on a phone the button to call 999 is there before the signs", when, () =>
  visit(
    "the recovery desk",
    PHONE,
    async (page) => {
      for (const ref of ["H01", "H02"]) {
        await page.evaluate((ref) => {
          location.hash = ref;
        }, ref);
        const { call, sign, bar } = await page.evaluate((ref) => {
          const at = (selector) => document.querySelector(selector).getBoundingClientRect();
          return { call: at(`#${ref} .dial a`), sign: at(`#${ref} li`), bar: at("#guide") };
        }, ref);
        assert.ok(
          call.height >= TOUCH && call.top > 0 && call.bottom <= sign.top && sign.bottom < bar.top,
          `${ref}: ${JSON.stringify({ call, sign, bar })}`,
        );
      }
    },
    { ...FINGER, reducedMotion: "reduce" },
  ),
);

test("in high contrast one sees what is chosen", when, async () => {
  for (const [name, choice] of [
    ["the evidence desk", "#sleeping"],
    ["the recovery desk", "#show-hip"],
  ]) {
    await visit(
      name,
      WIDE,
      async (page) => {
        await page.check(choice, { force: true });
        const [chosen, ...others] = await page.evaluate((choice) => {
          // What one sees: something transparent has the colour of what lies behind it.
          const seen = (node) => {
            const colour = getComputedStyle(node).backgroundColor;
            return /, 0\)$/.test(colour) && node.parentElement ? seen(node.parentElement) : colour;
          };
          const input = document.querySelector(choice);
          return [input, ...document.querySelectorAll(`[name=${input.name}]:not(:checked, [hidden])`)].map((one) =>
            seen(one.nextElementSibling),
          );
        }, choice);
        assert.ok(others.length > 0 && !others.includes(chosen), `${name}: ${chosen}`);
      },
      { forcedColors: "active" },
    );
  }
});

test("without scripts every word is there, and the choices still work", when, async () => {
  const options = { javaScriptEnabled: false };
  await visit(
    "the evidence desk",
    WIDE,
    async (page) => {
      await page.check("#sleeping", { force: true });
      const shown = await page.locator(".card:visible").count();
      assert.ok(shown > 0 && shown < (await page.locator(".card").count()));
      assert.equal(await page.locator("#guide:visible, .people:visible, #ai:visible").count(), 0);
    },
    options,
  );
  await visit(
    "the recovery desk",
    PHONE,
    async (page) => {
      await page.check("#show-hip", { force: true });
      assert.deepEqual([await page.locator("#H01").isVisible(), await page.locator("#H02").isVisible()], [false, true]);
    },
    options,
  );
});
