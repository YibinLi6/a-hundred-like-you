// From counts to an answer: how many of a hundred people like you could do it afterwards.

import { levelsOf } from "./layout.js";
import { PlainError } from "./plain-error.js";

/** Smaller groups are never shown: a share of 12 people says next to nothing. */
export const FEWEST_PEOPLE = 30;
/** NHS England blanks out age and sex where five or fewer people of a hospital share them. So a desk holds back a figure that is about so few, unless noise hides them. */
export const FEW = 5;
/** The answer starts with the narrowest group that has at least this many people. */
export const ENOUGH_PEOPLE = 100;

/**
 * Answers one question for one person.
 *
 * Matching follows the catalogue: the question's traits in order, up to the last one the person
 * answered. A trait they skipped is left out, and the next one still counts.
 *
 * :param layout: the question's layout, from layoutOf
 * :param counts: the totals of one or more regions, added up
 * :param about: what the person said, such as { now: "0", disability: "yes" }
 * :param noise: the standard deviation of the noise in each cell of these totals, 0 for none
 * :return: { everyone, steps, chosen }. Each step is a narrower group. `chosen` is the position of
 *   the step to start with, or "everyone" when no step has enough people. Of a hundred people like
 *   these, `hundred` says how many gave each answer, and `others` how many are in each group of the
 *   others, as { people, of100 }.
 */
export function answerFrom(layout, counts, about = {}, noise = 0) {
  const known = layout.traits.filter((trait) => isAnswered(trait, about[trait.name]));
  const steps = known
    .map((_, last) => stepFor(layout, counts, known.slice(0, last + 1), about, noise))
    .filter((step) => step.people >= FEWEST_PEOPLE);
  const chosen = steps.findLastIndex((step) => step.people >= ENOUGH_PEOPLE);
  return { everyone: stepFor(layout, counts, [], about, noise), steps, chosen: chosen < 0 ? "everyone" : chosen };
}

function isAnswered({ name, bins }, value) {
  if (value === undefined || value === null || value === "" || value === "?") return false;
  if (bins.includes(value)) return true;
  const possible = bins.filter((bin) => bin !== "?").join(", ");
  throw new PlainError(`"${value}" is not an answer for "${name}". It can be ${possible}, or left out.`);
}

function stepFor(layout, counts, traits, about, noise) {
  const match = Object.fromEntries(traits.map(({ name }) => [name, about[name]]));
  const levels = levelsOf(layout, counts, match).map((people) => Math.max(0, people));
  const hundred = outOfHundred(levels, layout.counted, layout.others);
  return {
    traits: traits.map(({ name }) => name),
    match,
    people: levels.reduce((sum, level) => sum + level, 0),
    ...shareOf(layout, levels, layout.counted, match, noise),
    levels,
    hundred,
    others: layout.others.map((group) => ({ people: inGroup(levels, group), of100: inGroup(hundred, group) })),
  };
}

/**
 * How many people gave one of `some` answers, and their share with its likely range.
 *
 * :param levels: how many people of a group gave each answer, from levelsOf
 * :param some: the positions of these answers
 * :param match: who is in the group, as for levelsOf. The more cells it is added up from, the more noise is in it
 */
export function shareOf(layout, levels, some, match, noise = 0) {
  const people = levels.reduce((sum, level) => sum + level, 0);
  const can = inGroup(levels, some);
  const share = people > 0 ? can / people : null;

  // Noise in a counted cell moves the share by (1 - share), noise in any other cell by -share.
  const cells =
    layout.traits.reduce(
      (left, { name, bins }) => (match[name] === undefined ? left : left / bins.length),
      layout.size,
    ) / levels.length;
  const noiseVariance =
    noise ** 2 * cells * (some.length * (1 - share) ** 2 + (levels.length - some.length) * share ** 2);
  return { can, share, ...likelyRange(can, people, noiseVariance) };
}

const inGroup = (numbers, group) => group.reduce((sum, level) => sum + numbers[level], 0);

/**
 * Where the share would most likely land with many more people: the 95% Wilson interval, which
 * unlike the textbook formula holds up near 0 and 1. Noise makes it wider, as if fewer people had
 * been asked.
 */
export function likelyRange(can, people, noiseVariance = 0) {
  if (people <= 0) return { low: null, high: null };
  const share = can / people;
  const spread = Math.max(share * (1 - share), 1 / people);
  const n = people / (1 + noiseVariance / (people * spread));
  const z = 1.959964;
  const middle = (share + z ** 2 / (2 * n)) / (1 + z ** 2 / n);
  const half = (z * Math.sqrt((share * (1 - share)) / n + z ** 2 / (4 * n ** 2))) / (1 + z ** 2 / n);
  return { low: Math.max(0, middle - half), high: Math.min(1, middle + half) };
}

/**
 * A share as a whole number out of 100, for a headline and for a picture of a hundred people.
 * Below 1 it is 0 and above 99 it is 100. The words then say "fewer than 1" and "more than 99".
 */
export function ofHundred(share) {
  if (share < 0.01) return 0;
  if (share > 0.99) return 100;
  return Math.round(share * 100);
}

/**
 * Spreads a hundred people over the answer levels. They add up to exactly 100, the counted ones to
 * exactly the headline, and each group of the others is as near to its share as it can then be. So a
 * group has the same number in words and in a picture. Rounding each level by itself would give none of it.
 *
 * :param counted: the positions of the levels that the headline counts
 * :param others: the positions of all other levels, in groups
 */
export function outOfHundred(levels, counted, others) {
  const hundred = levels.map(() => 0);
  const everybody = inGroup(levels, [...levels.keys()]);
  if (everybody <= 0) return hundred;
  const headline = ofHundred(inGroup(levels, counted) / everybody);
  const rest = wholeNumbers(
    100 - headline,
    others.map((group) => (100 * inGroup(levels, group)) / everybody),
  );
  for (const [group, places] of [[counted, headline], ...others.map((group, i) => [group, rest[i]])]) {
    if (places === 0) continue;
    const own = wholeNumbers(
      places,
      group.map((level) => (places * levels[level]) / inGroup(levels, group)),
    );
    group.forEach((level, i) => {
      hundred[level] = own[i];
    });
  }
  return hundred;
}

/** Whole numbers that add up to `sum`, each as near to its exact value as it can then be. */
function wholeNumbers(sum, exact) {
  const whole = exact.map(() => 0);
  for (let given = 0; given < sum; given += 1) {
    const missing = exact.map((value, i) => value - whole[i]);
    whole[missing.indexOf(Math.max(...missing))] += 1; // each one goes where the most is missing
  }
  return whole;
}
