// The numbers about noise in facts.json come from the formula for a bell curve. The kit's noise is
// made of whole people. Here the same numbers are worked out from its exact chances.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { chanceToGuess, distance, epsilonAt, LEFT_OVER } from "../../tools/noise-facts.mjs";

const facts = JSON.parse(readFileSync(new URL("../../shared/catalogue/facts.json", import.meta.url), "utf8"));
const STEP = 0.001;

/** The chance that all desks' noise together makes a cell k people too large: two Poisson draws that are k apart. */
function chancesOf(amount) {
  const rate = amount ** 2 / 2;
  const poisson = [Math.exp(-rate)];
  while (poisson.length < rate || poisson.at(-1) > 1e-30) poisson.push((poisson.at(-1) * rate) / poisson.length);
  return (k) => poisson.reduce((sum, chance, i) => sum + chance * (poisson[i + Math.abs(k)] ?? 0), 0);
}

/**
 * How much one published region says about whether a person took part who moves `cells` cells by
 * `people` each: every possible strength of the hint, in steps, with its chance.
 */
function hintsFrom(amount, cells, people) {
  const chance = chancesOf(amount), reach = 9 * amount;
  const one = [];
  for (let k = -reach; k <= reach; k += 1) one.push([Math.round(Math.log(chance(k) / chance(k - people)) / STEP), chance(k)]);
  const most = Math.max(...one.map(([hint]) => Math.abs(hint)));
  let hints = Float64Array.of(1);
  for (let cell = 0; cell < cells; cell += 1) {
    const next = new Float64Array(hints.length + 2 * most);
    for (const [hint, likely] of one) for (let i = 0; i < hints.length; i += 1) next[i + hint + most] += hints[i] * likely;
    hints = next;
  }
  /** What is left over beyond a given epsilon. That is delta. At 0 it says how often a guess is right. */
  return (epsilon) => hints.reduce((sum, likely, i) => {
    const hint = (i - cells * most) * STEP;
    return hint > epsilon ? sum + likely * (1 - Math.exp(epsilon - hint)) : sum;
  }, 0);
}

test("the formula fits the exact chances of the kit's noise", () => {
  for (const [amount, cells, people, id] of [[5, 20, 1, "guess"], [5, 40, 1, "guess-two"], [5, 20, 2, "guess-two-alike"], [5, 80, 1, "guess-two-alike"], [10, 20, 1, "guess"]]) {
    const leftOver = hintsFrom(amount, cells, people);
    const exact = 0.5 + leftOver(0) / 2, moved = distance(amount, cells, people);
    assert.ok(Math.abs(exact - chanceToGuess(moved)) < 0.001, `noise ${amount}, ${cells} cells: ${exact}`);
    assert.equal(Math.round(exact * 100), facts[`noise-${amount}-${id}`].value);
    if (id !== "guess") continue;
    // The fact is rounded to one place, and the exact epsilon has to round to it, too.
    const { value } = facts[`noise-${amount}-epsilon`];
    assert.equal(Number(epsilonAt(LEFT_OVER, moved).toFixed(1)), value);
    assert.ok(leftOver(value - 0.05) > LEFT_OVER && leftOver(value + 0.05) < LEFT_OVER, `noise ${amount}: epsilon ${value}`);
  }
});
