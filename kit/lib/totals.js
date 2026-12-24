// What a region's totals can give away. They are public, so whoever packs a region should hear of it
// while it is not online yet.
//
// A total is { question, layout, counts }, as openRegion adds it up.

import { FEW } from "./answer.js";

/** A group in a total is large enough if it has more people than that. */
export const ENOUGH = FEW + 1;
/** In fewer cells than this, the answers of other people can look much the same by chance. */
const FEWEST_CELLS = 30;

/** The totals that have a cell with somebody in it, but not enough people. */
export const withFewPeople = (totals, enough = ENOUGH) => totals.filter(({ counts }) => counts.some((people) => people > 0 && people < enough));

/**
 * The totals with a group of people who are alike in all their answers but one, and there all of them said
 * the same. However many they are, whoever knows that somebody is one of them knows that answer, too.
 * Groups of fewer than `enough` are left to withFewPeople, and saying nothing ("?") is no answer.
 */
export const withOneAnswer = (totals, enough = ENOUGH) => totals.filter(({ layout, counts }) => {
  let apart = counts.length;
  return [...layout.traits.map(({ bins }) => bins), layout.levels].some((bins) => {
    apart /= bins.length; // so many cells lie between two that differ in this answer only
    return counts.some((people, cell) => {
      const own = Math.floor(cell / apart) % bins.length;
      return people >= enough && bins[own] !== "?" && bins.every((_, i) => i === own || counts[cell + (i - own) * apart] === 0);
    });
  });
});

/**
 * Whether more than half of the answers in two editions seem to be the same ones. Then anyone can take
 * one total away from the other, and what is left is only what is new, gone or corrected.
 *
 * The answers of other people differ from cell to cell as much as chance makes them. If all people are
 * others, the measure below is about 1 (a chi-squared statistic for each cell). If half of them are the
 * same, it is about one half.
 */
export function areMostlyTheSame(last, now) {
  let cells = 0, sum = 0;
  for (const { question, layout, counts } of now) {
    const before = last.find((total) => total.question.id === question.id && hasSameCells(total.layout, layout));
    const grown = before ? peopleIn(counts) / peopleIn(before.counts) : 0;
    if (!(grown > 0 && grown < Infinity)) continue; // there are none to compare
    counts.forEach((people, cell) => {
      const both = people + before.counts[cell];
      if (both === 0) return;
      cells += 1;
      sum += (people - grown * before.counts[cell]) ** 2 / (grown * both);
    });
  }
  return cells >= FEWEST_CELLS && sum > 0 && sum < cells / 2;
}

const hasSameCells = (one, other) => JSON.stringify([one.traits, one.levels]) === JSON.stringify([other.traits, other.levels]);
const peopleIn = (counts) => counts.reduce((sum, people) => sum + people, 0);
