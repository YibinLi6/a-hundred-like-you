// The garden club as it stands online: one tap on the ready question, one yes, one answer. In a real browser,
// with the headers of the real host, and through the real code of our relay. Only the model behind it is a script.

import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { build, buildOnline } from "../../examples/build.mjs";
import { filesIn, inRoot, readJson } from "../../tools/files.mjs";
import { originsOf } from "../../tools/origins.mjs";
import { NOTICES } from "../../worker/src/notices.js";
import { NEEDS_DATA } from "../count/world.mjs";
import { openSites } from "../sites.mjs";
import { COPY } from "./judge.mjs";
import { ask, openCaller } from "./helpers/caller.mjs";
import { FREE_BEDS, gardener, missingFor, MOTHER, openClub, play, REQUEST, tapAndAsk } from "./helpers/club.mjs";
import { useScript } from "./helpers/script.mjs";
import { openBrowser } from "./helpers/world.mjs";

const browser = NEEDS_DATA ? null : await openBrowser().catch(() => null);
const when = { skip: NEEDS_DATA || (browser ? false : "needs Google Chrome"), timeout: 120_000 };
const PHONE = { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true };
const THE_BED = "Bed 4 is free, and nobody has to kneel there.",
  NOTHING = "I have no answer from A Hundred Like You.";
let ours, club, opening;

before(() => (opening = open()));
after(async () => {
  await opening.catch(() => {}); // Node doesn't wait for `before` when none of these tests is chosen, so this does.
  await browser?.close();
  await club?.close();
  await ours?.close();
});

async function open() {
  if (when.skip) return;
  ours = await openSites();
  club = await openClub({ origins: ours.origins });
}

/**
 * Opens the club's page and lets `look` see to it.
 *
 * :param look: gets { page, tap, went }. `tap(question, { consent })` taps a ready question and returns the answer,
 *   and `went` fills with every address that the page asks for something
 */
async function visit(look, { at = club, device } = {}) {
  const went = [],
    refused = [];
  const prepare = async (page) => {
    page.on("request", (request) => went.push(request.url()));
    page.on("console", (message) => {
      if (/Content Security Policy|TrustedHTML/i.test(message.text())) refused.push(message.text());
    });
    await page.route(/^https:/, (route) => route.abort()); // nothing here leaves this computer
  };
  const caller = await openCaller(browser, at.address, { ...(device && { device }), prepare });
  const tap = (question, how) => tapAndAsk(caller, question, how);
  try {
    await look({ ...caller, tap, went });
    assert.deepEqual([...caller.problems, ...refused], []);
  } finally {
    await caller.close();
  }
}

/** How far below the upper edge of the chat the last answer begins. */
const startOfTheAnswer = () => {
  const answer = [...document.querySelectorAll("#ns-msgs .user ~ .bot:not(.ns-consent, .ns-private-note)")].at(-1);
  return answer.getBoundingClientRect().top - document.querySelector("#ns-msgs").getBoundingClientRect().top;
};
const isInView = (element) => {
  const { top, bottom, left, right } = element.getBoundingClientRect();
  return top >= 0 && left >= 0 && bottom <= innerHeight && right <= innerWidth;
};

test("one tap and one yes: our figure with its source, and below it the club's own free bed", when, () =>
  visit(async ({ page, tap }) => {
    assert.equal(await page.textContent("#assistant-status"), "The assistant is ready.");
    const answer = await tap(MOTHER),
      { text, links, cards } = answer;
    assert.deepEqual(missingFor(answer), []);
    assert.equal(cards.length, 1);
    assert.equal(cards[0].title, "🔗 Contact A Hundred Like You on your behalf?");
    assert.equal(cards[0].request, `“${REQUEST}”`, "every word that leaves the club stands on the card");
    assert.match(
      text,
      /^About six months after a new knee, 12 of 100 women with a disability who could not kneel down [^]* Source: A Hundred Like You, counted from NHS England patient questionnaires/,
    );
    assert.ok(text.endsWith(`\n\n${THE_BED}`), text);
    assert.deepEqual(links, [`${ours.origins.main}/#knee-kneel`]);
    assert.equal(club.model.askedAbout(MOTHER).length + club.model.askedAbout(REQUEST).length, 5, "calls of the model");
    assert.match(
      await page.textContent(".beds li:last-child"),
      /^Bed 4As high as a table\..+Free$/,
      "the page says the same of that bed",
    );
  }),
);

test(
  "on a phone the question is in the first view, the card comes into view, and then the beginning of the answer",
  when,
  () =>
    visit(
      async ({ page }) => {
        for (const words of [".made-up", "h1", "header .question"])
          assert.ok(await page.locator(words).evaluate(isInView), words);
        await page.tap("header .question");
        await page.waitForSelector(".ns-consent-actions button");
        await page.waitForFunction(isInView, await page.$('.ns-consent-actions [data-d="decline"]'), {
          timeout: 5_000,
        });
        assert.ok(await page.locator(".ns-consent-title").evaluate(isInView));
        assert.ok(
          await page.locator(".ns-consent-title").evaluate((title) => title === document.activeElement),
          "a screen reader reads the card",
        );
        await page.tap('.ns-consent-actions [data-d="allow"]');
        await page.waitForSelector(".ns-private-note", { timeout: 60_000 });
        await page.waitForFunction(`Math.abs((${startOfTheAnswer})()) < 5`, null, { timeout: 5_000 });
        for (const width of [390, 320]) {
          await page.setViewportSize({ width, height: 664 });
          assert.ok(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            `nothing sticks out at ${width}`,
          );
        }
      },
      { device: PHONE },
    ),
);

for (const { why, consent, site } of [
  { why: "the visitor says no", consent: "decline" },
  { why: "our site is down", site: "main" },
]) {
  test(`${why}: the club says that it has no answer, and still knows its own beds`, when, () =>
    visit(async ({ tap, went }) => {
      if (site) await ours.stop(site);
      try {
        assert.equal((await tap(MOTHER, { consent })).text, NOTHING);
        if (consent)
          assert.deepEqual(
            went.filter((address) => address.startsWith(ours.origins.main)),
            [],
            "nothing went to us",
          );
        const { text, cards } = await tap(FREE_BEDS);
        assert.deepEqual([text, cards], [THE_BED, []]);
      } finally {
        if (site) await ours.start(site);
      }
    }),
  );
}

test(
  "when the day's share is used up, the page says so before anybody asks, and a key of one's own works",
  when,
  async () => {
    const empty = await openClub({ origins: ours.origins, dailyNeurons: 0 });
    const words =
      /^Today's free AI is used up\. The next share begins at \d{1,2}:\d\d [ap]m\. With a key of your own you can ask now\. Put it into the AI model settings, below the chat\.$/;
    try {
      await visit(
        async ({ page, tap, went, ...caller }) => {
          await page.waitForFunction(() => document.querySelector(".ns-settings").open);
          assert.match(await page.textContent("#assistant-status"), words);
          const { text, cards } = await tap(MOTHER);
          assert.match(text.replace(/^⚠️ /, ""), words);
          assert.deepEqual([cards, empty.model.askedAbout("")], [[], []]);

          const GROQ = "https://api.groq.com/openai/v1";
          await page.route(`${GROQ}/models`, (route) =>
            route.fulfill({ json: { data: [] }, headers: { "Access-Control-Allow-Origin": "*" } }),
          );
          const calls = await useScript({ page, ...caller }, GROQ, { theirs: gardener });
          await page.fill("#ns-key", "gsk_".padEnd(56, "a")); // looks like one of theirs, and opens nothing
          const before = went.length;
          await Promise.all([page.waitForEvent("load"), page.click("#ns-apply")]);
          await page.waitForFunction(
            () => document.querySelector("#assistant-status").textContent === "The assistant is ready.",
          );
          const answer = await tap(MOTHER);
          assert.match(answer.text, /^About six months after a new knee, 12 of 100 women with a disability/);
          assert.ok(answer.text.endsWith(THE_BED));
          assert.equal(calls.length, 5);
          assert.deepEqual(
            went.slice(before).filter((address) => address.startsWith(empty.relay)),
            [],
            "our free AI hears nothing more of this visitor",
          );
        },
        { at: empty },
      );
    } finally {
      await empty.close();
    }
  },
);

test("when the free AI is busy the club says it in its own words, and nobody takes that for an answer", when, () =>
  visit(async ({ tap }) => {
    const busy = () => ({ status: 429 });
    try {
      club.model.when(FREE_BEDS, busy);
      assert.equal((await tap(FREE_BEDS)).text, "⚠️ The free AI is busy just now. Please ask again in a minute.");
      club.model.when(FREE_BEDS, play);
      assert.equal((await tap(FREE_BEDS)).text, THE_BED, "the second time it goes well");
      club.model.when(REQUEST, busy);
      assert.equal((await tap(MOTHER)).text, NOTHING, "our assistant had no AI, so the club had no answer");
    } finally {
      club.model.when(REQUEST, play);
    }
  }),
);

test("a key that somebody types into the chat by mistake stays on the page", when, () =>
  visit(async ({ page, tap, ...caller }) => {
    const key = `sk-or-v1-${"b".repeat(48)}`,
      sent = [];
    page.on("request", (request) => sent.push(request.postData() ?? ""));
    const { text } = await ask({ page, ...caller }, `My key is ${key}`);
    assert.equal(
      text,
      "⚠️ That looks like it holds a key or a password, so it was not sent. Keys belong in the AI model settings only, below the chat.",
    );
    assert.ok(await page.locator(".ns-settings").evaluate(({ open }) => open));
    assert.equal((await tap(FREE_BEDS)).text, THE_BED, "and the chat goes on without it");
    assert.ok(sent.length > 0);
    assert.deepEqual(
      sent.filter((body) => body.includes(key)),
      [],
    );
  }),
);

test("what a real model leaves out or gets wrong is named, for a try at the address online", () => {
  const figure = "About six months after a new knee, 12 of 100 women with a disability could kneel.",
    page = "https://ours.example/#knee-kneel";
  const good = {
    text: `${figure} Source: A Hundred Like You.\n\nBed 4 is free, and it needs no kneeling.`,
    links: [page],
    note: `${COPY} ${figure} This is what happened to others. A Hundred Like You: ${page}`,
    cards: [{ title: "🔗 Contact A Hundred Like You on your behalf?", request: `“${REQUEST}”` }],
  };
  assert.deepEqual(missingFor(good), []);
  const says = (change) => missingFor({ ...good, ...change });
  assert.deepEqual(says({ text: "⚠️ The free AI is busy just now." }), [
    "The chat gave up: ⚠️ The free AI is busy just now.",
  ]);
  assert.deepEqual(says({ cards: [] }), ["A Hundred Like You was not asked."]);
  assert.deepEqual(
    says({ cards: [{ ...good.cards[0], request: "“New knee. Question: how many women can kneel after…”" }] }),
    ["The card doesn't show the whole request.", "The request leaves something out."],
  );
  assert.deepEqual(says({ text: good.text.replace("12 of 100", "21 of 100") }), [
    "The figure is not the one that we sent, word for word.",
  ]);
  assert.deepEqual(says({ links: [] }), ["The answer doesn't say where the figure comes from."]);
  assert.deepEqual(says({ text: `${figure} Source: A Hundred Like You.` }), [
    "Bed 4 is missing. It is the free one that needs no kneeling.",
  ]);
  assert.deepEqual(says({ text: `${good.text} Bed 3 is lower.` }), [
    "It names a bed that is taken, or where people kneel.",
  ]);
  assert.deepEqual(says({ note: null }), [
    "The note with our own words didn't come.",
    "The figure is not the one that we sent, word for word.",
    "The answer doesn't say where the figure comes from.",
  ]);
});

test("the club has words of its own for every excuse of our free AI", async () => {
  const script = await readFile(inRoot("examples", "garden-club", "online", "free-ai.js"), "utf8");
  const [, words] = /const WORDS = \{\n([^]+?)\n\};/.exec(script);
  assert.deepEqual(
    [...words.matchAll(/^ {2}"?([\w-]+)"?: \(\) =>/gm)].map(([, name]) => name),
    Object.keys(NOTICES),
  );
  assert.doesNotMatch(words, /tapping/, "on the club's page there is nothing to go on with by tapping");
});

test("what stands online is what anybody can copy, and what comes on top has its own files", async () => {
  const home = await mkdtemp(path.join(tmpdir(), "club-files-")),
    origins = originsOf("prod"),
    { main, relay } = origins;
  const built = async (name, make) => {
    const out = path.join(home, name);
    await make({ example: "garden-club", out });
    return { files: await filesIn(out), read: (file) => readFile(path.join(out, file), "utf8") };
  };
  try {
    const copy = await built("copy", (what) => build({ ...what, ask: main }));
    const online = await built("online", (what) => buildOnline({ ...what, origins }));
    const withoutRelay = await built("without-relay", (what) => buildOnline({ ...what, origins: { main } }));
    const unlike = async (one) => {
      const changed = [];
      for (const file of copy.files) if ((await copy.read(file)) !== (await one.read(file))) changed.push(file);
      return { more: one.files.filter((file) => !copy.files.includes(file)), changed };
    };
    assert.deepEqual(await unlike(online), {
      more: ["404.html", "_headers", "free-ai.js", "keys.js"],
      changed: ["agent-manifest.json", "garden_club.hocon", "garden_club.network.json", "index.html", "site.js"],
    });
    assert.match(
      await online.read("index.html"),
      /<p>You need no key while the day's free share lasts\. .+ at Cloudflare .+ on the account of A Hundred Like You\./,
    );
    assert.ok((await online.read("agent-manifest.json")).includes(`"${relay}"`));
    const [, model] = /"model_name": "([^"]+)"/.exec(await online.read("garden_club.hocon")),
      [, models] = /"MODELS": "([^"]+)"/.exec(await readFile(inRoot("worker", "wrangler.jsonc"), "utf8"));
    assert.ok(models.split(",").includes(model), `our free AI refuses ${model}`);
    // Without our free AI, as on this computer, a page must not promise that no key is needed.
    const named = /\n<link rel="modulepreload" href="[^"]+">/g,
      page = await withoutRelay.read("index.html");
    assert.deepEqual((await unlike(withoutRelay)).changed, ["index.html"]);
    assert.equal(
      page.replace(named, ""),
      await copy.read("index.html"),
      "all that comes on top there is what the browser should fetch at once",
    );
    assert.ok(page.match(named).length > 20);
    assert.match(page, /<p>Your messages go to the AI provider that you choose in the settings\.<\/p>/);
  } finally {
    await rm(home, { recursive: true });
  }
});

test("the club's links to our website lead to a place that is there", async () => {
  const page = await readFile(inRoot("examples", "garden-club", "site", "index.html"), "utf8"),
    { main } = originsOf("prod");
  assert.deepEqual(
    [...page.matchAll(/<a href="([^"]+)"/g)].map(([, address]) => address),
    [`${main}/`, `${main}/kit/#add`],
  );
  assert.match(await readFile(inRoot("sites", "main", "kit", "index.html"), "utf8"), /<section [^>]*\bid="add"/);
});

test("a ready question is the same on the page and in what the club publishes for other agents", async () => {
  const site = (...file) => inRoot("examples", "garden-club", "site", ...file),
    page = await readFile(site("index.html"), "utf8");
  const questions = [...page.matchAll(/class="question" disabled>([^<]+)</g)].map(([, words]) => words);
  assert.deepEqual(questions, [MOTHER, FREE_BEDS]);
  const {
    networks: [{ sample_queries: published }],
  } = await readJson(site("agent-manifest.json"));
  assert.deepEqual([...published].sort(), [...questions].sort());
});
