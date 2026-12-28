// What one lying desk can make of its region. Its table looks like noise whatever stands in it, so it can take people
// out of some squares of the region's sum and put them into others. Nobody sees which desk it was. Everything here
// happens to a copy, in this browser.

import { misfits, TIMES } from "../../count/compare.js";

const add = (numbers) => numbers.reduce((sum, number) => sum + number, 0);

/** Where a group's numbers stand in a table: one list of answers for each kind of people in it. */
const rowsOf = ({ traits, levels }, match) =>
  traits
    .reduce(
      (rows, { name, bins }) =>
        rows.flatMap((row) =>
          bins.flatMap((bin, i) => (match[name] === undefined || match[name] === bin ? [row * bins.length + i] : [])),
        ),
      [0],
    )
    .map((row) => levels.map((_, level) => row * levels.length + level));

/** The same regions, but this one says something else. */
const saying = (regions, liar, counts) =>
  regions.map((region) => (region === liar ? { ...region, counts, people: add(counts) } : region));

/**
 * The lie from the attack on our own desks (review/attack.md): everybody in the region who did well is said to have
 * started like these people. The sums that a desk's own figures would give away stay as they are.
 */
export function bigLie(layout, regions, liar, match) {
  const counts = [...liar.counts],
    [first] = rowsOf(layout, match),
    width = layout.levels.length;
  for (const level of layout.counted) {
    const good = counts.filter((_, cell) => cell % width === level);
    for (let cell = level; cell < counts.length; cell += width) counts[cell] = 0;
    counts[first[level]] = add(good);
  }
  return saying(regions, liar, counts);
}

/** So many people are said to be in this group, all with a good answer or all with another one. They are spread like those of the other regions, so that no square stands out. */
function claim(layout, regions, liar, match, people, good) {
  const counts = [...liar.counts],
    cells = rowsOf(layout, match).flat();
  const said = cells.filter((cell) => layout.counted.includes(cell % layout.levels.length) === good);
  const elsewhere = said.map((cell) => add(regions.map((region) => (region === liar ? 0 : region.counts[cell])))),
    all = add(elsewhere);
  for (const cell of cells) counts[cell] = 0;
  said.forEach((cell, i) => {
    counts[cell] = Math.round(people * (all > 0 ? elsewhere[i] / all : 1 / said.length));
  });
  return saying(regions, liar, counts);
}

/**
 * The furthest that a desk gets if it knows how the page compares the regions: as many made-up people as it can add
 * to a group before its region goes out.
 *
 * :param good: whether they all did well. Otherwise none of them did, and the figure goes down
 */
export function smallLie(layout, regions, liar, match, good = true) {
  const others = regions.filter((region) => region !== liar),
    cells = rowsOf(layout, match).flat();
  let few = 0,
    many = TIMES * add(others.map(({ counts }) => add(cells.map((cell) => counts[cell])))) + 1;
  while (many - few > 1) {
    const people = Math.floor((few + many) / 2),
      told = claim(layout, regions, liar, match, people, good);
    if (misfits(layout, told).size === 0) few = people;
    else many = people;
  }
  return claim(layout, regions, liar, match, few, good);
}
