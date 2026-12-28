// Experiment 4: a hospital makes its numbers up, and the page compares the regions before it adds them up. A big lie
// goes out and a small one doesn't, whichever region it comes from, and the page says both.

import assert from "node:assert/strict";
import { test } from "node:test";
import { inRoot, readJson } from "../../tools/files.mjs";
import { REGIONS } from "../../tools/regions.mjs";
import { load } from "../agents/helpers/source.mjs";
import { openPage, sites, skip, textOf, untilText } from "./helpers/page.mjs";

const world = sites();
const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));
const found = await readJson(inRoot("research", "results", "one_liar.json"));
const { ATTACK } = await load("sites/main/check/js/example.js");
const { APART, canCompare, FEWEST_REGIONS, TIMES } = await load("shared/count/compare.js");
const { ENOUGH_PEOPLE } = await load("kit/lib/answer.js");
const { theRegion } = await load("sites/main/check/js/words.js");

const says = (page, words, timeout) => untilText(page, "#hospital [data-aloud]", words, timeout);
// With a key, because a second click in the same place comes too soon here: it counts as one of an unsure hand (shared/ui/once.js).
const press = (page, name) =>
  page.locator("#hospital [data-regions] button", { has: page.locator(`.name:text-is("${name}")`) }).press("Enter");
const go = (page) => page.locator("#hospital [data-lie]").press("Enter");
/** "36 of 100 from 156 people" as 36. */
const figure = async (page, name) => Number(/^(\d+) of 100 /.exec(await textOf(page, `#hospital [data-${name}]`))[1]);
/** Every region with the figure that is left without it, and whether a stamp lies on it. */
const regions = (page) =>
  page
    .locator("#hospital [data-regions] button")
    .evaluateAll((all) =>
      all.map((button) => ({
        name: button.querySelector(".name").textContent,
        without: Number(button.querySelector("b").textContent),
        stamp: button.querySelector(".stamp").textContent,
        pressed: button.getAttribute("aria-pressed"),
      })),
    );
async function open(t, options) {
  const page = await openPage(t, world.site, { hash: "#hospital", ...options });
  await page.waitForSelector("#hospital [data-lie]:not(.soon)");
  return page;
}

test(
  "the example is the attack on our own desks, and its three figures are those of our research",
  { skip },
  async (t) => {
    const {
      question,
      group,
      its_lie: { region },
      at_most: most,
    } = found.the_lie_of_the_review;
    assert.deepEqual(ATTACK, { goal: question, visitor: group, region });
    const page = await open(t),
      { name } = REGIONS.find(({ id }) => id === region);
    assert.equal(await figure(page, "true"), facts["liar-truth"].value);
    for (const place of ["lied", "says"])
      assert.ok(await page.locator(`#hospital [data-${place}]`).isHidden(), "before the lie there is one figure");
    await go(page);
    await says(page, `So the page leaves ${theRegion(name)} out, and says so.`);
    assert.equal(await figure(page, "lied"), facts["liar-told"].value);
    assert.equal(await figure(page, "says"), facts["liar-found"].value);
    assert.match(
      await textOf(page, "#hospital [data-sentence]"),
      new RegExp(
        `^The ${name} is left out, because its figures don't fit: .* ${facts["liar-found"].value} of 100 in all other regions together\\. Only the other eight regions are counted\\.$`,
      ),
    );
    await go(page);
    await says(page, "so nobody notices.");
    const small = await figure(page, "says");
    assert.equal(small, await figure(page, "lied"), "the page believes it");
    assert.ok(small > facts["liar-truth"].value + 10 && small <= most, `${small}`);
  },
);

test(
  "whichever region lies: the big lie goes out, the smaller one gets through, and then it is the truth again",
  { skip },
  async (t) => {
    const page = await open(t),
      truth = await regions(page);
    assert.deepEqual(
      truth.map(({ name }) => name),
      REGIONS.map(({ name }) => name),
    );
    assert.ok(truth.every(({ stamp, pressed }) => stamp === "" && pressed === "false"));
    for (const { id, name } of REGIONS) {
      await press(page, name);
      await says(page, `So the page leaves ${theRegion(name)} out, and says so.`);
      const lied = await regions(page),
        own = lied.find((region) => region.name === name);
      assert.deepEqual(
        lied.filter(({ stamp }) => stamp).map(({ name, stamp }) => `${name} ${stamp}`),
        [`${name} left out`],
      );
      assert.equal(
        own.without,
        truth.find((region) => region.name === name).without,
        "without the liar it is the figure of the others, as before",
      );
      assert.equal(await figure(page, "says"), own.without);
      assert.ok(
        lied.every(({ without }) => without === own.without || without > 90),
        "no other region changes it like that",
      );
      await go(page);
      await says(page, new RegExp(`^A hospital in ${theRegion(name)} makes up only .* so nobody notices\\.$`));
      assert.deepEqual(
        (await regions(page)).filter(({ stamp }) => stamp).map(({ name, stamp }) => `${name} ${stamp}`),
        [`${name} lies`],
      );
      const [small, most] = [await figure(page, "says"), found.the_lie_of_the_review.by_region.up[id]];
      assert.ok(small <= most && small >= most - 3, `${name}: ${small}, and the research says ${most} at most`);
      assert.ok(await page.locator("#hospital [data-sentence]").isHidden());
      await go(page);
      await says(page, "Press the button and see what becomes of the figure.");
      assert.deepEqual(await regions(page), truth);
    }
  },
);

test(
  "pressed again, a region tells the truth, and another one that is pressed lies in its place",
  { skip },
  async (t) => {
    const page = await open(t);
    await press(page, "London");
    await says(page, "leaves London out");
    await press(page, "South East");
    await says(page, "leaves the South East out");
    assert.deepEqual(
      (await regions(page)).filter(({ pressed }) => pressed === "true").map(({ name }) => name),
      ["South East"],
    );
    await press(page, "South East");
    await says(page, "Press the button and see what becomes of the figure.");
    assert.equal(await textOf(page, "#hospital [data-lie]"), "Let a hospital lie");
  },
);

test("with movement it is one press and ten seconds, in the order in which one can follow it", { skip }, async (t) => {
  const page = await open(t, { still: false });
  await page.evaluate(() => {
    const status = document.querySelector("#hospital [data-status]");
    globalThis.said = [];
    new MutationObserver(() => globalThis.said.push({ at: performance.now(), text: status.textContent })).observe(
      status,
      { childList: true, characterData: true, subtree: true },
    );
  });
  const pressed = await page.evaluate(() => {
    document.querySelector("#hospital [data-lie]").click();
    return performance.now();
  });
  await says(page, "So the page leaves the North East out, and says so.");
  const said = await page.evaluate(() => globalThis.said);
  assert.deepEqual(
    said.map(({ text }) => /In truth that region has|one at a time|leaves the North East out/.exec(text)?.[0]),
    ["In truth that region has", "one at a time", "leaves the North East out"],
  );
  const seconds = (said.at(-1).at - pressed) / 1000;
  assert.ok(seconds > 4 && seconds < 10, `${seconds.toFixed(1)} seconds`);
});

test(
  "whoever presses while the page compares sees at once what comes of it, and a double click counts once",
  { skip },
  async (t) => {
    const page = await open(t, { still: false });
    await page.locator("#hospital [data-lie]").dblclick();
    await untilText(page, "#hospital [data-status]", "one at a time");
    assert.match(
      await page.locator("#hospital [data-aloud]").textContent(),
      /^A hospital in the North East makes up [\d,]+ good results\. In truth /,
      "it is not over yet",
    );
    await go(page);
    await says(page, "So the page leaves the North East out, and says so.", 1000);
    assert.equal(await textOf(page, "#hospital [data-lie]"), "Now a smaller lie");
  },
);

/** Keeps in `heard` what is said aloud: { text, at }. */
const listen = (page) =>
  page.evaluate(() => {
    globalThis.heard = [];
    const aloud = document.querySelector("#hospital [data-aloud]");
    new MutationObserver(() => globalThis.heard.push({ text: aloud.textContent, at: performance.now() })).observe(
      aloud,
      { childList: true, characterData: true, subtree: true },
    );
  });

test(
  "whoever listens hears at once what is made up, and what comes of it when the page has compared",
  { skip },
  async (t) => {
    const page = await open(t, { still: false });
    await listen(page);
    const pressed = await page.evaluate(() => {
      document.querySelector("#hospital [data-lie]").click();
      return performance.now();
    });
    await says(page, "leaves the North East out");
    const [lie, outcome, ...more] = await page.evaluate(() => globalThis.heard);
    assert.match(lie.text, /^A hospital in the North East makes up [\d,]+ good results\. In truth /);
    assert.ok(lie.at - pressed < 500, `${Math.round(lie.at - pressed)} ms after the press`);
    assert.match(outcome.text, /leaves the North East out, and says so\.$/);
    assert.deepEqual(more, []);
    await go(page);
    await says(page, "so nobody notices.");
    await page.evaluate(() => {
      globalThis.heard.length = 0;
    });
    await go(page);
    await says(page, "Press the button and see what becomes of the figure.");
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => globalThis.heard.length), 1, "the truth is there at once, and is said once");
  },
);

test("while the page compares, nothing on it moves up or down", { skip }, async (t) => {
  for (const [width, height] of [
    [1366, 650],
    [1180, 820],
    [390, 844],
  ]) {
    const page = await open(t, { width, height, still: false });
    const places = () =>
      page.evaluate(() => {
        const { top } = document.querySelector("#hospital").getBoundingClientRect();
        return [".thrice", "#without-one", ".regions"].map((one) =>
          Math.round(document.querySelector(`#hospital ${one}`).getBoundingClientRect().top - top),
        );
      });
    const before = await places();
    const stays = async (words) => {
      await untilText(page, "#hospital [data-status]", words);
      assert.deepEqual(await places(), before, `${width} x ${height}: ${words}`);
    };
    await go(page);
    await stays("In truth that region has");
    await stays("one at a time");
    await go(page); // what comes of it, at once
    await stays("and says so.");
    await go(page);
    await stays("In truth that region has");
    await go(page);
    await stays("so nobody notices.");
    await go(page);
    await stays("Press the button and see what becomes of the figure.");
  }
});

test("by keyboard, and what is said aloud is said once", { skip }, async (t) => {
  const page = await open(t);
  await listen(page);
  await page.locator("#hospital [data-lie]").focus();
  for (let i = 0; i < 7; i += 1) await page.keyboard.press("Tab");
  assert.match(
    await page.evaluate(() => document.activeElement.textContent),
    /^London: without it \d+ of 100\. Let a hospital there lie\.$/,
  );
  await page.keyboard.press("Enter");
  await says(page, "leaves London out");
  assert.equal(await page.evaluate(() => globalThis.heard.length), 1);
});

test("nothing of it leaves the page", { skip }, async (t) => {
  const page = await open(t);
  await page.waitForLoadState("networkidle");
  let before = -1; // on a slow computer another experiment can still be fetching its files
  while (before !== world.site.asked.length) {
    before = world.site.asked.length;
    await page.waitForTimeout(2_000);
  }
  await go(page);
  await says(page, "leaves the North East out");
  await go(page);
  await says(page, "nobody notices");
  assert.deepEqual(world.site.asked.slice(before), []);
});

/** Takes the sums of some regions away until the test is over. */
function without(t, names) {
  const addresses = names.map((id) => `${world.site.origins.desks[id]}/bundles/${ATTACK.goal}.bin`);
  for (const address of addresses) world.site.faults.set(address, 503);
  t.after(() => addresses.forEach((address) => world.site.faults.delete(address)));
}

test("if the example's region can't be reached, a hospital in the first one that can lies", { skip }, async (t) => {
  without(t, [ATTACK.region]);
  const page = await open(t, { expected: /503/ }),
    there = REGIONS.filter(({ id }) => id !== ATTACK.region);
  assert.deepEqual(
    (await regions(page)).map(({ name }) => name),
    there.map(({ name }) => name),
  );
  await go(page);
  await says(page, `So the page leaves ${theRegion(there[0].name)} out, and says so.`);
  assert.match(await textOf(page, "#hospital [data-says]"), /in seven regions$/);
});

test("where there are too few regions to compare, the page says so and shows nothing", { skip }, async (t) => {
  assert.equal(canCompare(FEWEST_REGIONS), false);
  without(
    t,
    REGIONS.slice(FEWEST_REGIONS).map(({ id }) => id),
  );
  const page = await openPage(t, world.site, { hash: "#hospital", expected: /503/ });
  await untilText(
    page,
    "#hospital [data-status]",
    "Too few regions can be reached right now to compare them. Check your connection and load the page again.",
  );
  assert.ok(await page.locator("#hospital .court").isHidden());
  assert.ok(await page.locator("#hospital [data-lie]").isDisabled());
});

test(
  "what the page says about the comparison is what the code does, and what the research found",
  { skip },
  async (t) => {
    const page = await openPage(t, world.site, { hash: "#compare" });
    await untilText(page, "#compare", new RegExp(`allows ${Math.round(APART * 100)} points more on each side`));
    const text = await textOf(page, "#compare");
    assert.equal(TIMES, 2);
    assert.ok(text.includes("no region can have more than twice as many people in a group as all the others together"));
    assert.equal(FEWEST_REGIONS + 1, 6);
    assert.ok(text.includes("It takes six to compare them."));
    assert.ok(text.includes(`The page starts with groups of ${ENOUGH_PEOPLE} people or more.`));
    const {
      left_out: out,
      closest: [closest],
    } = found.honest_regions;
    assert.ok(
      Object.values(out).every((regions) => regions === 0) && Object.keys(out).length === 5,
      "not one honest region goes out",
    );
    assert.deepEqual([closest.region, closest.question], ["west-midlands", "knee-kneel"]);
    assert.ok(text.includes("The closest is the West Midlands, for kneeling."));
    const [one, two] = [found.one_lying_desk, found.two_lying_desks];
    for (const [points, words] of [
      [two["for 50 of 100 visitors at most"], "no more than # points for half of all visitors"],
      [two.most, "At worst it is #."],
      [one.by_people_in_the_group["30 to 99"].most, "by up to # points"],
    ])
      assert.ok(text.includes(words.replace("#", Math.round(points))), words);
    const note = await textOf(page, "#hospital .note");
    assert.ok(
      note.includes(
        `by no more than ${facts["liar-points-half"].text} points. At worst it is ${facts["liar-points-most"].text}, and more in small groups.`,
      ),
      note,
    );
    assert.doesNotMatch(`${text} ${note}`, /always|never|every lie|any lie/i, "nobody promises that a lie is noticed");
  },
);
