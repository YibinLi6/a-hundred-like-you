// The panel that sets up the AI. Whoever has a key of their own goes through it first, and a key may only
// ever reach the company that the visitor has read on the button.

import assert from "node:assert/strict";
import test from "node:test";
import { gate } from "../helpers/model.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { caption, openPage, ready, scene, textOf, titleOf, untilNextClick, write } from "../helpers/window.mjs";
import { answered } from "./walk.mjs";

const COMPANIES = {
  Otari: "https://api.otari.ai",
  OpenRouter: "https://openrouter.ai",
  Anthropic: "https://api.anthropic.com",
  OpenAI: "https://api.openai.com",
  Groq: "https://api.groq.com",
  "Google AI Studio": "https://generativelanguage.googleapis.com",
};
const NOT_A_REAL_KEY = "for-this-test-only-0000000000000000";
const KEY = '[data-agent-check="key"]',
  SAVE = '[data-agent-check="key-save"]',
  COMPANY = '.setup select[name="provider"]',
  STATUS = ".setup form [role=status]";

const refused = async () => ({
  status: 401,
  contentType: "application/json",
  body: '{"error":{"message":"No such key","code":401}}',
});
/** A company whose AI is the stand-in for ours. */
const answering =
  ({ model }) =>
  async (request) => {
    if (request.method() !== "POST") return { status: 404 };
    const answer = await fetch(model.url, { method: "POST", body: request.postData() });
    return { status: answer.status, contentType: answer.headers.get("content-type"), body: await answer.text() };
  };

/** Somebody says yes on the company's website: it sends them back with a code, and takes the code for a key. */
async function signsIn(request) {
  const { origin, searchParams } = new URL(request.url()),
    from = searchParams.get("redirect_uri") ?? searchParams.get("callback_url");
  if (!from)
    return {
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ access_token: NOT_A_REAL_KEY, key: NOT_A_REAL_KEY }),
    };
  const back = new URL(from);
  for (const [name, value] of Object.entries({ code: "only-once", state: searchParams.get("state"), iss: origin }))
    back.searchParams.set(name, value);
  return { status: 302, headers: { Location: back.href } };
}

/**
 * Opens the page. The test itself answers for every company, so nothing leaves this computer.
 *
 * :param host: another name for this computer. The browser knows every name that ends with ".localhost"
 */
async function open(t, world, { before = async () => {}, company = refused, host = "localhost", ...options } = {}) {
  const requests = [],
    strangers = Object.values(COMPANIES),
    { origins } = world.sites;
  const main = origins.main.replace("//localhost", `//${host}`);
  const page = await openPage(
    t,
    { ...world.sites, origins: { ...origins, main } },
    {
      strangers,
      expected: /Failed to load resource/,
      ...options,
      before: async (page) => {
        page.context().on("request", (request) => requests.push(request));
        for (const origin of strangers)
          await page.route(`${origin}/**`, async (route) => {
            const reply = await company(route.request());
            await route.fulfill({ ...reply, headers: { "Access-Control-Allow-Origin": "*", ...reply.headers } });
          });
        await before(page);
      },
    },
  );
  /**
   * Who got to see this key: the origins of all requests that hold it. On this computer, and nowhere else, the runtime
   * also writes a new key into a cookie (canUseByokCookie in byok.js). Until we have cleared it, it goes along to
   * the page's own files.
   */
  const holders = async (key) => {
    const found = new Set();
    for (const request of requests) {
      const { origin } = new URL(request.url()),
        { cookie, ...headers } = await request.allHeaders();
      if (
        JSON.stringify([
          request.url(),
          request.postData(),
          headers,
          origin !== world.sites.origins.main && cookie,
        ]).includes(key)
      )
        found.add(origin);
    }
    return [...found];
  };
  return { page, holders, requests };
}

/** The list of companies comes when the test says so, every time somebody asks for it. */
async function holdTheList(page) {
  await page.route("**/agents/setup.js", async (route) => {
    const response = await route.fetch(),
      source = await response.text(),
      start = "async providers() {";
    assert.ok(source.includes(start), "the list of companies comes from another place now");
    await route.fulfill({
      response,
      body: source.replace(start, `${start} await new Promise((go) => (globalThis.lists ??= []).push(go));`),
    });
  });
}
/** Now everybody who waits for the list gets it. */
const listComes = async (page) => {
  await page.evaluate(() => {
    for (const go of globalThis.lists.splice(0)) go();
  });
  await page.evaluate(() => new Promise((go) => setTimeout(go, 150)));
};
/** The companies whose keys are kept in this tab, and on this computer. */
const saved = (page) =>
  page.evaluate(() =>
    [sessionStorage.getItem("hundred-ai"), localStorage.getItem("hundred-ai")].map(
      (one) => JSON.parse(one)?.provider ?? null,
    ),
  );

/** Asks the guide something, so that the AI is used. */
async function ask(page, words = "Climbing the stairs with my bad knee") {
  await page.locator("dialog.setup").waitFor({ state: "hidden" });
  await page.locator("#say").fill(words);
  await page.keyboard.press("Enter");
  await scene(page, "heard");
}

export function setup(world) {
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
    [320, 568],
  ]) {
    test(`every control of the AI settings stands right below its label at ${width} by ${height}`, async (t) => {
      const page = await openPage(t, world.sites, { width, height });
      await page.locator("#ai").click();
      await page.locator(".setup .field").first().waitFor();
      const fields = await page.locator(".setup .field").evaluateAll((all) =>
        all.map((field) => {
          const label = field.querySelector("span"),
            control = field.querySelector("input, select");
          // Its words and not its box, which may be stretched and still end at the control.
          const words = document.createRange();
          words.selectNodeContents(label);
          const above = words.getBoundingClientRect(),
            below = control.getBoundingClientRect();
          return {
            name: label.textContent,
            gap: below.top - above.bottom,
            wide: below.right > innerWidth,
            cut: control.scrollWidth - control.clientWidth,
          };
        }),
      );
      assert.deepEqual(
        fields.map(({ name }) => name),
        ["Company", "Key", "Model (may stay empty)", "Program", "Address"],
      );
      for (const { name, gap, wide, cut } of fields) {
        assert.ok(gap >= 0 && gap <= 40, `${name}: ${gap} px below its label`);
        assert.ok(!wide, `${name} goes over the edge`);
        assert.ok(name === "Model (may stay empty)" || cut <= 0, `${name} cuts its text`);
      }
    });
  }

  test("a copy of the page without a free AI does not offer one", async (t) => {
    const { page } = await open(t, world, {
      before: (page) =>
        page.route("**/agent-manifest.json", async (route) => {
          const response = await route.fetch(),
            manifest = await response.json();
          delete manifest.llm_router.publisher_funded;
          await route.fulfill({ response, json: manifest });
        }),
    });
    await page.getByRole("button", { name: "Set up the AI guide" }).click();
    await page.locator(COMPANY).waitFor();
    assert.doesNotMatch(await textOf(page, "dialog.setup"), /free AI|our account/);
  });

  // One text for the settings, the list and the guide: see which-ai.js.
  const OURS =
    "This page costs you nothing, and neither does this AI: it runs at Cloudflare on our account. It is Gemma 4 26B, an open model by Google.";
  const FREE = ".setup-parts > section:first-child";
  test("it says which AI answers, who pays for it, what this visit has taken and what is left for today", async (t) => {
    const words = "Walking up the stairs with my bad knee",
      { page } = await open(t, world);
    const free = async (end) => {
      await page.locator(FREE).filter({ hasText: end }).waitFor();
      return textOf(page, FREE);
    };
    await page.locator("#ai").click();
    assert.equal(
      await free("are left."),
      `Our free AI ${OURS} This visit has not used it yet. Of today's share for everybody, 100 of 100 are left. This one is on now.`,
    );
    assert.equal(await page.locator(".setup .now").isVisible(), false, "it stands there once");
    await page.keyboard.press("Escape");
    await ask(page, words);
    await caption(page);
    const { model } = world.sites,
      answers = model.askedAbout(words).length + model.heardAbout(words).length;
    assert.ok(answers > 1);
    // The stand-in says of each answer that it took 1,000 tokens in and 50 out: 9.091 and 1.364 neurons, or 0.0115001 cents.
    const taken = `This visit so far: ${answers} answers, about ${(Math.round(answers * 10.5) * 100).toLocaleString("en-GB")} tokens, ${Number((answers * 0.0115001).toPrecision(2))} US cents at Cloudflare's price.`;
    await page.locator("#ai").click();
    assert.equal(
      await free("are left."),
      `Our free AI ${OURS} ${taken} Of today's share for everybody, 100 of 100 are left. This one is on now.`,
    );
    await page.keyboard.press("Escape");
    await page.locator("#asked").click();
    await page.locator("dialog.asked").getByText("This visit so far").waitFor();
    assert.ok((await textOf(page, "dialog.asked")).endsWith(` ${OURS} ${taken}`), "the list ends with it, too");
  });

  test("when today's share is used up, it says when the next one begins", async (t) => {
    const words = "Say it again in short words, please."; // neither the page nor our desks have an answer to that
    const { page } = await open(t, world, {
      kept: visitWith(["knee-kneel"]),
      place: { scene: "answer", question: "knee-kneel" },
    });
    world.sites.model.when(words, () => ({
      status: 429,
      says: "3036: you have used up your daily free allocation of 10,000 neurons",
    }));
    await write(page, words);
    await page.keyboard.press("Enter");
    assert.match(await caption(page), /Our free AI allowance for today is used up\./);
    assert.equal(await textOf(page, "#ai"), "AI guide: off");
    await page.locator("#guide .more-ways").getByRole("button", { name: "AI settings" }).click();
    await page.locator(FREE).filter({ hasText: "is used up" }).waitFor();
    assert.match(
      await textOf(page, FREE),
      /^Our free AI This page costs you nothing, and neither does this AI: .* Today's share for everybody is used up\. The next one begins at \d\d:\d\d\.$/,
    );
    assert.equal(await textOf(page, ".setup .now"), "No AI is on. The page matches your words one by one.");
  });

  test("before a key is saved, it names the model that will answer and says how large a visit is", async (t) => {
    const { page } = await open(t, world),
      form = () => textOf(page, ".setup form");
    await page.locator("#ai").click();
    await page.locator(COMPANY).waitFor();
    assert.doesNotMatch(await form(), /model, the guide uses/);
    const visit = "In our tests a visit took about 12 calls: the AI read 13,000 tokens and wrote 700.";
    for (const [name, model] of [
      ["Groq", "gpt-oss-120b, an open one by OpenAI"],
      ["OpenAI", "GPT-5.5 by OpenAI"],
      ["OpenRouter", "Gemma 4 31B, an open one by Google"],
    ]) {
      await page.locator(COMPANY).selectOption({ label: name });
      assert.ok(
        (await form()).includes(`Unless you write another model, the guide uses ${model}. ${visit}`),
        `${name}: ${await form()}`,
      );
    }
    await page.locator('.setup input[name="model"]').fill("another/model");
    await page.locator(KEY).fill(`test-key-${NOT_A_REAL_KEY}`);
    await page.locator(SAVE).click();
    await page.locator("dialog.setup").waitFor({ state: "hidden" });
    await page.locator("#ai").click();
    await page.locator(".setup .now").filter({ hasText: "Its name is another/model." }).waitFor();
  });

  test("a key goes to its company and nowhere else", async (t) => {
    const { page, holders } = await open(t, world),
      key = `test-key-${NOT_A_REAL_KEY}`;
    await page.locator("#ai").click();
    await page.locator(COMPANY).selectOption({ label: "OpenRouter" });
    await page.locator(KEY).fill(key);
    await page.locator(SAVE).click();
    await ask(page);
    assert.match(await caption(page), /key/);
    assert.ok((await page.locator("#guide .more-ways button").allInnerTexts()).includes("AI settings"));
    assert.deepEqual(await holders(key), [COMPANIES.OpenRouter]);
    assert.equal(world.sites.model.askedAbout("Climbing the stairs with my bad knee").length, 0);
    await page.locator("#asked").click();
    assert.match(await textOf(page, "dialog.asked"), /\d calls? to an AI .* No answer came back\./);
    const [seen, kept] = await page.evaluate(() => [
      document.documentElement.textContent,
      sessionStorage.getItem("hundred-visit"),
    ]);
    assert.ok(!seen.includes(key) && !kept.includes(key));
  });

  test("a whole conversation on a key of the visitor's own shows it to no other website and not to us", async (t) => {
    const words = "What does research say about kneeling on my own account?",
      key = `test-key-${NOT_A_REAL_KEY}`;
    const { page, holders, requests } = await open(t, world, {
      kept: visitWith(["knee-kneel"]),
      place: { scene: "answer", question: "knee-kneel" },
      company: answering(world.sites),
    });
    await page.locator("#ai").click();
    await page.locator(COMPANY).selectOption({ label: "OpenRouter" });
    await page.locator(KEY).fill(key);
    await page.locator(SAVE).click();
    await page.locator("dialog.setup").waitFor({ state: "hidden" });
    await write(page, words);
    await page.keyboard.press("Enter");
    await page.locator("dialog.request").getByRole("button", { name: "Send it" }).click();
    await scene(page, "found");
    assert.match(await caption(page), /kneel/i);
    assert.ok(world.sites.model.askedAbout(words).length > 0, "the visitor's AI was never asked");
    assert.deepEqual(await holders(key), [COMPANIES.OpenRouter]);
    // As long as there was no key, the settings may have asked our relay how much is left for today. It got nothing else.
    const toUs = requests
      .filter((request) => request.url().startsWith(world.sites.relay))
      .map((request) => `${request.method()} ${request.url()}`);
    assert.deepEqual(
      toUs.filter((request) => request !== `GET ${world.sites.relay}/v1/allowance`),
      [],
    );
  });

  test("a key stays in this tab unless it is to be kept, and goes when the visitor says so", async (t) => {
    const { page } = await open(t, world),
      panel = page.locator("dialog.setup");
    const save = async () => {
      await page.locator("#ai").click();
      await page.locator(KEY).fill(`gsk_${NOT_A_REAL_KEY}`);
      await page.locator(SAVE).click();
      await panel.waitFor({ state: "hidden" });
      assert.match(await caption(page), /^The AI guide is on: Groq, /);
    };
    await save();
    assert.deepEqual(await saved(page), ["groq", null]);
    await page.locator("#ai").click();
    assert.equal(await page.locator(KEY).inputValue(), "");
    await page.locator(".setup .now").filter({ hasText: "has not used it yet" }).waitFor();
    assert.equal(
      await textOf(page, ".setup .now"),
      "This page costs you nothing, and this AI runs on your own account at Groq, where you pay if it costs anything. It is gpt-oss-120b, an open model by OpenAI. This visit has not used it yet. Stop using it",
    );
    await page.getByRole("button", { name: "Stop using it" }).click();
    await page.waitForFunction(() => document.activeElement.id === "setup-title");
    assert.deepEqual(await saved(page), [null, null]);
    await page.locator('.setup input[name="remember"]').check();
    await page.keyboard.press("Escape");
    await save();
    assert.deepEqual(await saved(page), ["groq", "groq"]);
    await page.locator("#ai").click();
    await page.getByRole("button", { name: "Go on without an AI" }).click();
    await panel.waitFor({ state: "hidden" });
    assert.deepEqual(await saved(page), [null, null]);
  });

  // The page once said that the AI is off, or that the key is deleted. Then the same AI got their words once more.
  for (const [change, flowers, says] of [
    ["Go on without an AI", "dahlias", /^No AI here, so I went by words I know\. Please check\./],
    ["Stop using it", "lilies", /^The key is deleted from this browser\./],
    ["Save and use it with Groq", "asters", /^The AI guide is on: Groq, /],
  ])
    test(`"${change}", while an AI reads: it gets nothing more, and the page says so`, async (t) => {
      const words = `I want to kneel and plant my ${flowers} again, it is my knee`,
        { model } = world.sites,
        reading = gate();
      model.when(words, reading.step);
      const { page } = await open(t, world, { company: answering(world.sites) });
      const panel = page.locator("dialog.setup"),
        press = (name) => page.getByRole("button", { name }).click();
      const typeKey = () => page.locator(KEY).fill(`gsk_${NOT_A_REAL_KEY}`);
      if (change === "Stop using it") {
        await page.locator("#ai").click();
        await typeKey();
        await press("Save and use it with Groq");
        await panel.waitFor({ state: "hidden" });
      }
      const isAsked = page.waitForRequest(
        (request) => request.method() === "POST" && request.url().endsWith("/chat/completions"),
      );
      await page.locator("#say").fill(words);
      await page.keyboard.press("Enter");
      await isAsked;
      await scene(page, "listening");
      await page.locator("#ai").click();
      if (change === "Save and use it with Groq") await typeKey();
      await press(change);
      // What they have just said is said, whoever reads it. Without an AI the page looks for the words it knows.
      const isOff = change === "Go on without an AI";
      await scene(page, isOff ? "heard" : "pictures");
      if (isOff) assert.match(await textOf(page, "#heard .band"), /^kneel Can you kneel down and get up again\?/);
      assert.equal(await page.locator("#say").inputValue(), isOff ? "" : words);
      if (await panel.isVisible()) await page.keyboard.press("Escape");
      reading.open();
      await page.waitForTimeout(1200);
      assert.match(await caption(page), says);
      assert.equal(model.askedAbout(words).length, 1);
    });

  // The same words went off once more as if a notice about them had been read, and so this was left out.
  test("whoever switches the AI off while it reads of a trouble hears whom to call all the same", async (t) => {
    const words = "I had my knee done in May and I want to go dancing. It clicks whenever I stand up.",
      reading = gate();
    t.after(reading.open);
    world.sites.model.when(words, reading.step);
    const { page } = await open(t, world, { company: answering(world.sites) });
    const isAsked = page.waitForRequest(
      (request) => request.method() === "POST" && request.url().endsWith("/chat/completions"),
    );
    await page.locator("#say").fill(words);
    await page.keyboard.press("Enter");
    await isAsked;
    await scene(page, "listening");
    await page.locator("#ai").click();
    await page.getByRole("button", { name: "Go on without an AI" }).click();
    await scene(page, "heard");
    await page.waitForFunction(() => /111/.test(document.querySelector("#guide").innerText));
    // They have said it once, and so it stands there once.
    await page.getByRole("button", { name: "Everything said so far" }).click();
    const said = await page.locator("dialog[open]").innerText();
    assert.equal(said.split("It clicks whenever I stand up.").length - 1, 1, said);
  });

  // The guide's AI reads nothing while a desk is at work. First the page of the desk opens, and then its own AI asks for its
  // cards. The desk's answer once took the place of these words, or nothing stood there any more.
  for (const [moment, file] of [
    ["opens", "/bridge/action-bridge.html"],
    ["looks through its cards", "/cards.json"],
  ]) {
    test(`"Go on without an AI", while a desk ${moment}: its answer doesn't come any more, and what the page says stays`, async (t) => {
      const desk = world.sites.origins.evidence,
        answer = gate();
      let begins;
      const hasBegun = new Promise((resolve) => {
        begins = resolve;
      });
      const { page } = await open(t, world, {
        kept: visitWith(["knee-kneel"]),
        place: { scene: "answer", question: "knee-kneel" },
        before: (page) =>
          page.route(`${desk}${file}*`, async (route) => {
            if (route.request().frame() !== page.mainFrame()) {
              // the page itself reads the cards, too
              begins();
              await answer.step();
            }
            await route.continue();
          }),
      });
      await write(page, "What does research say about kneeling after an operation like that?");
      await page.keyboard.press("Enter");
      await page.locator("dialog.request").getByRole("button", { name: "Send it" }).click();
      await hasBegun;
      await page.locator("#ai").click();
      await page.getByRole("button", { name: "Go on without an AI" }).click();
      answer.open();
      await page.waitForTimeout(1200);
      assert.match(await caption(page), /^The AI is off\. The page matches your words one by one\./);
    });
  }

  test("a key from signing in stays in this tab, too, and the copies that the runtime made are gone", async (t) => {
    // Under the name "localhost" the runtime also puts a new key into a cookie. We clear it at once, but a file that
    // the page fetches from us in that moment takes it along. On the web there is no such cookie. Any other name
    // stands for the web here.
    for (const host of ["localhost", "web.localhost"])
      for (const name of ["Otari", "OpenRouter"]) {
        // Our relay doesn't know the other name, and tells it nothing about today's share.
        const { page, holders } = await open(t, world, {
          company: signsIn,
          host,
          expected: /Failed to load resource|\/v1\/allowance' from origin 'http:\/\/web\.localhost/,
        });
        await page.locator("#ai").click();
        await page.getByRole("button", { name: `Sign in with ${name}` }).click();
        await page.getByText(`You are signed in with ${name}. The guide can answer now.`).first().waitFor();
        assert.deepEqual(await saved(page), [name.toLowerCase(), null]);
        assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), []);
        assert.deepEqual(await page.context().cookies(), []);
        await ask(page);
        if (host !== "localhost") assert.deepEqual(await holders(NOT_A_REAL_KEY), [COMPANIES[name]]);
      }
  });

  test("whoever signs in in the middle of a visit comes back to where they were, and so does Back", async (t) => {
    for (const name of ["Otari", "OpenRouter"]) {
      const { page } = await open(t, world, {
        company: signsIn,
        kept: visitWith(["knee-kneel", "knee-night"]),
        place: { scene: "answer", question: "knee-night" },
      });
      await answered(page);
      const title = await titleOf(page);
      await page.locator("#ai").click();
      await page.getByRole("button", { name: `Sign in with ${name}` }).click();
      await page.getByText(`You are signed in with ${name}. The guide can answer now.`).first().waitFor();
      for (const goOn of [async () => {}, () => page.reload()]) {
        await goOn();
        await ready(page);
        await answered(page);
        assert.equal(await titleOf(page), title, name);
        assert.equal(new URL(page.url()).search, "");
      }
      await page.getByRole("button", { name: "Make a page for my appointment" }).first().click();
      await scene(page, "sheet");
      await page.goBack();
      await answered(page);
      assert.equal(await titleOf(page), title, name);
    }
  });

  test("a list of companies that arrives late changes nothing somebody chose or typed", async (t) => {
    let agentsLoad;
    const { page, holders } = await open(t, world, {
      before: async (page) => {
        await holdTheList(page);
        const held = new Promise((go) => {
          agentsLoad = go;
        });
        await page.route(`${world.sites.origins.main}/agent-manifest.json`, async (route) => {
          await held;
          await route.continue();
        });
      },
    });
    const key = `test-key-${NOT_A_REAL_KEY}`;
    await page.locator("#ai").click();
    await page.waitForFunction(() => globalThis.lists?.length === 1);
    assert.equal(await page.locator(KEY).count(), 0, "there is a form before the companies are known");
    assert.match(await textOf(page, "dialog.setup .setup-parts"), /^One moment\.$/);
    await listComes(page);
    await page.locator(KEY).waitFor();
    agentsLoad(); // the panel has news now, and may ask for the list once more
    await page.waitForFunction(() => document.getElementById("ai").textContent.includes("on"));
    await page.locator(COMPANY).selectOption({ label: "OpenRouter" });
    await page.locator(KEY).fill(key);
    await listComes(page);
    assert.equal(await page.locator(SAVE).innerText(), "Save and use it with OpenRouter");
    await page.locator(SAVE).click();
    await ask(page);
    assert.deepEqual(await holders(key), [COMPANIES.OpenRouter]);
  });

  test("nor does closing the panel and opening it again", async (t) => {
    const { page, holders } = await open(t, world, { before: holdTheList }),
      key = `test-key-${NOT_A_REAL_KEY}`;
    const openPanel = async () => {
      await untilNextClick(page);
      await page.locator("#ai").click();
      await page.locator("dialog.setup").waitFor();
    };
    await openPanel();
    await page.waitForFunction(() => globalThis.lists?.length === 1);
    await listComes(page);
    await page.locator(KEY).waitFor();
    await page.keyboard.press("Escape");
    await openPanel();
    await page.locator(COMPANY).selectOption({ label: "Groq" });
    await page.locator(KEY).fill(key);
    await listComes(page);
    await page.keyboard.press("Escape");
    await openPanel();
    await listComes(page);
    assert.equal(await page.locator(KEY).inputValue(), key);
    assert.equal(await page.locator(SAVE).innerText(), "Save and use it with Groq");
    await page.locator(SAVE).click();
    await ask(page);
    assert.deepEqual(await holders(key), [COMPANIES.Groq]);
  });

  test("a key that begins like the keys of another company is not saved for the chosen one", async (t) => {
    const { page, holders } = await open(t, world);
    const beginnings = await page.evaluate(async () => {
      const { API_KEY_PROVIDERS } = await import(new URL("runtime/ui.js", document.baseURI));
      return API_KEY_PROVIDERS.flatMap(({ name, keyPrefixes }) =>
        keyPrefixes.map((start) => [name.replace(/ EU$/, ""), start]),
      );
    });
    assert.deepEqual([...new Set(beginnings.map(([name]) => name))].sort(), Object.keys(COMPANIES).sort());
    await page.locator("#ai").click();
    for (const [owner, start] of beginnings) {
      const chosen = owner === "Groq" ? "OpenRouter" : "Groq";
      await page.locator(COMPANY).selectOption({ label: chosen });
      for (const wrapping of ["", "KEY="]) {
        await page.locator(KEY).fill(`${wrapping}${start}${NOT_A_REAL_KEY}`);
        await page.locator(SAVE).click();
        assert.equal(
          await textOf(page, STATUS),
          `This looks like a key from ${owner}, not from ${chosen}. It was not saved.`,
        );
        assert.deepEqual(await saved(page), [null, null]);
      }
      await page.getByRole("button", { name: `Save and use it with ${owner}` }).waitFor();
    }
    await page.locator(KEY).fill(`hf_${NOT_A_REAL_KEY}`);
    await page.locator(SAVE).click();
    assert.equal(
      await textOf(page, STATUS),
      "This looks like a key from Hugging Face. The guide can't use that company, so the key was not saved.",
    );
    assert.equal(await page.locator(".setup form .row button").count(), 0);

    await page.locator(KEY).fill(`sk-ant-${NOT_A_REAL_KEY}`);
    await page.locator('.setup input[name="model"]').fill("a-model-of-another-company");
    await page.locator(SAVE).click();
    await page.getByRole("button", { name: "Save and use it with Anthropic" }).click();
    await ask(page);
    assert.deepEqual(await saved(page), ["anthropic", null]);
    assert.deepEqual(await holders(NOT_A_REAL_KEY), [COMPANIES.Anthropic]);
    assert.deepEqual(await holders("a-model-of-another-company"), []);
  });

  test("a model that Ollama runs on its own servers is not offered as one on this computer", async (t) => {
    const program = "http://localhost:11434";
    let names = ["gemma4:cloud", "qwen3:4b", "gpt-oss:120b-cloud", "cloudy:1b"];
    const { page } = await open(t, world, {
      strangers: [program],
      before: (page) =>
        page.route(`${program}/v1/models`, (route) =>
          route.fulfill({
            json: { data: names.map((id) => ({ id })) },
            headers: { "Access-Control-Allow-Origin": "*" },
          }),
        ),
    });
    await page.locator("#ai").click();
    const offered = async (says) => {
      await page.getByRole("button", { name: "Show its models" }).click();
      await page.locator(".setup .choices p", { hasText: says }).waitFor();
      return page.locator(".setup .choices button").allInnerTexts();
    };
    assert.deepEqual(await offered("Tap the one to use:"), ["qwen3:4b", "cloudy:1b"]);
    names = names.filter((name) => name.endsWith("cloud"));
    assert.deepEqual(
      await offered("All its models run on Ollama's servers and not on your computer, so none is offered here."),
      [],
    );
    names = [];
    assert.deepEqual(await offered("That program has no model yet. Get one there first."), []);
  });

  test("no company is chosen until the visitor or the key names it", async (t) => {
    const { page, holders } = await open(t, world);
    await page.locator("#ai").click();
    const company = () => page.locator(`${COMPANY} option:checked`).innerText();
    assert.equal(await company(), "Choose the company");
    assert.equal(await page.locator(SAVE).innerText(), "Save and use it");
    await page.locator(KEY).fill(`tk-${NOT_A_REAL_KEY}`);
    await page.locator(SAVE).click();
    assert.equal(await textOf(page, STATUS), "Please choose the company first. The key goes only there.");
    // What a key begins with fills in what is still empty.
    await page.locator(KEY).fill(`otk_${NOT_A_REAL_KEY}`);
    assert.deepEqual([await company(), await page.locator(SAVE).innerText()], ["Otari", "Save and use it with Otari"]);
    await page.locator(KEY).fill(`tk-${NOT_A_REAL_KEY}`);
    assert.equal(await company(), "Choose the company");
    // A key in the wrong field, or one that a word processor has changed.
    for (const [key, model, says] of [
      [`gsk_${NOT_A_REAL_KEY}`, `gsk_${NOT_A_REAL_KEY}`, /^There is a key in the field for the model\./],
      [`sk\u2013ant\u2013${NOT_A_REAL_KEY}`, "", /^That does not look like a whole key\./],
      ["gsk_a key", "", /^That does not look like a whole key\./],
    ]) {
      await page.locator(KEY).fill(key);
      await page.locator('.setup input[name="model"]').fill(model);
      await page.locator(SAVE).click();
      assert.match(await textOf(page, STATUS), says);
    }
    assert.deepEqual(await saved(page), [null, null]);
    assert.deepEqual(await holders(NOT_A_REAL_KEY), []);
    for (const name of (await page.locator(`${COMPANY} option`).allInnerTexts()).slice(1)) {
      await page.locator(COMPANY).selectOption({ label: name });
      assert.equal(await page.locator(SAVE).innerText(), `Save and use it with ${name}`);
      assert.match(await textOf(page, ".setup form p a"), new RegExp(`^Get a key from ${name}$`));
    }
  });
}
