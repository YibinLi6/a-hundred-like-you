// The guide: what it shows while it works, what leaves the page, and what happens when something fails.

import assert from "node:assert/strict";
import test from "node:test";
import { caption, openPage, scene, textOf, titleOf } from "../helpers/window.mjs";
import { visitWith } from "../helpers/visits.mjs";

const PROPOSE = "website_propose_goals";
const KNEELING = { scene: "answer", question: "knee-kneel" };

/** A goal finder that hears exactly this. */
const hears = (goals, { joint = "knee", unasked = [] } = {}) => ({ tools, last }) => (last.role !== "tool" && tools[0] === PROPOSE ? { tool: PROPOSE, input: { joint, goals, unasked } } : null);

/** A model that waits until the test lets it go on. */
function gate() {
  let open;
  const opened = new Promise((resolve) => { open = resolve; });
  return { open, step: async () => { await opened; return null; } };
}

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
    assert.match(await textOf(page, "#heard .band:nth-child(1)"), /^Kneeling to plant my tulips again People were asked, before and after: Can you kneel down and get up again\?/);
    assert.match(await textOf(page, "#heard .band:nth-child(2)"), /^(?:and )?to tango Nobody was asked about this, so there is no number for it\. It goes on your sheet as a question for the surgeon\./);
    assert.match(await caption(page), /Kneeling to plant my tulips again/);

    const asked = model.askedAbout(words).length;
    assert.ok(asked >= 1);
    assert.match(await textOf(page, "#asked"), new RegExp(`${asked}.AI calls?`));
    await page.locator("#asked").click();
    await page.locator("dialog.asked .asked-call").first().waitFor();
    for (const call of await page.locator("dialog.asked .asked-call").all()) await call.evaluate((one) => { one.open = true; });
    const log = await page.locator("dialog.asked").innerText();
    for (const { messages } of model.askedAbout(words)) for (const { content } of messages) if (content) assert.ok(log.includes(content), "a message is not in the list as it was sent");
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
      await tell(page, mine);
      await caption(page);
      // The page tells two visits apart by a mark in the words, and nothing else may differ.
      // Which desk sends its cards first is chance, so their order is as well.
      const plain = (text) => String(text ?? "").replaceAll(mine, words).replace(/(?<=Cards: )[^\\"]+(?=\.)/g, (cards) => cards.split("; ").sort().join("; "));
      return {
        number,
        sent: requests.map((request) => `${request.method()} ${request.url()} ${plain(request.postData())}`).filter((line) => !line.includes("blob:")).sort(),
        read: world.sites.model.askedAbout(mine).map(({ messages }) => plain(JSON.stringify(messages))),
      };
    }));
    assert.notEqual(visits[0].number, visits[1].number);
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
    assert.match(await textOf(page, "dialog.request .to"), new RegExp(`The evidence desk another website ${new URL(world.sites.origins.evidence).host}`));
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
    await page.locator("#asked").click();
    const log = await textOf(page, "dialog.asked");
    assert.match(log, /1 other website/);
    assert.ok(log.includes(words) && log.includes("It answered:"));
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
    let broken = true;
    world.sites.model.when(words, () => (broken ? { status: 500 } : null));
    const page = await openPage(t, world.sites, { expected: /Failed to load resource/ });
    await page.locator("#say").fill(words);
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    await caption(page);
    broken = false;
    await page.getByRole("button", { name: "Try again" }).click();
    await page.getByRole("button", { name: "Try again" }).waitFor({ state: "detached" });
    assert.doesNotMatch(await caption(page), /again/);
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
