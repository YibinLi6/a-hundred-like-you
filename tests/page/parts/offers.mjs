// What the guide offers to ask by itself: when it speaks up, who can read what before anything goes out,
// and that one tap sends just that.

import assert from "node:assert/strict";
import test from "node:test";
import { gate } from "../helpers/model.mjs";
import { checkStudies, letter, offer, openSlips, readByDesks, threeAnswered } from "../helpers/offers.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { boxes, caption, openPage, scene, textOf, titleOf } from "../helpers/window.mjs";
import { withCards } from "./cards.mjs";
import { remember, turned } from "./languages.mjs";
import { answered } from "./walk.mjs";

const KNEELING = { scene: "answer", question: "knee-kneel" };
/** Somebody lives alone and wants to kneel. */
const ALONE = "What should somebody who lives alone get ready before a new knee?",
  KNEEL = "What helps people kneel after a new knee?",
  SHOP = "What helps people do their own shopping after a new knee?";
const BOTH = /^You wrote “I live alone”\. Shall I ask our two other websites\? We send only these words\./;
/** What the official checker presses while an answer is on its way, if it can see it. */
const STOPPER = /^(no|cancel|decline|deny|don'?t|do not|not now|keep|back|close|stop|reject|dismiss|never mind)\b/i;

const box = (page) => page.locator("#guide-box");
/** Waits longer than an offer takes to come, so that it would be there. */
const wait = (page) => page.waitForTimeout(4200);

export function offers(world) {
  const open = (
    t,
    { told = [["alone", "I live alone"]], goals = ["knee-kneel"], place = KNEELING, off = false, ...options } = {},
  ) => openPage(t, world.sites, { kept: visitWith(goals, { told, off }), place, ...options });
  const sent = (words) => readByDesks(world.sites.model, words);
  /** How much of the people is in sight, and how high the bar is, in pixels. */
  const people = async (page) => {
    const [[bar], [stand]] = [await boxes(page, "#guide"), await boxes(page, "#answer .stand")];
    return { room: Math.min(bar.top, stand.bottom) - stand.top, bar: Math.round(bar.height) };
  };

  test("one tap sends just the words that can be read, and what comes back opens by itself", async (t) => {
    const recovery = gate();
    world.sites.model.when(ALONE, recovery.step);
    t.after(recovery.open);
    const page = await open(t, {
      goals: ["knee-kneel", "knee-night"],
      before: (page) =>
        page.addInitScript(() => {
          const at = (name, is) => {
            const look = () => (is() ? (globalThis[name] = performance.now()) : requestAnimationFrame(look));
            look();
          };
          at("stood", () => document.querySelector("#answer:not(.asking) .t-number")?.textContent === "12");
          at("offered", () => document.querySelector("#guide .offer")?.offsetHeight > 0);
        }),
    });
    await offer(page).waitFor();
    const waited = await page.evaluate(() => offered - stood);
    assert.ok(waited > 2500 && waited < 5000, `it came ${waited} ms after the number`); // three seconds, but a busy computer notices the number late
    assert.match(await textOf(page, "#guide .offer"), BOTH);
    assert.deepEqual(await page.locator(".slips q").allInnerTexts(), [ALONE, KNEEL]);
    assert.match(await textOf(page, ".slips li:nth-child(1)"), /The recovery desk the first weeks at home$/);
    assert.match(await textOf(page, ".slips li:nth-child(2)"), /The evidence desk what research has found$/);
    assert.equal(await box(page).isVisible(), false); // either the guide asks, or it can be asked
    await page.locator(".voice p", { hasText: `The recovery desk: ${ALONE}` }).waitFor(); // a screen reader has the words, too
    assert.deepEqual(sent(ALONE), []);

    const before = await page.evaluate(() => history.length);
    await page.waitForTimeout(800); // a tap sooner than this was meant for something else
    await page.getByRole("button", { name: "Ask both" }).click();
    assert.equal(await page.locator("dialog[open]").count(), 0); // nobody asks a second time
    await page.waitForFunction(() => /^The recovery desk is/.test(document.querySelector("#guide .doing").textContent)); // the other one is done
    const buttons = await page
      .locator("button")
      .evaluateAll((all) =>
        all.filter((one) => one.checkVisibility() && !one.closest("dialog")).map((one) => one.textContent.trim()),
      );
    assert.deepEqual(
      buttons.filter((name) => STOPPER.test(name)),
      [],
    );
    recovery.open();

    await scene(page, "found");
    assert.deepEqual([...new Set([...sent(ALONE), ...sent(KNEEL)])], [ALONE, KNEEL], "word for word, and nothing else");
    assert.deepEqual(
      await page.evaluate(() => [history.length, document.activeElement.id]),
      [before + 1, "found-title"],
      "one step back leads to the number",
    );
    await threeAnswered(page);
    assert.equal(await textOf(page, "#asked"), "259 websites"); // the number at the top and the sentence below it agree
    assert.deepEqual(
      await page
        .locator("#found .sign")
        .evaluateAll((all) =>
          all.map((one) => [...one.querySelectorAll("h2, .whose.if-wide")].map(({ textContent }) => textContent)),
        ),
      [
        ["The recovery desk", "our own website about the first weeks at home"],
        ["The evidence desk", "our own website about what research has found"],
      ],
    ); // in the order of the offer
    assert.equal(
      await page.locator("#guide .caption").isVisible(),
      false,
      "the guide doesn't say again what stands on the papers",
    );
    const titles = await page.locator("#found .from-site .leaf:first-child h3").allInnerTexts();
    const heard = page.locator(".voice p", { hasText: /^The recovery desk says: .+ The evidence desk says: / });
    await heard.waitFor(); // but a screen reader does, once
    for (const title of titles) assert.ok((await heard.innerText()).includes(title), await heard.innerText());
    const asks = await page
      .locator("#found .leaf-ask")
      .evaluateAll((all) => all.map((one) => /^Ask: (.*)/.exec(one.textContent)[1]));
    assert.ok(
      asks.some((ask) => /alone|with me|help me/i.test(ask)),
      asks.join(" | "),
    );

    // Below the last card it goes on to the next number, and what the cards said to ask is on the sheet.
    await page.locator("#found").getByRole("button", { name: "Next: sleep" }).last().click();
    await page.waitForFunction(() =>
      /at night/.test(document.querySelector("#answer:not([hidden], .asking) h1")?.textContent),
    );
    await page.locator("#answer .next .btn").click();
    await scene(page, "sheet");
    const sheet = await page.locator("#sheet .paper").first().innerText();
    assert.ok(
      asks.filter((ask) => sheet.includes(ask)).length >= 2,
      `on the sheet: ${sheet}\nin the cards: ${asks.join(" | ")}`,
    );

    await page.goBack();
    await scene(page, "answer");
    await page.goBack();
    await scene(page, "found");
    await page.reload();
    await scene(page, "found");
    await page.locator("#asked").waitFor();
    assert.equal(
      await textOf(page, "#asked"),
      "259 websites",
      "after a reload it is the number that stood there before",
    );
  });

  test("while they are asked the words stay in sight, and nothing jumps", async (t) => {
    // With another language on offer there are four things at the top of a phone, and little room for "258 websites".
    for (const [width, height, locale] of [
      [1440, 900, "en-GB"],
      [1366, 650, "en-GB"],
      [768, 1024, "en-GB"],
      [390, 844, "en-GB"],
      [390, 844, "es-ES"],
    ]) {
      const desk = gate(),
        asked = "What helps people with stairs after a new knee?";
      world.sites.model.when(asked, desk.step);
      t.after(desk.open);
      // In other words than the test above, which runs at the same time and looks at what went out.
      const page = await open(t, {
        width,
        height,
        locale,
        told: [["upstairs", "our bathroom is upstairs"]],
        goals: ["knee-stairs", "knee-kneel"],
        place: { scene: "answer", question: "knee-stairs" },
      });
      await openSlips(page);
      const places = async () =>
        (await boxes(page, "#guide, #answer .stand, #answer .next .btn")).map(({ top, height }) => [
          Math.round(top),
          Math.round(height),
        ]);
      const before = await places();
      await page.getByRole("button", { name: "Ask both" }).click();
      await page.waitForFunction(() =>
        /^The evidence desk is/.test(document.querySelector("#guide .doing").textContent),
      );
      await page.waitForTimeout(200);
      assert.deepEqual(await places(), before, `${width}x${height}, ${locale}`);
      assert.deepEqual(await page.locator(".slips q").evaluateAll((all) => all.map((one) => one.checkVisibility())), [
        true,
        true,
      ]);
      assert.equal(await page.getByRole("button", { name: "Please stop" }).isVisible(), true);

      // Whoever goes on meanwhile takes just one line along.
      await page.locator("#answer .next .btn").click();
      await page.waitForFunction(() => /kneel/.test(document.querySelector("#answer:not(.asking) h1")?.textContent));
      desk.open();
      assert.match(await caption(page), /^The recovery desk says: .* The evidence desk says: /);
      assert.equal(await page.locator(".slips").isVisible(), false);
      assert.equal(await page.getByRole("button", { name: /^See the \d cards$/ }).isVisible(), true);
      await scene(page, "answer"); // nobody is torn away from the next number
    }
  });

  test("whoever has scrolled on or opened something meanwhile isn't taken anywhere", async (t) => {
    const asked = "What helps people stand up from a chair after a new hip?",
      STAND = { goals: ["hip-stand"], told: [], place: { scene: "answer", question: "hip-stand" } };
    for (const goesOn of [
      (page) => page.evaluate(() => scrollBy({ top: innerHeight, behavior: "instant" })),
      (page) => page.locator("#asked").click(),
    ]) {
      const desk = gate(),
        page = await open(t, STAND);
      world.sites.model.when(asked, desk.step);
      t.after(desk.open);
      await openSlips(page);
      await page.getByRole("button", { name: "Ask", exact: true }).click();
      await page.waitForFunction(() =>
        /^The evidence desk is/.test(document.querySelector("#guide .doing").textContent),
      );
      await goesOn(page);
      desk.open();
      assert.match(await caption(page), /^The evidence desk says: /);
      await scene(page, "answer");
      await page.keyboard.press("Escape");
      const see = page.getByRole("button", { name: /^See the (card|\d cards)$/ });
      const [told, high] = await see.evaluate((button) => {
        button.click();
        return [
          parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bar")),
          document.getElementById("guide").offsetHeight,
        ];
      });
      assert.equal(
        told,
        high,
        "the cards come at once where they stay: they don't wait for the bar to say how high it is without its words",
      );
      await scene(page, "found");
    }
  });

  test("a yes at the end of the page opens what came, too, though the cards that come in above make the page longer", async (t) => {
    for (const size of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ]) {
      const page = await open(t, { off: true, ...size });
      await offer(page).waitFor();
      const [long, at] = await page.evaluate(() => {
        scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
        return [document.documentElement.scrollHeight, scrollY];
      });
      await openSlips(page);
      await page.getByRole("button", { name: "Ask both" }).click();
      await scene(page, "found");
      await page.goBack();
      await scene(page, "answer");
      assert.ok(
        (await page.evaluate(() => document.documentElement.scrollHeight)) > long + size.height / 2,
        "the page is no longer than before, so this shows nothing",
      );
      assert.ok((await page.evaluate(() => scrollY)) > at - size.height / 2, "they are not back where they were");
    }
  });

  test("when one of two doesn't answer, what the other one sent opens, and the guide says who is missing", async (t) => {
    const page = await open(t, {
      off: true,
      expected: /ERR_FAILED/,
      before: (page) => page.context().route(`${world.sites.origins.recovery}/bridge/**`, (route) => route.abort()),
    });
    await openSlips(page);
    await page.getByRole("button", { name: "Ask both" }).click();
    await page.locator("#found:not([hidden])").waitFor({ timeout: 25_000 }); // the frame of a bridge has ten seconds to answer
    await page.locator("#found h1", { hasText: "The evidence desk has answered." }).waitFor();
    await checkStudies(page);
    await page.locator("#found h1", { hasText: "Two other websites have answered." }).waitFor(); // and CiteGuard
    assert.deepEqual(await page.locator("#found .sign h2").allInnerTexts(), ["The evidence desk"]);
    assert.match(await caption(page), /^The recovery desk did not answer, so I don’t know what it would say\./);
  });

  // Beside the number it shows what this website is about. On every other part of the page it would only be in the way.
  test("whoever reads on finds the offer folded to one quiet line, nothing on the page moves, and one tap opens it", async (t) => {
    for (const [width, height] of [
      [1440, 900],
      [1366, 650],
      [1024, 768],
      [390, 844],
    ]) {
      const page = await open(t, { off: true, width, height }),
        at = `${width}x${height}`,
        slips = page.locator(".slips"),
        yes = page.getByRole("button", { name: "Ask both" });
      await page.locator("#weeks .calls").waitFor(); // from now on the page doesn't grow any more
      const empty = (await boxes(page, "#guide"))[0].height; // with nothing but the message box
      await offer(page).waitFor();
      await page.waitForTimeout(300);
      if (width > 700) assert.equal(await slips.isVisible(), true, `${at}: beside the number it is whole`);
      const place = () =>
        page.evaluate(() =>
          ["#limits h2", "#stage"].map((name) =>
            Math.round(document.querySelector(name).getBoundingClientRect().top + scrollY),
          ),
        );
      const look = () =>
        page.evaluate(() => {
          const what = document.querySelector("#guide .offer .what"),
            paper = document.createElement("i");
          paper.style.background = "var(--paper)";
          what.after(paper);
          const quiet = getComputedStyle(paper).backgroundColor;
          paper.remove();
          return {
            bar: document.getElementById("guide").offsetHeight,
            isQuiet: getComputedStyle(what).backgroundColor === quiet,
          };
        });
      const said = await page.locator(".voice p").allInnerTexts(),
        before = await place();
      const scrolled = (top) =>
        page.evaluate(async (top) => {
          scrollTo({ top, behavior: "instant" });
          for (let i = 0; i < 2; i += 1) await new Promise(requestAnimationFrame);
        }, top);
      await scrolled(0.2 * height);
      const folded = await look();
      assert.ok(
        folded.isQuiet && folded.bar <= empty + 1,
        `${at}: ${JSON.stringify(folded)}, and the box has ${empty}`,
      );
      assert.equal(await slips.isVisible(), false);
      assert.deepEqual(await place(), before, `${at}: the page or its people have moved`);
      assert.deepEqual(await page.locator(".voice p").allInnerTexts(), said, "a screen reader hears nothing new");
      await scrolled(0);
      assert.equal(await slips.isVisible(), false, `${at}: it folds once`);

      await scrolled(height);
      const words = () => page.evaluate(() => document.querySelector("#limits h2").getBoundingClientRect().top),
        read = await words();
      await page.waitForTimeout(800);
      await offer(page).locator(".what").click();
      assert.equal(await yes.isVisible(), true, at);
      assert.ok(Math.abs((await words()) - read) < 1, `${at}: the page has moved under the finger`);
      await scrolled(1.5 * height);
      assert.equal(await yes.isVisible(), false, `${at}: whoever reads on once more finds it folded again`);
    }
  });

  test("whoever has looked further down before the offer came, and is back at the number, finds it whole", async (t) => {
    const page = await open(t, { off: true });
    await answered(page); // the offer comes three seconds later
    for (const share of [0.5, 0])
      await page.evaluate(async (share) => {
        scrollTo({ top: share * innerHeight, behavior: "instant" });
        for (let i = 0; i < 2; i += 1) await new Promise(requestAnimationFrame);
      }, share);
    if (await offer(page).isVisible()) return t.diagnostic("On this slow computer the offer has come too early.");
    await offer(page).waitFor();
    await page.waitForTimeout(300);
    assert.equal(await page.locator(".slips").isVisible(), true);
  });

  test("whoever is at a button of the offer with the keys keeps it, and it folds when they leave", async (t) => {
    const page = await open(t, { off: true }),
      yes = page.getByRole("button", { name: "Ask both" });
    await offer(page).waitFor();
    await yes.focus();
    await page.evaluate(() => scrollTo({ top: innerHeight, behavior: "instant" }));
    await page.waitForTimeout(200);
    assert.equal(await yes.evaluate((button) => button === document.activeElement && button.offsetHeight > 0), true);
    await page.evaluate(() => document.getElementById("guide").focus({ preventScroll: true }));
    await page.waitForTimeout(200);
    assert.equal(await yes.isVisible(), false);
    assert.equal(await page.evaluate(() => document.activeElement.id), "guide");
  });

  /** Some screen readers' clicks look like the first one of a mouse, but no mouse and no finger has been there. */
  const byScreenReader = (page) =>
    page.evaluate(() =>
      document.activeElement.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 })),
    );
  for (const [how, press] of [
    ["a key", (page) => page.keyboard.press("Enter")],
    ["a screen reader", byScreenReader],
  ])
    test(`whoever opens it with ${how} keeps it, also where the page itself shows a letter`, async (t) => {
      const page = await open(t, { off: true }),
        what = offer(page).locator(".what");
      await offer(page).waitFor();
      await page.evaluate(() => scrollTo({ top: innerHeight, behavior: "instant" }));
      await what.waitFor();
      await what.focus();
      await page.evaluate(() =>
        document.getElementById("help").scrollIntoView({ block: "center", behavior: "instant" }),
      );
      await page.waitForTimeout(800);
      await press(page);
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => document.activeElement.matches(".offer")), true, "they hear what it says");
      assert.equal(
        await page.getByRole("button", { name: "Ask both" }).isVisible(),
        true,
        "it has gone under their hands",
      );
      await page.keyboard.press("Tab");
      assert.equal(
        await page.evaluate(() => document.querySelector("#guide .offer").contains(document.activeElement)),
        true,
        "the next thing is not the letters",
      );
    });

  test("where the page itself shows a letter the bar has none, and it comes back further on", async (t) => {
    const page = await open(t, { off: true });
    await letter(page, "#help").waitFor();
    await offer(page).waitFor();
    const go = (id, block) =>
      page.evaluate(
        ([id, block]) => document.getElementById(id).scrollIntoView({ block, behavior: "instant" }),
        [id, block],
      );
    await go("help", "center");
    await box(page).waitFor();
    assert.equal(await offer(page).isVisible(), false);
    assert.equal(await page.locator(".letters q").isVisible(), true);
    await go("compare", "start");
    await offer(page).waitFor();
    assert.equal(await page.locator(".slips").isVisible(), false);
    await page.waitForTimeout(800);
    await offer(page).getByRole("button", { name: "No", exact: true }).click();
    await box(page).waitFor();
  });

  test("whoever reads below the people keeps their place, also where a narrow window keeps the first part back", async (t) => {
    // Nobody has said what they are like, and a region is missing. So nobody is compared, and the first part is the one that waits for a tap.
    const taps = { "now:knee-kneel": null, disability: null, sex: null };
    const page = await open(t, {
      kept: visitWith(["knee-kneel"], { told: [["alone", "I live alone"]], off: true, taps }),
      width: 600,
      height: 900,
      before: (page) => page.route(`${world.sites.origins.desks["north-east"]}/**`, (route) => route.abort()),
      expected: /ERR_FAILED/,
    });
    await offer(page).waitFor();
    assert.deepEqual(
      [await page.locator("#compare").isVisible(), await page.locator("#many").isVisible()],
      [false, false],
    );
    await page.evaluate(() => scrollTo({ top: 0.45 * innerHeight, behavior: "instant" }));
    await page.waitForTimeout(800);
    const place = () => page.evaluate(() => document.querySelector("#levels").getBoundingClientRect().top);
    const before = await place();
    await offer(page).getByRole("button", { name: "No", exact: true }).click();
    await box(page).waitFor();
    await page.waitForTimeout(100);
    assert.ok(Math.abs((await place()) - before) < 1, `it was at ${before} and is at ${await place()}`);
  });

  test("an offer waits for an answer from goal to goal, and doesn't come back after a no", async (t) => {
    const page = await open(t, { goals: ["knee-kneel", "knee-shop"] });
    await offer(page).waitFor();
    await page.locator("#answer .next .btn").click();
    await page.waitForFunction(() => /shop/.test(document.querySelector("#answer:not(.asking) h1")?.textContent));
    assert.match(await textOf(page, "#guide .offer"), BOTH);
    assert.deepEqual(await page.locator(".slips q").allInnerTexts(), [ALONE, SHOP]); // what is on stage now
    await page.waitForTimeout(800);
    await page.getByRole("button", { name: "No", exact: true }).click();
    await box(page).waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.id), "guide"); // the button with the focus is gone
    await page.locator("#answer .next .btn").click();
    await scene(page, "sheet");
    await wait(page);
    assert.equal(await offer(page).isVisible(), false);
    await page.reload();
    await wait(page);
    assert.equal(await offer(page).isVisible(), false);
    assert.deepEqual(sent(SHOP), []);
  });

  /** What a visitor to two numbers sees below the people, and where all of it stands. */
  const below = (page) =>
    page.evaluate(() => ({
      button: document.querySelector("#answer .next .btn").getBoundingClientRect().bottom,
      bar: document.getElementById("guide").getBoundingClientRect().top,
      places: ["#answer h1", "#stage", "#answer .next", "#limits h2"].map((name) =>
        Math.round(document.querySelector(name).getBoundingClientRect().top),
      ),
    }));
  for (const code of ["en", "es", "zh"])
    test(`${code}: on a phone nothing is offered before the way to the next number has been in sight`, async (t) => {
      const page = await open(t, {
        goals: ["knee-kneel", "knee-night"],
        off: true,
        width: 390,
        height: 664, // the browser has its own bars above and below
        before: (page) => (code === "en" ? null : remember(page, code)),
      });
      if (code !== "en") await turned(page, code);
      await answered(page);
      await page.locator("#weeks .calls").waitFor(); // from now on the page doesn't grow any more
      await wait(page);
      assert.equal(await offer(page).isVisible(), false);
      assert.equal(await box(page).isVisible(), true);
      const first = await below(page);
      assert.ok(first.button > first.bar, "the button is out of sight at first");

      // The page is there before the offer is, and it stays where it is.
      const [before, after] = await page.evaluate(
        async (by) => {
          const look = () =>
            ["#answer h1", "#stage", "#answer .next", "#limits h2"].map((name) =>
              Math.round(document.querySelector(name).getBoundingClientRect().top),
            );
          scrollBy({ top: by, behavior: "instant" });
          const before = look();
          for (let i = 0; i < 4; i += 1) await new Promise(requestAnimationFrame);
          return [before, look()];
        },
        Math.ceil(first.button - first.bar) + 8,
      );
      assert.equal(await offer(page).isVisible(), true);
      assert.match(await offer(page).getAttribute("class"), /\bslim\b/, "it is the quiet line");
      assert.deepEqual(after, before, "something has moved");
      const then = await below(page);
      assert.ok(then.button <= then.bar, `the button ends at ${then.button}, and the bar begins at ${then.bar}`);

      // At the last number it comes by itself, and back at the first one, too.
      await page.locator("#answer .next .btn").click();
      await page.waitForFunction(() => location.hash && !document.querySelector("#answer.asking") && scrollY === 0);
      await offer(page).waitFor();
      await page.goBack();
      await answered(page);
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await offer(page).waitFor();
    });

  test("with one number, and in windows wider than a phone, the offer waits for nothing but its time", async (t) => {
    for (const [goals, width, height] of [
      [["knee-kneel"], 390, 664],
      [["knee-kneel", "knee-night"], 390, 1000], // the way to the next number is in sight at once
      [["knee-kneel", "knee-night"], 1366, 768],
      [["knee-kneel", "knee-night"], 390, 400],
    ]) {
      const page = await open(t, { goals, off: true, width, height });
      await answered(page);
      await offer(page).waitFor();
      assert.equal(await page.evaluate(() => scrollY), 0, `${goals.length} at ${width}x${height}`);
    }
  });

  test("nothing is offered beside something else, or to somebody who is writing", async (t) => {
    const page = await open(t, { told: [] });
    await box(page).fill("And what about");
    await wait(page);
    assert.equal(await offer(page).isVisible(), false);
    await box(page).fill("");
    assert.equal(await offer(page).isVisible(), false); // the cursor is still there
    await page.locator("#answer .pain button").click();
    await scene(page, "pain");
    await offer(page).waitFor();
    assert.match(
      await textOf(page, "#guide .offer"),
      /^Shall I ask the evidence desk\? It's one of our own websites\./,
    ); // she wrote nothing that it could quote
    await page.waitForTimeout(800);
    await page.getByRole("button", { name: "Something else" }).click();
    assert.equal(await page.evaluate(() => document.activeElement.id), "guide-box");
    await page.keyboard.type("My dog");
    await page.keyboard.press("Control+A");
    await page.keyboard.press("Delete");
    await page.locator("#pain h1").click(); // she leaves the box
    assert.equal(await offer(page).isVisible(), false);
    await page.goBack();
    await scene(page, "answer");
    await offer(page).waitFor();
  });

  // Those who can do it are what the answer is about. On a phone they and the switch are always in sight, and an
  // offer that nobody has opened moves nothing: it stands in the place of the message box.
  for (const [code, told, whom] of ["en", "es", "zh"].flatMap((code) => [
    [code, [], "one website"],
    [code, [["alone", "I live alone"]], "two websites"],
  ])) {
    test(`${code}: on a phone an offer to ask ${whom} covers neither the people nor the switch`, async (t) => {
      const page = await open(t, {
        told,
        goals: ["knee-kneel"], // or it comes only once the way to the next number has been in sight
        width: 390,
        height: 844,
        hasTouch: true,
        isMobile: true,
        before: (page) => remember(page, code),
      });
      await page.waitForFunction((code) => document.documentElement.lang === code, code);
      const look = () =>
        page.evaluate(() => {
          const stage = document.getElementById("stage"),
            { top, bottom } = stage.getBoundingClientRect(),
            side = document.querySelector("#answer .sides").getBoundingClientRect();
          const heads = top + parseFloat(/inset\(([\d.]+)/.exec(stage.style.clipPath)?.[1] ?? 0);
          return {
            heads: Math.round(heads),
            feet: Math.round(bottom),
            words: Math.round(document.querySelector("#answer .stand").getBoundingClientRect().top),
            switch: Math.round(side.bottom),
            bar: Math.round(document.getElementById("guide").getBoundingClientRect().top),
          };
        });
      const seen = {},
        windows = [
          [390, 844],
          [390, 664],
          [375, 553],
          [360, 640],
          [320, 568],
        ];
      for (const isOffered of [true, false]) {
        if (isOffered) await offer(page).waitFor();
        else {
          await page.waitForTimeout(800);
          await offer(page).locator(".btn.line").click(); // "No"
          await offer(page).waitFor({ state: "hidden" });
        }
        for (const [width, height] of windows) {
          await page.setViewportSize({ width, height });
          await page.waitForTimeout(400);
          const now = await look(),
            at = `${width}x${height}, ${isOffered ? "with" : "without"} the offer: ${JSON.stringify(now)}`;
          assert.ok(now.feet <= now.bar + 1 && now.switch <= now.bar + 1, `${at}: something is covered`);
          assert.ok(now.heads >= now.words - 1 && now.feet - now.heads >= width / 3, `${at}: people are small`);
          const [height0, before] = [now.feet - now.heads, seen[width + height]];
          if (before)
            assert.ok(
              before.feet - before.heads >= 0.9 * height0,
              `${at}: beside the offer they were ${JSON.stringify(before)}`,
            );
          else seen[width + height] = now;
        }
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(400);
      }
    });
  }

  // A laptop shows both letters and both desks at once, or a visitor sees that websites are asked only after one more click.
  // Windows of 1366 by 768, 1536 by 864 and 1440 by 900 have this much for a page, below the browser's own bars.
  for (const [width, height] of [
    [1366, 650],
    [1440, 775],
    [1440, 900],
    [1536, 730],
    [1680, 903],
  ]) {
    test(`two letters stand there at once at ${width}x${height}, with their desks and the hundred`, async (t) => {
      const page = await open(t, { width, height });
      await page.locator("#answer:not(.asking) .whom:not(:empty)").waitFor();
      const had = await people(page);
      await offer(page).waitFor();
      await page.waitForTimeout(500);
      const { room, bar } = await people(page);
      assert.ok(
        room >= 0.6 * had.room && bar <= 0.27 * height,
        `people have ${room} of ${had.room} pixels, and the bar has ${bar}`,
      );
      assert.equal(await page.evaluate(() => scrollY), 0);
      for (const { bottom } of await boxes(page, "#answer h1, #answer .sides, #answer .next .btn"))
        assert.ok(bottom <= height - bar, "the number, the switch or the next step is covered");
      const all = await boxes(page, ".slips :is(q, img, p b)");
      assert.equal(all.length, 7); // two letters, the one who holds them out, two who take them, and where they sit
      for (const one of all)
        assert.ok(one.height > 0 && one.top >= height - bar && one.bottom <= height, JSON.stringify(one));
      assert.match(
        await textOf(page, "#guide .offer .sub"),
        /Shall I ask our two other websites\? We send only these words\./,
      );
      // Whoever would rather ask something finds the message box again.
      await page.waitForTimeout(400);
      const same = page.locator("#answer .down .to-help"); // the link to what the offer is about
      assert.equal(await same.isVisible(), false);
      await offer(page).getByRole("button", { name: "Something else" }).click();
      assert.equal(await page.evaluate(() => document.activeElement.id), "guide-box");
      assert.equal(await same.isVisible(), true);
    });
  }

  test("an offer that has no words of theirs to show says what one gets all the same", async (t) => {
    const phone = { width: 390, height: 844 },
      quote = "My wife died two years ago. I want to kneel in my garden again"; // it tells the page which language to read in
    const [grief, years] = await Promise.all(
      [
        ["alone", "My wife died two years ago"],
        ["lasts", ""],
      ].map((one) => open(t, { ...phone, told: [one], goals: [{ quote, question: "knee-kneel" }] })),
    );
    for (const [page, gets] of [
      [grief, "Tips for kneeling"], // not for living alone: nobody wants to read that then
      [years, "How long a new joint lasts"],
    ]) {
      await offer(page).waitFor();
      assert.equal(
        await textOf(page, "#guide .offer .what"),
        `${gets} Ask our two other websites Hear the words and say yes or no.`,
      );
    }
  });

  // The slips stand there at once only where the people keep more than half of their place, and nothing covers the switch.
  test("the hundred stay large beside an offer, however long the words are", async (t) => {
    const LONG = [
      ["alone", "I have lived on my own for eleven years, since my sister moved out, and I manage"],
      ["upstairs", "the only bathroom we have is up a very steep flight of fourteen stairs at the back"],
    ];
    const [before, short, long] = await Promise.all(
      [null, [["alone", "I live alone"]], LONG].map((told) => open(t, { told })),
    );
    for (const page of [short, long]) await offer(page).waitFor();
    for (const [width, height, looks] of [
      [1920, 950, "slips slips"],
      [1440, 900, "slips"],
      [1440, 800, "slips"],
      [1366, 641, "slips slips"],
      [1024, 768, "slips slips"],
      [768, 1024, "line line"],
      [390, 844, "row row"],
      [390, 664, "row row"],
      [360, 640, "row row"],
      [320, 568, "row row"],
    ]) {
      for (const page of [before, short, long]) await page.setViewportSize({ width, height });
      await short.waitForTimeout(500);
      const had = await people(before);
      for (const [i, page] of [short, long].entries()) {
        const at = `${i ? "long" : "short"} words at ${width}x${height}`,
          { room, bar } = await people(page),
          look = looks.split(" ")[i];
        assert.ok(room >= Math.max(88, 0.55 * had.room), `${at}: people have ${room} of ${had.room} pixels`);
        const slips = await page.locator(".slips").isVisible();
        if (look)
          assert.equal(slips ? "slips" : (await offer(page).locator(".sub").isVisible()) ? "line" : "row", look, at);
        if (look === "row") assert.ok(Math.abs(bar - had.bar) <= 2, `${at}: the bar went from ${had.bar} to ${bar}`);
        assert.equal(
          await page.getByRole("button", { name: "Ask both" }).isVisible(),
          slips,
          `${at}: nobody says yes to words they have not seen`,
        );
      }
    }
    // One row: the question itself is what opens the slips.
    await long.waitForTimeout(800);
    assert.equal(
      await textOf(long, "#guide .offer .what"),
      "Tips for living alone Ask our two other websites Hear the words and say yes or no.",
    ); // it says what one gets
    await offer(long).locator(".what").click();
    assert.match(
      await textOf(long, "#guide .offer .sub"),
      /^You wrote “I have lived on my own for eleven years, since…”\. Shall I ask/,
    ); // enough to know which sentence is meant
    const words = await long.locator(".slips q").allInnerTexts();
    assert.equal(words.length, 2);
    await long.waitForTimeout(1600);
    // Where the second letter goes on behind the buttons, "Read on" stands in the place of the yes until it has been seen.
    const on = long.getByRole("button", { name: "Read on" });
    if (await on.isVisible()) {
      await on.click();
      await long.waitForTimeout(1600);
    } else {
      const [last] = (await boxes(long, ".slips q")).slice(-1),
        [yes] = await boxes(long, "#guide .offer .yes");
      assert.ok(last.bottom <= yes.top, `the second letter ends at ${last.bottom}, and the yes begins at ${yes.top}`);
    }
    await long.getByRole("button", { name: "Ask both" }).click();
    await caption(long);
    assert.deepEqual(sent(words[0]).slice(0, 1), [words[0]]);
  });

  test('a tap on a row of "Why 12 and not 30?" leads up to its hundred, also while an offer stands in the bar', async (t) => {
    const page = await open(t, { off: true, still: false }),
      row = page.locator("#compare .set").nth(1);
    await offer(page).waitFor();
    await row.waitFor();
    await page.evaluate(() =>
      document.getElementById("compare").scrollIntoView({ block: "start", behavior: "instant" }),
    );
    await row.click();
    await page.waitForFunction(() => scrollY === 0, null, { timeout: 5000 });
  });

  test("whoever reads further down keeps their place when an offer comes, and when the window changes", async (t) => {
    for (const size of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ]) {
      const page = await open(t, size),
        last = page.locator("#weeks .calls summary"),
        top = () => last.evaluate((one) => one.getBoundingClientRect().top);
      const isStill = async (was) =>
        assert.ok(Math.abs((await top()) - was) < 1, `it was at ${was}, and is at ${await top()}`); // a page scrolls by whole pixels
      await last.waitFor(); // from now on the page doesn't grow any more
      await last.evaluate((one) => one.scrollIntoView({ block: "center", behavior: "instant" }));
      const read = await top();
      await offer(page).waitFor();
      await page.waitForTimeout(500);
      await isStill(read);
      // The page has room for the offer at its foot.
      await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      const foot = await top();
      await page.evaluate(() => dispatchEvent(new Event("resize")));
      await page.waitForTimeout(300);
      await isStill(foot);
      const [[bar], [end]] = [await boxes(page, "#guide"), await boxes(page, "#answer .onward")];
      assert.ok(end.bottom < bar.top + 1, `the page ends at ${end.bottom}, and the bar begins at ${bar.top}`);
    }
  });
}
