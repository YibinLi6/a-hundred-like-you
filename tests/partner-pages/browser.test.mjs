// The partner pages in a real browser: on a wide screen and on a phone, by keyboard, without
// scripts and without an AI.

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { gzipSync } from "node:zlib";
import { openBrowser, openSites } from "./helpers/sites.mjs";

const WIDE = { width: 1440, height: 900 }, TABLET = { width: 1024, height: 768 }, PHONE = { width: 390, height: 844 };
/** What a sheet of A4 has room for between the margins. */
const PAPER = { width: 688, height: 1032 };
/** Which site a page is on, and where there. */
const PAGES = {
  "the evidence desk": ["evidence", "/"],
  "the recovery desk": ["recovery", "/"],
  "the notes of the evidence desk": ["evidence", "/sources"],
  "a large hospital's desk": ["desks-london", "/rvr/"],
  "a desk with fewer than 30 people": ["desks-west-midlands", "/nt445/"],
  "a region": ["desks-london", "/"],
};
/** Kilobytes that a page may load by itself, compressed and without the fonts. */
const MOST = 200;

let browser, sites;

before(async () => {
  sites = await openSites();
  browser = await openBrowser();
}, { timeout: 180_000 });
after(async () => {
  await browser?.close();
  await sites?.close();
});

/** Opens a page, does something with it and closes it again. Errors on the way are failures. */
async function visit(name, viewport, visitor, options = {}) {
  const [site, place] = PAGES[name], url = `${sites.addresses[site]}${place}`;
  const context = await browser.newContext({ viewport, ...options }), page = await context.newPage(), wrong = [];
  page.on("pageerror", (error) => wrong.push(error.message));
  page.on("console", (message) => message.type() === "error" && wrong.push(message.text()));
  page.on("response", (response) => response.status() >= 400 && wrong.push(`${response.status()} ${response.url()}`));
  try {
    await page.goto(url, { waitUntil: "networkidle" });
    const result = await visitor(page);
    assert.deepEqual(wrong, [], url);
    return result;
  } finally {
    await context.close();
  }
}

const inView = (page, selector) => page.locator(selector).evaluate((node) => {
  const { top, bottom, left } = node.getBoundingClientRect();
  return top >= 0 && bottom <= innerHeight && node.contains(document.elementFromPoint(left + 4, (top + bottom) / 2));
});
const shownCards = (page) => page.locator(".card").evaluateAll((cards) => cards.filter((card) => card.checkVisibility()).map(({ id }) => id));
const ask = async (page, words) => {
  await page.fill("[data-agent-check=input]", words);
  await page.keyboard.press("Enter");
};

const FINGER = { hasTouch: true, isMobile: true };
/** As high as a finger needs it, in pixels. Links in running text are as high as their line. */
const TOUCH = 56;

for (const name of Object.keys(PAGES)) {
  describe(name, () => {
    test("on a phone everything to tap is large enough", () => visit(name, PHONE, async (page) => {
      const small = await page.locator("button, .btn, summary, label, textarea, a").evaluateAll((all, touch) => all
        .filter((one) => one.checkVisibility() && !one.closest(".skip, .ears, .map") && getComputedStyle(one).display !== "inline")
        .map((one) => ({ what: one.textContent.trim().slice(0, 30), height: Math.round(one.getBoundingClientRect().height) }))
        .filter(({ height }) => height < touch), TOUCH);
      assert.deepEqual(small, []);
    }, FINGER));

    for (const [size, viewport] of Object.entries({ "wide screen": WIDE, tablet: TABLET, phone: PHONE })) {
      test(`${size}: nothing runs off the side, and every word is easy to read`, () => visit(name, viewport, async (page) => {
        assert.ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth));
        assert.deepEqual(await page.evaluate(brokenWords), []);
        assert.deepEqual(await page.evaluate(hardToRead, 18), []);
      }));
    }

    test("on paper: dark words on white, and nothing to press", () => visit(name, PAPER, async (page) => {
      await page.emulateMedia({ media: "print" });
      await page.addStyleTag({ content: "*, ::before, ::after { background: none !important; }" }); // browsers don't print it
      assert.deepEqual(await page.evaluate(hardToRead, 14), []);
      assert.deepEqual(await page.evaluate(brokenWords), []);
      assert.equal(await page.locator("button:visible, .btn:visible, textarea:visible").count(), 0);
      assert.ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth));
    }));

    test("every stop of the Tab key is in view and marked", () => visit(name, WIDE, async (page) => {
      await page.keyboard.press("Tab");
      assert.match(await page.evaluate(() => document.activeElement.textContent), /^Skip to the (text|cards)$/);
      for (let i = 0; i < 25; i += 1) {
        await page.keyboard.press("Tab");
        const stop = await page.evaluate(() => {
          const node = document.activeElement, { top, bottom } = node.getBoundingClientRect(), shown = node.matches("input[type=radio]") ? node.nextElementSibling : node;
          return { what: `${node.tagName} ${node.textContent.trim().slice(0, 40)}`, inside: bottom > 0 && top < innerHeight, marked: node === document.body || getComputedStyle(shown).outlineStyle !== "none" };
        });
        assert.ok(stop.inside && stop.marked, `stop ${i + 2}: ${JSON.stringify(stop)}`);
      }
    }));

    test("it loads little, and only from here", () => visit(name, WIDE, async (page) => {
      const loading = [], from = new Set();
      page.on("response", (response) => {
        from.add(new URL(response.url()).origin);
        if (!response.url().endsWith(".woff2")) loading.push(response.body().then((body) => gzipSync(body).length));
      });
      await page.reload({ waitUntil: "networkidle" });
      const kilobytes = (await Promise.all(loading)).reduce((sum, size) => sum + size, 0) / 1000;
      assert.ok(kilobytes < MOST, `${Math.round(kilobytes)} KB`);
      assert.deepEqual([...from], [new URL(page.url()).origin]);
    }));
  });
}

/** Runs in the page. Words that are longer than their line, so that they break somewhere inside. */
function brokenWords() {
  const found = [], words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (words.nextNode()) {
    const text = words.currentNode, node = text.parentElement;
    if (!node.checkVisibility() || node.closest(".ears, .skip, script, style, thead")) continue;
    for (const { 0: word, index } of text.data.matchAll(/[^\s/-]+/g)) {
      const range = document.createRange();
      range.setStart(text, index);
      range.setEnd(text, index + word.length);
      if (new Set([...range.getClientRects()].filter(({ width }) => width > 0).map(({ top }) => Math.round(top))).size > 1) found.push(word);
    }
  }
  return found;
}

/** Runs in the page. Words smaller than `least` pixels, or without enough contrast to what is behind them. */
function hardToRead(least) {
  const numbers = (colour) => colour.match(/[\d.]+/g).map(Number);
  const light = ([r, g, b]) => [r, g, b].map((c) => ((c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0);
  const behind = (node) => {
    for (let at = node; at; at = at.parentElement) {
      const colour = numbers(getComputedStyle(at).backgroundColor);
      if (colour[3] !== 0) return colour;
    }
    return [255, 255, 255];
  };
  const found = [], words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (words.nextNode()) {
    const node = words.currentNode.parentElement;
    if (!words.currentNode.data.trim() || !node.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || node.closest(".ears, .skip, script, style, svg, .map")) continue;
    const { fontSize, color } = getComputedStyle(node), size = parseFloat(fontSize);
    const [a, b] = [light(numbers(color)), light(behind(node))].sort((x, y) => y - x), contrast = (a + .05) / (b + .05);
    if (size < least || contrast < (size >= 24 ? 4.5 : 7)) found.push(`${node.textContent.trim().slice(0, 40)}: ${size}px, ${contrast.toFixed(2)}`);
  }
  return [...new Set(found)];
}

test("the first screen shows how sure anyone is, as people", async () => {
  const room = (page) => page.evaluate(() => innerHeight - document.querySelector("#guide").getBoundingClientRect().height);
  await visit("the evidence desk", WIDE, async (page) => {
    const { top, bottom } = await page.locator(".card .people canvas").first().evaluate((crowd) => crowd.getBoundingClientRect().toJSON());
    assert.ok(top > 0 && bottom < await room(page));
  });
  await visit("the evidence desk", PHONE, async (page) => {
    const { top } = await page.locator(".card .people canvas").first().evaluate((crowd) => crowd.getBoundingClientRect().toJSON());
    assert.ok(top < await room(page));
  }, FINGER);
});

test("a link to a research card shows all of it at once, with everyone who took part", () => visit("the evidence desk", WIDE, async (page) => {
  const cut = await page.evaluate(() => [...document.querySelectorAll(".card")].map((card) => {
    location.hash = card.id;
    const [first, last, bar] = ["figure", ".source", "#guide"].map((part) => (card.querySelector(part) ?? document.querySelector(part)).getBoundingClientRect());
    return { card: card.id, from: Math.round(first.top), to: Math.round(last.bottom), bar: Math.round(bar.top) };
  }).filter(({ from, to, bar }) => from < 0 || to > bar));
  assert.deepEqual(cut, []);
}, { reducedMotion: "reduce" }));

test("a card leads to our notes about it, and they lead back", () => visit("the evidence desk", PHONE, async (page) => {
  await page.click("#E02 a[href^=sources]");
  await page.waitForURL(/\/sources#E02$/);
  assert.match(await page.locator("section:target h2").innerText(), /^E02 /);
  await page.click("section:target a");
  await page.waitForURL(/\/#E02$/);
  assert.ok(await inView(page, "#E02 h2"));
}));

test("a choice shows its cards, and a link to a card shows it in any case", () => visit("the evidence desk", WIDE, async (page) => {
  const all = await shownCards(page);
  await page.locator("#sleeping").focus();
  await page.keyboard.press("Space");
  const sleeping = await shownCards(page);
  assert.ok(sleeping.length > 0 && sleeping.length < all.length);
  const other = all.find((id) => !sleeping.includes(id));
  await page.evaluate((id) => { location.hash = id; }, other);
  assert.ok((await shownCards(page)).includes(other));
}));

test("when to call stays in view, wherever one reads", async () => {
  for (const viewport of [WIDE, PHONE]) {
    await visit("the recovery desk", viewport, async (page) => {
      const height = await page.evaluate(() => document.scrollingElement.scrollHeight);
      for (const part of [0, .1, .35, .6, .8, 1]) {
        await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), part * height);
        assert.ok(await inView(page, ".at-once b"), `${viewport.width} wide, ${part * 100}% down`);
      }
      await page.click(".at-once a[href='#urgent']");
      await page.waitForFunction(() => { const { top } = document.querySelector("#signs-title").getBoundingClientRect(); return top > 0 && top < innerHeight / 2; });
    });
  }
});

test("a link to a stage or a card leaves all of its picture in view", async () => {
  for (const viewport of [WIDE, TABLET, PHONE]) {
    await visit("the recovery desk", viewport, async (page) => {
      const targets = await page.evaluate(() => [...document.querySelectorAll(".stage"), ...document.querySelectorAll(".card")].map(({ id }) => id));
      for (const id of targets) {
        const { strip, top } = await page.evaluate((id) => {
          location.hash = id;
          const strips = [...document.querySelectorAll(".call, .at-once")].filter((node) => getComputedStyle(node).position === "sticky" && getComputedStyle(node).display !== "contents");
          return { strip: strips[0].getBoundingClientRect().bottom, top: document.getElementById(id).querySelector("svg use").getBoundingClientRect().top };
        }, id);
        assert.ok(top >= strip, `${viewport.width} wide, ${id}: the picture begins at ${Math.round(top)}, and the strip ends at ${Math.round(strip)}`);
      }
    }, { reducedMotion: "reduce" });
  }
});

test("on a phone the button to call 999 is there before the signs", () => visit("the recovery desk", PHONE, async (page) => {
  for (const ref of ["H01", "H02"]) {
    await page.evaluate((ref) => { location.hash = ref; }, ref);
    const { call, sign, bar } = await page.evaluate((ref) => {
      const at = (selector) => document.querySelector(selector).getBoundingClientRect();
      return { call: at(`#${ref} .dial a`), sign: at(`#${ref} li`), bar: at("#guide") };
    }, ref);
    assert.ok(call.height >= TOUCH && call.top > 0 && call.bottom <= sign.top && sign.bottom < bar.top, `${ref}: ${JSON.stringify({ call, sign, bar })}`);
  }
}, { ...FINGER, reducedMotion: "reduce" }));

test("in high contrast one sees what is chosen", async () => {
  for (const [name, choice] of [["the evidence desk", "#sleeping"], ["the recovery desk", "#show-hip"]]) {
    await visit(name, WIDE, async (page) => {
      await page.check(choice, { force: true });
      const [chosen, ...others] = await page.evaluate((choice) => {
        // What one sees: something transparent has the colour of what lies behind it.
        const seen = (node) => {
          const colour = getComputedStyle(node).backgroundColor;
          return /, 0\)$/.test(colour) && node.parentElement ? seen(node.parentElement) : colour;
        };
        const input = document.querySelector(choice);
        return [input, ...document.querySelectorAll(`[name=${input.name}]:not(:checked, [hidden])`)].map((one) => seen(one.nextElementSibling));
      }, choice);
      assert.ok(others.length > 0 && !others.includes(chosen), `${name}: ${chosen}`);
    }, { forcedColors: "active" });
  }
});

test("without scripts every word is there, and the choices still work", async () => {
  const options = { javaScriptEnabled: false };
  await visit("the evidence desk", WIDE, async (page) => {
    await page.check("#sleeping", { force: true });
    const shown = await page.locator(".card:visible").count();
    assert.ok(shown > 0 && shown < await page.locator(".card").count());
    assert.equal(await page.locator("#guide:visible, .people:visible, #ai:visible").count(), 0);
  }, options);
  await visit("the recovery desk", PHONE, async (page) => {
    await page.check("#show-hip", { force: true });
    assert.deepEqual([await page.locator("#H01").isVisible(), await page.locator("#H02").isVisible()], [false, true]);
  }, options);
  await visit("a large hospital's desk", PHONE, async (page) => {
    assert.match(await page.locator("#knee-kneel").innerText(), /\d+\s+of.100 here[\s\S]*About [\d,]+ people answered here/);
    assert.equal(await page.locator("#guide:visible, .hundred:visible").count(), 0);
  }, options);
});

test("without an AI the guide finds what the words are about", async () => {
  for (const [name, words, title] of [
    ["the evidence desk", "Does anything help me to kneel after a new knee?", /kneel/i],
    ["the recovery desk", "When may I drive again?", /^Driving again/],
    ["a large hospital's desk", "How many could kneel after a new knee?", /^Kneel down/],
  ]) {
    await visit(name, WIDE, async (page) => {
      await ask(page, words);
      await page.locator(".caption", { hasText: "No AI is set up" }).waitFor();
      // The evidence desk shows only what it found. The other two mark it.
      const found = await page.waitForFunction(() => {
        const all = [...document.querySelectorAll(".card")], shown = all.filter((card) => card.checkVisibility());
        const one = document.querySelector(":target") ?? (shown.length < all.length && shown[0]), top = one && one.getBoundingClientRect().top;
        return one && top > -2 && top < innerHeight / 2 && one.querySelector("h2, h3").textContent;
      });
      assert.match(await found.jsonValue(), title);
    });
  }
});

test("a sign that needs help now is answered before anything else", async () => {
  for (const name of ["the evidence desk", "the recovery desk", "a large hospital's desk"]) {
    await visit(name, PHONE, async (page) => {
      await ask(page, "My calf is swollen and it hurts");
      await page.getByRole("heading", { name: "Call 111 now" }).waitFor();
      assert.equal(await page.locator("dialog[open] a[href='tel:111'], .panel a[href='tel:111']").first().isVisible(), true);
    });
  }
});
