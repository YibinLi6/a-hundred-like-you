// The visit for somebody who can't see the page or can't use a mouse.

import test from "node:test";
import assert from "node:assert/strict";
import { atFocus, faultsByEar, hears, listen, tabTo } from "../helpers/ears.mjs";
import { gate } from "../helpers/model.mjs";
import { offer } from "../helpers/offers.mjs";
import { facts, THEIRS, visitWith } from "../helpers/visits.mjs";
import { caption, openPage, scene } from "../helpers/window.mjs";
import { answered } from "./walk.mjs";

const WORDS =
  "I live alone. I want to kneel in my garden again and sleep through the night. Is a new knee right for me?";
const SAME = "Before their new knee, # of 100 people said the same.";
const ADDING = `heading: Adding up ${facts.desks.text} hospitals`;
/** Where the buttons of an offer are, for whoever hears it somewhere else on the page. */
const YES = "To say yes or no, use the link “Skip to the guide” at the top of the page.";
/** The title of an answer that was counted before. It says as much as the sentence that comes after the counting. */
const KNEELING = `heading: ${facts.example.value} of 100 people like you could kneel down and get up again with little or no difficulty, about six months after a new knee. # if you count those who found it harder. # could not. Some never try it.`;

const GOALS = [
  { quote: "kneel in my garden again", question: "knee-kneel" },
  { quote: "sleep through the night", question: "knee-night" },
  { quote: "dance at a wedding", closest: ["knee-walk"] },
];
/** Where a phone has little room, some parts stand higher or lower than where they are read out. */
const SCENES = {
  "the first screen": { place: { scene: "arrive" }, elsewhere: ".aloft" }, // the message box comes first
  "the pictures": { place: { scene: "arrive", view: "pictures" }, elsewhere: ".foot" }, // always in sight
  "what was heard": { place: { scene: "heard" }, elsewhere: ".foot" },
  "a question about the visitor": { place: { scene: "about" }, elsewhere: ".ways" }, // the answers come first, and then the way back
  "an answer": { place: { scene: "answer", question: "knee-kneel" }, elsewhere: ".pain" }, // it stands with the other numbers
  "the pain": { place: { scene: "answer", view: "pain", question: "knee-kneel" }, elsewhere: ".next" },
  "what came back": { place: { scene: "answer", view: "found", refs: ["E01", "H01"], question: "knee-kneel" } },
  "what another team wrote": {
    place: { scene: "answer", view: "found", refs: ["H21", "reply:1"], question: "knee-kneel" },
    elsewhere: ".leaf-head p",
  }, // when a piece of advice is for: small, above its title
  "the sheet": { place: { scene: "sheet" }, elsewhere: ".takes" }, // its buttons are in the first window, and come when it has been read
};

/** Goes with the keys to every control there is, forwards and backwards. Each of them has to be in sight, with a ring around it. */
async function stopEverywhere(page, where) {
  await page.waitForFunction(() => !document.querySelector("dialog[open]")?.getAnimations().length); // it slides in
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
    [1280, 600],
  ]) {
    await page.setViewportSize({ width, height });
    for (const key of ["Tab", "Shift+Tab"]) {
      const stops = [],
        what = `${where}, ${key} at ${width} by ${height}`;
      do {
        await page.keyboard.press(key);
        stops.push(await atFocus(page));
      } while ((stops.at(-1) || stops.length < 3) && stops.length < 200);
      assert.equal(stops.at(-1), null, `${what}: it never comes to the end`);
      assert.deepEqual(
        stops.filter((stop) => stop?.faults.length),
        [],
        what,
      );
    }
  }
}

export function ears(world) {
  for (const [name, { place, elsewhere = "body body" }] of Object.entries(SCENES)) {
    test(`${name} makes sense line by line, and every control in it shows that it has the focus`, async (t) => {
      const kept = visitWith(place.scene === "arrive" && !place.view ? [] : GOALS, {
        cards: ["E01", "H01", "H21"],
        log: [THEIRS],
        told: [["alone", "I live alone"]],
      });
      if (name === "a question about the visitor") kept.visit.taps = [];
      const page = await openPage(t, world.sites, { width: 390, height: 844, kept, place });
      await scene(page, place.view ?? place.scene);
      if (name === "an answer") await answered(page);
      await page.waitForLoadState("networkidle");
      assert.deepEqual(await faultsByEar(page, elsewhere), []);
      await stopEverywhere(page, name);
    });
  }

  test("every control in a panel shows that it has the focus, and whoever closes it is back where they were", async (t) => {
    const asking = {
      // what the visitor writes > whom the guide wants to ask, and what for
      "Has anybody found out how to kneel again?": {
        panel: "request",
        tool: "evidence",
        input: { request: "What helps people kneel again after a new knee?" },
      },
      "It will be done in Derby. How did it go there?": {
        panel: "which",
        tool: "my_hospital_desk",
        input: { request: "How did kneeling go there?" },
      },
    };
    for (const [words, call] of Object.entries(asking))
      world.sites.model.when(words, ({ tools, last }) =>
        last.role === "user" && tools.includes(call.tool) ? call : null,
      );
    const page = await openPage(t, world.sites, {
      width: 390,
      height: 844,
      kept: visitWith(GOALS),
      place: SCENES["an answer"].place,
    });
    await answered(page);
    const panel = async (name, from) => {
      await page.locator(`dialog.${name}[open]`).waitFor();
      await stopEverywhere(page, name);
      await page.keyboard.press("Escape");
      await page.locator(`dialog.${name}`).waitFor({ state: "hidden" });
      assert.equal(
        await page.evaluate((from) => document.activeElement === document.querySelector(from), from),
        true,
        `after ${name}`,
      );
    };
    for (const [name, button] of [
      ["setup", "#ai"],
      ["asked", "#asked"],
    ]) {
      await page.locator(button).focus();
      await page.keyboard.press("Enter");
      await panel(name, button);
    }
    for (const [words, { panel: name }] of Object.entries(asking)) {
      await page.locator("#guide-box").focus();
      await page.keyboard.type(words);
      await page.keyboard.press("Enter");
      await panel(name, "#guide-box");
      await caption(page);
    }
  });

  test("how much is left of the free AI for today comes late, and pushes nothing that has the focus out of sight", async (t) => {
    const { open, step } = gate();
    const page = await openPage(t, world.sites, {
      width: 390,
      height: 844,
      kept: visitWith(GOALS),
      place: SCENES["an answer"].place,
      before: (page) =>
        page.route("**/v1/allowance", async (route) => {
          await step();
          await route.continue();
        }),
    });
    await answered(page);
    await page.locator("#ai").press("Enter");
    const button = page.getByRole("button", { name: "Sign in with OpenRouter" });
    await button.focus();
    const before = (await button.boundingBox()).y;
    open();
    await page.locator("dialog.setup", { hasText: "Of today's share" }).waitFor();
    const { y, height } = await button.boundingBox();
    assert.ok(before > 0 && y >= 0 && y + height <= 844, `it was at ${before}, and goes from ${y} to ${y + height}`);
  });

  test("a name says enough for somebody who hears nothing else: of how many, what a tap changes, and how to close it", async (t) => {
    const page = await openPage(t, world.sites, {
      width: 390,
      height: 844,
      kept: visitWith(GOALS),
      place: SCENES["an answer"].place,
    });
    await answered(page);
    const names = (selector) => page.locator(selector).evaluateAll((all) => all.map((one) => one.computedName));
    assert.deepEqual(await names("#answer .switch button"), [
      `People like you: ${facts.example.value} of 100`,
      `Everyone: ${facts["knee-kneel-everyone"].value} of 100`,
    ]);
    const phrases = await names("#answer .whom [data-trait]");
    assert.ok(phrases.length > 1 && phrases.every((name) => name.endsWith(", change this")), phrases.join(" | "));
    await page.locator('#answer .whom [data-trait="sex"]').press("Enter");
    await page
      .getByRole("dialog", { name: "Are you a woman or a man?" })
      .getByRole("button", { name: "Close" })
      .press("Enter");
    assert.equal(await page.evaluate(() => document.activeElement.computedName), "women, change this");
  });

  // The tables come late here, as on a slow line. The guide's long question has to wait until the number is said.
  test("at the second question, too, the number is said before the guide asks anything", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(GOALS, { told: [["alone", "I live alone"]] }),
      place: SCENES["an answer"].place,
      before: async (page) => {
        await listen(page);
        await page.route("**/bundles/knee-night.bin", async (route) => {
          await new Promise((goOn) => setTimeout(goOn, 1500));
          await route.continue();
        });
      },
    });
    await offer(page).waitFor();
    await page.waitForTimeout(1000);
    await page.evaluate(() => void globalThis.said.splice(0));
    await page.getByRole("button", { name: "Next: sleep" }).first().click();
    const spoken = await page.waitForFunction(() => {
      const lines = said.filter((line) => line.startsWith("says: "));
      return lines.length > 1 && lines;
    });
    assert.match((await spoken.jsonValue())[0], /^says: About six months after a new knee, \d+ of 100 people like you/);
  });

  // On a laptop the first button of an offer shows "What exactly?". Whoever listens needs a name that says where it leads.
  test("whoever is told of an offer finds a button that says how to get to a yes", async (t) => {
    const page = await openPage(t, world.sites, {
      width: 1280,
      height: 800,
      kept: visitWith(GOALS, { told: [["alone", "I live alone"]] }),
      place: SCENES["an answer"].place,
    });
    await offer(page).waitFor();
    const names = await offer(page)
      .getByRole("button")
      .evaluateAll((all) => all.filter((one) => one.checkVisibility()).map((one) => one.computedName));
    assert.ok(
      names.some((name) => /\b(yes|ask)\b/i.test(name)),
      names.join(", "),
    );
  });

  test("lines for ears only stand in whole words, or a screen reader would read letters", async (t) => {
    const page = await openPage(t, world.sites, {
      width: 360,
      height: 640,
      kept: visitWith(GOALS),
      place: SCENES["an answer"].place,
    });
    await answered(page);
    await page.locator(".voice > *").first().waitFor({ state: "attached" });
    assert.deepEqual(
      await page.evaluate(() => {
        const torn = [],
          texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT),
          range = document.createRange();
        const isForEars = (one) => one !== null && (one.offsetWidth === 1 || isForEars(one.parentElement));
        while (texts.nextNode()) {
          const {
            currentNode: text,
            currentNode: { parentElement: parent },
          } = texts;
          if (!text.data.trim() || !parent.checkVisibility() || !isForEars(parent)) continue;
          range.selectNodeContents(text);
          if (new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size > 1)
            torn.push(text.data.trim());
        }
        return torn;
      }),
      [],
    );
  });

  test("on a slow line whoever listens hears the number before the guide asks for anything, and gets from there to a yes", async (t) => {
    const slow = gate();
    t.after(slow.open);
    const page = await openPage(t, world.sites, {
      width: 390,
      height: 844,
      kept: visitWith(GOALS, { told: [["alone", "I live alone"]] }),
      place: SCENES["an answer"].place,
      async before(page) {
        await listen(page);
        await page.route("**/bundles/knee-night.bin", async (route) => {
          await slow.step();
          await route.continue().catch(() => {});
        });
      },
    });
    await offer(page).waitFor();
    assert.equal(
      await page.evaluate(() => [...document.body.children].filter((one) => one.checkVisibility()).at(-1).id),
      "guide",
      "at the end of the page are the buttons, not what was said last",
    );
    await page.locator("#answer .next .btn", { hasText: "Next: sleep" }).focus();
    await page.waitForTimeout(600);
    await page.evaluate(() => {
      globalThis.said.length = 0;
    });
    await page.keyboard.press("Enter");
    await page.waitForTimeout(2000);
    await hears(page, ADDING);
    slow.open();
    await hears(
      page,
      "says: About six months after a new knee, # of 100 people like you had no knee pain in bed at night, …",
      `says: You wrote “I live alone”. Shall I ask our two other websites? We send only these words. … ${YES}`,
    );

    await tabTo(page, "Skip to the guide", { back: true });
    await page.keyboard.press("Enter");
    await tabTo(
      page,
      /^(What exactly\?|Tips for living alone Ask our two other websites) Hear the words and say yes or no\.$/,
    );
    await page.keyboard.press("Enter");
    await page.waitForTimeout(800); // a tap in the first moment does not count (offers.js)
    await tabTo(page, "Ask both");
  });

  for (const words of ["My knee is bad and I have chest pain right now", "I can't go on like this and I want to die"]) {
    test(`the numbers to call can be reached with the keys: ${words}`, async (t) => {
      const page = await openPage(t, world.sites, { width: 390, height: 844, kept: visitWith([], { off: true }) });
      await page.locator("#say").fill(words);
      await page.keyboard.press("Enter");
      await page.locator("dialog.urgent[open]").waitFor();
      await stopEverywhere(page, "the notice");
    });
  }

  test("whoever writes German hears German: their words and the guide's are marked, so that no English voice reads them", async (t) => {
    const page = await openPage(t, world.sites, { before: listen });
    /** The languages of all words in the last element that fits. */
    const voices = (selector) =>
      page
        .locator(selector)
        .last()
        .evaluate((one) => {
          const texts = document.createTreeWalker(one, NodeFilter.SHOW_TEXT),
            all = new Set();
          while (texts.nextNode())
            if (/\p{L}{2}/u.test(texts.currentNode.data))
              all.add(texts.currentNode.parentElement.closest("[lang]").lang);
          return [...all];
        });
    await page.locator("#say").fill("Ich möchte wieder im Garten knien können. Es ist das Knie.");
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    assert.match(await caption(page), /^Ich habe /);
    await page.locator(".voice p", { hasText: "Ich habe " }).waitFor();
    for (const part of ["#heard .band q", "#guide .caption .sub", ".voice p"])
      assert.deepEqual(await voices(part), ["de"], part);
    assert.deepEqual(await voices("#heard .band p"), ["en", "de"], "what people were asked, and the same in German");
    await page.getByRole("button", { name: "Everything said so far" }).click();
    for (const who of ["visitor", "guide"]) assert.deepEqual(await voices(`.talk .by-${who} [dir=auto]`), ["de"], who);
  });

  test("what has the focus stays in sight when somebody goes by keys faster than the page draws", async (t) => {
    for (const [width, height] of [
      [390, 844],
      [1440, 900],
    ]) {
      const page = await openPage(t, world.sites, { width, height });
      await page.keyboard.press("Tab");
      await page.getByRole("link", { name: "How to ask us" }).focus(); // there is a drawing right above it
      await page.waitForTimeout(700);
      assert.deepEqual(await atFocus(page), { name: "How to ask us", faults: [] }, `at ${width} by ${height}`);
    }
  });

  test("what has the focus stays in sight when the guide's bar grows over it", async (t) => {
    // Both desks have answered about kneeling. Beside a letter that waits the guide would keep quiet.
    const page = await openPage(t, world.sites, {
      width: 1440,
      height: 900,
      kept: visitWith(GOALS, { told: [["alone", "I live alone"]], asked: ["knee-kneel"] }),
      place: SCENES["an answer"].place,
    });
    const button = page.locator("#weeks .calls summary");
    await button.waitFor();
    await page.keyboard.press("Tab");
    await button.evaluate((one) => {
      one.focus();
      scrollBy(
        0,
        one.getBoundingClientRect().bottom - document.getElementById("guide").getBoundingClientRect().top + 20,
      );
    });
    assert.deepEqual((await atFocus(page)).faults, []);
    await offer(page).waitFor();
    await page.waitForTimeout(300);
    assert.deepEqual((await atFocus(page)).faults, []);
  });

  for (const still of [true, false]) {
    test(`a whole visit with the keyboard alone, and what is read out on the way${still ? "" : ", when everything moves"}`, async (t) => {
      const page = await openPage(t, world.sites, {
        still,
        async before(page) {
          await listen(page);
          await page.addInitScript(() => {
            window.printed = 0;
            window.print = () => {
              window.printed += 1;
            };
          });
        },
      });
      /** Goes to a control, presses Enter, and hears these lines. */
      const press = async (name, lines, options) => {
        // The tables are there. Without them the page would say less, and later. After the tap that asks CiteGuard its
        // frame has come and gone, and the browser never calls the network idle again.
        if (options?.isLoaded) await page.waitForTimeout(1000);
        else await page.waitForLoadState("networkidle");
        await tabTo(page, name, options);
        await page.keyboard.press("Enter");
        await hears(page, ...lines);
        assert.notEqual(
          await page.evaluate(() => document.activeElement.localName),
          "body",
          `after "${name}" the focus is nowhere`,
        );
      };

      await tabTo(page, "What do you want to do again?");
      await page.keyboard.type(WORDS);
      await page.waitForLoadState("networkidle"); // or it would say first that the guide is still loading
      await page.keyboard.press("Enter");
      await hears(
        page,
        `heading: The guide is reading what you wrote: “${WORDS}”`,
        "heading: I heard two things",
        "says: Whether to have it is for you and your surgeon to decide. I heard “kneel in my garden again” and “sleep through the night”.",
      );
      await press("Yes, go on: 4 short questions", [
        "heading: Question 1 of 4. Can you kneel down and get up again now?",
      ]);
      await press("No, not at all", [
        `heading: “No, not at all.” ${SAME} Question 2 of 4. In the last four weeks, how often did knee pain bother you in bed at night?`,
      ]);
      await press("Every night", [
        `heading: “Every night.” ${SAME} Question 3 of 4. Do you consider yourself to have a disability?`,
      ]);
      await press("Yes", [`heading: “Yes.” ${SAME} Question 4 of 4. Are you a woman or a man?`]);
      await press("A woman", [
        ADDING,
        `says: About six months after a new knee, ${facts.example.value} of 100 people like you could kneel down and get up again with little or no difficulty. # if you count those who found it harder. # could not.`,
        `says: You wrote “I live alone”. Shall I ask our two other websites? We send only these words. The recovery desk: … The evidence desk: … ${YES}`,
      ]);
      // The offer still stands there when they come back, and is not said again. Neither is the number: the title has it.
      await press(/^And the pain\? Of everyone, \d+ of 100 /, [
        "heading: # of 100 people had less pain than before the operation, about six months after a new knee. For # it was the same, and # had more pain. …",
      ]);
      await press("Back to kneeling", [KNEELING]);
      await press("Skip to the guide", ["complementary: The guide"], { back: true });
      await page.route(`${world.sites.relay}/**`, async (route) => {
        await page.waitForTimeout(500);
        await route.continue();
      }); // so that there is something to wait for
      await press("Ask both", [
        "complementary: The guide",
        "says: Asking the recovery desk and the evidence desk",
        "heading: Two other websites have answered.",
        "says: The recovery desk says: … The evidence desk says: …",
        "says: The recovery desk asks: Do you have stairs at home?",
      ]);
      // Only their tap asks another team's tool about the studies.
      await press("Have another team's tool check these studies", [
        "paragraph: CiteGuard is looking.",
        "says: CiteGuard is looking.",
        "says: None of the # studies has been withdrawn. CiteGuard, another team's website, looked on # …",
      ]);
      await press(
        "Next: sleep",
        [
          ADDING,
          "says: About six months after a new knee, # of 100 people like you had no knee pain in bed at night, or only on one or two nights in four weeks. # if you count those who had it on some nights. # had it on most nights or every night.",
          `says: Shall I ask the evidence desk? It's one of our own websites. We send only these words. The evidence desk: … ${YES}`,
        ],
        { isLoaded: true },
      );
      await press("Make a page for my appointment", ["heading: For my appointment"]);
      // By way of their goals they come to the same answers once more. The offer that nobody has answered comes back in silence.
      await press("Change something", ["heading: I heard two things"]);
      await press("Yes, show me how it went", [KNEELING]);
      await press("Next: sleep", [
        "heading: # of 100 people like you had no knee pain in bed at night, or only on one or two nights in four weeks, about six months after a new knee. # if you count those who had it on some nights. # had it on most nights or every night.",
      ]);
      await press("Make a page for my appointment", ["heading: For my appointment"]);
      await press("Print", []);
      assert.equal(await page.evaluate(() => window.printed), 1);
    });
  }
}
