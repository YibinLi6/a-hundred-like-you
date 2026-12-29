// Compares the regions with each other, before they are added up. A desk's table looks like noise, so nobody
// can see which desk lies. But the regions know nothing of each other, and honest ones differ by little. So
// one whose numbers don't fit those of all the others is left out.
//
// It doesn't notice every lie: one region can still move a figure by about as much as honest ones may differ.
// research/one_liar.py chose the rule, and measured how far that is.

import { ENOUGH_PEOPLE, shareOf } from "../../kit/lib/answer.js";
import { levelsOf } from "../../kit/lib/layout.js";

/** Without one region, a share may lie this far outside the range that chance explains. */
export const APART = 0.05;
/** No region can have more than so many times as many people in a group as all the others together. */
export const TIMES = 2;
/** So many regions have to stay. With fewer, nobody can tell which one is wrong. */
export const FEWEST_REGIONS = 5;

/** Whether so many regions are enough to compare each one with all the others. */
export const canCompare = (regions) => regions > FEWEST_REGIONS;

/**
 * Finds the regions that don't fit, the one that is furthest off first. Then the others are compared again,
 * because one lie makes honest regions look odd as well.
 *
 * :param regions: those that answered, each with its `counts` and its `noise`
 * :return: a Set of those that have to stay out
 */
export function misfits(layout, regions) {
  const out = new Set();
  for (let left = regions; canCompare(left.length); left = regions.filter((region) => !out.has(region))) {
    const off = howFarOff(layout, left),
      most = Math.max(...off);
    if (most <= 1) break;
    out.add(left[off.indexOf(most)]);
  }
  return out;
}

/** How far off each region is where it is furthest off, in every group that is large enough for the page to start with it. More than 1 is too far. */
export function howFarOff(layout, regions) {
  return groupsOf(layout)
    .map((match) => compareIn(layout, regions, match, ENOUGH_PEOPLE))
    .reduce(
      (most, here) => most.map((off, i) => Math.max(off, here?.[i].off ?? 0)),
      regions.map(() => 0),
    );
}

/** Whether all these regions fit in one group. A small one is looked at only when somebody asks for it: the page never starts there. */
export const fitIn = (layout, regions, match) =>
  !canCompare(regions.length) || compareIn(layout, regions, match).every(({ off }) => off <= 1);

/**
 * Where the figures of a region that is out don't fit: the share there, and the one in all other regions together.
 *
 * :param others: the regions that are in
 * :param groups: the groups to look at besides, such as those of an answer
 * :return: [{ match, there, elsewhere }], first the group where it is furthest off. None if it is out for something
 *   else than the figure that the page shows, such as too many people
 */
export function whereApart(layout, region, others, groups = []) {
  const look = (match, fewest) => ({
    match,
    ...compareIn(layout, [...others, region], match, fewest)?.at(-1).headline,
  });
  const [furthest] = groupsOf(layout)
    .map((match) => look(match, ENOUGH_PEOPLE))
    .filter(({ off }) => off > 1)
    .sort((one, other) => other.off - one.off);
  if (!furthest) return [];
  return [furthest, ...groups.map((match) => look(match)).filter(({ off }) => off > 1)].map(
    ({ off, ...where }) => where,
  );
}

/** Every group that the page can show: any answer, or none, to each of the questions about the visitor. */
const groupsOf = ({ traits }) =>
  traits.reduce(
    (groups, { name, bins }) =>
      groups.flatMap((match) => [
        match,
        ...bins.filter((bin) => bin !== "?").map((bin) => ({ ...match, [name]: bin })),
      ]),
    [{}],
  );

const add = (numbers) => numbers.reduce((sum, number) => sum + number, 0);

/**
 * One group: how far off each region is, in any share that the page shows of it and in its size.
 *
 * :return: [{ off, headline: { off, there, elsewhere } }] in the order of the regions, or null if the group is too small
 */
function compareIn(layout, regions, match, fewest = 0) {
  const each = regions.map(({ counts }) => levelsOf(layout, counts, match));
  const sums = layout.levels.map((_, level) => add(each.map((levels) => levels[level]))),
    atLeastNobody = (levels) => levels.map((people) => Math.max(0, people)); // noise can go below zero
  const all = atLeastNobody(sums),
    everybody = add(all);
  if (everybody < fewest) return null;
  const noise = Math.hypot(...regions.map((region) => region.noise));
  const shares = [layout.counted, ...layout.others, ...layout.levels.map((_, level) => [level])].map((some) => ({
    some,
    ...shareOf(layout, all, some, match, noise),
  }));
  return each.map((own) => {
    const levels = atLeastNobody(own),
      others = atLeastNobody(sums.map((sum, level) => sum - own[level]));
    const people = add(levels),
      rest = add(others);
    if (rest === 0) return { off: people > 0 ? Infinity : 0, headline: { off: 0 } };
    const [headline, ...further] = shares.map(({ some, share, low, high }) => {
      const there = add(some.map((level) => levels[level])),
        elsewhere = add(some.map((level) => others[level])) / rest;
      const off =
        elsewhere > share ? (elsewhere - share) / (high + APART - share) : (share - elsewhere) / (share - low + APART);
      return { off, there: people > 0 ? there / people : 0, elsewhere };
    });
    return { off: Math.max(people / rest / TIMES, headline.off, ...further.map(({ off }) => off)), headline };
  });
}
