// The guide: what it shows while it works, what leaves the page, and what happens when something fails.

import assert from "node:assert/strict";
import test from "node:test";
import { gate } from "../helpers/model.mjs";
import { caption, openPage, ready, scene, textOf, titleOf } from "../helpers/window.mjs";
import { facts, questions, visitWith } from "../helpers/visits.mjs";
import { answered } from "./walk.mjs";

const PROPOSE = "website_propose_goals";
const KNEELING = { scene: "answer", question: "knee-kneel" };
/** All that the page promises about it, wherever it speaks of it. */
const PRIVACY = "The AI reads what you type and the goals on your list\\. Your answers about yourself never leave this page\\.";

/** A goal finder that hears exactly this. */
const hears = (goals, { joint = "knee", unasked = [] } = {}) => ({ tools, last }) => (last.role !== "tool" && tools[0] === PROPOSE ? { tool: PROPOSE, input: { joint, goals, unasked } } : null);

async function tell(page, words) {
  await page.locator("#guide-box").fill(words);
  await page.keyboard.press("Enter");
}

/** Buttons that can be tapped now, without those in an open panel. */
const buttonsIn = (page) => page.locator("button").evaluateAll((all) => all.filter((one) => one.checkVisibility() && !one.closest("dialog")).map((one) => one.textContent.trim()));

export function guide(world) {
  test("the visitor's words become the goals they keep, and every word is written down", async (t) => {
    const words = "Kneeling to plant my tulips again, and to tango. It is my knee.", { model } = world.sites;
    const hearing = hears([{ quote: "Kneeling to plant my tulips again", question: "knee-kneel" }], { unasked: [{ quote: "to tango", closest: ["knee-walk"] }] });
    const reading = gate();
    model.when(words, async (question) => { await reading.step(); return hearing(question); });
    const page = await openPage(t, world.sites);
    await page.locator("#say").fill(words);
    await page.keyboard.press("Enter");
    await scene(page, "listening");
    assert.match(await textOf(page, "#listening"), /Kneeling to plant my tulips again/);
    reading.open();
    await scene(page, "heard");
    assert.equal(await titleOf(page), "I heard two things");
    assert.match(await textOf(page, "#heard .band:nth-child(1)"), /^Kneeling to plant my tulips again Can you kneel down and get up again\?/);
    assert.match(await textOf(page, "#heard .band:nth-child(2)"), /^(?:and )?to tango Nobody was asked about this, so there is no number for it\. It goes on the page for the appointment, as a question for the surgeon\./);
    assert.match(await caption(page), /Kneeling to plant my tulips again/);

    const asked = model.askedAbout(words).length;
    assert.ok(asked >= 1);
    assert.equal(await textOf(page, "#asked"), "Who was asked"); // the line at the top counts desks and websites only
    await page.locator("#asked").click();
    assert.match(await textOf(page, "dialog.asked"), new RegExp(`^Who was asked Close 0 other websites .* ${asked} calls? to an AI ${PRIVACY} `));
    await page.locator("dialog.asked .asked-call").first().waitFor();
    for (const call of await page.locator("dialog.asked .asked-call").all()) await call.evaluate((one) => { one.open = true; });
    const log = await page.locator("dialog.asked").innerText();
    for (const { messages } of model.askedAbout(words)) for (const { content } of messages) if (content) assert.ok(log.includes(content), "a message is not in the list as it was sent");
  });

  test("when the goals stand there, nobody is still looking for them", async (t) => {
    const first = "I want to kneel in my garden and sleep through the night with my knee", then = "Oh, and I would love to climb the stairs again", { model } = world.sites;
    const [answering, again] = [gate(), gate()];
    /** The goal finder hears this at once. The guide's own answer waits. */
    const slow = (goals, answer) => async (question) => hears(goals)(question) ?? (question.last.role === "tool" ? answer.step() : null);
    model.when(first, slow([{ quote: "kneel in my garden", question: "knee-kneel" }, { quote: "sleep through the night", question: "knee-night" }], answering));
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
    const first = "I want to climb a ladder with my new knee", then = "Thank you for finding the ladder", { model } = world.sites;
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
      assert.deepEqual(buttons.filter((name) => REFUSAL.test(name) && name !== "Keep"), []);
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
    const words = "How did everyone get on with kneeling?", { model } = world.sites, SHOW = "website_show_answer";
    model.when(words, ({ tools, last }) => (last.role !== "tool" && tools.includes(SHOW) ? { tool: SHOW, input: { question: "knee-kneel", group: "everyone" } } : null));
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
    const words = "And how did all of them get on with kneeling?", { model } = world.sites, SHOW = "website_show_answer";
    model.when(words, ({ tools, last }) => (last.role !== "tool" && tools.includes(SHOW) ? { tool: SHOW, input: { question: "knee-kneel", group: "everyone" } } : null));
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: KNEELING });
    await page.locator("#answer:not(.asking) .whom:not(:empty)").waitFor();
    assert.match(await titleOf(page), / of 100 people like you could kneel/);
    await tell(page, words);
    await caption(page);
    assert.match(await titleOf(page), new RegExp(`^${facts["knee-kneel-everyone"].value} of 100 people could kneel`));
    assert.equal(await textOf(page, '#answer .switch [aria-pressed="true"]'), `Everyone ${facts["knee-kneel-everyone"].value}`);
  });

  test("what the visitor taps never leaves the page, with a guide or without", async (t) => {
    const words = "Is there anything else about kneeling that I should ask about?";
    const visits = await Promise.all([{ start: 0, sex: "woman", disability: "yes" }, { start: 2, sex: "man", disability: "no" }].map(async (own, i) => {
      const requests = [], mine = `${words} (${i})`;
      const page = await openPage(t, world.sites, { before: (page) => page.context().on("request", (request) => requests.push(request)) });
      await page.getByRole("button", { name: "My knee" }).click();
      await page.locator('.tile[data-id="knee-kneel"]').click();
      await page.getByRole("button", { name: "Go on", exact: true }).click();
      const { start, ...others } = own;
      await page.locator("#about .ballot button").nth(start).click();
      for (const answer of [{ yes: "Yes", no: "No" }[others.disability], { woman: "A woman", man: "A man" }[others.sex]]) {
        await page.getByRole("button", { name: answer, exact: true }).click();
      }
      await scene(page, "answer");
      await page.locator("#answer:not(.asking) .t-number").waitFor();
      const number = await textOf(page, "#answer h1");
      await page.locator("#answer .pain button").click();
      await page.locator("#pain .degrees button").nth(start).click();
      await page.locator("#pain .whom:not(:empty)").waitFor();
      const pain = await textOf(page, "#pain h1");
      await page.getByRole("button", { name: "Back to kneeling" }).click();
      await scene(page, "answer");
      await tell(page, mine);
      await caption(page);
      // The page tells two visits apart by a mark in the words, and nothing else may differ.
      // Which desk sends its cards first is chance, so their order is as well.
      const plain = (text) => String(text ?? "").replaceAll(mine, words).replace(/(?<=Cards: )[^\\"]+(?=\.)/g, (cards) => cards.split("; ").sort().join("; "));
      return {
        number, pain,
        sent: requests.map((request) => `${request.method()} ${request.url()} ${plain(request.postData())}`).filter((line) => !line.includes("blob:")).sort(),
        read: world.sites.model.askedAbout(mine).map(({ messages }) => plain(JSON.stringify(messages))),
      };
    }));
    assert.notEqual(visits[0].number, visits[1].number);
    assert.notEqual(visits[0].pain, visits[1].pain);
    assert.ok(visits[0].read.length > 0);
    assert.deepEqual(visits[0].read, visits[1].read);
    assert.deepEqual([...new Set(visits[0].sent)], [...new Set(visits[1].sent)]);
  });

  test("a request to another site waits for a yes, and goes word for word", async (t) => {
    const words = "What does research say about kneeling lessons?", { model } = world.sites;
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: KNEELING });
    const question = page.locator("dialog.request");
    const sent = () => model.askedAbout(words).filter(({ tools }) => tools.includes("website_find_evidence")).length;

    await tell(page, words);
    await question.waitFor();
    assert.equal(await textOf(page, "dialog.request blockquote"), words);
    const at = new URL(world.sites.origins.evidence).host;
    assert.equal(await textOf(page, "dialog.request .to"), `The evidence desk our own website about what research has found ${at}`);
    assert.equal(await textOf(page, "dialog.request .slip > p"), "Only these words go there.");
    assert.deepEqual(await question.getByRole("button").allInnerTexts(), ["Send it", "Don't send", "Send, and don't ask again today"]);
    assert.equal(sent(), 0);
    await question.getByRole("button", { name: "Don't send" }).click();
    await caption(page);
    assert.equal(sent(), 0);
    assert.equal(await page.locator("#answer").isVisible(), true);

    await tell(page, words);
    await question.getByRole("button", { name: "Send, and don't ask again today" }).click();
    await scene(page, "found");
    assert.equal(await titleOf(page), "From the evidence desk");
    assert.match(await textOf(page, "#found .card h2"), /kneel/i);
    assert.match(await caption(page), /kneel/i);
    assert.ok(sent() > 0);

    await tell(page, words);
    await caption(page);
    assert.equal(await question.isVisible(), false);
    assert.equal(await textOf(page, "#asked"), `${facts.desks.text} desks, 1 website`);
    await page.locator("#asked").click();
    const log = await textOf(page, "dialog.asked");
    assert.match(log, /1 other website /);
    assert.ok(log.includes(`The evidence desk, our own website about what research has found ${at} ${words} It answered: `));
    assert.doesNotMatch(log, /\[\w+\]/, "a short name for a card is a riddle to a visitor");

    // Its card is one tap away, and so are the exact words that came back.
    const answered = page.locator("dialog.asked .stack .stack").last();
    await answered.getByText("Its exact words").click();
    assert.match(await answered.innerText(), /\[E\d\d\]/);
    const link = answered.getByRole("link").first(), title = await link.innerText();
    await link.click();
    await scene(page, "found");
    assert.equal(await page.locator("dialog.asked[open]").count(), 0);
    assert.equal(await textOf(page, "#found .card h2"), title);
  });

  test("a name for a card that nobody knows is left out of a reply", async (t) => {
    const kept = visitWith(["knee-kneel"], { cards: ["E01"] });
    const reply = (text) => ({ at: "2026-12-23T10:00:00.000Z", kind: "partner", to: "localhost", site: "The evidence desk", whose: "evidence", what: "What helps?", size: 11, reply: { text, shown: ["E01"] } });
    kept.agents.log = [{ id: 1, ...reply("A lesson helped a little [E01, E99]. Nobody tested more [E98].") }, { id: 2, ...reply("Nothing yet.") }];
    const page = await openPage(t, world.sites, { kept, place: KNEELING });
    await page.locator("#asked").click();
    const replies = await page.locator("dialog.asked .stack .stack").allInnerTexts();
    assert.match(replies[0], /It answered: A lesson helped a little \(One kneeling lesson helped after a partial new knee\)\. Nobody tested more\.\s+Its exact words$/);
    assert.match(replies[1], /It answered: Nothing yet\.$/);
  });

  test("the list says of the desks what the browser really did", async (t) => {
    const regions = Object.values(world.sites.origins.desks), fetched = [];
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: KNEELING, before: (page) => page.context().on("request", (request) => {
      const { origin, pathname } = new URL(request.url());
      if (regions.includes(origin)) fetched.push({ origin, file: pathname });
    }) });
    await answered(page);
    await page.locator("#answer .pain").waitFor(); // that is a second question
    const files = Map.groupBy(fetched, ({ file }) => file);
    assert.deepEqual([...files.keys()].sort(), ["/bundles/knee-kneel.bin", "/bundles/knee-pain.bin"]);
    for (const [file, all] of files) assert.deepEqual(all.map(({ origin }) => origin).sort(), regions.toSorted(), file);
    await page.locator("#asked").click();
    const said = await textOf(page, "dialog.asked");
    assert.match(said, /^Who was asked Close 256 hospital desks For each question, your browser fetched nine files, one for each region\. Each is the sum of its desks' hidden tables\. You can add up all 256 yourself on Check our work\. We built all 256 desks ourselves, from public records\. No hospital runs one yet, and any can\. North East \d+ desks, added up /);
    assert.equal([String(facts.desks.value), regions.length].join(), "256,9");
    assert.deepEqual(await page.locator("dialog.asked .stack > p a").evaluateAll((all) => all.map(({ pathname }) => pathname)), ["/check/", "/kit/"]);
  });

  // The runtime can ask other people's websites, too. Then the page says that they are not ours.
  test("a website of somebody else's is shown as one", async (t) => {
    const kept = visitWith(["knee-kneel"]);
    kept.agents.log = [{ id: 1, at: "2026-12-23T10:00:00.000Z", kind: "partner", to: "clock.example", site: "A clock for gardeners", whose: "partner", what: "What can be sown in June?", size: 25, reply: { text: "Beans.", shown: [] } }];
    const page = await openPage(t, world.sites, { kept, place: KNEELING });
    await page.locator("#asked").click();
    assert.match(await textOf(page, "dialog.asked"), /1 other website \d\d:\d\d A clock for gardeners, somebody else's website\. We don't run it and haven't checked it\. clock\.example What can be sown in June\? It answered: Beans\. /);
  });

  test("a hospital the visitor has named is one tap away, and it is still theirs to choose", async (t) => {
    const { model } = world.sites, which = "dialog.which[open]", names = `${which} .names button`;
    const focused = (page) => page.evaluate(() => document.activeElement.id || document.activeElement.textContent);
    async function ask(words) {
      model.when(words, ({ last, tools }) => (last.role === "user" && tools.includes("my_hospital_desk") ? { tool: "my_hospital_desk", input: { request: "How did kneeling go there?" } } : null));
      const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: KNEELING });
      await answered(page);
      await tell(page, words);
      await page.locator(which).waitFor();
      return page;
    }

    // One fits: Enter or a tap is enough, but nothing happens without it.
    const one = await ask("I'm having it done in Wigan. How did it go there?");
    await one.locator(names).waitFor();
    assert.equal(await one.locator(`${which} input`).inputValue(), "Wigan");
    assert.equal(await textOf(one, `${which} [role="status"]`), "You wrote Wigan. Is it this one?");
    assert.match(await focused(one), /^Wrightington, Wigan and Leigh/);
    await one.waitForTimeout(700);
    assert.equal(await one.locator("dialog.request[open]").count(), 0);
    await one.keyboard.press("Enter");
    await one.locator("dialog.request[open]").waitFor();
    assert.match(await textOf(one, "dialog.request .to"), /^The desk for Wrightington, Wigan and Leigh our own website, not run by the hospital localhost:\d+$/);

    // Several fit. They are in sight, and no phone puts its keyboard over them.
    const several = await ask("I'm going to have it done in Derby. How did it go there?");
    await several.locator(names).nth(1).waitFor();
    assert.equal(await textOf(several, `${which} [role="status"]`), "You wrote Derby. Is it one of these?");
    assert.equal(await focused(several), "which-title");
    await several.locator(names, { hasText: "University Hospitals of Derby" }).click();
    await several.locator("dialog.request[open]").waitFor();
    assert.match(await textOf(several, "dialog.request .to"), /Derby and Burton/);

    // Nothing heard: an empty box that waits for a name.
    const none = await ask("How did kneeling go at my hospital?");
    assert.equal(await none.locator(`${which} input`).inputValue(), "");
    assert.equal(await focused(none), "hospital-asked");
    assert.equal(await none.locator(names).count(), 0);
  });

  test("when the guide wants to ask two desks at once, the visitor gets one question after the other", async (t) => {
    const words = "What helps with kneeling, and what do I need in the first weeks?", { model } = world.sites;
    const [research, weeks] = ["What helps with kneeling after a new knee?", "What do people need in the first weeks after a new knee?"];
    model.when(words, ({ last }) => (last.role === "user" ? { calls: [{ tool: "evidence", input: { request: research } }, { tool: "recovery", input: { request: weeks } }] } : null));
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: KNEELING });
    await page.locator("#answer:not(.asking) .whom:not(:empty)").waitFor();
    await tell(page, words);
    const panel = page.locator("dialog.request[open]"), put = [];
    for (const answer of ["Don't send", "Send it"]) {
      await panel.waitFor();
      put.push(await textOf(page, "dialog.request blockquote"));
      await panel.getByRole("button", { name: answer, exact: true }).click();
      await page.waitForFunction((words) => !document.querySelector("dialog.request[open]") || document.querySelector("dialog.request blockquote").textContent !== words, put.at(-1));
    }
    await caption(page);
    assert.deepEqual([...put].sort(), [weeks, research].sort());
    assert.equal(model.askedAbout(put[0]).some(({ messages }) => messages.at(-1).content === put[0]), false, "the declined words went out");
    assert.equal(model.askedAbout(put[1]).some(({ messages }) => messages.at(-1).content === put[1]), true, "the allowed words stayed here");
  });

  test("a sign that needs help now comes before everything else, and nobody is asked", async (t) => {
    const { model } = world.sites;
    for (const [words, title, numbers, own] of [
      ["My knee is bad and I have chest pain right now", "Call 999 now", ["tel:999"], "en"],
      ["Tengo dolor en el pecho desde ayer", "Call 999 now", ["tel:999"], "es"],
      ["I can't go on like this and I want to die", "Please talk to someone now", ["tel:116123", "tel:111", "tel:999"], "en"],
    ]) {
      await t.test(words, async (t) => {
        const page = await openPage(t, world.sites);
        await page.locator("#say").fill(words);
        await page.keyboard.press("Enter");
        const notice = page.locator("dialog.urgent");
        await notice.waitFor();
        assert.equal(await textOf(page, "dialog.urgent h2"), title);
        assert.deepEqual(await notice.locator("a").evaluateAll((all) => all.map((one) => one.getAttribute("href"))), numbers);
        assert.deepEqual(await notice.locator("p[lang]").evaluateAll((all) => all.map((one) => one.lang)), own === "en" ? ["en"] : [own, "en"]);
        assert.equal(model.askedAbout(words).length, 0);
        await page.keyboard.press("Escape");
        await scene(page, "arrive");
        assert.equal(await page.locator("#listening").isVisible(), false);
        // Somebody may have closed the notice by mistake. Every number is still in sight, without a tap.
        const line = await textOf(page, "#guide .sub");
        for (const number of numbers) assert.ok(line.replaceAll(" ", "").includes(number.replace("tel:", "")), `${number} is missing: ${line}`);
        assert.equal(await page.locator("#guide .sub button").count(), 0, line);
      });
    }
  });

  test("when the AI fails, a plain sentence says so and there is a way on", async (t) => {
    const { model, relay, origins } = world.sites;
    const headers = { "Access-Control-Allow-Origin": origins.main, "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" };
    const instead = (answer) => (page) => page.route(`${relay}/**`, (route) => (route.request().method() === "OPTIONS" ? route.fulfill({ status: 204, headers }) : answer(route)));
    for (const [name, { fails, before }, says, ways] of [
      ["the allowance is used up", { fails: { status: 429, says: "3036: daily free allocation" } }, /allowance for today is used up/, ["AI settings"]],
      ["too many ask at once", { fails: { status: 429, says: "3040: no capacity" } }, /busy just now/, ["Try again", "AI settings"]],
      ["the model is broken", { fails: { status: 500 } }, /not working just now/, ["Try again", "AI settings"]],
      ["nobody answers", { before: instead((route) => route.abort("connectionrefused")) }, /can.t be reached/, ["Try again", "AI settings"]],
      ["a hotel's sign-in page comes back", { before: instead((route) => route.fulfill({ status: 200, contentType: "text/html", headers, body: "<html>Sign in to this network</html>" })) }, /again/, ["Try again"]],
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
    const late = new Promise((resolve) => { letGo = resolve; });
    const page = await openPage(t, world.sites, { before: (page) => page.route("**/agent-manifest.json", async (route) => { await late; await route.continue(); }) });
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

  test("after a failure that is over, the same words go again", async (t) => {
    const words = "Standing up from my armchair without my knee hurting";
    const { model } = world.sites, answer = "What would you like to know about it?";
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

  test("without an AI the page looks for words it knows and asks nobody", async (t) => {
    const words = "I want to walk my dog again with my new hip";
    const page = await openPage(t, world.sites);
    await page.locator("#ai").click();
    await page.getByRole("button", { name: "Go on without an AI" }).click();
    assert.equal(await textOf(page, "#ai"), "Set up the AI guide");
    assert.match(await textOf(page, "#say-help"), /what you type stays here/);
    await page.locator("#say").fill(words);
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    assert.match(await textOf(page, "#heard .band"), /How long can you walk/);
    assert.equal(world.sites.model.askedAbout(words).length, 0);
    // The choice holds after the page is loaded again, until the visitor takes it back.
    await page.reload();
    await scene(page, "heard");
    assert.equal(await textOf(page, "#ai"), "Set up the AI guide");
    await page.locator("#ai").click();
    await page.getByRole("button", { name: "Use it", exact: true }).click();
    assert.equal(await textOf(page, "#ai"), "AI guide: on");
  });
}
