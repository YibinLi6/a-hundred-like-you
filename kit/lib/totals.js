// What a region's totals can give away. They are public, so whoever packs a region should hear of it
// while it is not online yet.
//
// A total is { question, layout, counts }, as openRegion adds it up.

import { FEW } from "./answer.js";

/** A group in a total is large enough if it has more people than that. */
export const ENOUGH = FEW + 1;
/** In fewer cells than this, the answers of other people can look much the same by chance. */
const FEWEST_CELLS = 30;
/** A single table can have fewer. Then it counts only if chance would hardly ever make it so much alike. */
const FEWEST_IN_ONE = 8,
  HARDLY_EVER = 0.001;

/** The totals that have a cell with somebody in it, but not enough people. */
export const withFewPeople = (totals, enough = ENOUGH) =>
  totals.filter(({ counts }) => counts.some((people) => people > 0 && people < enough));

/**
 * The totals with a group of people who are alike in all their answers but one, and there all of them said
 * the same. However many they are, whoever knows that somebody is one of them knows that answer, too.
 * Groups of fewer than `enough` are left to withFewPeople, and saying nothing ("?") is no answer.
 */
export const withOneAnswer = (totals, enough = ENOUGH) =>
  totals.filter(({ layout, counts }) => {
    let apart = counts.length;
    return [...layout.traits.map(({ bins }) => bins), layout.levels].some((bins) => {
      apart /= bins.length; // so many cells lie between two that differ in this answer only
      return counts.some((people, cell) => {
        const own = Math.floor(cell / apart) % bins.length;
        return (
          people >= enough &&
          bins[own] !== "?" &&
          bins.every((_, i) => i === own || counts[cell + (i - own) * apart] === 0)
        );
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
  const tables = now.flatMap((total) => {
    const before = last.find(
      ({ question, layout }) => question.id === total.question.id && hasSameCells(layout, total.layout),
    );
    const grown = before ? peopleIn(total.counts) / peopleIn(before.counts) : 0;
    return grown > 0 && grown < Infinity ? [differenceOf(before.counts, total.counts, grown)] : []; // or there are none to compare
  });
  const cells = tables.reduce((all, table) => all + table.cells, 0),
    sum = tables.reduce((all, table) => all + table.sum, 0);
  if (sum === 0) return false; // nothing changed, so nothing is left
  return (
    (cells >= FEWEST_CELLS && sum < cells / 2) ||
    tables.some((table) => table.cells >= FEWEST_IN_ONE && chanceSoAlike(table) < HARDLY_EVER / tables.length)
  );
}

/** How far two tables lie apart, if the second has `grown` times as many people. Empty cells say nothing. */
function differenceOf(before, now, grown) {
  let cells = 0,
    sum = 0;
  now.forEach((people, cell) => {
    const both = people + before[cell];
    if (both === 0) return;
    cells += 1;
    sum += (people - grown * before[cell]) ** 2 / (grown * both);
  });
  return { cells, sum };
}

/**
 * How likely the answers of other people are to be at least as much alike (the chi-squared distribution).
 * For an even number of degrees of freedom the exact formula is a short sum, so an odd one is rounded
 * down. That makes the chance a little larger than it is.
 */
function chanceSoAlike({ cells, sum }) {
  let term = Math.exp(-sum / 2),
    rest = term;
  for (let i = 1; i < Math.floor((cells - 1) / 2); i += 1) {
    term *= sum / 2 / i;
    rest += term;
  }
  return 1 - rest;
}

const hasSameCells = (one, other) =>
  JSON.stringify([one.traits, one.levels]) === JSON.stringify([other.traits, other.levels]);
const peopleIn = (counts) => counts.reduce((sum, people) => sum + people, 0);
