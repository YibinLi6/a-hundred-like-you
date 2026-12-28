// How far chance alone can move a hospital's figure. A range that is too narrow would tell a hospital
// that it stands out when it does not, so it is held against another program's numbers, for few people
// and near 0 and 100, too.

import assert from "node:assert/strict";
import { test } from "node:test";
import { ofHundred } from "../../kit/lib/answer.js";
import { sayChance } from "../../shared/count/say-chance.js";
import { besideChance, chances, reach } from "../../sites/desk/js/page/build/chance.mjs";

/** scipy.stats.binom.interval: people, share, then where 95 of 100 and where 998 of 1,000 lie. */
const SCIPY = [
  [30, 0.5, 10, 20, 7, 23],
  [30, 0.02, 0, 2, 0, 4],
  [30, 0.98, 28, 30, 26, 30],
  [35, 0.004, 0, 1, 0, 2],
  [31, 0.9995, 31, 31, 30, 31],
  [50, 0.73, 30, 42, 26, 45],
  [220, 0.28, 49, 75, 42, 83],
  [220, 0.3, 53, 79, 46, 87],
  [170, 0.04, 2, 12, 1, 16],
  [165, 0.93, 147, 159, 142, 162],
  [640, 0.005, 0, 7, 0, 10],
  [1000, 0.59, 559, 620, 542, 638],
  [2280, 0.3, 641, 727, 617, 752],
  [4200, 0.985, 4121, 4152, 4111, 4160],
];
/** scipy.stats.binom.pmf: people, share, how many can, how often that comes out. */
const SCIPY_OFTEN = [
  [30, 0.02, 0, 0.5454843193824374],
  [30, 0.02, 3, 0.018824353260059122],
  [220, 0.28, 61, 0.05974966080312953],
  [220, 0.28, 34, 4.688645167638739e-6],
  [4200, 0.985, 4137, 0.050576303641393316],
  [4200, 0.985, 4200, 2.705005110649134e-28],
  [640, 0.005, 9, 0.003876258994804565],
];

test("each number comes out as often as another program says", () => {
  for (const [people, share, can, often] of SCIPY_OFTEN) {
    assert.ok(
      Math.abs(chances(people, share)[can] / often - 1) < 1e-9,
      `${can} of ${people} at ${share}: ${chances(people, share)[can]}, not ${often}`,
    );
  }
});

test("the ranges are the ones another program gives, for few people and near 0 and 100, too", () => {
  for (const [people, share, low, high, lowest, highest] of SCIPY) {
    const often = chances(people, share);
    assert.deepEqual(
      [reach(often, 0.95), reach(often, 0.998)],
      [
        { low, high },
        { low: lowest, high: highest },
      ],
      `${people} people at ${share}`,
    );
  }
});

test("chance puts no more outside a range than we say, on either side", () => {
  for (const people of [30, 31, 47, 100, 220, 999]) {
    for (let of1000 = 0; of1000 <= 1000; of1000 += 25) {
      const often = chances(people, of1000 / 1000),
        total = (from, to) => often.slice(from, to).reduce((sum, one) => sum + one, 0);
      assert.ok(Math.abs(total() - 1) < 1e-9);
      for (const within of [0.95, 0.998]) {
        const { low, high } = reach(often, within),
          rest = (1 - within) / 2 + 1e-12;
        assert.ok(
          low <= high && total(0, low) <= rest && total(high + 1) <= rest,
          `${people} people at ${of1000 / 1000}, ${within}`,
        );
      }
    }
  }
});

test("with 220 people and 28 of 100 usual, chance alone reaches from 22 to 34", () => {
  const at = (of100) => besideChance({ people: 220, can: Math.round(2.2 * of100), usual: 220 * 0.28 });
  const { usual, low, high, where } = at(23);
  assert.deepEqual({ usual, low, high, where }, { usual: 28, low: 22, high: 34, where: "inside" });
  assert.deepEqual(
    [18, 19, 21, 22, 34, 35, 38, 39].map((of100) => at(of100).where),
    ["far", "outside", "outside", "inside", "inside", "outside", "outside", "far"],
  );
});

test("a figure is inside exactly if the page shows it as a number from one end of the range to the other", () => {
  for (const people of [30, 64, 220, 501]) {
    for (const share of [0.01, 0.28, 0.5, 0.83, 0.97]) {
      for (let can = 0; can <= people; can += 1) {
        const { low, high, where } = besideChance({ people, can, usual: people * share }),
          shown = ofHundred(can / people);
        assert.equal(where === "inside", shown >= low && shown <= high, `${can} of ${people} at ${share}`);
      }
    }
  }
});

test("a figure can be far outside only where chance would hardly ever put it", () => {
  for (const people of [30, 64, 220, 1501]) {
    for (const share of [0.01, 0.28, 0.5, 0.83, 0.97]) {
      const { byChance } = besideChance({ people, can: 0, usual: people * share });
      assert.ok(
        byChance.outside <= 0.05 && byChance.far <= 0.002 && byChance.far <= byChance.outside,
        `${people} people at ${share}: ${JSON.stringify(byChance)}`,
      );
    }
  }
});

test("the words say what chance can do, and never more than that", () => {
  const goal = { traits: ["now"] },
    worry = { traits: [] },
    say = (question, of100, beside) => sayChance(question, of100, beside, 256);
  assert.deepEqual(say(goal, 23, { usual: 28, low: 22, high: 34, where: "inside" }), {
    range: "22 to 34",
    label: "usual for people who started out alike",
    sentence:
      "28 would be usual. By chance alone, most hospitals with this many answers would get 22 to 34, so 23 is nothing unusual.",
  });
  assert.deepEqual(say(worry, 0, { usual: 2, low: 0, high: 4, where: "inside" }), {
    range: "0 to 4",
    label: "usual across England",
    sentence:
      "2 is usual across England. By chance alone, most hospitals with this many answers would get 0 to 4, so under 1 is nothing unusual.",
  });
  assert.match(
    say(goal, 20, { usual: 28, low: 22, high: 34, where: "outside" }).sentence,
    /^20 is outside what chance usually does: .* More of the 256 hospitals lie outside than chance explains\. These figures can't say why\.$/,
  );
  assert.match(
    say(goal, 100, { usual: 80, low: 72, high: 88, where: "far" }).sentence,
    /^Chance alone hardly explains the difference: 80 would be usual, .* between 72 and 88\. These figures can't say what does\.$/,
  );
  for (const where of ["outside", "far"])
    assert.match(
      say(goal, 10, { usual: 28, low: 22, high: 34, where, maybeTheForm: true }).sentence,
      /So the difference may come from the form\.$/,
    );
});

test("where nobody or everybody could do it, there is nothing for chance to move", () => {
  assert.deepEqual(chances(3, 0), [1, 0, 0, 0]);
  assert.deepEqual(chances(3, 1), [0, 0, 0, 1]);
  assert.deepEqual(besideChance({ people: 40, can: 40, usual: 40 }), {
    usual: 100,
    low: 100,
    high: 100,
    where: "inside",
    byChance: { outside: 0, far: 0 },
  });
});
