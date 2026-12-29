// What an unsure hand does twice: a double click where one was enough, two taps of a shaking finger,
// a key that is held down. It has to count once.

import assert from "node:assert/strict";
import test from "node:test";
import { handOn } from "../helpers/hands.mjs";
import { gate } from "../helpers/model.mjs";
import { offer, openSlips } from "../helpers/offers.mjs";
import { questions, visitWith } from "../helpers/visits.mjs";
import { caption, openPage, ready, scene, textOf, titleOf, write } from "../helpers/window.mjs";
import { answered } from "./walk.mjs";

const PHONE = { isMobile: true, hasTouch: true, width: 390, height: 844 };
/** Where somebody presses who has read what is there now, and the hand they do it with. */
async function reachFor(page, target, { isFinger }) {
  await page.waitForTimeout(1100);
  await target.evaluate((one) => one.scrollIntoViewIfNeeded()); // at once: a page that draws itself anew can put another button in its place
  const { x, y, width, height } = await target.boundingBox();
  return { place: { x: x + Math.min(width / 2, 60), y: y + height / 2 }, hand: await handOn(page, { isFinger }) };
}
/** Two taps in the same place, `gap` milliseconds apart. A slow finger needs 700, and by then something else can stand there. */
export async function tapTwice(page, target, gap = 700, { isFinger = true } = {}) {
  const { place, hand } = await reachFor(page, target, { isFinger });
  await hand.press(place, 0);
  await hand.press(place, gap);
}
const clickTwice = (page, target, gap) => tapTwice(page, target, gap, { isFinger: false });
/** Twice in the same place, whatever stands there by the second time. The next answer can stand where the last one was: nobody has read it sooner. */
const HANDS = {
  "a mouse": {
    options: {},
    twice: async (page, target) => {
      await page.waitForTimeout(700);
      await target.dblclick({ delay: 60 });
    },
  },
  "a finger": { options: PHONE, twice: (page, target) => tapTwice(page, target, 150) },
};
/** Twice in the same place, so slowly that a browser takes it for two. How slowly that is with a mouse, each computer has its own setting for. */
const SLOWLY = {
  "a slow second tap": { options: PHONE, twice: (page, target) => tapTwice(page, target) },
  "a second click after 400 ms": { options: {}, twice: (page, target) => clickTwice(page, target, 400) },
};
/** The same where the second one would send something, stop it, clear it or take it back. Nobody can have read that so soon, whatever they did in between. */
const CAREFULLY = {
  ...SLOWLY,
  "a second click after 850 ms": { options: {}, twice: (page, target) => clickTwice(page, target, 850) },
  "a slow second tap behind a push of the page": {
    options: PHONE,
    twice: async (page, target) => {
      const { place, hand } = await reachFor(page, target, { isFinger: true });
      await hand.press(place, 0);
      await hand.push({ x: 195, y: 300 }, 60, 200);
      await hand.press(place, 750);
    },
  },
};

/**
 * The same with each of these hands, one after the other. The model knows a request by its words, and here they are
 * the same: side by side, one hand would get the answer that waits for another.
 */
const inTurn = (hands, name, run) =>
  test(name, async (t) => {
    for (const [hand, how] of Object.entries(hands)) await t.test(hand, (t) => run(t, how));
  });

/** A hand that presses one thing and then another in the same place: `again` is when it does so, in milliseconds after the first time. */
const AGAIN = {
  "a finger": { options: PHONE, isFinger: true, again: 750 },
  "a mouse": { options: { width: 390, height: 844 }, isFinger: false, again: 600 },
};
const KNEEL = "knee-kneel",
  SLEEP = "knee-night";
/**
 * The pictures for the knee. At `place` stands the first of our two, and the other one when the page has gone on by `by`.
 * `hasCome` waits for that. `picked` waits for two presses, and says what is picked then.
 */
async function pictures(t, world, { options, isFinger }) {
  const page = await openPage(t, world.sites, options);
  await page.getByRole("button", { name: "My knee", exact: true }).press("Enter");
  await scene(page, "pictures");
  await page.evaluate(() => {
    window.presses = 0;
    addEventListener(
      "click",
      () => {
        window.presses += 1;
      },
      true,
    );
  });
  const middle = (id) =>
    page.locator(`.tile[data-id="${id}"]`).evaluate((tile) => {
      const { x, y, width, height } = tile.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    });
  const place = await middle(KNEEL),
    below = await middle(SLEEP);
  assert.equal(below.x, place.x, "they stand one below the other");
  return {
    page,
    place,
    by: below.y - place.y,
    hand: await handOn(page, { isFinger }),
    hasCome: () =>
      page.waitForFunction(
        ([id, { x, y }]) => document.elementFromPoint(x, y).closest(".tile")?.dataset.id === id,
        [SLEEP, place],
      ),
    picked: async () => {
      await page.waitForFunction(() => window.presses === 2);
      return page.locator('.tile[aria-pressed="true"]').evaluateAll((all) => all.map(({ dataset }) => dataset.id));
    },
  };
}

/** A visit in which the short questions are still to come. */
function withoutTaps(goals) {
  const kept = visitWith(goals);
  kept.visit.taps = [];
  return kept;
}

export function twice(world) {
  for (const [hand, { options, twice }] of Object.entries(HANDS)) {
    test(`somebody who does everything twice with ${hand} still gets what they chose`, async (t) => {
      const page = await openPage(t, world.sites, {
        ...options,
        before: (page) =>
          page.addInitScript(() => {
            window.printed = 0;
            window.print = () => {
              window.printed += 1;
            };
          }),
      });
      const button = (name) => page.getByRole("button", { name, exact: true }).first();
      await twice(page, button("My knee"));
      await scene(page, "pictures");
      await twice(page, page.locator('.tile[data-id="knee-kneel"]'));
      assert.equal(await page.locator('.tile[aria-pressed="true"]').count(), 1);
      await twice(page, button("Go on"));
      await scene(page, "about");
      const asked = [];
      while (await page.locator("#about:not([hidden])").count()) {
        asked.push(await titleOf(page));
        await twice(page, page.locator("#about .ballot button").first());
        await page.waitForFunction(
          (title) =>
            document.getElementById("about").hidden ||
            document.querySelector("#about h1").innerText.replace(/\s+/g, " ").trim() !== title,
          asked.at(-1),
        );
      }
      assert.deepEqual(asked, [
        questions.get("knee-kneel").nowQuestion,
        "Do you consider yourself to have a disability?",
        "Are you a woman or a man?",
      ]);
      await answered(page);
      await twice(page, button("Make a page for my appointment"));
      await scene(page, "sheet");
      assert.equal(await page.evaluate(() => window.printed), 0);
    });
  }

  for (const [name, { options, twice }] of Object.entries(SLOWLY))
    test(`${name} on an answer or on Skip this one leaves the next question open`, async (t) => {
      const page = await openPage(t, world.sites, {
        ...options,
        kept: withoutTaps(["knee-kneel", "knee-night"]),
        place: { scene: "about" },
      });
      await scene(page, "about");
      const at = () => textOf(page, "#about .nth");
      assert.equal(await at(), "1 of 4");
      await twice(page, page.locator("#about .ballot button").first());
      await page.waitForTimeout(500);
      assert.equal(await at(), "2 of 4");
      await twice(page, page.getByRole("button", { name: "Skip this one" }));
      await page.waitForTimeout(500);
      assert.equal(await at(), "3 of 4");
      await twice(page, page.getByRole("button", { name: "Back", exact: true }));
      await page.waitForTimeout(500);
      assert.equal(await at(), "2 of 4");
    });

  test("a slow second tap on Something else picks no goal", async (t) => {
    const page = await openPage(t, world.sites, {
      ...PHONE,
      kept: visitWith([{ quote: "sleep through the night", question: "knee-night" }]),
      place: { scene: "heard" },
    });
    await tapTwice(page, page.getByRole("button", { name: "Something else", exact: true }));
    await scene(page, "pictures");
    await page.waitForTimeout(300);
    assert.deepEqual(
      await page.locator('.tile[aria-pressed="true"]').evaluateAll((all) => all.map((one) => one.dataset.id)),
      ["knee-night"],
    );
  });

  for (const [name, how] of Object.entries(AGAIN)) {
    test(`whoever picks something, pushes the page on with ${name} and picks the next thing in the same place gets both`, async (t) => {
      const { hand, place, by, hasCome, picked } = await pictures(t, world, how);
      await hand.press(place, 0);
      await hand.push(place, by, 200);
      await hasCome();
      await hand.press(place, how.again);
      assert.deepEqual(await picked(), [KNEEL, SLEEP]);
    });

    test(`when the page has moved by itself, a second press with ${name} in the same place still belongs to the first`, async (t) => {
      const { page, hand, place, by, hasCome, picked } = await pictures(t, world, how);
      await hand.push(place, 40, -1000); // what they did before the first press says nothing about the second
      await hand.press(place, 0);
      await page.evaluate((by) => scrollBy({ top: by, behavior: "instant" }), by);
      await hasCome();
      await hand.press(place, how.again);
      assert.deepEqual(await picked(), [KNEEL]);
    });
  }

  test("a shaking finger that slips between two taps still picks what it has picked", async (t) => {
    const { hand, place, picked } = await pictures(t, world, AGAIN["a finger"]);
    await hand.press(place, 0);
    await hand.push(place, 20, 100);
    await hand.press(place, 450);
    assert.deepEqual(await picked(), [KNEEL]);
  });

  inTurn(
    CAREFULLY,
    "a second press on what the guide offers sends nothing that nobody has read, and stops nothing",
    async (t, { options, twice }) => {
      const desk = gate(),
        asked = "What should somebody who lives alone get ready before a new hip?";
      world.sites.model.when(asked, desk.step);
      t.after(desk.open);
      const page = await openPage(t, world.sites, {
        ...options,
        kept: visitWith(["hip-stairs"], { told: [["alone", "I live alone"]] }),
        place: { scene: "answer", question: "hip-stairs" },
      });
      await offer(page).waitFor();
      const isGoing = () => page.locator("#guide .doing").isVisible();
      if (!(await page.locator(".slips").isVisible())) {
        await twice(page, offer(page).locator(".what"));
        await page.waitForTimeout(500);
        assert.equal(await isGoing(), false, "it went out unread");
      }
      await openSlips(page);
      await twice(page, offer(page).locator(".yes"));
      await page.waitForTimeout(500);
      assert.equal(await isGoing(), true, "it was stopped");
      desk.open();
      await scene(page, "found");
      assert.equal(await page.locator("#found .sign h2").first().innerText(), "The recovery desk");
    },
  );

  test("a second tap on What exactly? sends nothing when it comes more than a second later, and one that comes after reading does", async (t) => {
    const page = await openPage(t, world.sites, {
      ...PHONE,
      height: 640,
      kept: visitWith(["hip-stairs"], { told: [["alone", "I live alone"]] }),
      place: { scene: "answer", question: "hip-stairs" },
    });
    await offer(page).waitFor();
    await tapTwice(page, offer(page).locator(".what"), 1200);
    await page.waitForTimeout(500);
    assert.equal(await offer(page).locator(".yes").isVisible(), true);
    assert.equal(await page.locator("#guide .doing").isVisible(), false, "it went out unread");
    await offer(page).locator(".yes").tap();
    await scene(page, "found");
  });

  test("a slow second tap on Start again clears nothing, and neither does Enter pressed twice", async (t) => {
    const page = await openPage(t, world.sites, {
      ...PHONE,
      kept: visitWith(["knee-kneel"]),
      place: { scene: "sheet" },
    });
    await scene(page, "sheet");
    const again = page.getByRole("button", { name: "Start again" }),
      still = async () => {
        await page.waitForTimeout(800);
        await scene(page, "sheet");
        assert.match(await textOf(page, "#sheet .paper"), /kneel/i);
      };
    await tapTwice(page, again);
    await still();
    await page.getByRole("button", { name: "Keep it" }).click();
    await again.focus();
    for (let i = 0; i < 2; i++) await page.keyboard.press("Enter");
    await still();
    assert.equal(
      await page.evaluate(() => document.activeElement.textContent),
      "This clears everything you said and tapped, and your sheet.",
    );
    // Whoever does want to clear it finds the first screen from its beginning, not where the sheet stood.
    await page.getByRole("button", { name: "Clear it" }).click();
    await scene(page, "arrive");
    await ready(page);
    assert.equal(await page.evaluate(() => scrollY), 0);
  });

  inTurn(
    CAREFULLY,
    "a second press on Send doesn't stop what the first one has sent",
    async (t, { options, twice }) => {
      const words = "Say that once more, please",
        said = "Kneeling is hard for many people."; // no question that the page answers by itself
      const { open, step } = gate({ text: said });
      world.sites.model.when(words, step);
      t.after(open);
      const page = await openPage(t, world.sites, {
        ...options,
        kept: visitWith(["knee-kneel"]),
        place: { scene: "answer", question: "knee-kneel" },
      });
      await answered(page);
      await write(page, words);
      await twice(page, page.locator('#guide [data-agent-check="send"]'));
      await page.waitForTimeout(500);
      assert.equal(await textOf(page, '#guide [data-agent-check="send"]'), "Please stop", "the guide is still at it");
      open();
      assert.match(await caption(page), new RegExp(`^${said}`));
    },
  );

  test("whoever knows the way goes on after 0.7 seconds with a mouse, and no click is lost", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: withoutTaps(["knee-kneel", "knee-night"]),
      place: { scene: "about" },
    });
    await scene(page, "about");
    for (let left = 4; left > 0; left -= 1) {
      const { x, y } = await page.getByRole("button", { name: "Skip this one" }).boundingBox();
      await page.mouse.click(x + 20, y + 20);
      await page.waitForTimeout(700);
    }
    await answered(page);
  });

  test("a quick hand that taps in one place after the other loses no tap", async (t) => {
    const page = await openPage(t, world.sites, {
      ...PHONE,
      kept: withoutTaps(["knee-kneel", "knee-night"]),
      place: { scene: "about" },
    });
    await scene(page, "about");
    const chosen = [];
    for (const [i, place] of [0, 3, 1, 0].entries()) {
      const button = page.locator("#about .ballot button").nth(place),
        { x, y, height } = await button.boundingBox();
      chosen.push(await button.innerText());
      await page.touchscreen.tap(x + 60, y + height / 2);
      if (i < 3)
        await page.waitForFunction(
          (next) => document.querySelector("#about .nth").textContent.startsWith(next),
          `${i + 2} `,
        );
    }
    await answered(page);
    const kept = await page.evaluate(() => JSON.parse(sessionStorage.getItem("hundred-visit")).visit.taps);
    assert.equal(kept.length, 4, `tapped ${chosen.join(", ")}: ${JSON.stringify(kept)}`);
  });

  test("words that go to the guide twice get their answer", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"]),
      place: { scene: "answer", question: "knee-kneel" },
    });
    await answered(page);
    const ways = {
      "tapped twice on Send": () => page.getByRole("button", { name: "Send", exact: true }).dblclick(),
      "Enter pressed twice": async () => {
        for (let i = 0; i < 2; i++) await page.keyboard.press("Enter");
      },
      "Enter held down": async () => {
        for (let i = 0; i < 5; i++) await page.keyboard.down("Enter");
        await page.keyboard.up("Enter");
      },
    };
    for (const [way, send] of Object.entries(ways)) {
      const words = `Say that once more, please (${way})`,
        said = "Kneeling is hard for many people."; // no question that the page answers by itself
      const { open, step } = gate({ text: said });
      world.sites.model.when(words, step);
      await write(page, words);
      await send();
      open();
      assert.match(await caption(page), new RegExp(`^${said}`), way);
    }
  });

  test("on our other websites a double click on Send counts once too", async (t) => {
    const page = await openPage(t, world.sites);
    await page.goto(`${world.sites.origins.evidence}/`);
    await page.locator('[data-agent-check="input"]').fill("kneeling");
    await page.evaluate(() => {
      window.sent = 0;
      document.addEventListener("submit", () => {
        window.sent += 1;
      });
    });
    await page.locator('[data-agent-check="send"]').dblclick();
    assert.equal(await page.evaluate(() => window.sent), 1);
  });
}
