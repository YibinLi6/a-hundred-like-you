// The regions are compared with each other before they are added up. With the tables of today that changes nothing.
// If a desk lies, its region goes out, and if it lies as well as the rule lets it, the figure moves as far as
// research/one_liar.py says.

import assert from "node:assert/strict";
import { before, test } from "node:test";
import { answerFrom, ENOUGH_PEOPLE, ofHundred } from "../../kit/lib/answer.js";
import { layoutOf } from "../../kit/lib/layout.js";
import { APART, canCompare, FEWEST_REGIONS, fitIn, howFarOff, TIMES } from "../../shared/count/compare.js";
import { Count, widened } from "../../shared/count/count.js";
import { answerOf, together } from "../../shared/count/regions.js";
import { sayAnswer } from "../../shared/count/say.js";
import { inRoot, readJson } from "../../tools/files.mjs";
import { load } from "../agents/helpers/source.mjs";
import { NEEDS_DATA, World } from "./world.mjs";

const { bigLie, smallLie } = await load("sites/main/check/js/liar.js"); // the desk that lies on "Check our work"
const skip = NEEDS_DATA;
const found = await readJson(inRoot("research", "results", "one_liar.json"));
const { questions, traits } = await readJson(inRoot("shared", "catalogue", "catalogue.json"));

let count;
const tables = new Map();
before(async () => {
  if (skip) return;
  const world = await World.open();
  count = await Count.open({ base: "http://main.test/", fetch: world.fetch });
  for (const { id } of questions) tables.set(id, await count.table(id));
});

/** Every way to answer these questions about oneself, and to leave some out. */
const everybody = (question) =>
  question.traits.reduce(
    (all, trait) =>
      all.flatMap((about) => [
        about,
        ...traits[trait].bins.filter((bin) => bin !== "?").map((bin) => ({ ...about, [trait]: bin })),
      ]),
    [{}],
  );
const sum = (regions) => regions[0].counts.map((_, cell) => regions.reduce((all, { counts }) => all + counts[cell], 0));
const headline = ({ everyone, steps, chosen }) => ofHundred((steps[chosen] ?? everyone).share);
/** What the page would say if it believed every region. */
const believed = (layout, regions, about) => headline(answerFrom(layout, sum(regions), about));

const {
  question: REVIEWED,
  group: VISITOR,
  of_100: TRUE,
  its_lie: LIE,
  by_region: FURTHEST,
} = found.the_lie_of_the_review;

test("the rule is the one that the research chose", () => {
  assert.deepEqual([100 * APART, ENOUGH_PEOPLE, TIMES, FEWEST_REGIONS], Object.values(found.rule));
});

test("today every region fits, and every figure is the one from all nine together", { skip }, () => {
  let small = 0;
  for (const question of questions) {
    const { layout, counts, regions } = tables.get(question.id),
      all = sum(regions);
    assert.ok(
      regions.every(({ ok }) => ok),
      question.id,
    );
    assert.deepEqual(counts, all, question.id);
    for (const about of everybody(question)) {
      const { everyone, steps, chosen } = answerFrom(layout, all, about),
        now = count.answer(question.id, about);
      assert.deepEqual(
        [now.everyone, now.steps, now.chosen],
        [widened(everyone, question.id), steps.map((step) => widened(step, question.id)), chosen],
        `${question.id} ${JSON.stringify(about)}`,
      );
      assert.deepEqual(
        [now.regions, now.desks],
        [
          { answered: 9, asked: 9, compared: true, leftOut: [] },
          regions.reduce((desks, region) => desks + region.desks, 0),
        ],
      );
      small += steps.filter(({ people }) => people < ENOUGH_PEOPLE).length;
    }
  }
  assert.ok(small > 0, "some groups are smaller than the ones that the page starts with, and all of them are offered");
});

test("the closest regions are the ones that the research found, and as close", { skip }, () => {
  const used = [...tables]
    .flatMap(([id, { layout, regions }]) => howFarOff(layout, regions).map((off, i) => [id, regions[i].id, off]))
    .sort((one, other) => other[2] - one[2]);
  assert.equal(used.length, found.honest_regions.pairs_of_region_and_question);
  for (const [i, { question, region, room_used: off }] of found.honest_regions.closest.entries()) {
    assert.deepEqual([used[i][0], used[i][1], Math.round(100 * used[i][2]) / 100], [question, region, off]);
  }
});

test("the lie from the attack on our desks is noticed, whichever region tells it", { skip }, () => {
  const { question, layout, regions } = tables.get(REVIEWED);
  for (const liar of regions) {
    const lied = bigLie(layout, regions, liar, VISITOR),
      table = together(question, layout, lied),
      answer = answerOf(table, VISITOR);
    assert.deepEqual(
      table.regions.filter(({ ok }) => !ok).map(({ id, reason, people }) => [id, reason, people]),
      [[liar.id, "apart", 0]],
    );
    assert.deepEqual(
      table.counts,
      sum(regions.filter((region) => region !== liar)),
      "the figure is counted without it",
    );
    assert.equal(answer.regions.answered, 8);
    assert.ok(Math.abs(headline(answer) - TRUE) <= 6, `${headline(answer)} without ${liar.id}`);
    assert.ok(believed(layout, lied, VISITOR) >= 90);
    if (liar.id === LIE.region)
      assert.deepEqual([believed(layout, lied, VISITOR), headline(answer)], [LIE.without_the_rule, LIE.with_the_rule]);
  }
});

test(
  "a region that is out says where it doesn't fit: for these people, for some others, or not in a figure",
  { skip },
  () => {
    const { question, layout, regions } = tables.get(REVIEWED),
      liar = regions.find(({ id }) => id === LIE.region);
    const table = together(question, layout, bigLie(layout, regions, liar, VISITOR)),
      said = (about) => sayAnswer(question, answerOf(table, about)).regions;
    assert.equal(
      said(VISITOR),
      `The North East is left out, because its figures don't fit: more than 99 of 100 there, ${LIE.with_the_rule} of 100 in all other regions together. Only the other eight regions are counted.`,
    );
    assert.equal(
      said({ now: "4" }),
      `The North East is left out, because its figures for some people don't fit: more than 99 of 100 there, ${LIE.with_the_rule} of 100 in all other regions together. Only the other eight regions are counted.`,
    );
    assert.equal(
      said({ now: "0", disability: "no" }).match(/there, (\d+) of 100/)[1],
      `${headline(answerOf(table, { now: "0", disability: "no" }))}`,
      "each group with its own figures",
    );

    // Three times as many people as in all other regions, spread like theirs: every share is right.
    const others = regions.filter((region) => region !== liar),
      copied = { ...liar, counts: sum(others).map((people) => 3 * people) };
    const crowd = answerOf(
      together(
        question,
        layout,
        regions.map((region) => (region === liar ? copied : region)),
      ),
      VISITOR,
    );
    assert.equal(
      sayAnswer(question, crowd).regions,
      "The North East is left out, because its numbers don't fit those of all other regions. Only the other eight regions are counted.",
    );
  },
);

test(
  "a desk that knows the rule moves the figure as far as the research says, and no region goes out",
  { skip },
  () => {
    const { question, layout, regions } = tables.get(REVIEWED);
    for (const [way, good] of [
      ["up", true],
      ["down", false],
    ]) {
      const reached = Object.fromEntries(
        regions.map((liar) => {
          const answer = answerOf(together(question, layout, smallLie(layout, regions, liar, VISITOR, good)), VISITOR);
          assert.deepEqual(answer.regions.leftOut, [], `${liar.id}, ${way}`);
          return [liar.id, headline(answer)];
        }),
      );
      for (const [id, share] of Object.entries(FURTHEST[way]))
        assert.ok(Math.abs(reached[id] - share) <= 1, `${id}, ${way}: ${reached[id]}, and in the research ${share}`);
      assert.equal(
        good ? Math.max(...Object.values(reached)) : Math.min(...Object.values(reached)),
        good ? found.the_lie_of_the_review.at_most : found.the_lie_of_the_review.at_least,
      );
    }
  },
);

test("two regions that lie the same way are both found, the one that is furthest off first", { skip }, () => {
  const { question, layout, regions } = tables.get("knee-kneel"),
    visitor = { now: "0", disability: "yes", sex: "woman" };
  const [first, second] = ["south-west", "london"].map((id) => regions.find((region) => region.id === id));
  const lied = bigLie(layout, bigLie(layout, regions, first, visitor), second, visitor),
    answer = answerOf(together(question, layout, lied), visitor);
  assert.deepEqual(answer.regions.leftOut.map(({ id }) => id).sort(), ["london", "south-west"]);
  assert.match(
    sayAnswer(question, answer).regions,
    /^London is left out, because .* The South West is left out, because .* Only the other seven regions are counted\.$/,
  );
});

test(
  "one more region than have to stay can be compared, and with fewer the page says that nobody can tell",
  { skip },
  () => {
    const { question, layout, regions } = tables.get(REVIEWED),
      liar = regions.find(({ id }) => id === LIE.region);
    const lied = bigLie(layout, regions, liar, VISITOR),
      only = (most) => {
        let left = most;
        return answerOf(
          together(
            question,
            layout,
            lied.map((region) =>
              region.id === liar.id || left-- > 0
                ? region
                : { ...region, ok: false, reason: "late", people: 0, counts: undefined },
            ),
          ),
          VISITOR,
        );
      };
    const six = only(5),
      five = only(4);
    assert.deepEqual(
      [six.regions.leftOut.filter(({ reason }) => reason === "apart").map(({ id }) => id), six.regions.compared],
      [[liar.id], false],
      "five are left, and those can't be compared any more",
    );
    assert.deepEqual(
      [five.regions.leftOut.some(({ reason }) => reason === "apart"), five.regions.compared],
      [false, false],
    );
    assert.ok(headline(five) > 90, "nothing holds the lie up");
    assert.match(
      sayAnswer(question, five).regions,
      /The other five regions answered\. With so few regions, nobody can see if one is wrong\.$/,
    );
    assert.deepEqual([canCompare(5), canCompare(6)], [false, true]);
  },
);

test("a small group is offered only if no region stands out in it", { skip }, () => {
  let checked = 0;
  for (const question of questions) {
    const { layout, regions } = tables.get(question.id);
    for (const about of everybody(question)) {
      const { steps } = count.answer(question.id, about),
        small = steps.findIndex(({ people }) => people < ENOUGH_PEOPLE);
      if (small < 1 || checked > 20) continue;
      checked += 1;
      const { match } = steps[small],
        liar = regions[checked % 9],
        told = bigLie(layout, regions, liar, match);
      if (together(question, layout, told).regions.some(({ ok }) => !ok)) continue; // it shows in a larger group, too
      const answer = answerOf(together(question, layout, told), about);
      assert.ok(!fitIn(layout, told, match));
      assert.ok(
        !answer.steps.some(
          (step) =>
            step.people < ENOUGH_PEOPLE && Object.keys(match).every((trait) => step.match[trait] === match[trait]),
        ),
        `${question.id} ${JSON.stringify(match)}`,
      );
    }
  }
  assert.ok(checked > 20);
});

test("noise that takes a sum below nobody doesn't put an honest region out", () => {
  const layout = { levels: ["no", "yes"], counted: [1], others: [[0]], traits: [], size: 2 },
    region = (...counts) => ({ counts, noise: 10 });
  // Everybody at all six said yes, forty at each. The rest is noise, none of it more than one and a half times the usual.
  const off = howFarOff(layout, [...Array.from({ length: 5 }, () => region(-15, 40)), region(15, 40)]);
  assert.ok(
    off.every((one) => one <= 1),
    off.join(", "),
  );
});

test("where the desks add noise, the range of chance is wider, so honest regions stay in", () => {
  const catalogue = { traits: { now: { bins: ["0", "1", "?"] } } },
    question = { id: "made-up", traits: ["now"], levels: ["0", "1"], counted: ["1"] };
  const layout = layoutOf(catalogue, question),
    region = (id, counts, noise) => ({
      id,
      name: id,
      desks: 3,
      ok: true,
      people: counts.reduce((all, one) => all + one),
      noise,
      counts,
    });
  const nine = (noise, odd) =>
    together(
      question,
      layout,
      Array.from({ length: 9 }, (_, i) => region(`r${i}`, i ? [12, 8, 30, 30, 2, 2] : odd, noise)),
    );
  const odd = [12, 68, 30, 30, 2, 2]; // sixty people more in one square
  assert.deepEqual(
    nine(0, odd)
      .regions.filter(({ ok }) => !ok)
      .map(({ id }) => id),
    ["r0"],
    "without noise that can't be chance",
  );
  assert.ok(
    nine(30, odd).regions.every(({ ok }) => ok),
    "with noise of thirty people it can",
  );
  assert.ok(
    nine(30, [12, 8, 30, -40, -2, 2]).regions.every(({ counts }) => counts.length === layout.size),
    "less than nobody in a square breaks nothing",
  );
});

test(
  "a desk that publishes a lie passes every check of the files, and then its region goes out",
  { skip },
  async () => {
    const world = await World.open(),
      { layout, regions } = tables.get(REVIEWED),
      liar = regions.find(({ id }) => id === LIE.region);
    const wanted = bigLie(layout, regions, liar, VISITOR).find(({ id }) => id === liar.id).counts;
    await world.lie(liar, REVIEWED, wanted);
    const heard = [],
      fooled = await Count.open({ base: "http://main.test/", fetch: world.fetch });
    await fooled.table(REVIEWED, { onRegion: ({ id, ok, reason, people }) => heard.push([id, ok, reason, people]) });
    assert.deepEqual(
      heard.filter(([id]) => id === liar.id),
      [
        [liar.id, true, undefined, liar.people],
        [liar.id, false, "apart", 0],
      ],
      "first it is in, like all others, and then it is out",
    );
    assert.equal(heard.length, 10, "nobody else is told twice");
    assert.deepEqual(
      fooled.answer(REVIEWED, VISITOR),
      answerOf(together(tables.get(REVIEWED).question, layout, bigLie(layout, regions, liar, VISITOR)), VISITOR),
    );
    assert.deepEqual(fooled.byRegion(REVIEWED, VISITOR).length, 8);

    heard.length = 0;
    await fooled.table(REVIEWED, { again: false, onRegion: ({ id, ok }) => heard.push([id, ok]) });
    assert.deepEqual(
      heard,
      regions.map(({ id }) => [id, id !== liar.id]),
      "whoever asks later hears only how it ended",
    );
  },
);
