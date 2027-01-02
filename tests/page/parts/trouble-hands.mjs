// What hands do that nobody planned: Back in the middle, a key held down, a panel left open, "Clear it" while the desks
// still answer. twice.mjs has the double clicks.

import assert from "node:assert/strict";
import test from "node:test";
import { gate } from "../helpers/model.mjs";
import { goTo } from "../helpers/looks.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { answerWith, openPage, ready, scene, textOf, titleOf, withoutAi } from "../helpers/window.mjs";
import { answered } from "./walk.mjs";

const GOALS = ["knee-kneel", { quote: "sleep through the night", question: "knee-night" }];
const FIRST = /^Before you say yes/;
const sayBox = (page) => page.locator("#say").inputValue();
/** Holds back what matches until open() is called. */
async function late(page, matches) {
  const { open, step } = gate();
  await page.route(matches, async (route) => {
    await step();
    await route.continue().catch(() => {});
  });
  return open;
}
/** Keeps a key down for so many repeats, as a keyboard does it. */
async function holdDown(page, key, repeats = 15) {
  for (let i = 0; i < repeats; i += 1) {
    await page.keyboard.down(key);
    await page.waitForTimeout(i ? 33 : 400);
  }
  await page.keyboard.up(key);
}
/** From the first screen to an AI that reads these words, and takes its time. */
async function whileReading(t, world, words, options) {
  const { open, step } = gate();
  world.sites.model.when(words, step);
  const page = await openPage(t, world.sites, options);
  await page.locator("#say").fill(words);
  await page.keyboard.press("Enter");
  await scene(page, "listening");
  return { page, open };
}

/** Writes into the guide's own box, at the foot of every scene but the first. */
async function writeBelow(page, words) {
  await page.locator("#ai[data-on]").waitFor(); // after six seconds without an AI the page answers by itself
  await page.locator("#guide-box").fill(words);
  await page.keyboard.press("Enter");
}

/** Sends messages from the guide's own box within one moment, and stops each when the next one comes. Runs in the page. */
function sendAtOnce(messages) {
  const box = document.querySelector("#guide-box"),
    { form } = box;
  for (const words of messages) {
    if (document.querySelector('#guide [data-agent-check="send"]').textContent.includes("stop")) form.requestSubmit();
    box.value = words;
    form.requestSubmit();
  }
}

export function troubleHands(world) {
  // On a slow line the old page lives for seconds after "Clear it". A desk that answered then once made it write the
  // whole visit down again, for the next person at this computer.
  test("what somebody has cleared stays cleared, also when a desk answers late", async (t) => {
    const { main, desks } = world.sites.origins,
      places = Object.values(desks);
    let desksAnswer;
    const page = await openPage(t, world.sites, {
      kept: visitWith(GOALS),
      place: { scene: "sheet" },
      before: async (page) => {
        desksAnswer = await late(page, (url) => places.includes(url.origin) && url.pathname.endsWith(".bin"));
      },
    });
    await scene(page, "sheet");
    const pageComes = await late(page, `${main}/`);
    await page.getByRole("button", { name: "Start again" }).click();
    await page.getByRole("button", { name: "Clear it" }).click({ noWaitAfter: true });
    desksAnswer();
    await page.waitForTimeout(2000); // so long the page itself is on its way
    pageComes();
    await page.waitForURL(`${main}/`);
    await ready(page);
    assert.equal(await page.locator("#again").isVisible(), false);
    assert.doesNotMatch(
      await page.evaluate(() => JSON.stringify(sessionStorage)),
      /sleep through the night|knee-kneel/,
    );
  });

  test("figures that come late change nothing for somebody who has gone on meanwhile", async (t) => {
    let desksAnswer;
    const before = async (page) => {
      desksAnswer = await late(page, (url) => url.pathname.endsWith("/knee-kneel.bin"));
    };
    // The questions: how many said the same about kneeling is not for somebody who has just said how they sleep.
    const kept = visitWith(GOALS);
    kept.visit.taps = [];
    const asked = await openPage(t, world.sites, { kept, place: { scene: "about" }, before });
    const nth = (n) =>
        asked.waitForFunction((n) => document.querySelector("#about .nth").textContent.startsWith(n), `${n} of`),
      same = () => textOf(asked, "#about .same");
    await answerWith(asked);
    await nth(2);
    await answerWith(asked);
    await nth(3);
    await asked.locator("#about .same", { hasText: "night" }).waitFor(); // these figures are not held back
    const said = await same();
    desksAnswer();
    await asked.waitForTimeout(1000);
    assert.equal(await same(), said);

    // The pain, after a reload: somebody says how bad it is, and reads the page for the appointment before the figures are there.
    const page = await openPage(t, world.sites, {
      kept: visitWith(GOALS),
      place: { scene: "answer", question: "knee-kneel", view: "pain" },
      before,
    });
    await page.locator("#pain .degrees button").first().click();
    await goTo(page, { scene: "sheet" });
    await scene(page, "sheet");
    const top = () => page.evaluate(() => scrollY);
    await page.evaluate(() => scrollTo({ top: 200, behavior: "instant" }));
    assert.ok((await top()) > 0, "there is nothing to scroll");
    desksAnswer();
    await page.waitForTimeout(1500);
    assert.ok((await top()) > 0, "it was sent back to the top");
  });

  // The browser keeps every step of a visit that was cleared. Back once led to "Can you kneel down and get up again
  // now?", and that is what the person before had wanted to know.
  test("after Clear it the way back shows nothing of the visit before", async (t) => {
    const page = await openPage(t, world.sites, { path: "#knee-kneel" });
    while (await page.locator("#about").isVisible()) {
      const title = await titleOf(page);
      await page.getByRole("button", { name: "Skip this one" }).press("Enter");
      await page.waitForFunction(
        (title) =>
          document.querySelector("#about").hidden ||
          document.querySelector("#about h1").innerText.replace(/\s+/g, " ").trim() !== title,
        title,
      );
    }
    await answered(page);
    await page.getByRole("button", { name: "Make a page for my appointment" }).first().click();
    await scene(page, "sheet");
    await page.getByRole("button", { name: "Start again" }).click();
    await Promise.all([page.waitForEvent("load"), page.getByRole("button", { name: "Clear it" }).press("Enter")]);
    await ready(page);
    for (let i = 1; i <= 3; i += 1) {
      await page.goBack();
      await page.waitForTimeout(300);
      assert.match(await titleOf(page), FIRST, `${i} steps back`);
    }
  });

  // The free AI can take its time. Nobody should have to write everything again because they did not want to wait.
  test("whoever stops the guide finds their words in the box again", async (t) => {
    const words = "I want to kneel and plant my crocuses again, it is my knee";
    const { page } = await whileReading(t, world, words);
    await page.getByRole("button", { name: "Please stop" }).click();
    await scene(page, "pictures");
    await page.goBack();
    await scene(page, "arrive");
    assert.equal(await sayBox(page), words);
  });

  test("whoever loads the page again while the AI reads finds their words in the box", async (t) => {
    const words = "I want to kneel and plant my snowdrops again, it is my knee";
    const { page } = await whileReading(t, world, words);
    await page.reload();
    await ready(page);
    assert.match(await titleOf(page), FIRST);
    assert.equal(await sayBox(page), words);
  });

  // They see a mistake, go back and correct it. The page once said "Please wait a moment, or press Stop", with no Stop on
  // that screen, and then took them to the list of what they had written first.
  test("whoever goes back while the AI reads can change their words and send them", async (t) => {
    const words = "I want to plant my primroses again, it is my hip",
      better = "I want to kneel and plant my primroses again, it is my knee";
    const { page, open } = await whileReading(t, world, words);
    await page.goBack();
    await scene(page, "arrive");
    assert.equal(await sayBox(page), words);
    await page.locator("#say").fill(better);
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    open();
    assert.match(await textOf(page, "#heard .band"), /Can you kneel down and get up again\?/);
  });

  // The list of the desks fills the window. Back once changed what lies behind it, unseen, and after the next one they
  // had left the page.
  test("the browser's Back closes a panel that lies over the page", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith(GOALS), place: { scene: "heard" } });
    await page.getByRole("button", { name: /^Yes, / }).click();
    await answered(page);
    for (const button of ["#asked", "#ai"]) {
      await page.locator(button).click();
      await page.locator("dialog[open]").waitFor();
      await page.goBack();
      await scene(page, "heard");
      assert.equal(await page.locator("dialog[open]").count(), 0, button);
      await page.goForward();
      await answered(page);
    }
  });

  test("Back with the question open whether something may go out counts as a no", async (t) => {
    const words = "What does research say about kneeling on a cushion?";
    const page = await openPage(t, world.sites, { kept: visitWith(GOALS), place: { scene: "heard" } });
    await page.getByRole("button", { name: /^Yes, / }).click();
    await answered(page);
    await writeBelow(page, words);
    await page.locator("dialog.request[open]").waitFor();
    await page.goBack();
    await scene(page, "heard");
    assert.equal(await page.locator("dialog[open]").count(), 0);
    await page.locator("#guide:not(.busy)").waitFor();
    assert.equal(
      world.sites.model.askedAbout(words).filter(({ tools }) => tools.includes("website_find_evidence")).length,
      0,
    );
  });

  test("whoever stops the guide in its own box finds the words there again", async (t) => {
    const words = "And what about the stairs in my daughter's house?";
    world.sites.model.when(words, gate().step);
    const page = await openPage(t, world.sites, {
      kept: visitWith(GOALS),
      place: { scene: "answer", question: "knee-kneel" },
    });
    await answered(page);
    await writeBelow(page, words);
    await page.getByRole("button", { name: "Please stop" }).click();
    await page.waitForFunction((words) => document.querySelector("#guide-box").value === words, words);
  });

  // The next message goes out in the same moment, before the end of the one that was stopped has come.
  test("whoever stops the first message and sends another at once is not led away from it", async (t) => {
    const next = "I want to walk the dog in the woods again. It is my hip.",
      { open, step } = gate();
    world.sites.model.when(next, step);
    const { page } = await whileReading(t, world, "I want to weed my garden path again. It is my knee.");
    await page.evaluate(sendAtOnce, [next]);
    await page.waitForTimeout(700);
    assert.match(page.url(), /listening/);
    assert.equal(await page.getByRole("button", { name: "Please stop" }).count(), 1, "the guide is at work on it");
    open();
    await scene(page, "heard");
  });

  test("without an AI, what the guide says to the second message stands there although the first was stopped", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(GOALS),
      place: { scene: "answer", question: "knee-kneel" },
      before: withoutAi,
    });
    await answered(page);
    await page.locator("#guide-box").fill("Who are you?");
    await page.keyboard.press("Enter");
    const spoken = page.locator("#guide .caption");
    await spoken.waitFor();
    await page.evaluate(sendAtOnce, ["What does that mean?", "Who made this page?"]);
    await page.locator("#guide:not(.busy)", { hasText: /You: “?Who made this page/ }).waitFor();
    await page.waitForTimeout(700); // the end of the first one comes late
    assert.deepEqual([await spoken.isVisible(), /is reading/.test(await textOf(page, "#guide"))], [true, false]);
  });

  // They write on while the guide is at work. When its answer brought another scene, the cursor once went to the heading,
  // and the rest of their words went nowhere.
  test("whoever writes on while the guide answers keeps the cursor", async (t) => {
    const words = "I also want to climb the stairs at my sister's again",
      { open, step } = gate();
    world.sites.model.when(words, step);
    const page = await openPage(t, world.sites, {
      kept: visitWith(GOALS),
      place: { scene: "answer", question: "knee-kneel" },
    });
    await answered(page);
    await writeBelow(page, words);
    await page.locator("#guide.busy").waitFor();
    await page.keyboard.type("And my garden");
    open();
    await scene(page, "heard");
    await page.keyboard.type(" has a slope");
    assert.equal(await page.locator("#guide-box").inputValue(), "And my garden has a slope");
  });

  // They have typed half a sentence, and look at "Check our work" first. They once came back to an empty box.
  test("words that nobody has sent yet are still there after a look at another page", async (t) => {
    const words = "I want to kneel in my garden again, and to";
    const page = await openPage(t, world.sites);
    await page.locator("#say").fill(words);
    await page.getByRole("link", { name: "Check our work" }).first().click();
    await page.waitForURL(/\/check\//);
    await page.goBack();
    await ready(page);
    assert.equal(await sayBox(page), words);
    await page.reload();
    await ready(page);
    assert.equal(await sayBox(page), words);
  });

  // Somebody pastes the whole letter from their doctor, and what they want to do again stands at the end. The browser cuts
  // that off and says nothing, and then the page counts people for something else.
  test("a text that is too long for the box says that its end is missing", async (t) => {
    const page = await openPage(t, world.sites, { permissions: ["clipboard-read", "clipboard-write"] });
    await page.evaluate(
      (words) => navigator.clipboard.writeText(words),
      `${"My knee has hurt since the summer. ".repeat(60)}I want to climb the stairs again.`,
    );
    await page.locator("#say").focus();
    await page.keyboard.press("ControlOrMeta+V");
    assert.equal((await sayBox(page)).length, 2000);
    assert.match(await textOf(page, "#ask"), /too long .* is missing/);
  });

  // That line once came up below the edge of a small phone's window, where nobody sees it.
  test("on a small phone the line about a text that is too long is in sight, and so is the button", async (t) => {
    const page = await openPage(t, world.sites, {
      width: 360,
      height: 640,
      permissions: ["clipboard-read", "clipboard-write"],
    });
    await page.evaluate(
      (words) => navigator.clipboard.writeText(words),
      "My knee has hurt since the summer. ".repeat(60),
    );
    await page.locator("#say").focus();
    await page.keyboard.press("ControlOrMeta+V");
    await page.locator("#say-long").waitFor();
    await page.waitForTimeout(300); // the page makes room for the box a moment later
    for (const one of ["#say-long", "#ask [type=submit]"]) {
      const { y, height } = await page.locator(one).boundingBox();
      assert.ok(y >= 0 && y + height <= 640, `${one} stands from ${y} to ${y + height}`);
    }
  });

  test("a picture that only one joint has leaves no empty line when it is the other joint", async (t) => {
    const page = await openPage(t, world.sites);
    await page.getByRole("button", { name: "My knee", exact: true }).click();
    await scene(page, "pictures");
    await page.locator('.tile[data-id="knee-kneel"]').click();
    await page.locator("#pictures").getByRole("button", { name: "My hip" }).click();
    await page.locator('.tile[data-id="hip-socks"]').click();
    await page.getByRole("button", { name: "Go on", exact: true }).click();
    for (let i = 1; i <= 3; i += 1) {
      await page.waitForFunction((nth) => document.querySelector("#about .nth").textContent === nth, `${i} of 3`);
      await page.getByRole("button", { name: "Skip this one" }).press("Enter");
    }
    await answered(page);
    await page.getByRole("button", { name: "Make a page for my appointment" }).first().click();
    await scene(page, "sheet");
    await page.locator("#sheet .paper", { hasText: /\d+ of 100 people/ }).waitFor();
    assert.match(
      await textOf(page, "#sheet .paper"),
      /About a new hip .* Put on my own socks or tights \d+ of 100 people/,
    );
    await page.getByRole("button", { name: "Change something" }).click();
    await scene(page, "heard");
    assert.deepEqual(await page.locator("#heard .band h2").allInnerTexts(), ["Put on my own socks or tights"]);
  });

  test("Enter held down sends one message, and answers one question", async (t) => {
    const words = "I want to kneel and plant my daffodils again, it is my knee";
    const { page, open } = await whileReading(t, world, words);
    await holdDown(page, "Enter");
    assert.equal(world.sites.model.askedAbout(words).length, 1);
    assert.equal(await page.locator("#listening").isVisible(), true);
    open();
    await scene(page, "heard");
    await page.getByRole("button", { name: /^Yes, / }).focus();
    await holdDown(page, "Enter");
    assert.equal(await textOf(page, "#about .nth"), "1 of 3");
    await page.locator("#about .ballot button").first().focus();
    await holdDown(page, "Enter");
    assert.equal(await textOf(page, "#about .nth"), "2 of 3");
  });

  test("whoever scrolls down while the phone is busy finds everything there", async (t) => {
    /** Tells of what has come into sight, and gone out of it, a moment later and all at once. */
    const busy = (page) =>
      page.addInitScript(() => {
        globalThis.IntersectionObserver = class extends IntersectionObserver {
          constructor(tell, options) {
            const changes = [];
            super((some, watch) => {
              if (!changes.length) setTimeout(() => tell(changes.splice(0), watch), 2500);
              changes.push(...some);
            }, options);
          }
        };
      });
    const near = await openPage(t, world.sites, {
      before: busy,
      kept: visitWith(["knee-kneel"], { words: ["I live near Derby and want to kneel again"] }),
      place: { scene: "answer", question: "knee-kneel" },
    });
    await near.locator("#hospital input").scrollIntoViewIfNeeded();
    await near.getByRole("group", { name: "Hospitals" }).getByRole("button").nth(1).waitFor();
    const how = await openPage(t, world.sites, { before: busy });
    await how.locator("#how").evaluate((below) => below.scrollIntoView());
    await how.locator("#how [data-draw] canvas").first().waitFor();
  });

  test("Back and Forward many times, and faster than the page can draw, end where they lead", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith(GOALS), place: { scene: "heard" } });
    await page.getByRole("button", { name: /^Yes, / }).click();
    await answered(page);
    await page.getByRole("button", { name: "Next: sleep" }).first().click();
    await answered(page);
    await page.getByRole("button", { name: "Make a page for my appointment" }).first().click();
    await scene(page, "sheet");
    const rush = (way) =>
      page.evaluate(async (way) => {
        for (let i = 0; i < 3; i += 1) {
          history[way]();
          await new Promise((go) => setTimeout(go, 20));
        }
      }, way);
    for (let round = 0; round < 3; round += 1) {
      await rush("back");
      await scene(page, "heard");
      await rush("forward");
      await scene(page, "sheet");
    }
    await page.evaluate(() => history.go(-2)); // a long press on Back shows the list of steps
    await answered(page);
    assert.match(await titleOf(page), /could kneel down/);
  });
}
