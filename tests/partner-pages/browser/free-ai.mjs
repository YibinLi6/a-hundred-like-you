// The evidence desk and the recovery desk answer a visitor at once, with our free AI and without a key.
// A stand-in plays the model behind our relay, so each test decides what it does.

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { gate } from "../../page/helpers/model.mjs";
import {
  ask,
  goWithoutAi,
  hear,
  PHONE,
  press,
  setUpAnAi,
  shownCards,
  sites,
  visit,
  when,
  WIDE,
} from "../helpers/browser.mjs";

const DESKS = [
  {
    name: "the evidence desk",
    words: "Does anything help me to kneel after a new knee?",
    action: "website_find_evidence",
    card: "#E02",
    says: "After a full new knee, kneeling lessons still need a proper test.",
  },
  {
    name: "the recovery desk",
    words: "When may I drive again?",
    action: "website_first_weeks",
    card: "#H19",
    says: "The NHS says to wait at least 6 weeks before you drive after a new hip or knee, at least 3 after a partial knee.",
  },
];
const ON = /^AI.guide: on$/,
  OFF = /^Set up the AI.guide$/,
  OUT = /^AI.guide: off$/, // it gives no answer
  READER = "An AI reads what you type.";
const USED_UP = "Our free AI allowance for today is used up. You can go on by tapping, or add your own key.";

/** Everything that goes to our relay from now on: the visitor's words in each request. The listener gets every message that somebody types to an AI, so it counts only `withListener`. */
function asked(page, { withListener = false } = {}) {
  const all = [];
  page.on("request", (request) => {
    if (request.method() !== "POST" || !request.url().startsWith(sites.addresses.relay)) return;
    const { messages } = request.postDataJSON();
    if (withListener || !messages[0].content.startsWith("You are the listener"))
      all.push(messages.findLast(({ role }) => role === "user").content);
  });
  return all;
}
/** The card is what one sees, and the bar says what stands on it. */
async function answered(page, { card, says }) {
  await hear(page, says);
  await page.waitForFunction((selector) => {
    const { top } = document.querySelector(selector).getBoundingClientRect();
    return top > -2 && top < innerHeight / 2;
  }, card);
}
const buttons = (page) => page.locator("#guide .caption .more-ways button").allInnerTexts();
/** Waits until a screen reader has these words. It gets all of them, also what stands behind "more" in the bar. */
const read = (page, words) => page.locator("body > .voice p", { hasText: words }).waitFor({ state: "attached" });

for (const desk of DESKS)
  describe(`${desk.name} has our free AI`, when, () => {
    const { name, words, action, card } = desk;
    for (const viewport of [WIDE, PHONE])
      test(`${viewport.width} wide: the first question is answered with a card, and one reads beforehand who reads it`, () =>
        visit(name, viewport, async (page) => {
          const html = await (await page.request.get(page.url())).text(),
            sent = asked(page),
            typed = `${words} (${viewport.width})`;
          assert.match(
            /<button type="button" id="ai"\s+data-on data-room="[^"]+">([^<]+)</.exec(html)?.[1] ?? "",
            ON,
            "the page says so before its scripts have run",
          );
          const reader = page.getByText(READER, { exact: true }),
            box = page.locator("[data-agent-check=input]");
          assert.equal(await reader.isVisible(), false);
          await box.focus();
          assert.ok(await reader.isVisible());
          assert.equal(
            await box.evaluate((one) => document.getElementById(one.getAttribute("aria-describedby")).textContent),
            READER,
          );
          assert.deepEqual(sent, [], "nothing goes out before one asks");
          await ask(page, typed);
          await answered(page, desk);
          assert.ok(sent.length > 0 && sent.every((text) => text.includes(typed)));
          assert.ok(sites.model.askedAbout(typed)[0].tools.includes(action), "the model looks through the cards");
          assert.equal(
            (await page.locator("#guide").getByText("AI settings").count()) +
              (await page.locator("#guide").getByText("Set up the AI").count()),
            0,
          );
        }));

    test("what one can ask about the desk itself is answered by code, and is true with an AI and without one", () =>
      visit(name, WIDE, async (page) => {
        const sent = asked(page);
        await ask(page, "Are you a real person?");
        await hear(page, "I am an AI, not a person and not a doctor.");
        await ask(page, "Who can read what I type?");
        await hear(page, "An AI reads what you type here, and looks for the cards that fit. We keep none of it.");
        await goWithoutAi(page);
        await ask(page, "Are you a real person?");
        await hear(page, "No AI is on, and nobody sits here.");
        await ask(page, "Who can read what I type?");
        await hear(page, "What you type stays on this page.");
        assert.deepEqual(sent, [], "and no model is needed for it");
      }));

    test("which AI it is and who pays for it is said by code, too, and the settings say the same", () =>
      visit(name, WIDE, async (page) => {
        const sent = asked(page),
          first = "This page costs you nothing, and neither does this AI: it runs at Cloudflare on our account.";
        const ours = `${first} It is Gemma 4 26B, an open model by Google. This visit so far: 1 answer, about 1,100 tokens, 0.012 US cents at Cloudflare's price.`; // the listener has read this message
        await ask(page, "Who pays for this AI, which model is it, and what has my visit cost so far?");
        await hear(page, first);
        await read(page, ours.replace("'", "’"));
        await page.click("#ai");
        await page
          .locator("dialog.setup")
          .getByText(`${ours} Of today's share for everybody, 100 of 100 are left.`)
          .waitFor();
        assert.deepEqual(sent, []);
      }));

    test("an AI that finds no card on something says so, and names what comes closest", () =>
      visit(name, WIDE, async (page) => {
        const typed = `${words} I mean with a parrot.`;
        sites.model.when(typed, ({ last }) => (last.role === "tool" ? { text: "I have no card on parrots." } : null));
        await ask(page, typed);
        await hear(page, "There is no card on this. The closest:");
        assert.equal(await page.getByText("parrots").count(), 0);
      }));

    test("who wants no AI has none, also when the page loads again, until they want it back", () =>
      visit(name, WIDE, async (page) => {
        const sent = asked(page, { withListener: true }),
          button = page.locator("#ai");
        await goWithoutAi(page);
        await page.reload({ waitUntil: "networkidle" });
        assert.match(await button.innerText(), OFF);
        await page.locator("[data-agent-check=input]").focus();
        assert.equal(await page.getByText(READER, { exact: true }).isVisible(), false);
        await ask(page, words);
        await hear(page, "No AI is on, so I looked for your words in the cards.");
        assert.deepEqual(sent, []);
        await button.click();
        await press(page, "Use it");
        await hear(page, "The AI guide is on, with our free allowance.");
        assert.match(await button.innerText(), ON);
        await ask(page, `${words} Please.`);
        await answered(page, desk);
        assert.ok(sent.length > 0);
      }));

    test("when the day's allowance is used up, one hears it, and the desk looks for the words itself", () =>
      visit(name, WIDE, async (page) => {
        const typed = `${words} It is late.`;
        sites.model.when(typed, () => ({
          status: 429,
          says: "3036: you have used up your daily free allocation of 10,000 neurons",
        }));
        await ask(page, typed);
        await hear(page, USED_UP);
        await read(page, /used up\. .* Meanwhile I looked for your words in the cards\. These come closest\.$/);
        assert.ok(
          (await buttons(page)).includes("AI settings") && !(await buttons(page)).includes("Try again"),
          "trying again would not help today",
        );
        assert.match(await page.locator("#ai").innerText(), OUT);
        if (name === "the evidence desk")
          assert.ok((await shownCards(page)).length < 20, "only what it found is on show");
        else assert.equal(new URL(page.url()).hash, card);
        const sent = asked(page, { withListener: true });
        await ask(page, "What about my parrot?");
        await read(page, /used up\. .* I found no card for these words\./);
        assert.deepEqual(sent, [], "every message is told so, and none goes out any more");
        await page.click("#ai");
        await page.getByText("Today's share for everybody is used up. The next one begins at").waitFor();
      }));

    for (const [fault, step, says] of [
      [
        "the model is busy",
        () => ({ status: 503, says: "3040: Capacity temporarily exceeded" }),
        "Our free AI is busy just now.",
      ],
      ["the relay can't be reached", null, "Our free AI can’t be reached just now."],
    ])
      test(`when ${fault}, one can try again`, () => {
        let broken = true;
        if (step) sites.model.when(`(${fault})`, () => (broken ? step() : null));
        // Before the page opens: on a slow computer a route that comes later is not always in force.
        const cutOff = (page) =>
          page.route(`${sites.addresses.relay}/**`, (route) => (broken ? route.abort() : route.continue()));
        return visit(
          name,
          WIDE,
          async (page) => {
            await ask(page, `${words} (${fault})`);
            await hear(page, says);
            const offered = await buttons(page);
            assert.deepEqual([offered[0], offered.includes("AI settings")], ["Try again", true]);
            assert.match(await page.locator("#ai").innerText(), OUT);
            broken = false;
            await page.locator("[data-agent-check=input]").focus(); // The press takes the focus from the box. Nothing may move at that moment.
            await press(page, "Try again");
            await answered(page, desk);
            assert.match(await page.locator("#ai").innerText(), ON);
          },
          step ? {} : { without: cutOff },
        );
      });

    // The organisers' check lets only the first request of a page through to a real AI: see Listening.begin().
    test("the desk asks our AI first, and nobody waits long for a listener that is slow", () =>
      visit(name, WIDE, async (page) => {
        const all = asked(page, { withListener: true }),
          typed = `${words} Please use one of your tools.`,
          slow = gate({ text: "NO" });
        sites.model.hears(typed, slow.step);
        await ask(page, typed);
        await answered(page, desk);
        const isListeners = all.map((text) => text.startsWith("The message:"));
        assert.deepEqual([isListeners[0], isListeners.filter(Boolean).length], [false, 1], all.join("\n"));
        slow.open();
      }));

    test("a sign that needs help now goes to no AI", () =>
      visit(name, PHONE, async (page) => {
        const sent = asked(page, { withListener: true });
        await ask(page, "My calf is swollen and it hurts");
        await page.getByRole("heading", { name: "Call 111 now" }).waitFor();
        assert.deepEqual(sent, []);
      }));

    test("when the listener hears one that our code has no words for, the page says whom to call, and the answer stands behind it", () =>
      visit(name, PHONE, async (page) => {
        const typed = `Grandma looks at us and says nothing. ${words}`,
          notice = page.locator("dialog.urgent[open]");
        sites.model.hears(typed, "NOW");
        await ask(page, typed);
        await notice.waitFor();
        assert.equal(await notice.getByRole("heading").innerText(), "Does somebody need help now?");
        assert.deepEqual(
          await notice.locator(".helplines a").evaluateAll((all) => all.map((one) => one.getAttribute("href"))),
          ["tel:999", "tel:111"],
        );
        await notice.getByRole("button", { name: "It is not happening now. Go on" }).click();
        await answered(page, desk);
        assert.deepEqual(
          [sites.model.heardAbout(typed).length, await page.locator("#guide .to-call").isVisible()],
          [1, false],
        );
      }));

    test("after the notice about wanting to die the words are theirs again, and only the same words once more get an answer", () =>
      visit(name, PHONE, async (page) => {
        const typed = `I give my cat away on Friday, then nobody has to bother with me. ${words}`,
          { open, step } = gate(),
          sent = asked(page);
        sites.model.hears(typed, "TALK");
        sites.model.when(typed, step);
        await ask(page, typed);
        await page.locator("dialog.urgent[open]").getByRole("button", { name: "Go on with this page" }).click();
        await page.waitForFunction(
          (typed) => document.activeElement.id === "guide-box" && document.activeElement.value === typed,
          typed,
        );
        const before = sent.length;
        open();
        await page.waitForTimeout(600);
        assert.deepEqual(
          [
            await page.locator("#guide .caption").isVisible(),
            await page.locator("#guide .to-call").isVisible(),
            sent.length,
          ],
          [false, true, before],
        );
        await page.keyboard.press("Enter");
        await answered(page, desk);
        assert.deepEqual(
          [sites.model.heardAbout(typed).length, await page.locator("#guide .to-call").isVisible()],
          [1, false],
        );
      }));

    test("a stop ends it, and nothing comes afterwards", () =>
      visit(name, WIDE, async (page) => {
        let go;
        const held = new Promise((resolve) => {
          go = resolve;
        });
        sites.model.when("Take your time.", async () => {
          await held;
          return null;
        });
        await ask(page, `${words} Take your time.`);
        await press(page, "Please stop");
        await page.locator("#guide .caption").waitFor({ state: "hidden" });
        go();
        await page.waitForTimeout(1200);
        assert.deepEqual([await page.locator("#guide .caption").isVisible(), new URL(page.url()).hash], [false, ""]);
      }));

    // The page once said that the AI is off, or that it is no longer used. Then the same AI got the words once more.
    test("whoever switches an AI off while it reads has switched it off", () =>
      visit(name, WIDE, async (page) => {
        const whileReading = async (typed, leave, says) => {
          const reading = gate();
          sites.model.when(typed, reading.step);
          const isAsked = page.waitForRequest(
            (request) => request.method() === "POST" && request.url().endsWith("/chat/completions"),
          );
          await ask(page, typed);
          await isAsked;
          await leave();
          reading.open();
          await page.waitForTimeout(1200);
          await hear(page, says);
          assert.equal(sites.model.askedAbout(typed).length, 1);
        };
        await setUpAnAi(page);
        await hear(page, "The AI guide is on:"); // now the settings have closed
        // The agents load again once an AI goes. On a slow line that takes a while, and the page once said nothing before.
        const agents = gate(),
          says = "The page no longer uses the AI on this computer.";
        await page.route("**/agent-manifest.json", async (route) => {
          await agents.step();
          await route.continue();
        });
        await whileReading(
          `${words} Take this slowly.`,
          async () => {
            await page.click("#ai");
            await press(page, "Stop using it");
            await page.getByRole("button", { name: "Stop using it" }).waitFor({ state: "detached" });
            await hear(page, says);
            await page.keyboard.press("Escape");
            agents.open();
          },
          says,
        );
        await whileReading(`${words} Take that slowly.`, () => goWithoutAi(page), "The AI is off.");
      }));
  });
