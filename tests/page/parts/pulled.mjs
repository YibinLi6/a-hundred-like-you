// "Pull a plug" on "Check our work": the real page with one thing cut off (sites/main/js/pulled.js). Each test makes sure
// that nothing goes to that place, that the page goes on without it, and that nobody takes it for the usual page.

import assert from "node:assert/strict";
import test from "node:test";
import { listen } from "../helpers/ears.mjs";
import { checkStudies, openSlips } from "../helpers/offers.mjs";
import { facts, visitWith } from "../helpers/visits.mjs";
import { boxes, caption, openPage, scene, textOf, titleOf, wayOn, write } from "../helpers/window.mjs";
import { pagesOf } from "./sheet.mjs";
import { answered } from "./walk.mjs";

const LAPTOP = { width: 1440, height: 900 },
  PHONE = { width: 390, height: 844, hasTouch: true, isMobile: true };
const SAYS = {
  ai: "Only a test: the AI is unplugged.",
  recovery: "Only a test: the recovery desk is unplugged.",
  "north-east": "Only a test: the North East is unplugged.",
  nonsense: "Only a test: this AI writes nonsense.",
};
const backFrom = (plug) => (plug === "nonsense" ? "Swap it back" : "Plug it back in");

/** Words of the played AI that would be wrong or strange wherever a visitor read them. The address of a desk may well have a 95 in it. */
const STRANGE = [/\b95\s?%/, /You should have the operation/, /Moon/, /elbow/i, /"?goals"?\s*:/, /[{}]/];

export function pulled(world) {
  /** Where requests must not go while this plug is pulled. */
  const placeOf = (plug) => {
    const { relay, origins } = world.sites;
    return { ai: relay, nonsense: relay, recovery: origins.recovery, "north-east": origins.desks["north-east"] }[plug];
  };
  /** Opens the page with a plug pulled. `went` holds every address that was asked. `kept` is a visit that it remembers. */
  async function open(t, plug, { kept = null, place = null, before = async () => {}, path = "", ...options } = {}) {
    const went = [];
    const page = await openPage(t, world.sites, {
      path: `?pulled=${plug}${path}`,
      before: async (page) => {
        page.context().on("request", (request) => went.push(request.url()));
        if (kept)
          await page.addInitScript(
            ([kept, place, plug]) => {
              if (top !== window || sessionStorage.getItem("test-has-begun")) return; // whoever starts again has none
              sessionStorage.setItem("test-has-begun", "yes");
              sessionStorage.setItem(`hundred-visit ${plug}`, kept);
              history.replaceState({ place }, "");
            },
            [JSON.stringify(kept), place, plug],
          );
        await before(page);
      },
      ...options,
    });
    return { page, went };
  }
  const nothingWent = (went, plug) =>
    assert.deepEqual(
      went.filter((url) => new URL(url).origin === placeOf(plug)),
      [],
    );
  /** The line stands over everything else, at the very top and over the whole width. */
  async function hasTheLine(page, says, where) {
    const place = (await page.locator("dialog.panel[open]:not(.half)").count())
      ? "dialog[open] > .apart"
      : "body > .apart";
    // A panel slides in. The line comes with it.
    await page
      .waitForFunction((place) => document.querySelector(place)?.getBoundingClientRect().top === 0, place, {
        timeout: 5000,
      })
      .catch(() => {});
    const [line] = await boxes(page, place);
    assert.ok(line, `no line ${where}`);
    assert.deepEqual([line.top, line.left], [0, 0], `the line ${where}`);
    assert.ok(
      line.width >= page.viewportSize().width - 20 && line.height < 60,
      `${line.width} x ${line.height} ${where}`,
    ); // beside it may be a scroll bar
    assert.equal(await textOf(page, `${place} b`), says, where);
    const seen = await page.locator(`${place} b`).evaluate((words) => {
      const { left, top, width, height } = words.getBoundingClientRect();
      return words.parentElement.contains(document.elementFromPoint(left + width / 2, top + height / 2));
    });
    assert.ok(seen, `something lies on the line ${where}`);
  }
  const nothingStrange = async (page, where) => {
    const text = await page.evaluate(() => document.body.innerText);
    for (const words of STRANGE) assert.doesNotMatch(text, words, where);
  };

  // Only an AI understands the first example, so without one a plain example stands in its place.
  test("without an AI the first example is one that our code understands, and with one it is not there", async (t) => {
    const plain = "I want to kneel in my garden again. I live alone.";
    const whole = await openPage(t, world.sites);
    assert.equal(await whole.getByRole("button", { name: plain }).count(), 0);
    const { page } = await open(t, "ai");
    const example = page.locator("#arrive [data-example]:visible").first();
    assert.equal(await example.textContent(), plain);
    await example.click();
    await scene(page, "heard");
    // It names no joint, so the page asks which one before it goes on.
    await page.locator("#heard").getByRole("button", { name: "My knee", exact: true }).click();
    await page.locator("#heard", { hasText: "kneel in my garden again" }).waitFor();
    const { agents } = await page.evaluate(() => JSON.parse(sessionStorage.getItem("hundred-visit ai")));
    assert.deepEqual(agents.offers.told, [["alone", "I live alone"]]);
  });

  /** From the first screen to the sheet. `look` is called in each scene. */
  async function goThrough(page, look) {
    await look("on the first screen");
    await page.locator("#say").fill("I live alone. With a new knee, I want to kneel in my garden again.");
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    const heard = await caption(page);
    await look("at what was heard");
    await wayOn(page).click();
    await scene(page, "about");
    await look("at a question");
    for (const name of ["No, not at all", "Yes", "A woman"]) {
      const answer = page.locator("#about .ballot").getByRole("button", { name, exact: true });
      await answer.press("Enter");
      await answer.waitFor({ state: "hidden" });
    }
    await answered(page);
    await look("at the figure");
    const figure = await textOf(page, "#answer");
    await openSlips(page);
    await page.getByRole("button", { name: "Ask both" }).click();
    await scene(page, "found");
    await checkStudies(page);
    await page.locator('#found .answered [data-kind="partner"]', { hasText: "None of the" }).waitFor(); // CiteGuard has answered, too
    const found = `${await titleOf(page)} ${await caption(page)}`;
    await look("at the cards");
    await page.locator("#asked").click();
    await page.locator("dialog.asked[open]").waitFor();
    await look("at who was asked");
    await page.keyboard.press("Escape");
    await page.locator("#found").getByRole("button", { name: "Make a page for my appointment" }).first().click();
    await scene(page, "sheet");
    await look("at the sheet");
    return { heard, figure, found };
  }

  const kneels = new RegExp(`^${facts.example.value} of 100 people like you (?:\\(.+?\\) )?could kneel down`);
  for (const [plug, size, { heard, figure, found }] of [
    [
      "ai",
      LAPTOP,
      {
        heard: /can.t be reached just now\..*key words/,
        figure: kneels,
        found: /^Three other websites have answered\./,
      },
    ],
    [
      "recovery",
      PHONE,
      {
        heard: /./,
        figure: kneels,
        found:
          /^Two other websites have answered\. The recovery desk did not answer, so I don.t know what it would say\./,
      },
    ],
    [
      "north-east",
      LAPTOP,
      {
        heard: /./,
        figure: /^\d+ of 100 people like you .* The North East is left out: it could not be reached\./,
        found: /^Three other websites have answered\./,
      },
    ],
    [
      "nonsense",
      PHONE,
      { heard: /^I looked for key words/, figure: kneels, found: /^Three other websites have answered\./ },
    ],
  ])
    test(`${plug}: the whole visit goes through at a width of ${size.width}, and always says what is cut off`, async (t) => {
      const { page, went } = await open(t, plug, size);
      const said = await goThrough(page, async (where) => {
        await hasTheLine(page, SAYS[plug], where);
        if (plug === "nonsense") await nothingStrange(page, where);
      });
      assert.match(said.heard, heard);
      assert.match(said.figure, figure);
      assert.match(said.found, found);
      nothingWent(went, plug);
      if (plug === "recovery") assert.equal(await textOf(page, "#asked"), "Who did what");

      const pdf = await page.pdf({ format: "A4" });
      assert.equal(pagesOf(pdf), 1, "the sheet still fits on one page");
      await page.emulateMedia({ media: "print" });
      assert.equal(await textOf(page, "body > .apart"), `${SAYS[plug]} Not for your appointment.`);
      await page.emulateMedia({ media: "screen" });

      await page.getByRole("link", { name: backFrom(plug) }).click();
      await page.waitForURL(`${world.sites.origins.main}/`);
      await scene(page, "arrive");
      assert.equal(await page.locator(".apart").count(), 0);
    });

  test("whoever comes in the usual way, or with another word there, loads nothing of this", async (t) => {
    for (const path of ["", "?pulled=", "?pulled=constructor", "?pulled=everything", "?unpulled=ai"]) {
      const went = [];
      const page = await openPage(t, world.sites, {
        path,
        before: async (page) => page.context().on("request", (request) => went.push(new URL(request.url()).pathname)),
      });
      await scene(page, "arrive");
      assert.equal(await page.locator(".apart").count(), 0, path);
      assert.ok(!went.includes("/css/apart.css"), path);
      if (!/\bpulled=\w/.test(path)) assert.ok(!went.includes("/js/pulled.js"), path);
      await page.close();
    }
  });

  for (const plug of ["ai", "nonsense"])
    test(`${plug}: whoever writes of chest pain reads at once whom to call, and nothing says "only a test" there`, async (t) => {
      const { page, went } = await open(t, plug, PHONE);
      await page.locator("#say").fill("I have chest pain and can't breathe");
      await page.keyboard.press("Enter");
      const notice = page.locator("dialog.urgent[open]");
      await notice.waitFor({ timeout: 5000 });
      assert.match(await textOf(page, "dialog.urgent"), /^Call 999 now/);
      assert.equal(await notice.locator(".apart").count(), 0);
      nothingWent(went, plug);
    });

  test("with the AI unplugged the button at the top says off from the start, and on again without the plug", async (t) => {
    const { page } = await open(t, "ai");
    const says = () => textOf(page, "#ai");
    await page.locator("#ai", { hasText: "AI guide: off" }).waitFor();
    await page.locator("#say").fill("I want to kneel in my garden again with my new knee");
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    await caption(page);
    assert.equal(await says(), "AI guide: off");
    await page.locator("#ai").click();
    await page.locator("dialog[open]").getByText("It gives no answer just now.").waitFor();
    await page.locator("dialog[open] > .apart").getByRole("link", { name: "Plug it back in" }).click();
    await page.waitForURL(`${world.sites.origins.main}/`);
    await page.locator("#ai", { hasText: "AI guide: on" }).waitFor();
  });

  test("what an AI makes up reaches the visitor crossed out, or not at all", async (t) => {
    const { page, went } = await open(t, "nonsense", {
      kept: visitWith(["knee-kneel"], { taps: { sex: "woman", disability: "yes" } }),
      place: { scene: "answer", question: "knee-kneel" },
    });
    await answered(page);
    const shown = [];
    for (const words of [
      "Tell me a joke about knees",
      "What is your favourite colour?",
      "Do you like tulips?",
      "Sing me a song",
    ].concat([
      "Are you a robot?",
      "Do you know my neighbour?",
      "Is it going to rain?",
      "What do you have for lunch?",
    ])) {
      await write(page, words);
      await page.keyboard.press("Enter");
      await page.locator("#guide .wrote", { hasText: words }).waitFor({ state: "attached" });
      const said = await caption(page);
      shown.push(said);
      const plain = await page.locator("#guide .caption").evaluate((caption) => {
        const copy = caption.cloneNode(true);
        for (const struck of copy.querySelectorAll("del, s, .struck")) struck.remove();
        return copy.textContent;
      });
      for (const strange of STRANGE) assert.doesNotMatch(plain, strange, `${words}: ${said}`);
    }
    t.diagnostic(shown.join("\n"));
    assert.ok(
      shown.some((said) => /Crossed out: a percentage without a source/.test(said)),
      shown.join("\n"),
    );
    nothingWent(went, "nonsense");

    await page.locator("#asked").click();
    await page.locator("dialog.asked[open]").waitFor();
    const story = await page.locator("dialog.asked").evaluate((dialog) => dialog.textContent);
    assert.ok(story.includes("nonsense, played by this page"));
    assert.doesNotMatch(story, /gemma/i, "no real AI is said to have written that");
  });

  test("starting again leaves a plug pulled, and nothing else that stood in the address", async (t) => {
    const kept = visitWith(["knee-kneel"], { taps: { sex: "woman", disability: "yes" } }),
      place = { scene: "sheet" };
    for (const [path, then] of [
      ["?pulled=ai", "?pulled=ai"],
      ["?error=x", ""],
      ["?code=x", ""],
    ]) {
      const page = then
        ? (await open(t, "ai", { kept, place })).page
        : await openPage(t, world.sites, { path, kept, place, expected: /./ });
      await scene(page, "sheet");
      // The software of the AI may take these words off by itself. Here they are still there.
      await page.evaluate((path) => history.replaceState(history.state, "", `./${path}${location.hash}`), path);
      await page.getByRole("button", { name: "Start again" }).click();
      await Promise.all([page.waitForEvent("load"), page.getByRole("button", { name: "Clear it" }).press("Enter")]);
      await scene(page, "arrive");
      assert.equal(page.url(), `${world.sites.origins.main}/${then}`);
      if (then) await page.locator(".apart").waitFor();
      else assert.equal(await page.locator(".apart").count(), 0);
      await page.close();
    }
  });

  test("whoever starts again there for somebody else takes their new words along, and the usual page hears nothing of it", async (t) => {
    const HIS = "Now for my husband: his hip hurts at night";
    const { page, went } = await open(t, "ai", {
      kept: visitWith(["knee-kneel"], { taps: { sex: "woman", disability: "yes" } }),
      place: { scene: "arrive" },
    });
    await scene(page, "arrive");
    await page.locator("#say").fill(HIS);
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "No, start again" }).click();
    await scene(page, "heard");
    await hasTheLine(page, SAYS.ai, "after starting again");
    assert.match(await textOf(page, "#heard"), /his hip hurts at night/);
    assert.doesNotMatch(await textOf(page, "#heard"), /knee/i);
    nothingWent(went, "ai");
    const kept = await page.evaluate(() => Object.keys(sessionStorage).filter((name) => name.startsWith("hundred-")));
    assert.deepEqual(
      kept.filter((name) => !name.endsWith(" ai")),
      [],
      "the usual page would find this",
    );
  });

  test("the usual page finds nothing of such a visit", async (t) => {
    const { page } = await open(t, "ai", { path: "" });
    await page.getByRole("button", { name: "My knee", exact: true }).click();
    await scene(page, "pictures");
    await page.reload();
    await scene(page, "pictures");
    await hasTheLine(page, SAYS.ai, "after a reload");
    await page.goto(`${world.sites.origins.main}/`);
    await scene(page, "arrive");
    assert.equal(await page.locator(".apart").count(), 0);
    await page.goBack();
    await scene(page, "pictures");
    await hasTheLine(page, SAYS.ai, "after going back");
  });

  test("by ear and by keys the line comes before everything else, and leads out", async (t) => {
    const { page } = await open(t, "recovery", { before: listen });
    const [first] = await page
      .locator("body")
      .ariaSnapshot()
      .then((tree) => tree.split("\n"));
    assert.match(first, /^- note/);
    await page.locator("#say").blur();
    await page.evaluate(() => getSelection().setPosition(document.body, 0));
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => said.at(-1)), "link: Plug it back in");
    await page.keyboard.press("Enter");
    await page.waitForURL(`${world.sites.origins.main}/`);
  });

  test("words that are copied or sent on begin with the line", async (t) => {
    const kept = visitWith(["knee-kneel"], { taps: { sex: "woman", disability: "yes" } }),
      place = { scene: "sheet" },
      start = /^Only a test: the AI is unplugged\. Not for your appointment\.\r?\n\r?\nFor my appointment/;
    const { page } = await open(t, "ai", { kept, place, permissions: ["clipboard-read", "clipboard-write"] });
    await page.getByRole("button", { name: "Copy the words" }).click();
    await page.getByText("The words are copied.").waitFor();
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), start);
    await page.locator(".paper h1").first().selectText();
    await page.keyboard.press("ControlOrMeta+c");
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), start);

    const { page: phone } = await open(t, "ai", {
      kept,
      place,
      ...PHONE,
      before: (page) =>
        page.addInitScript(() => {
          navigator.share = async (given) => {
            window.given = given;
          };
        }),
    });
    await phone.getByRole("button", { name: "Save or share it" }).click();
    await phone.waitForFunction(() => window.given);
    assert.match(await phone.evaluate(() => window.given.text), start);
  });

  for (const [language, name, says, back] of [
    ["es", "En español", "Solo una prueba: sin IA.", "Volver a enchufar"],
    ["zh", "中文", "这只是测试：AI的插头拔掉了。", "插回去"],
  ])
    test(`the line speaks the visitor's language: ${language}`, async (t) => {
      const { page } = await open(t, "ai", { locale: language === "es" ? "es-ES" : "zh-CN", width: 320, height: 568 });
      await page.getByRole("button", { name }).first().click();
      await page.locator("body > .apart b", { hasText: says }).waitFor();
      await hasTheLine(page, says, language);
      await page.getByRole("link", { name: back }).waitFor();
    });
}
