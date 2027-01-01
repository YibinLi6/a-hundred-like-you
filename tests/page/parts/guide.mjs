// The guide: what it shows while it works, what leaves the page, and what happens when something fails.

import assert from "node:assert/strict";
import test from "node:test";
import { gate } from "../helpers/model.mjs";
import { offer, openSlips } from "../helpers/offers.mjs";
import { boxes, caption, openPage, ready, scene, textOf, titleOf, withoutAi, write } from "../helpers/window.mjs";
import { facts, questions, visitWith } from "../helpers/visits.mjs";
import { answered } from "./walk.mjs";

const PROPOSE = "website_propose_goals";
const KNEELING = { scene: "answer", question: "knee-kneel" };
/** All that the page promises about it, wherever it speaks of it. */
const PRIVACY =
  "The AI reads what you type and the goals on your list\\. Your answers about yourself never leave this page\\.";

/** A goal finder that hears exactly this. */
const hears =
  (goals, { joint = "knee", unasked = [] } = {}) =>
  ({ tools, last }) =>
    last.role !== "tool" && tools[0] === PROPOSE ? { tool: PROPOSE, input: { joint, goals, unasked } } : null;

/** Once the page has heard a goal, whatever works a little at a time (language-files.js) gets no turn until the test says so. */
function answersLate() {
  const { postMessage } = MessagePort.prototype,
    waiting = [];
  window.goOn = () => {
    window.goOn = null;
    for (const go of waiting) go();
  };
  MessagePort.prototype.postMessage = function (...given) {
    const go = () => postMessage.apply(this, given);
    if (window.goOn && location.hash) waiting.push(go);
    else go();
  };
}

async function tell(page, words) {
  await page.locator("#ai[data-on]").waitFor(); // after six seconds without an AI the page answers by itself
  await page.locator("#guide-box").fill(words);
  await page.keyboard.press("Enter");
}

/** Buttons that can be tapped now, without those in an open panel. */
const buttonsIn = (page) =>
  page
    .locator("button")
    .evaluateAll((all) =>
      all.filter((one) => one.checkVisibility() && !one.closest("dialog")).map((one) => one.textContent.trim()),
    );

export function guide(world) {
  test("the visitor's words become the goals they keep, and every word is written down", async (t) => {
    const words = "Kneeling to plant my tulips again, and to tango. It is my knee.",
      { model } = world.sites;
    const hearing = hears([{ quote: "Kneeling to plant my tulips again", question: "knee-kneel" }], {
      unasked: [{ quote: "to tango", closest: ["knee-walk"] }],
    });
    const reading = gate();
    model.when(words, async (question) => {
      await reading.step();
      return hearing(question);
    });
    const page = await openPage(t, world.sites);
    await page.locator("#say").fill(words);
    await page.keyboard.press("Enter");
    await scene(page, "listening");
    assert.match(await textOf(page, "#listening"), /Kneeling to plant my tulips again/);
    reading.open();
    await scene(page, "heard");
    assert.equal(await titleOf(page), "I heard two things");
    assert.match(
      await textOf(page, "#heard .band:nth-child(1)"),
      /^Kneeling to plant my tulips again Can you kneel down and get up again\?/,
    );
    assert.match(
      await textOf(page, "#heard .band:nth-child(2)"),
      /^(?:and )?to tango Nobody was asked about this, so there is no number for it\. It goes on the page for the appointment, as a question for the surgeon\./,
    );
    assert.match(await caption(page), /Kneeling to plant my tulips again/);

    const asked = [...model.askedAbout(words), ...model.heardAbout(words)];
    assert.ok(asked.length >= 2);
    assert.equal(await textOf(page, "#asked"), "Who did what"); // the line at the top counts desks and websites only
    await page.locator("#asked").click();
    assert.match(
      await textOf(page, "dialog.asked"),
      new RegExp(` 0 other websites .* ${asked.length} calls to an AI ${PRIVACY} `),
    );
    await page.locator("dialog.asked .asked-call").first().waitFor();
    for (const call of await page.locator("dialog.asked .asked-call").all())
      await call.evaluate((one) => {
        one.open = true;
      });
    const log = await page.locator("dialog.asked").innerText();
    for (const { messages } of asked)
      for (const { content } of messages)
        if (content) assert.ok(log.includes(content), "a message is not in the list as it was sent");
  });

  test("when the goals stand there, nobody is still looking for them", async (t) => {
    const first = "I want to kneel in my garden and sleep through the night with my knee",
      then = "Oh, and I would love to climb the stairs again",
      { model } = world.sites;
    const [answering, again] = [gate(), gate()];
    /** The goal finder hears this at once. The guide's own answer waits. */
    const slow = (goals, answer) => async (question) =>
      hears(goals)(question) ?? (question.last.role === "tool" ? answer.step() : null);
    model.when(
      first,
      slow(
        [
          { quote: "kneel in my garden", question: "knee-kneel" },
          { quote: "sleep through the night", question: "knee-night" },
        ],
        answering,
      ),
    );
    model.when(then, slow([{ quote: "climb the stairs again", question: "knee-stairs" }], again));
    const page = await openPage(t, world.sites);
    const below = () => textOf(page, "#guide .doing");
    await page.locator("#say").fill(first);
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    assert.equal(await titleOf(page), "I heard two things");
    assert.equal(await below(), "The guide is writing its answer.");
    answering.open();
    await caption(page);
    await tell(page, then);
    await page.locator("#heard .band:nth-child(3)").waitFor();
    assert.equal(await titleOf(page), "I heard three things");
    assert.equal(await below(), "The guide is writing its answer.");
    again.open();
    await caption(page);
  });

  // The official check answers a question of the page by pressing a button that reads like a no.
  test("while an answer is on its way, no button reads like a no", async (t) => {
    const REFUSAL = /^(no|cancel|decline|deny|don'?t|do not|not now|keep|back|close|stop|reject|dismiss|never mind)\b/i;
    const first = "I want to climb a ladder with my new knee",
      then = "Thank you for finding the ladder",
      { model } = world.sites;
    const [listening, talking] = [gate(), gate()];
    model.when(first, listening.step);
    model.when(then, talking.step);
    const page = await openPage(t, world.sites);
    await page.locator("#say").fill(first);
    await page.keyboard.press("Enter");
    await scene(page, "listening");
    const see = async () => {
      const buttons = await buttonsIn(page);
      assert.ok(buttons.includes("Please stop"));
      assert.deepEqual(
        buttons.filter((name) => REFUSAL.test(name)),
        [],
      );
    };
    await see();
    listening.open();
    await scene(page, "heard");
    await caption(page);
    await tell(page, then);
    await page.getByRole("button", { name: "Please stop" }).waitFor();
    await see();
    await page.getByRole("button", { name: "Please stop" }).click();
    await page.getByRole("button", { name: "Send", exact: true }).waitFor();
    talking.open();
  });

  test("the guide can show everyone's result before any tap, and the visitor can go on from there", async (t) => {
    // Without a question about a figure in it: the page answers those by itself, and no AI is asked.
    const words = "Let me see everyone, please.",
      { model } = world.sites,
      SHOW = "website_show_answer";
    model.when(words, ({ tools, last }) =>
      last.role !== "tool" && tools.includes(SHOW)
        ? { tool: SHOW, input: { question: "knee-kneel", group: "everyone" } }
        : null,
    );
    const kept = visitWith(["knee-kneel"]);
    kept.visit.taps = [];
    const page = await openPage(t, world.sites, { kept, place: { scene: "heard" } });
    await tell(page, words);
    const everyone = new RegExp(`^${facts["knee-kneel-everyone"].value} of 100 people could kneel`);
    await scene(page, "answer");
    assert.match(await titleOf(page), everyone);
    await caption(page);
    await page.reload();
    await ready(page);
    await page.locator("#answer:not(.asking) .whom:not(:empty)").waitFor();
    assert.match(await titleOf(page), everyone);
    await page.getByRole("button", { name: "Find people like me" }).click();
    await scene(page, "about");
    assert.equal(await titleOf(page), questions.get("knee-kneel").nowQuestion);
  });

  test("the guide can switch the answer on stage to everyone", async (t) => {
    const words = "Show me everybody instead, please.",
      { model } = world.sites,
      SHOW = "website_show_answer";
    model.when(words, ({ tools, last }) =>
      last.role !== "tool" && tools.includes(SHOW)
        ? { tool: SHOW, input: { question: "knee-kneel", group: "everyone" } }
        : null,
    );
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: KNEELING });
    await page.locator("#answer:not(.asking) .whom:not(:empty)").waitFor();
    assert.match(await titleOf(page), / of 100 people like you could kneel/);
    await tell(page, words);
    await caption(page);
    assert.match(await titleOf(page), new RegExp(`^${facts["knee-kneel-everyone"].value} of 100 people could kneel`));
    assert.equal(
      await textOf(page, '#answer .switch [aria-pressed="true"]'),
      `Everyone ${facts["knee-kneel-everyone"].value} of 100`,
    );
  });

  test("without an AI nobody hears that they can leave something out before there is anything to see", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith([], { off: true }) });
    await page.locator("#say").fill("I want to garden again");
    await page.keyboard.press("Enter");
    await page.getByRole("heading", { name: "Is it a knee or a hip?" }).waitFor();
    assert.match(await caption(page), /^No AI here, so I went by words I know\.(?! Leave)/);
    await page.locator("#heard .switch button").first().click();
    await page.getByRole("heading", { name: "Here is what I heard" }).waitFor();
    assert.match(await caption(page), /^Leave out what doesn’t fit, then go on\./);
  });

  test("whoever asks first of all how many were worse hears that number first", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith([], { off: true }) });
    await page.locator("#say").fill("How many people were worse after it?");
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "more", exact: true }).waitFor();
    const [knee, hip] = ["knee", "hip"].map((joint) => {
      const [much, little, worse] = ["everyone", "next", "last"].map((part) => facts[`${joint}-better-${part}`].value);
      return `${worse} of 100 people said their ${joint} problems were the same as before or worse, about six months after a new ${joint}, ${little} more said a little better, and ${much} said much better.`;
    });
    const [cut] = (await caption(page)).split(/…| more /); // it ends with a whole sentence, or with these three dots
    assert.ok(cut.includes("the same as before or worse") && knee.startsWith(cut), cut);
    await page.getByRole("button", { name: "more", exact: true }).click();
    await page.locator("dialog[open]", { hasText: "said much better." }).waitFor();
    assert.ok((await textOf(page, "dialog[open]")).includes(`${knee} ${hip}`), "all of it is one tap away");
  });

  test("a request to another site waits for a yes, and goes word for word", async (t) => {
    const words = "What does research say about kneeling lessons?",
      request = `New knee: ${words}`,
      { model } = world.sites;
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: KNEELING });
    const question = page.locator("dialog.request");
    const sent = () => model.askedAbout(words).filter(({ tools }) => tools.includes("website_find_evidence")).length;

    await tell(page, words);
    await question.waitFor();
    assert.equal(await textOf(page, "dialog.request blockquote"), request);
    const at = new URL(world.sites.origins.evidence).host;
    assert.equal(
      await textOf(page, "dialog.request .to"),
      `The evidence desk our own website about what research has found ${at}`,
    );
    assert.equal(await textOf(page, "dialog.request .slip > p"), "We send these words and nothing else.");
    assert.equal(await page.locator("#request-why").count(), 0, "a question needs no word about what can't wait");
    assert.deepEqual(
      await question.getByRole("button").allInnerTexts(),
      ["Send it", "Don't send"],
      "there is no yes for later letters",
    );
    assert.equal(sent(), 0);
    await question.getByRole("button", { name: "Don't send" }).click();
    await caption(page);
    assert.equal(sent(), 0);
    assert.equal(await page.locator("#answer").isVisible(), true);

    await tell(page, words);
    await question.getByRole("button", { name: "Send it" }).click();
    await scene(page, "found");
    assert.equal(await titleOf(page), "The evidence desk has answered.");
    assert.match(await textOf(page, "#found .leaf h3"), /kneel/i);
    assert.match(await caption(page), /kneel/i);
    assert.ok(sent() > 0);

    await tell(page, words);
    await question.waitFor();
    assert.equal(
      await textOf(page, "dialog.request blockquote"),
      request,
      "a yes was for one letter, so this one is read, too",
    );
    await question.getByRole("button", { name: "Send it" }).press("Enter"); // a click in this place would come too soon after the last one (once.js)
    await caption(page);
    assert.equal(await textOf(page, "#asked"), `${facts.desks.value + 1} websites`);
    await page.locator("#asked").click();
    const log = await textOf(page, "dialog.asked");
    assert.match(log, /1 other website /);
    assert.ok(
      log.includes(`The evidence desk, our own website about what research has found ${at} ${request} It answered: `),
    );
    assert.doesNotMatch(log, /\[\w+\]/, "a short name for a card is a riddle to a visitor");

    // Its page and its card are one tap away, and so are the exact words that came back.
    const answered = page.locator("dialog.asked .stack .stack").last();
    assert.equal(
      await answered.getByRole("link", { name: "The evidence desk" }).getAttribute("href"),
      `${world.sites.origins.evidence}/`,
    );
    await answered.getByText("Its exact words").click();
    assert.match(await answered.innerText(), /\[E\d\d\]/);
    const link = answered.locator("p", { hasText: "It answered:" }).getByRole("link").first(),
      title = await link.innerText();
    await link.click();
    await scene(page, "found");
    assert.equal(await page.locator("dialog.asked[open]").count(), 0);
    assert.equal(await textOf(page, "#found .leaf h3"), title);
  });

  test("beside a letter that only tells how somebody is stands what can't wait for a desk", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: KNEELING });
    await tell(page, "The skin beside the scar is numb");
    await page.locator("dialog.request[open]").waitFor();
    assert.equal(await textOf(page, "dialog.request blockquote"), "New knee: The skin beside the scar is numb");
    assert.equal(
      await textOf(page, "#request-why"),
      "Chest pain, trouble breathing or a bad fall: call 999. Anything else that can't wait: call 111.",
    );
  });

  test("a trouble told next to a wish brings no letter over what the page heard, and the guide says whom to call", async (t) => {
    const words =
      "I want to get back to kneeling at the altar rail. The skin beside my scar is still numb, and I live on my own.";
    world.sites.model.when(words, hears([{ quote: "kneeling at the altar rail", question: "knee-kneel" }]));
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
      [320, 568],
    ]) {
      const page = await openPage(t, world.sites, { width, height });
      await page.locator("#say").fill(words);
      await page.keyboard.press("Enter");
      await scene(page, "heard");
      const line = page.locator("#guide .caption").getByText(/Anything else that can.t wait: call 111\./);
      await line.waitFor();
      assert.equal(await page.locator("dialog.request[open]").count(), 0, `${width}: no letter`);
      assert.ok(await line.isVisible());
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/calm-${width}.png` });
    }
  });

  // Without an AI the page's own code answers. On a slow computer that can take longer than a visitor does. What it had
  // heard stood in front of the offer then, until they went on once more.
  for (const [what, words, answer] of [
    [
      "what the page heard is old news to somebody who has gone on by then, and hides no offer",
      "I live alone, and it is my knee. Will I ever kneel by my sweet peas again?",
    ],
    [
      "but the answer to a question still comes when they have gone on",
      "I live alone and want to kneel by my sweet peas again. It is my knee. How many need another operation?",
      /another operation/,
    ],
  ])
    test(what, async (t) => {
      const page = await openPage(t, world.sites, {
        before: async (page) => {
          await withoutAi(page);
          await page.addInitScript(answersLate);
        },
      });
      await page.locator("#say").fill(words);
      await page.keyboard.press("Enter");
      await scene(page, "heard");
      await page.getByRole("button", { name: "Yes, go on: 3 short questions" }).click();
      for (const name of ["No, not at all", "Yes", "A woman"])
        await page.locator("#about .ballot").getByRole("button", { name, exact: true }).press("Enter");
      await answered(page);
      assert.equal(await page.locator("#guide.busy").count(), 1, "nothing has been said yet");
      await page.evaluate(() => window.goOn());
      await page.locator("#guide:not(.busy)").waitFor();
      if (answer) return assert.match(await caption(page), answer);
      assert.equal(await page.locator("#guide .caption").isVisible(), false);
      await openSlips(page);
    });

  test("an answer that comes late takes nothing away from somebody who has gone on", async (t) => {
    for (const [width, height, asked] of [
      [1440, 900, "What helps people kneel after the operation?"],
      [390, 844, "What does research say about kneeling lessons at home?"],
    ]) {
      const desk = gate();
      world.sites.model.when(asked, ({ tools }) => (tools.includes("website_find_evidence") ? desk.step() : null)); // the desk's own agent
      t.after(desk.open);
      const page = await openPage(t, world.sites, {
        width,
        height,
        kept: visitWith(["knee-kneel", "knee-night"]),
        place: KNEELING,
      });
      await answered(page);
      await tell(page, asked);
      await page.locator("dialog.request").getByRole("button", { name: "Send it" }).click();
      await page.waitForFunction(() =>
        /^The evidence desk is/.test(document.querySelector("#guide .doing").textContent),
      );
      await page.locator("#answer .next .btn", { hasText: "Next: sleep" }).click();
      await page.waitForFunction(() => /at night/.test(document.querySelector("#answer:not(.asking) h1")?.textContent));
      const sleep = await titleOf(page);
      desk.open();
      assert.match(await caption(page), /kneel/i);
      await scene(page, "answer");
      assert.equal(await titleOf(page), sleep, `${width}x${height}`);

      await page
        .locator("#guide")
        .getByRole("button", { name: /^See the (card|\d cards)$/ })
        .click();
      await scene(page, "found");
      assert.equal(await titleOf(page), "The evidence desk has answered.");
      assert.match(await textOf(page, "#found .leaf h3"), /kneel/i);
      await page.goBack();
      await scene(page, "answer");
      assert.equal(await titleOf(page), sleep);
    }
  });

  test("a name for a card that nobody knows is left out of a reply", async (t) => {
    const kept = visitWith(["knee-kneel"], { cards: ["E01"] });
    const reply = (text) => ({
      at: "2026-12-23T10:00:00.000Z",
      kind: "partner",
      to: "localhost",
      site: "The evidence desk",
      whose: "evidence",
      what: "What helps?",
      size: 11,
      reply: { text, shown: ["E01"] },
    });
    kept.agents.log = [
      { id: 1, ...reply("A lesson helped a little [E01, E99]. Nobody tested more [E98].") },
      { id: 2, ...reply("Nothing yet.") },
      { id: 3, ...reply("[E01] shows how a lesson went.") },
    ];
    const page = await openPage(t, world.sites, { kept, place: KNEELING });
    await page.locator("#asked").click();
    const replies = await page.locator("dialog.asked .stack .stack").allInnerTexts();
    assert.match(
      replies[0],
      /It answered: A lesson helped a little \(One kneeling lesson helped after a partial new knee\)\. Nobody tested more\.\s+Its exact words$/,
    );
    assert.match(replies[1], /It answered: Nothing yet\.$/);
    assert.match(
      replies[2],
      /It answered: “One kneeling lesson helped after a partial new knee” shows how a lesson went\.\s+Its exact words$/,
      "a title that begins a sentence is quoted",
    );
  });

  test("an answer in Arabic begins on the right, and an English one with Arabic in it on the left", async (t) => {
    const { model } = world.sites,
      side = (page) => page.locator("#guide .sub[dir]").evaluate((one) => getComputedStyle(one).direction);
    model.when("Thank you for your help with my garden.", () => ({
      text: "You are welcome. In Arabic that is “عفوا”.",
    }));
    model.when("شكرا جزيلا لك على كل هذا", () => ({ text: "عفوا، أنا هنا إذا احتجت إلى شيء آخر." })); // the later one counts: both are in the request
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: KNEELING });
    for (const [words, begins, answer] of [
      ["Thank you for your help with my garden.", "ltr", /عفوا/],
      ["شكرا جزيلا لك على كل هذا", "rtl", /احتجت/],
    ]) {
      await tell(page, words);
      await page.locator("#guide .sub[dir]").getByText(answer).waitFor();
      assert.equal(await side(page), begins, words);
    }
  });

  test("where the guide itself names a number to call, its words are not cut", async (t) => {
    const words = "Thank you, that is good to know."; // no desk has anything to say to that, and the guide answers by itself
    world.sites.model.when(words, () => ({
      text: "For a wound that leaks or smells, or a calf that swells and hurts, call 111 at any time of the day or night. For pain in the chest or trouble with breathing, call 999.",
    }));
    const page = await openPage(t, world.sites, {
      width: 360,
      height: 640,
      kept: visitWith(["knee-kneel"]),
      place: KNEELING,
    });
    await tell(page, words);
    await caption(page);
    assert.match(await textOf(page, "#guide .sub"), /call 111 at any time .* call 999\.$/);
  });

  test("the list says of the desks what the browser really did", async (t) => {
    const regions = Object.values(world.sites.origins.desks),
      fetched = [];
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"]),
      place: KNEELING,
      before: (page) =>
        page.context().on("request", (request) => {
          const { origin, pathname } = new URL(request.url());
          if (regions.includes(origin)) fetched.push({ origin, file: pathname });
        }),
    });
    await answered(page);
    await page.locator("#answer .pain").waitFor(); // that is a second question
    const files = Map.groupBy(fetched, ({ file }) => file);
    assert.deepEqual([...files.keys()].sort(), ["/bundles/knee-kneel.bin", "/bundles/knee-pain.bin"]);
    for (const [file, all] of files) assert.deepEqual(all.map(({ origin }) => origin).sort(), regions.toSorted(), file);
    await page.locator("#asked").click();
    const said = await textOf(page, "dialog.asked");
    assert.match(
      said,
      / 256 websites that we run There is one website for each hospital\. We built and run all 256, from public records\. No hospital takes part yet\. Any hospital can try it\. Why 256 hospitals\? For each question, your browser fetched nine files, one for each region\. Each holds the hidden tables of all its hospitals, and your browser added them up\. You can add up all 256 yourself on Check our work\. North East \d+ hospitals, added up /,
    );
    assert.equal([String(facts.desks.value), regions.length].join(), "256,9");
    assert.deepEqual(
      await page.locator("dialog.asked .stack > p a").evaluateAll((all) => all.map(({ pathname }) => pathname)),
      ["/kit/", "/check/"],
    );
  });

  // The runtime can ask other people's websites, too. Then the page says that they are not ours.
  test("a website of somebody else's is shown as one", async (t) => {
    const kept = visitWith(["knee-kneel"]);
    const entry = {
      at: "2026-12-23T10:00:00.000Z",
      kind: "partner",
      to: "clock.example",
      site: "A clock for gardeners",
      whose: "partner",
      url: "https://clock.example/page/",
      what: "What can be sown in June?",
      size: 25,
    };
    kept.agents.log = ["Beans.", "[…] Beans."].map((text, i) => ({ ...entry, id: i + 1, reply: { text, shown: [] } }));
    const page = await openPage(t, world.sites, { kept, place: KNEELING });
    await page.locator("#asked").click();
    assert.match(
      await textOf(page, "dialog.asked"),
      /1 other website \d\d:\d\d A clock for gardeners, somebody else's website\. We don't run it and haven't checked it\. clock\.example What can be sown in June\? It answered: Beans\. \d\d:\d\d /,
    );
    assert.equal(
      await page
        .locator("dialog.asked")
        .getByRole("link", { name: "A clock for gardeners" })
        .first()
        .getAttribute("href"),
      "https://clock.example/page/",
    );
    const [whole, cut] = await page.locator("dialog.asked .stack .stack").allInnerTexts();
    assert.match(whole, /It answered: Beans\.$/);
    assert.match(cut, /It answered: … Beans\.\s+Where you see dots, we left something out\.$/);
  });

  test("whoever has gone on with a key of their own reads of each AI who paid for it", async (t) => {
    const kept = visitWith(["knee-kneel"]),
      usage = { prompt_tokens: 1000, completion_tokens: 50, total_tokens: 1050 };
    const entry = {
      at: "2026-12-23T10:00:00.000Z",
      kind: "model",
      agent: "guide",
      what: [{ role: "user", content: "Can I kneel?" }],
      tools: [],
      size: 4000,
      ms: 900,
      reply: { text: "Some can.", calls: [] },
    };
    kept.agents.log = [
      {
        ...entry,
        id: 1,
        to: "relay.example",
        model: "@cf/google/gemma-4-26b-a4b-it",
        by: null,
        usage: { ...usage, cost: 0.000115 },
      },
      {
        ...entry,
        id: 2,
        to: "openrouter.ai",
        model: "openai/gpt-oss-120b",
        by: { name: "OpenRouter", local: false },
        usage: { ...usage, cost: 0.012 },
      },
    ];
    const page = await openPage(t, world.sites, { kept, place: KNEELING });
    await page.locator("#asked").click();
    await page.locator("dialog.asked").getByText("on your own account").waitFor();
    assert.deepEqual((await page.locator("dialog.asked .stack > p").allInnerTexts()).slice(-2), [
      "This page costs you nothing, and neither does this AI: it runs at Cloudflare on our account. It is Gemma 4 26B, an open model by Google. With this AI so far: 1 answer, about 1,100 tokens, 0.012 US cents at Cloudflare's price.",
      "This page costs you nothing, and this AI runs on your own account at OpenRouter, where you pay if it costs anything. It is gpt-oss-120b, an open model by OpenAI. With this AI so far: 1 answer, about 1,100 tokens, 1.2 US cents at OpenRouter's price.",
    ]);
  });

  test("a hospital the visitor has named is the one the guide asks, and they can say that it is another", async (t) => {
    const { model } = world.sites,
      which = "dialog.which[open]",
      card = "dialog.request[open]",
      names = `${which} .names button`;
    const focused = (page) => page.evaluate(() => document.activeElement.id || document.activeElement.textContent);
    async function ask(words, panel) {
      model.when(words, ({ last, tools }) =>
        last.role === "user" && tools.includes("my_hospital_desk")
          ? { tool: "my_hospital_desk", input: { request: "How did kneeling go there?" } }
          : null,
      );
      const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: KNEELING });
      await answered(page);
      await tell(page, words);
      await page.locator(panel).waitFor();
      return page;
    }

    // One fits: the card for its desk is there at once. It says no to it, and is asked which one it is.
    const one = await ask("I'm having it done in Wigan. How did it go there?", card);
    assert.match(
      await textOf(one, `${card} .to`),
      /^The desk for Wrightington, Wigan and Leigh our own website, not run by the hospital localhost:\d+ Not this one$/,
    );
    await one.locator(card).getByRole("button", { name: "Not this one" }).click();
    await one.locator(which).waitFor();
    assert.equal(await one.locator(`${which} input`).inputValue(), "");
    await one.locator(`${which} input`).fill("Exeter");
    await one.locator(names, { hasText: "Royal Devon" }).click();
    await one.locator(card).waitFor();
    assert.match(
      await textOf(one, `${card} .to`),
      /^The desk for Royal Devon our own website, not run by the hospital localhost:\d+$/,
    );

    // Several fit. They are in sight, and no phone puts its keyboard over them.
    const several = await ask("I'm going to have it done in Derby. How did it go there?", which);
    await several.locator(names).nth(1).waitFor();
    assert.equal(await textOf(several, `${which} .search .t-lead`), "You wrote Derby. Is it one of these?");
    assert.equal(await focused(several), "which-title");
    await several.locator(names, { hasText: "University Hospitals of Derby" }).click();
    await several.locator(card).waitFor();
    assert.match(await textOf(several, `${card} .to`), /Derby and Burton/);

    // Nothing heard: an empty box that waits for a name.
    const none = await ask("How did kneeling go at my hospital?", which);
    assert.equal(await none.locator(`${which} input`).inputValue(), "");
    assert.equal(await focused(none), "hospital-asked");
    assert.equal(await none.locator(names).count(), 0);
  });

  test("a hospital's desk that gets a question is one of the 256 websites, and nobody counts it twice", async (t) => {
    const words = "I'm having it done in Wigan. How did kneeling go there?";
    world.sites.model.when(words, ({ last, tools }) =>
      last.role === "user" && tools.includes("my_hospital_desk")
        ? { tool: "my_hospital_desk", input: { request: "How did kneeling go there?" } }
        : null,
    );
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: KNEELING });
    await answered(page);
    assert.equal(
      await textOf(page, "#asked"),
      "Your browser has just added up NHS answers from 256 websites that we run",
    );
    await tell(page, words);
    const card = page.locator("dialog.request[open]");
    await card.waitFor();
    const letter = await textOf(page, "dialog.request blockquote");
    await card.getByRole("button", { name: "Send it" }).click();
    await page.getByText("From the desk for your hospital").waitFor();
    assert.equal(
      await textOf(page, "#asked"),
      "Your browser has just added up NHS answers from 256 websites that we run",
    );

    // What went to it stands with the hospitals, and not with the other websites.
    await page.locator("#asked").click();
    const parts = page.locator("dialog.asked[open] section.pair");
    await parts.nth(2).waitFor();
    const [hospitals, others] = await parts.evaluateAll((all) => all.map((one) => one.textContent));
    assert.match(hospitals, /^256 websites that we run/);
    assert.match(others, /^0 other websites/);
    assert.deepEqual([hospitals.includes(letter), others.includes(letter)], [true, false], letter);
    // The desk has the name of a real hospital, so whose website it is stands beside that.
    const step = page.locator("dialog.asked .story .step.by-ai", { hasText: "Wigan" });
    assert.match((await step.innerText()).replace(/\s+/g, " "), /It’s one of our own websites\./);
  });

  test("when the guide wants to ask two desks at once, the visitor gets one question after the other", async (t) => {
    const words = "What helps with kneeling, and what do I need in the first weeks?",
      { model } = world.sites;
    const [research, weeks] = ["New knee: What helps with kneeling?", "New knee: What do I need in the first weeks?"];
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: KNEELING });
    await page.locator("#answer:not(.asking) .whom:not(:empty)").waitFor();
    await tell(page, words);
    const panel = page.locator("dialog.request[open]"),
      put = [];
    for (const answer of ["Don't send", "Send it"]) {
      await panel.waitFor();
      put.push(await textOf(page, "dialog.request blockquote"));
      await panel.getByRole("button", { name: answer, exact: true }).click();
      await page.waitForFunction(
        (words) =>
          !document.querySelector("dialog.request[open]") ||
          document.querySelector("dialog.request blockquote").textContent !== words,
        put.at(-1),
      );
    }
    await caption(page);
    assert.deepEqual([...put].sort(), [weeks, research].sort());
    assert.equal(
      model.askedAbout(put[0]).some(({ messages }) => messages.at(-1).content === put[0]),
      false,
      "the declined words went out",
    );
    assert.equal(
      model.askedAbout(put[1]).some(({ messages }) => messages.at(-1).content === put[1]),
      true,
      "the allowed words stayed here",
    );
  });

  test("when the AI fails, a plain sentence says so and there is a way on", async (t) => {
    const { model, relay, origins } = world.sites;
    const headers = {
      "Access-Control-Allow-Origin": origins.main,
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "*",
    };
    const instead = (answer) => (page) =>
      page.route(`${relay}/**`, (route) =>
        route.request().method() === "OPTIONS" ? route.fulfill({ status: 204, headers }) : answer(route),
      );
    for (const [name, { fails, before }, says, ways] of [
      [
        "the allowance is used up",
        { fails: { status: 429, says: "3036: daily free allocation" } },
        /allowance for today is used up/,
        ["AI settings"],
      ],
      [
        "too many ask at once",
        { fails: { status: 429, says: "3040: no capacity" } },
        /busy just now/,
        ["Try again", "AI settings"],
      ],
      ["the model is broken", { fails: { status: 500 } }, /not working just now/, ["Try again", "AI settings"]],
      [
        "nobody answers",
        { before: instead((route) => route.abort("connectionrefused")) },
        /can.t be reached/,
        ["Try again", "AI settings"],
      ],
      [
        "a hotel's sign-in page comes back",
        {
          before: instead((route) =>
            route.fulfill({
              status: 200,
              contentType: "text/html",
              headers,
              body: "<html>Sign in to this network</html>",
            }),
          ),
        },
        /again/,
        ["Try again"],
      ],
    ]) {
      await t.test(name, async (t) => {
        const words = `I want to kneel in my garden again. It's my knee, and ${name}.`;
        if (fails) model.when(words, () => fails);
        const page = await openPage(t, world.sites, { expected: /Failed to load resource/, before });
        await page.locator("#say").fill(words);
        await page.keyboard.press("Enter");
        // The page has found the goal by itself, so nobody is stuck.
        await scene(page, "heard");
        assert.match(await textOf(page, "#heard .band"), /^kneel in my garden again/i);
        const line = await caption(page);
        assert.match(line, says);
        assert.doesNotMatch(line, /error|undefined|null|\b[345]\d\d\b|[{}<>]/i);
        const offered = await page.locator("#guide .more-ways button").allInnerTexts();
        for (const way of ways) assert.ok(offered.includes(way), `${way} is not offered, only ${offered.join(", ")}`);
      });
    }
  });

  test("a message sent before the guide has loaded waits for it", async (t) => {
    const words = "Going up and down stairs without holding on, with my knee";
    let letGo;
    const late = new Promise((resolve) => {
      letGo = resolve;
    });
    const page = await openPage(t, world.sites, {
      before: (page) =>
        page.route("**/agent-manifest.json", async (route) => {
          await late;
          await route.continue();
        }),
    });
    await page.locator("#say").fill(words);
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await page.locator("#guide .doing", { hasText: "The guide is still loading" }).waitFor();
    assert.equal(world.sites.model.askedAbout(words).length, 0);
    letGo();
    await scene(page, "heard");
    await caption(page);
    assert.ok(world.sites.model.askedAbout(words).length > 0);
    assert.equal(await page.locator("#guide .more-ways button").count(), 0);
  });

  test("a message that waits for the guide to load can be stopped, and the next one takes its place", async (t) => {
    const [first, second, third] = ["azaleas", "begonias", "camellias"].map(
      (flowers) => `I want to kneel and plant my ${flowers} again, it is my knee`,
    );
    const late = gate();
    t.after(late.open);
    const page = await openPage(t, world.sites, {
      before: (page) =>
        page.route("**/agent-manifest.json", async (route) => {
          await late.step();
          await route.continue();
        }),
    });
    const loading = page.locator("#guide .doing", { hasText: "The guide is still loading" }),
      stop = page.getByRole("button", { name: "Please stop" });
    const send = async (words) => {
      await page.locator("#say").fill(words);
      await page.keyboard.press("Enter");
      await loading.waitFor();
    };
    await send(first);
    await stop.click();
    await loading.waitFor({ state: "hidden" });
    assert.equal(await stop.isVisible(), false);
    assert.equal(await page.locator("#say").inputValue(), first, "their words are still in the box");
    await send(second);
    await send(third);
    late.open();
    await scene(page, "heard");
    const { model } = world.sites;
    assert.deepEqual(
      [first, second, third].map((words) => model.askedAbout(words).length > 0),
      [false, false, true],
    );
  });

  test("on a small phone the message box stays in sight when the keyboard comes, and the page stays where it was", async (t) => {
    const page = await openPage(t, world.sites, {
      width: 360,
      height: 640,
      kept: visitWith(["knee-kneel"]),
      place: KNEELING,
    });
    await answered(page);
    await page.evaluate(() => scrollTo(0, 200));
    await page.locator("#guide-box").focus();
    for (const height of [380, 640]) {
      // with the keyboard, and when it has gone again
      await page.setViewportSize({ width: 360, height });
      await page.waitForTimeout(200);
      await page.keyboard.type("Who was asked, and when? ");
      const [box] = await boxes(page, "#guide-box");
      assert.ok(box.top >= 0 && box.bottom <= height, `at ${height} the box is from ${box.top} to ${box.bottom}`);
      assert.equal(await page.evaluate(() => scrollY), 200, `at ${height}`);
    }
  });

  test("in a low window, such as one at 200 per cent, the guide's first line looks out at the foot, and whoever taps it or gets there by key has all of it", async (t) => {
    const page = await openPage(t, world.sites, {
      width: 640,
      height: 400,
      hasTouch: true,
      kept: visitWith(["knee-kneel"], { told: [["alone", "I live alone"]] }),
      place: KNEELING,
    });
    await answered(page);
    await offer(page).waitFor();
    for (const [width, height] of [
      [640, 400],
      [844, 390],
      [320, 256],
    ]) {
      const at = `at ${width} by ${height}`;
      const bar = async () => (await boxes(page, "#guide"))[0];
      const looksOut = async () => {
        const { top } = await bar();
        assert.ok(top > height - 60 && top < height - 40, `${at} it begins at ${top}`);
      };
      const isWhole = async () => {
        const { top, bottom } = await bar();
        assert.ok(top >= 0 && bottom <= height + 1, `${at} it goes from ${top} to ${bottom}`);
      };
      await page.setViewportSize({ width, height });
      await page.evaluate(() => {
        document.activeElement.blur();
        scrollTo(0, 0);
      });
      await page.waitForTimeout(200);
      await looksOut();
      const [people] = await boxes(page, "#answer .stand"); // on a phone on its side they stand beside the words
      if (width === 844) assert.ok(people.bottom <= (await bar()).top + 1, `${at} it covers people's feet`);
      await page.evaluate(() => scrollTo(0, 500));
      await looksOut();
      await page.touchscreen.tap(width / 2, height - 20);
      await isWhole();
      assert.equal(await page.evaluate(() => scrollY), 500, `${at} the page has moved`);
      await page.locator("#answer .pain a, #answer .pain button").first().focus();
      await looksOut();
      await page.locator("#guide-link").focus();
      await page.keyboard.press("Enter");
      await isWhole();
    }
  });

  test("after a failure that is over, the same words go again", async (t) => {
    const words = "Standing up from my armchair without my knee hurting";
    const { model } = world.sites,
      answer = "What would you like to know about it?";
    let broken = true;
    model.when(words, () => (broken ? { status: 500 } : { text: answer }));
    const page = await openPage(t, world.sites, { expected: /Failed to load resource/ });
    await page.locator("#say").fill(words);
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    await caption(page);
    const before = model.askedAbout(words).length;
    broken = false;
    await page.getByRole("button", { name: "Try again" }).click();
    await page.locator("#guide .caption", { hasText: answer }).waitFor();
    assert.equal(await page.getByRole("button", { name: "Try again" }).count(), 0);
    assert.equal(model.askedAbout(words)[before].last.content, words);
  });

  for (const [locale, on, off] of [
    ["en-GB", "AI guide: on", "AI guide: off"],
    ["es-ES", "IA activada", "IA apagada"],
    ["zh-CN", "AI助手：已开", "AI助手：已关"],
  ])
    test(`${locale}: while the AI gives no answer the button at the top says so, and nothing beside it moves`, async (t) => {
      const lost = `Standing up from my low armchair (${locale})`,
        found = `Do you like tulips? (${locale})`;
      world.sites.model.when(lost, () => ({ status: 500 }));
      world.sites.model.when(found, () => ({ text: "What would you like to know about it?" }));
      const page = await openPage(t, world.sites, { locale, expected: /Failed to load resource/ });
      const button = (says) => page.locator("#ai", { hasText: says }).waitFor();
      const header = async () => {
        const seen = [];
        for (const [width, height] of [
          [320, 568],
          [390, 844],
          [1366, 650],
        ]) {
          await page.setViewportSize({ width, height });
          // Measured from the header itself: the page may still be on its way to where it scrolls.
          seen.push(
            await page.locator(".top").evaluate((header) => {
              const { left, top } = header.getBoundingClientRect();
              return [header, ...header.children]
                .filter((one) => one.offsetWidth)
                .map((one) => one.getBoundingClientRect())
                .map((one) => [one.left - left, one.top - top, one.width, one.height].map((edge) => edge.toFixed(1)));
            }),
          );
        }
        return seen;
      };
      await page.locator("#ai[data-on]").waitFor();
      if (locale !== "en-GB") await page.locator("#language").click();
      await button(on);
      await page.locator("#say").fill(lost);
      await page.keyboard.press("Enter");
      await scene(page, "heard");
      await button(off);
      const without = await header();
      await write(page, found);
      await page.keyboard.press("Enter");
      await button(on);
      assert.deepEqual(await header(), without);
      const room = await page.locator("#ai").getAttribute("data-room");
      assert.deepEqual(
        room.replaceAll("\u00A0", " ").split("\n"),
        [on, off],
        "the room is for the words of this language",
      );
      // The first screen has other things beside the button. They have to stand as still.
      await page.goBack();
      await scene(page, "arrive");
      const again = await header();
      await page.evaluate((off) => {
        document.getElementById("ai").textContent = off;
      }, off);
      assert.deepEqual(await header(), again);
    });

  test("without an AI the page looks for words it knows and asks nobody", async (t) => {
    const words = "I want to walk my dog again with my new hip";
    const page = await openPage(t, world.sites);
    await page.locator("#ai").click();
    await page.getByRole("button", { name: "Go on without an AI" }).click();
    assert.equal(await textOf(page, "#ai"), "Set up the AI guide");
    assert.match(await textOf(page, "#say-help"), /What you type stays here/);
    await page.locator("#say").fill(words);
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    assert.match(await textOf(page, "#heard .band"), /How long can you walk/);
    assert.equal(world.sites.model.askedAbout(words).length, 0);
    // The choice holds after the page is loaded again, until the visitor takes it back.
    await page.reload();
    await scene(page, "heard");
    await page.getByRole("button", { name: "Set up the AI guide" }).waitFor();
    await page.locator("#ai").click();
    await page.getByRole("button", { name: "Use it", exact: true }).click();
    assert.equal(await textOf(page, "#ai"), "AI guide: on");
  });

  test("nobody can read, hear or copy a figure that the AI has made up", async (t) => {
    const words = "Thank you, my daughter will be glad",
      { model } = world.sites;
    model.when(words, () => ({ text: "Most people heal within three weeks, and 87% can kneel." }));
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: KNEELING });
    await answered(page);
    await tell(page, words);
    await page.locator("#guide .scribbled").first().waitFor();
    const read = (selector) =>
      page.locator(selector).evaluate((part) => {
        const made = [...part.querySelectorAll("s")].map((one) => {
          const { color, backgroundImage } = getComputedStyle(one);
          return [color, backgroundImage.split("url(").length - 1];
        });
        getSelection().selectAllChildren(part);
        const copied = String(getSelection());
        getSelection().removeAllRanges();
        return { made, copied };
      });
    const isGone = async (selector) => {
      const { made, copied } = await read(selector),
        heard = await page.locator(selector).ariaSnapshot();
      assert.deepEqual(made, Array(3).fill(["rgba(0, 0, 0, 0)", 3]), "a drawing of three parts, and no letters");
      for (const text of [copied, heard]) assert.ok(/can kneel/.test(text) && !/most|three|87/i.test(text), text);
    };
    await isGone("#guide .caption .sub");
    assert.match(
      await caption(page),
      /Crossed out: a share without a source, a time without a source and a percentage without a source\./,
    );
    await page.getByRole("button", { name: "Everything said so far" }).click();
    await isGone(".talk li:last-child > div > p:first-child");
    await page.keyboard.press("Escape");

    // With a few colours of their own somebody has the plain line.
    await page.emulateMedia({ forcedColors: "active" });
    const line = await page
      .locator("#guide .scribbled")
      .first()
      .evaluate((one) => {
        const { textDecorationLine, backgroundImage } = getComputedStyle(one);
        return [textDecorationLine, backgroundImage];
      });
    assert.deepEqual(line, ["line-through", "none"]);
  });
}
