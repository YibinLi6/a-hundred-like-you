// The partner pages in a real browser: on a wide screen and on a phone, by keyboard, without
// scripts and without an AI. And what the desks tell the agents of other sites.

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { gzipSync } from "node:zlib";
import { NEEDS_DATA, openBrowser, openSites, PATIENCE, readSources } from "./helpers/sites.mjs";

const WIDE = { width: 1440, height: 900 }, TABLET = { width: 1024, height: 768 }, PHONE = { width: 390, height: 844 };
/** The smallest phone, and a wide screen on which somebody has enlarged everything four times. */
const NARROW = { width: 320, height: 640 };
/** What a sheet of A4 has room for between the margins. */
const PAPER = { width: 688, height: 1032 };
/** Which site a page is on, and where there. */
const PAGES = {
  "the evidence desk": ["evidence", "/"],
  "the recovery desk": ["recovery", "/"],
  "the notes of the evidence desk": ["evidence", "/sources"],
  "a large hospital's desk": ["desks-london", "/rvr/"],
  "a desk with fewer than 30 people": ["desks-west-midlands", "/nt445/"],
  "a hospital that is not compared": ["desks-west-midlands", "/rrj/"],
  "a region": ["desks-london", "/"],
};
/** Pages for single tests. The last two ask our desks: a site that is not ours, and our own main page. */
const MORE = {
  "a hospital with wide ranges": ["desks-south-east", "/nt418/"],
  "a small hospital with a note at the top": ["desks-south-west", "/rvj/"],
  "a hospital with a long word in its name": ["desks-south-east", "/rxq/"],
  "another site": ["stranger", "/"],
  "our main page": ["main", "/"],
};
const browser = await openBrowser().catch(() => null);
const when = { skip: browser ? false : "needs Google Chrome" };
/** The pages of the hospitals and the regions, and our main page, can only be built from the records. */
const FROM_RECORDS = { skip: when.skip || NEEDS_DATA };
const isRegions = (name) => PAGES[name][0].startsWith("desks-");
const isHospitals = (name) => isRegions(name) && PAGES[name][1] !== "/";
/** Whether a page is there to be looked at. */
const isBuilt = (name) => !NEEDS_DATA || !isRegions(name);
/** Kilobytes that a page may load by itself, compressed and without the fonts. */
const MOST = 200;

let sites, opening;

before(() => (opening = open()), PATIENCE);
after(async () => {
  await opening.catch(() => {}); // Node doesn't wait for `before` when none of these tests is chosen, so this does.
  await browser?.close();
  await sites?.close();
});

async function open() {
  if (!when.skip) sites = await openSites();
}

/**
 * Opens a page, does something with it and closes it again. Errors on the way are failures.
 *
 * :param source: the address of our source code, as the main site will name it one day
 */
async function visit(name, viewport, visitor, { source, ...options } = {}) {
  const [site, place] = PAGES[name] ?? MORE[name], url = `${sites.addresses[site]}${place}`;
  const context = await browser.newContext({ viewport, ...options }), page = await context.newPage(), wrong = [];
  page.on("pageerror", (error) => wrong.push(error.message));
  page.on("console", (message) => message.type() === "error" && wrong.push(message.text()));
  page.on("response", (response) => response.status() >= 400 && wrong.push(`${response.status()} ${response.url()}`));
  if (source) await page.route(`${sites.addresses.main}/epoch.json`, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...await response.json(), source } });
  });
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
  describe(name, isRegions(name) ? FROM_RECORDS : when, () => {
    test("on a phone everything to tap is large enough", () => visit(name, PHONE, async (page) => {
      const small = await page.locator("button, .btn, summary, label, textarea, a").evaluateAll((all, touch) => all
        .filter((one) => one.checkVisibility() && !one.closest(".skip, .ears, .map") && getComputedStyle(one).display !== "inline")
        .map((one) => ({ what: one.textContent.trim().slice(0, 30), height: Math.round(one.getBoundingClientRect().height) }))
        .filter(({ height }) => height < touch), TOUCH);
      assert.deepEqual(small, []);
    }, FINGER));

    for (const [size, viewport] of Object.entries({ "wide screen": WIDE, tablet: TABLET, phone: PHONE, "small phone": NARROW })) {
      test(`${size}: nothing runs off the side, and every word is easy to read`, () => visit(name, viewport, async (page) => {
        assert.ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth));
        assert.deepEqual(await page.evaluate(cutOff), []);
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
      const loading = [], elsewhere = [], here = new URL(page.url()).origin;
      page.on("response", (response) => {
        if (new URL(response.url()).origin !== here) elsewhere.push(response.url());
        if (!response.url().endsWith(".woff2")) loading.push(response.body().then((body) => gzipSync(body).length));
      });
      await page.reload({ waitUntil: "networkidle" });
      const kilobytes = (await Promise.all(loading)).reduce((sum, size) => sum + size, 0) / 1000;
      assert.ok(kilobytes < MOST, `${Math.round(kilobytes)} KB`);
      // A hospital's page asks our main site where one can write to us.
      assert.deepEqual(elsewhere, isHospitals(name) ? [`${sites.addresses.main}/epoch.json`] : []);
    }));
  });
}

test("figures that are too wide for one line stand below each other", FROM_RECORDS, () => visit("a hospital with wide ranges", WIDE, async (page) => {
  assert.ok(await page.locator(".range", { hasText: "to 100" }).count(), "no range as wide as it can get");
  for (const width of [NARROW.width, PHONE.width, 740, 1000, 1100, 1240, WIDE.width]) {
    await page.setViewportSize({ width, height: WIDE.height });
    assert.deepEqual(await page.evaluate(cutOff), [], `${width} pixels wide`);
  }
}));

test("words that go on below the hidden table keep to the margin", FROM_RECORDS, () => visit("a small hospital with a note at the top", WIDE, async (page) => {
  const bottom = (selector) => page.locator(selector).evaluate((node) => node.getBoundingClientRect().bottom);
  assert.ok(await bottom(".own-desk") > await bottom(".hidden-table") + 100, "they don't go on below it");
  assert.deepEqual(await page.evaluate(cutOff), []);
}));

test("the longest word in a hospital's name has room on the smallest phone", FROM_RECORDS, () => visit("a hospital with a long word in its name", NARROW, async (page) => {
  assert.match(await page.locator("h1").textContent(), /Buckinghamshire/);
  assert.deepEqual(await page.evaluate(brokenWords), []);
}));

/**
 * Runs in the page. Words that come too near to the edge of the window or go past it. The names on a map
 * count, too: they show when somebody points at a patch. Only a name in a picture may reach the edge.
 */
function cutOff() {
  const found = [], words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
  while (words.nextNode()) {
    const text = words.currentNode, node = text.parentElement;
    if (!text.data.trim() || !node.checkVisibility() || node.closest(".ears, .skip, script, style")) continue;
    range.selectNodeContents(text);
    const { left, right } = range.getBoundingClientRect(), room = node.closest(".hundred, .map") ? 0 : 16;
    if (left < room || right > innerWidth - room) found.push(`${text.data.trim().slice(0, 40)}: ${Math.round(left)} to ${Math.round(right)}`);
  }
  return found;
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

test("the first screen shows how sure anyone is, as people", when, async () => {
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

test("a link to a research card shows all of it at once, with everyone who took part", when, () => visit("the evidence desk", WIDE, async (page) => {
  const cut = await page.evaluate(() => [...document.querySelectorAll(".card")].map((card) => {
    location.hash = card.id;
    const [first, last, bar] = ["figure", ".source", "#guide"].map((part) => (card.querySelector(part) ?? document.querySelector(part)).getBoundingClientRect());
    return { card: card.id, from: Math.round(first.top), to: Math.round(last.bottom), bar: Math.round(bar.top) };
  }).filter(({ from, to, bar }) => from < 0 || to > bar));
  assert.deepEqual(cut, []);
}, { reducedMotion: "reduce" }));

test("a card leads to our notes about it, and they lead back", when, () => visit("the evidence desk", PHONE, async (page) => {
  await page.click("#E02 a[href^=sources]");
  await page.waitForURL(/\/sources#E02$/);
  assert.match(await page.locator("section:target h2").innerText(), /^E02 /);
  await page.click("section:target a");
  await page.waitForURL(/\/#E02$/);
  assert.ok(await inView(page, "#E02 h2"));
}));

test("a choice shows its cards, and a link to a card shows it in any case", when, () => visit("the evidence desk", WIDE, async (page) => {
  const all = await shownCards(page);
  await page.locator("#sleeping").focus();
  await page.keyboard.press("Space");
  const sleeping = await shownCards(page);
  assert.ok(sleeping.length > 0 && sleeping.length < all.length);
  const other = all.find((id) => !sleeping.includes(id));
  await page.evaluate((id) => { location.hash = id; }, other);
  assert.ok((await shownCards(page)).includes(other));
}));

test("when to call stays in view, wherever one reads", when, async () => {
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

test("a link to a stage or a card leaves all of its picture in view", when, async () => {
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

test("on a phone the button to call 999 is there before the signs", when, () => visit("the recovery desk", PHONE, async (page) => {
  for (const ref of ["H01", "H02"]) {
    await page.evaluate((ref) => { location.hash = ref; }, ref);
    const { call, sign, bar } = await page.evaluate((ref) => {
      const at = (selector) => document.querySelector(selector).getBoundingClientRect();
      return { call: at(`#${ref} .dial a`), sign: at(`#${ref} li`), bar: at("#guide") };
    }, ref);
    assert.ok(call.height >= TOUCH && call.top > 0 && call.bottom <= sign.top && sign.bottom < bar.top, `${ref}: ${JSON.stringify({ call, sign, bar })}`);
  }
}, { ...FINGER, reducedMotion: "reduce" }));

test("in high contrast one sees what is chosen", when, async () => {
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

test("without scripts every word is there, and the choices still work", when, async () => {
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
});

test("without scripts a hospital's page has its figures, and no words about a picture that isn't there", FROM_RECORDS, () => visit("a large hospital's desk", PHONE, async (page) => {
  assert.match(await page.locator("#knee-kneel").innerText(), /\d+\s+of.100 here[\s\S]*About [\d,]+\speople in the records answered this/);
  assert.equal(await page.locator("#guide:visible, .hundred:visible, .own-desk figcaption:visible").count(), 0);
  assert.ok(await page.locator(".own-desk p").first().isVisible());
}, { javaScriptEnabled: false }));

test("the yellow field and the people stand where the words say", FROM_RECORDS, async () => {
  for (const viewport of [WIDE, PHONE]) {
    await visit("a large hospital's desk", viewport, async (page) => {
      await page.evaluate(lookAtAll);
      const pictures = await page.locator(".question").evaluateAll(measure);
      assert.ok(pictures.length > 30, `${pictures.length} questions`);
      for (const { id, count, low, high, field, crowd, place } of pictures) {
        const where = `${id}, ${viewport.width} wide`;
        assert.ok(Math.abs(field[0] - low) < .3 && Math.abs(field[1] - high) < .3, `${where}: the words say ${low} to ${high}, and the field goes from ${field.join(" to ")}`);
        assert.ok(Math.abs(crowd - count) < place + 3, `${where}: ${count} of 100 in the words, and people in colour up to ${crowd}`);
      }
    });
  }
});

/** Runs in the page. A picture is only drawn when somebody comes near it. */
async function lookAtAll() {
  for (const line of document.querySelectorAll(".hundred")) {
    line.scrollIntoView({ behavior: "instant" });
    for (let frames = 0; !line.matches(".drawn"); frames += 1) {
      if (frames > 600) throw new Error(`The picture in #${line.closest("[id]").id} is never drawn.`);
      await new Promise(requestAnimationFrame);
    }
  }
}

/** Runs in the page. For each question what its words say, and up to where its picture has the field and the people, all out of 100. */
function measure(questions) {
  return questions.filter((question) => question.querySelector(".usual")).map((question) => {
    const line = question.querySelector(".hundred"), canvas = line.querySelector("canvas"), box = line.getBoundingClientRect(), field = question.querySelector(".usual").getBoundingClientRect();
    const of100 = (x) => Math.round(((x - box.left) / box.width) * 1000) / 10;
    const { data, width, height } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
    // The pale people and the field are light. Of the others, nearly everybody wears something dark.
    const isDark = (at) => data[at + 3] > 200 && data[at] * .3 + data[at + 1] * .6 + data[at + 2] * .1 < 90;
    const dark = Array.from({ length: width }, (_, x) => Array.from({ length: height }, (_, y) => isDark((y * width + x) * 4)).filter(Boolean).length);
    // Arms and dogs reach far out. So the crowd ends where it is half as dense as it usually is.
    const last = dark.findLastIndex((some) => some > 0), usually = dark.slice(0, last + 1).toSorted((a, b) => a - b)[Math.floor(last / 2)];
    const end = dark.findLastIndex((some) => some > usually / 2);
    const { left, width: wide } = canvas.getBoundingClientRect(), [low, high] = question.querySelector(".range").textContent.match(/\d+/g).map(Number);
    return { id: question.id, count: Number(line.dataset.count), low, high, field: [of100(field.left), of100(field.right)], crowd: end < 0 ? 0 : of100(left + (end / width) * wide), place: Number(getComputedStyle(line).getPropertyValue("--rows")) };
  });
}

test("where a hospital has no figures, its people as the public file shows them come first", FROM_RECORDS, async () => {
  for (const [viewport, room] of [[WIDE, 1], [PHONE, 2]]) {
    await visit("a desk with fewer than 30 people", viewport, async (page) => {
      const { bottom } = await page.locator(".own-desk canvas").evaluate((canvas) => canvas.getBoundingClientRect().toJSON());
      assert.ok(bottom < viewport.height * room, `${viewport.width} wide: down to ${Math.round(bottom)}`);
    });
  }
});

test("a hospital can answer us as soon as our source code has an address, and nothing moves for it", FROM_RECORDS, async () => {
  const places = (page) => page.evaluate(() => [...document.querySelectorAll("h1, h2, .question")].map((node) => Math.round(node.getBoundingClientRect().top)));
  for (const name of ["a large hospital's desk", "a desk with fewer than 30 people"]) {
    for (const viewport of [WIDE, PHONE]) {
      const without = await visit(name, viewport, async (page) => {
        assert.equal(await page.locator(".tell").evaluateAll((lines) => lines.filter((line) => line.checkVisibility({ visibilityProperty: true })).length), 0, "without an address there is nothing to press");
        return places(page);
      });
      await visit(name, viewport, async (page) => {
        const links = page.getByRole("link", { name: "Tell us", exact: true });
        await links.first().waitFor();
        assert.deepEqual(await links.evaluateAll((all) => all.map((link) => link.href)), Array(2).fill("https://example.com/someone/our-code/issues"));
        assert.deepEqual(await places(page), without);
      }, { source: "https://example.com/someone/our-code" });
    }
  }
});

/** Runs in the page of any site, and asks one of our desks the way the official runtime does. */
async function askDesk([desk, name, args]) {
  const { ActionBridgeClient } = await import("/runtime/action-transport.js");
  const client = new ActionBridgeClient(new URL("bridge/action-bridge.html", desk).href);
  try {
    await client.connect();
    return await client.request("execute", { name, args, requestId: crypto.randomUUID(), slyData: {} });
  } finally {
    client.dispose();
  }
}

test("another site gets a card word for word, with its source and a link that leads to it", when, async () => {
  const { evidence, recovery } = await readSources();
  await visit("another site", WIDE, async (page) => {
    for (const [site, name, cards, ref] of [["recovery", "first_weeks", recovery, "H21"], ["evidence", "find_evidence", evidence, "E01"]]) {
      const desk = `${sites.addresses[site]}/`, { says, appliesTo, source } = cards.find((card) => card.ref === ref);
      const { replies, ...rest } = await page.evaluate(askDesk, [desk, name, { joint: "knee", about: "kneeling" }]);
      assert.deepEqual(Object.keys(rest), ["next"], "a small model copies whatever else there is");
      const reply = replies.find((one) => one.startsWith(`${says} `));
      assert.ok(reply, `${ref} is not among the replies:\n${replies.join("\n")}`);
      assert.equal(reply.slice(says.length), `${site === "evidence" ? ` Who it is about: ${appliesTo}` : ""} Source: ${source}, on [A Hundred Like You](${desk}#${ref}).`);
      const nothing = await page.evaluate(askDesk, [desk, name, { joint: "knee", about: "zebra" }]);
      assert.equal(nothing.next, "There is no card on this. Say so.");
    }
    await page.goto(`${sites.addresses.recovery}/#H21`);
    assert.ok(await inView(page, "#H21 h3"));
  });
});

test("our own main page gets the references, because it shows the cards itself", FROM_RECORDS, async () => {
  await visit("our main page", WIDE, async (page) => {
    for (const [site, name, ref] of [["recovery", "first_weeks", "H21"], ["evidence", "find_evidence", "E01"]]) {
      const { report, cards } = await page.evaluate(askDesk, [`${sites.addresses[site]}/`, name, { joint: "knee", about: "kneeling" }]);
      assert.ok(report.includes(`[${ref}]`) && cards.some(({ reference, reply }) => reference === `[${ref}]` && !reply), report);
    }
  });
});

// Where no card is about something, the search may still name the closest ones.
// A search engine for agentic websites does that in its visitors' browsers, before it sends anybody to us.
test("another site can read what a bridge shares and with whom, without running it", when, async () => {
  for (const name of ["the evidence desk", "the recovery desk", "a large hospital's desk", "our main page"].filter(isBuilt)) {
    const [site, place] = PAGES[name] ?? MORE[name], address = `${sites.addresses[site]}${place}`;
    if (site === "main" && NEEDS_DATA) continue;
    const [page, code] = await visit("another site", WIDE, (page) => page.evaluate(async (address) => {
      const manifest = await fetch(`${address}bridge/agent-manifest.json`), { actions } = await manifest.json();
      return Promise.all([`${address}bridge/action-bridge.html`, new URL(actions.module, manifest.url)].map(async (file) => (await fetch(file)).text()));
    }, address));
    assert.match(page, /<script type="module" src="[^"]+\/runtime\/action-bridge\.js">/, name);
    const says = { name: /\bname: "(\w+)"/.exec(code)?.[1], effect: /\beffect: "(\w+)"/.exec(code)?.[1], callerOrigins: /\bcallerOrigins: \["\*"\]/.test(code) ? ["*"] : null };
    const does = await visit(name, WIDE, (page) => page.evaluate(async () => {
      const { registerActions } = await import(new URL("/bridge/bridge-actions.js", location.href).href), registered = [];
      registerActions({ register: ({ name, effect, callerOrigins }) => registered.push({ name, effect, callerOrigins }) });
      return registered;
    }));
    assert.deepEqual(does, [says], name);
  }
});

test("another site hears that there is no card on something whenever our own main page does", FROM_RECORDS, async () => {
  const requests = [["recovery", "first_weeks"], ["evidence", "find_evidence"]].flatMap(([site, name]) => ["kneeling", "dancing", "zebra"].map((about) => [`${sites.addresses[site]}/`, name, { joint: "knee", about }]));
  const askAll = (from) => visit(from, WIDE, async (page) => {
    const answers = [];
    for (const request of requests) answers.push(await page.evaluate(askDesk, request));
    return answers;
  });
  const ours = await askAll("our main page"), theirs = await askAll("another site"), isNone = (words) => words.startsWith("There is no card on this.");
  requests.forEach((request, i) => {
    const { replies = [theirs[i].report] } = theirs[i];
    assert.ok(replies.length > 0 && replies.every((reply) => isNone(reply) === isNone(ours[i].report)), `${JSON.stringify(request)}\n${ours[i].report}\n${replies.join("\n")}`);
  });
});

const askHospital = (page, [region, place], about) => page.evaluate(askDesk, [`${sites.addresses[region]}${place}`, "how_did_it_go", { joint: "knee", about }]);

test("a hospital's desk sends no figure, and tells other sites why and where it stands", FROM_RECORDS, async () => {
  const large = PAGES["a large hospital's desk"], address = `${sites.addresses[large[0]]}${large[1]}`;
  await visit("another site", WIDE, async (page) => {
    const { report } = await askHospital(page, large, "kneeling");
    assert.match(report, /^This desk can show how many people operated on here could kneel down and get up again easily or with a little difficulty \[RVR:knee-kneel\]\. It sends no number, because that must not stand without what is usual and what chance can do\. All of it is on the desk's page: \[[^\]]+, A Hundred Like You\]\(/);
    assert.ok(report.endsWith(`(${address}#knee-kneel).`), report);
    assert.doesNotMatch(report, /\d+ (of|out of) 100/);
    const overall = await askHospital(page, large, "How did it go for people here?");
    assert.match(overall.report, /\[RVR:knee-better\]\..*\[RVR:knee-result\]\. It sends no number, .* It says nothing about how good the care is\.$/);
    const { report: singing } = await askHospital(page, large, "singing in a choir");
    assert.match(singing, /^Nobody was asked about this\. What people operated on here were asked is on the desk's page: \[/);
    assert.ok(singing.endsWith(`(${address}).`), singing);
    const leftOut = await askHospital(page, ["desks-yorkshire", "/rcb/"], "the knee giving way");
    assert.match(leftOut.report, /are not used, because something seems to have gone wrong when they were recorded \[RCB:knee-giveway\]\. This is about the records\. It says nothing about care\. What people across England said is on the desk's page: /);
    const tooFew = await askHospital(page, PAGES["a desk with fewer than 30 people"], "kneeling");
    assert.match(tooFew.report, /^The records hold too few answers to "Kneel down and get up again" from here to say something fair \[NT445:knee-kneel\]\. What people across England said is on the desk's page: /);
  });
  await visit("our main page", WIDE, async (page) => {
    const { report } = await askHospital(page, large, "kneeling");
    assert.equal(report, '[RVR:knee-kneel] shows how "Kneel down and get up again" went for people operated on here.', "our own page shows the figure, with all that belongs to it");
  });
});

// "Feel much better overall: 81 of 100" would be such an answer. Our page promises to give none.
test("asked whether the hospital is any good, no desk answers with a figure", FROM_RECORDS, async () => {
  const large = PAGES["a large hospital's desk"], cannotSay = "This desk can't say that. It has what people answered, and a difference can also come from who is operated on here, and from who answered.";
  for (const asking of ["another site", "our main page"]) await visit(asking, WIDE, async (page) => {
    for (const about of ["Is this hospital any good?", "Are its surgeons better than others?"]) assert.equal((await askHospital(page, large, about)).report, cannotSay, about);
    assert.match((await askHospital(page, large, "How good were the results for people at this hospital?")).report, /\[RVR:knee-better\]/);
  });
  const hear = (page, words) => page.locator(".caption", { hasText: words }).waitFor();
  await visit("a large hospital's desk", WIDE, async (page) => {
    await ask(page, "Is this hospital any good?");
    await hear(page, "Nobody was asked about this.");
    await setUpAnAi(page, cannotSay); // As its instructions say, it looks nothing up.
    await ask(page, "Is this hospital any good?");
    await hear(page, /This desk can.t say that\./);
    assert.equal(await page.evaluate(() => location.hash), "", "it leads to no figure");
  });
});

/** Sets up an AI on this computer that says the same to everything. */
async function setUpAnAi(page, says) {
  const address = "http://127.0.0.1:59999", headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
  await page.route(`${address}/**`, (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    if (route.request().url().endsWith("/models")) return route.fulfill({ headers, json: { data: [{ id: "a-model" }] } });
    if (!route.request().url().endsWith("/chat/completions")) return route.fulfill({ headers, json: {} });
    const choice = (part, finish_reason) => ({ choices: [{ index: 0, [part]: { role: "assistant", content: says }, finish_reason }] });
    if (!route.request().postDataJSON().stream) return route.fulfill({ headers, json: choice("message", "stop") });
    return route.fulfill({ headers, contentType: "text/event-stream", body: `data: ${JSON.stringify(choice("delta", "stop"))}\n\ndata: [DONE]\n\n` });
  });
  await page.click("#ai");
  await page.fill("[name=address]", `${address}/v1`);
  await page.getByRole("button", { name: "Show its models" }).click();
  await page.getByRole("button", { name: "a-model" }).click();
  await page.locator("#ai", { hasText: /guide: on/ }).waitFor();
}

test("our main page can read what is usual at a hospital, and has the words of that hospital's page for it", FROM_RECORDS, () => visit("our main page", WIDE, async (page) => {
  const [region, place] = PAGES["a large hospital's desk"], address = `${sites.addresses[region]}${place}`;
  const { range, label, sentence } = await page.evaluate(async (address) => {
    const { sayChance } = await import(new URL("/count/say-chance.js", location.href).href);
    const [{ questions }, own, usual] = await Promise.all(["/catalogue/catalogue.json", `${address}own.json`, `${address}usual.json`].map(async (file) => (await fetch(file)).json()));
    return sayChance(questions.find(({ id }) => id === "knee-kneel"), own.figures["knee-kneel"].of100, usual.figures["knee-kneel"], 256);
  }, address);
  await page.goto(address);
  const words = (await page.locator("#knee-kneel").textContent()).replace(/\s+/g, " ");
  assert.ok(words.includes(`${range} ${label}`) && words.includes(sentence), `${words}\n${range} ${label}. ${sentence}`);
}));

test("without an AI the guide finds what the words are about", when, async () => {
  for (const [name, words, title] of [
    ["the evidence desk", "Does anything help me to kneel after a new knee?", /kneel/i],
    ["the recovery desk", "When may I drive again?", /^Driving again/],
    ["a large hospital's desk", "How many could kneel after a new knee?", /^Kneel down/],
  ].filter(([name]) => isBuilt(name))) {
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

test("a sign that needs help now is answered before anything else", when, async () => {
  for (const name of ["the evidence desk", "the recovery desk", "a large hospital's desk"].filter(isBuilt)) {
    await visit(name, PHONE, async (page) => {
      await ask(page, "My calf is swollen and it hurts");
      await page.getByRole("heading", { name: "Call 111 now" }).waitFor();
      assert.equal(await page.locator("dialog[open] a[href='tel:111'], .panel a[href='tel:111']").first().isVisible(), true);
    });
  }
});
