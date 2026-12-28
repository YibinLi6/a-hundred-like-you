// How far chance alone can move a hospital's figure. If it went at a hospital exactly as it usually
// goes for people like its own, the figure would still not hit the usual one. It is as with a coin:
// of ten throws not always five are heads. The binomial distribution says how often which number
// comes out. It is added up here number by number, because the well-known shortcut with a bell curve
// is wrong for few people, and near 0 and 100.

import { ofHundred } from "../../../../../kit/lib/answer.js";

/** Of 100 hospitals of the same size, chance alone puts 95 into the range that we show. */
export const SHOWN = 0.95;
/**
 * Outside this one, chance alone hardly explains a figure. Statisticians take a limit as wide as this
 * when they look at many hospitals together, because chance puts some of them outside a narrow one.
 */
const FAR = 0.998;

/** How often each number from 0 to `people` comes out if everybody says yes with the chance `share`. */
export function chances(people, share) {
  if (share <= 0 || share >= 1)
    return Array.from({ length: people + 1 }, (_, yes) => Number(yes === (share <= 0 ? 0 : people)));
  // From the likeliest number outwards, so that the many tiny ones can't spoil the others.
  const likeliest = Math.floor((people + 1) * share),
    odds = share / (1 - share);
  const often = new Array(people + 1).fill(0);
  often[likeliest] = 1;
  for (let yes = likeliest; yes < people; yes += 1) often[yes + 1] = (often[yes] * odds * (people - yes)) / (yes + 1);
  for (let yes = likeliest; yes > 0; yes -= 1) often[yes - 1] = (often[yes] * yes) / (odds * (people - yes + 1));
  const all = often.reduce((sum, one) => sum + one, 0);
  return often.map((one) => one / all);
}

/** The numbers between which chance puts a figure this often. On each side no more than half of the rest lies outside. */
export function reach(often, within) {
  const rest = (1 - within) / 2;
  let low = 0,
    high = often.length - 1;
  for (let below = often[low]; below < rest; below += often[low]) low += 1;
  for (let above = often[high]; above <= rest; above += often[high]) high -= 1;
  return { low, high };
}

/**
 * A hospital's figure next to what is usual for its people.
 *
 * Everything is compared as the page shows it, in whole numbers out of 100. So nobody reads that a
 * figure lies outside and sees the same number at the edge of the range.
 *
 * :param people: how many answered
 * :param can: how many of them could do it
 * :param usual: how many could do it if it had gone as it usually goes for people like them
 * :return: { usual, low, high, where, byChance }. The first three are out of 100. `where` is "inside"
 *     the range, "outside" of it, or so "far" outside that chance alone hardly explains it. `byChance`
 *     says how often chance alone would put a figure "outside" (or further), and how often "far"
 */
export function besideChance({ people, can, usual }) {
  const often = chances(people, usual / people),
    of100 = (yes) => ofHundred(yes / people);
  const [shown, far] = [SHOWN, FAR].map((within) => {
    const { low, high } = reach(often, within),
      range = { low: of100(low), high: of100(high) };
    const isOut = (yes) => of100(yes) < range.low || of100(yes) > range.high;
    return { ...range, isOut, byChance: often.reduce((sum, one, yes) => sum + (isOut(yes) ? one : 0), 0) };
  });
  return {
    usual: ofHundred(usual / people),
    low: shown.low,
    high: shown.high,
    where: far.isOut(can) ? "far" : shown.isOut(can) ? "outside" : "inside",
    byChance: { outside: shown.byChance, far: far.byChance },
  };
}
