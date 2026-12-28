// Experiment 6: what somebody taps about themselves stays on the page, and the list of what left it
// is held against what the servers saw and what the other website heard.

import assert from "node:assert/strict";
import { test } from "node:test";
import { inRoot, readJson } from "../../tools/files.mjs";
import { handOn } from "../page/helpers/hands.mjs";
import { holdBack, openPage, sites, skip, textOf, untilText } from "./helpers/page.mjs";

const world = sites();
const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));
const cards = await readJson(inRoot("sites", "evidence", "cards.json"));
const EXAMPLE = ["now 0", "disability yes", "sex woman"];
const NOTHING_LEFT = "nothing has left this page";

/** Opens the page and waits until all it loads by itself is there. */
async function open(t, options) {
  const page = await openPage(t, world.site, { hash: "#tap", ...options });
  await page.waitForSelector("#tap [data-ask]:not(.soon)");
  await page.waitForLoadState("networkidle");
  return page;
}
const tap = (page, answer) => page.click(`#tap [data-answer="${answer}"]`);
const list = (page) => textOf(page, "#tap [data-list]");
const figure = (page) => textOf(page, "#tap [data-figure] .fact");
const status = (page) => textOf(page, "#tap [data-status]");

test("three taps change the figure, and not one request leaves the page", { skip }, async (t) => {
  const page = await open(t);
  const before = world.site.asked.length;
  assert.equal(await figure(page), String(facts["knee-kneel-everyone"].value));
  assert.match(
    await textOf(page, "#tap [data-figure]"),
    /^\d+ of 100 people overall could kneel /,
    "nobody takes it for the figure of people like them",
  );
  const figures = new Set([await figure(page)]);
  for (const answer of EXAMPLE) {
    await tap(page, answer);
    await untilText(page, "#tap [data-aloud]", NOTHING_LEFT);
    figures.add(await figure(page));
  }
  assert.equal(await figure(page), String(facts.example.value));
  assert.match(await textOf(page, "#tap [data-figure]"), /^\d+ of 100 people like you could kneel /);
  assert.ok(figures.size > 2, "the figure follows the taps");
  assert.match(await status(page), /^3 taps, and nothing has left this page\./);
  assert.equal(await list(page), "Nothing.");
  await page.waitForTimeout(500);
  assert.deepEqual(world.site.asked.slice(before), [], "the servers agree");
});

test("whoever listens hears the figure after every tap, and then what came back", { skip }, async (t) => {
  const page = await open(t),
    aloud = () => textOf(page, "#tap [data-aloud]");
  for (const answer of EXAMPLE) {
    await tap(page, answer);
    await untilText(page, "#tap [data-aloud]", NOTHING_LEFT);
    assert.ok((await aloud()).startsWith(`${await figure(page)} of 100 people `), await aloud());
  }
  await page.click("#tap [data-ask]");
  await untilText(page, "#tap [data-aloud]", /^Back came \d+ cards\. The first: .+\. One message has left this page\./);
});

test(
  "whoever pushes the page on between two answers in the same place has given both, wherever the push begins",
  { skip },
  async (t) => {
    // The finger begins at the answer. The wheel is turned above this step, before the page moves and after.
    for (const [isFinger, options, height] of [
      [true, { width: 390, height: 844, isMobile: true, hasTouch: true }, 420],
      [false, { width: 1440, height: 900 }, 620],
    ]) {
      const page = await open(t, options);
      const middle = (answer) =>
        page.locator(`#tap [data-answer="${answer}"]`).evaluate((button) => {
          const { x, y, width, height } = button.getBoundingClientRect();
          return { x: x + width / 2, y: y + height / 2 };
        });
      await page.evaluate(
        (by) => scrollBy({ top: by, behavior: "instant" }),
        (await middle("disability yes")).y - height,
      );
      const place = await middle("disability yes"),
        hand = await handOn(page, { isFinger });
      await hand.press(place, 0);
      await hand.push(isFinger ? place : { x: 100, y: 40 }, (await middle("sex woman")).y - place.y, 200);
      await page.waitForFunction(
        ({ x, y }) => document.elementFromPoint(x, y).closest("[data-answer]")?.dataset.answer === "sex woman",
        place,
      );
      if (!isFinger) assert.equal(await page.evaluate(() => document.elementFromPoint(100, 40).closest("#tap")), null);
      await hand.press(place, isFinger ? 750 : 600);
      await untilText(page, "#tap [data-status]", `2 taps, and ${NOTHING_LEFT}.`);
    }
  },
);

test("an answer stays under the finger, whatever the words around it need", { skip }, async (t) => {
  // A low window, one with little room beside the title, and a phone, where the figure and its words stand above the answers.
  for (const [width, high, isStill] of [
    [1366, 650, true],
    [1024, 768, false],
    [390, 844, false],
  ]) {
    const page = await open(t, { width, height: high });
    const top = (one) => page.locator(`#tap ${one}`).evaluate((node) => node.getBoundingClientRect().top);
    for (const [answer, height] of [
      ["now 1", 440],
      ["disability yes", 400],
      ["sex woman", 360],
    ]) {
      // in one place they would count as a double click
      const button = `[data-answer="${answer}"]`;
      await page.evaluate((by) => scrollBy({ top: by, behavior: "instant" }), (await top(button)) - height);
      const before = await top(button),
        title = await top("h2"),
        { x, y } = await page.locator(`#tap ${button}`).boundingBox();
      await page.mouse.click(x + 60, y + 15); // page.click would move the page first
      const where = `${answer} at ${width}x${high}`;
      assert.equal(await page.getAttribute(`#tap ${button}`, "aria-pressed"), "true", where);
      assert.ok(
        Math.abs((await top(button)) - before) <= 1,
        `${where} stood at ${before}, now at ${await top(button)}`,
      );
      if (isStill) assert.equal(await top("h2"), title, `${where}: nothing else moves, either`);
    }
  }
});

test("a finger that taps twice takes nothing back", { skip }, async (t) => {
  const page = await open(t, { width: 390, height: 844, hasTouch: true });
  const answer = page.locator('#tap [data-answer="sex woman"]');
  await answer.scrollIntoViewIfNeeded();
  const { x, y } = await answer.boundingBox(),
    place = { x: x + 20, y: y + 20 },
    hand = await handOn(page, { isFinger: true });
  await hand.press(place, 0);
  await hand.press(place, 200);
  assert.equal(await answer.getAttribute("aria-pressed"), "true");
});

/** Lets the frame of the other website hand on every message that reaches it. */
const listenIn = (origin, heard) => async (page) => {
  await page.context().exposeBinding("handOn", (_, message) => {
    heard.push(message);
  });
  await page.context().addInitScript((origin) => {
    if (location.origin !== origin) return;
    addEventListener("message", ({ ports }) =>
      ports.forEach((port) => port.addEventListener("message", ({ data }) => globalThis.handOn(data))),
    );
  }, origin);
};

test("asking the evidence desk sends one message, and the page shows it word for word", { skip }, async (t) => {
  const { origins, asked } = world.site;
  const heard = [];
  const page = await open(t, { before: listenIn(origins.evidence, heard) });
  for (const answer of EXAMPLE) await tap(page, answer);
  const before = asked.length;
  await page.click("#tap [data-ask]");
  await untilText(page, "#tap [data-aloud]", "One message has left this page.");

  const shown = await page.locator("#tap [data-list] code").allInnerTexts();
  assert.deepEqual(
    shown.map((text) => JSON.parse(text)),
    heard,
    "it is what the other website heard, and all of it",
  );
  assert.equal(shown.length, 1);
  assert.deepEqual(Object.keys(heard[0].args).sort(), ["about", "joint"]);
  assert.doesNotMatch(shown[0], /disab|wom[ae]n|"now"|not at all|"0"/i, "nothing she tapped is in it");
  assert.match(
    await list(page),
    new RegExp(
      `^To the evidence desk, another website at ${new URL(origins.evidence).host} .* ${shown[0].length} characters Back came \\d+ cards\\. The first: `,
    ),
  );

  // What the browser fetched for it are the files of the other site's answering page. They are the same for everybody.
  const fetched = asked.slice(before);
  assert.ok(fetched.length > 0);
  for (const line of fetched) assert.match(line, new RegExp(`^GET ${origins.evidence}/[^?]*$`));

  const link = page.locator("#tap [data-list] a");
  const [, ref] = /#(E\d\d)$/.exec(await link.getAttribute("href"));
  assert.equal(
    await link.innerText(),
    cards.find((card) => card.ref === ref).title,
    "the title is the one the desk published",
  );

  await page.click("#tap [data-ask]");
  await untilText(page, "#tap [data-aloud]", "2 messages have left this page.");
  assert.equal(heard.length, 2, "asked again, the other website hears it again, and the page counts it");
  assert.deepEqual(
    (await page.locator("#tap [data-list] code").allInnerTexts()).map((text) => JSON.parse(text)),
    heard,
  );
});

test(
  "what stands above the list always fits it: files that another part of the page asks for are in both",
  { skip },
  async (t) => {
    const page = await open(t);
    await tap(page, "sex woman");
    await untilText(page, "#tap [data-status]", `One tap, and ${NOTHING_LEFT}.`);
    const before = world.site.asked.length;
    await page.click("#count [data-choose]");
    await untilText(page, "#count [data-aloud]", " compared, ", 60_000);
    await page.waitForLoadState("networkidle");
    const asked = [...new Set(world.site.asked.slice(before).map((line) => line.replace(/^GET /, "")))];
    assert.ok(asked.length > 300, `${asked.length} files`);
    await page.waitForFunction((all) => document.querySelectorAll("#tap [data-list] code").length >= all, asked.length);
    assert.deepEqual(
      (await page.locator("#tap [data-list] code").allInnerTexts()).toSorted(),
      asked.toSorted(),
      "every file the servers were asked for, and no other",
    );
    assert.equal(
      await status(page),
      "One tap. Since then, this page has asked for the files below. None of your answers is in that. Now ask another website what helps.",
    );
    const heard = await textOf(page, "#tap [data-aloud]");
    assert.ok(
      /^\d+ of 100 people like you /.test(heard) && heard.endsWith(` ${await status(page)}`),
      `whoever listens hears the figure first: ${heard}`,
    );
    await tap(page, "disability yes");
    assert.match(await status(page), /^2 taps\. Since the first one, this page has asked for the files below\./);

    await page.click("#tap [data-again]");
    assert.equal(await list(page), "Nothing.");
    await tap(page, "sex woman");
    assert.match(await status(page), new RegExp(`^One tap, and ${NOTHING_LEFT}\\.`), "a new beginning is a new list");
  },
);

test(
  "a file that was asked for before the first tap has not left because of it, however late it comes",
  { skip },
  async (t) => {
    const { before, letGo } = holdBack("**/check/results/unseen_year.json");
    const page = await openPage(t, world.site, { hash: "#tap", before });
    await page.waitForSelector("#tap [data-ask]:not(.soon)");
    const late = page.waitForResponse("**/check/results/unseen_year.json");
    // Everything else is there once the servers have been quiet for a while.
    for (let quiet = 0, seen = 0; quiet < 10; quiet = seen === world.site.asked.length ? quiet + 1 : 0) {
      seen = world.site.asked.length;
      await page.waitForTimeout(100);
    }
    await tap(page, "sex woman");
    letGo();
    await (await late).finished();
    await page.waitForTimeout(500);
    assert.equal(await list(page), "Nothing.");
    assert.match(await status(page), new RegExp(`^One tap, and ${NOTHING_LEFT}\\.`));
  },
);

test(
  "who starts again while the desk is asked has started again: nothing is sent, and no answer comes",
  { skip },
  async (t) => {
    const heard = [];
    const { origins } = world.site;
    const page = await open(t, { before: listenIn(origins.evidence, heard) });
    const answering = Promise.withResolvers();
    await page.route("**/bridge/action-bridge.html", async (route) => {
      await answering.promise;
      await route.continue();
    });
    const late = page.waitForResponse("**/bridge/action-bridge.html");
    for (const answer of EXAMPLE) await tap(page, answer);
    await page.click("#tap [data-ask]");
    assert.equal(await status(page), "Asking the evidence desk.");
    await page.click("#tap [data-again]");
    const [first, beginning] = [await status(page), /^Tap your answers\./];
    assert.match(first, beginning);
    assert.equal(
      await page.locator("#tap [data-ask]").getAttribute("aria-disabled"),
      null,
      "the button is for a new question",
    );
    answering.resolve();
    await (await late).finished();
    await page.waitForTimeout(1500); // the desk would have answered by now
    assert.equal(await status(page), first);
    assert.equal(await list(page), "Nothing.");
    await tap(page, "sex woman");
    assert.match(await status(page), new RegExp(`^One tap, and ${NOTHING_LEFT}\\.`));
    assert.deepEqual(heard, []);

    await page.click("#tap [data-ask]");
    await untilText(page, "#tap [data-aloud]", "One message has left this page.");
    assert.equal(heard.length, 1);
  },
);

test("without a connection the taps still work, and only the question fails", { skip }, async (t) => {
  const page = await open(t, { expected: /ERR_INTERNET_DISCONNECTED|ERR_FAILED|chrome-error/ });
  await page.context().setOffline(true);
  for (const answer of EXAMPLE) await tap(page, answer);
  await untilText(page, "#tap [data-aloud]", `3 taps, and ${NOTHING_LEFT}`);
  assert.equal(await figure(page), String(facts.example.value));
  await page.click("#tap [data-ask]");
  await untilText(
    page,
    "#tap [data-status]",
    "The evidence desk can't be reached right now. Try again in a minute.",
    30_000,
  );
  assert.equal(await textOf(page, "#tap [data-aloud]"), await status(page), "a screen reader hears it too");
  await tap(page, "sex woman");
  assert.match(await status(page), /^4 taps/, "whoever goes on tapping reads about their taps again");
  await page.context().setOffline(false);
  await page.click("#tap [data-ask]");
  await untilText(page, "#tap [data-status]", "One message has left this page.");
});

test("everything our scripts can send is written down, word for word", { skip }, async (t) => {
  const page = await open(t, { expected: /404|WebSocket/ });
  await tap(page, "sex woman");
  await page.evaluate(async () => {
    navigator.sendBeacon("/one", "a beacon");
    await fetch("/two", { method: "POST", body: "a fetch" });
    const request = new XMLHttpRequest();
    request.open("POST", "/three");
    await new Promise((done) => {
      request.onloadend = done;
      request.send("an old request");
    });
    const { port1 } = new MessageChannel();
    port1.postMessage({ a: "message" });
    new Image().src = "/four.png?she=woman";
  });
  await untilText(page, "#tap [data-list]", "?she=woman");
  const all = await page.locator("#tap [data-list]").innerText();
  for (const words of ["a beacon", "a fetch", "an old request", '{"a":"message"}'])
    assert.ok(all.includes(words), `${words} is missing in: ${all}`);
  assert.ok(await page.locator("#tap .left").evaluate((node) => node.classList.contains("sent")));
});

test("by keyboard: an answer keeps the focus, and can be taken back", { skip }, async (t) => {
  const page = await open(t);
  await page.focus('#tap [data-answer="now 0"]');
  const focused = () =>
    page.evaluate(() => ({
      answer: document.activeElement.dataset.answer,
      pressed: document.activeElement.getAttribute("aria-pressed"),
    }));
  await page.keyboard.press("Enter");
  assert.deepEqual(await focused(), { answer: "now 0", pressed: "true" });
  await page.keyboard.press("Tab");
  assert.equal((await focused()).answer, "now 1");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press(" ");
  assert.deepEqual(await focused(), { answer: "now 0", pressed: "false" });
  assert.equal(await figure(page), String(facts["knee-kneel-everyone"].value));

  // The desk has to wait with its answer until the button was pressed a second time.
  const twice = Promise.withResolvers();
  await page.route("**/bridge/action-bridge.html", async (route) => {
    await twice.promise;
    await route.continue();
  });
  await page.focus("#tap [data-ask]");
  await page.keyboard.press("Enter");
  assert.equal(
    await page.locator("#tap [data-ask]").getAttribute("aria-disabled"),
    "true",
    "while the desk is asked, the button is off",
  );
  await page.keyboard.press("Enter"); // does nothing
  twice.resolve();
  await untilText(page, "#tap [data-aloud]", "One message has left this page.");
  assert.deepEqual(
    await page.evaluate(() => [
      document.activeElement.textContent,
      document.activeElement.getAttribute("aria-disabled"),
    ]),
    ["Ask the evidence desk", null],
  );
  assert.equal(await page.locator("#tap [data-list] code").count(), 1);

  await page.focus("#tap [data-again]");
  await page.keyboard.press("Enter");
  assert.equal((await focused()).answer, "now 0", "after starting again the first answer has the focus");
  assert.ok(await page.locator("#tap [data-again]").isHidden());
});
