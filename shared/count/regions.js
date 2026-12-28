// What the regions say together, and what that means for a visitor. Count fetches their tables. From here on it
// is arithmetic only, so "Check our work" can do the same with a region that lies.

import { answerFrom, ENOUGH_PEOPLE } from "../../kit/lib/answer.js";
import { canCompare, fitIn, misfits, whereApart } from "./compare.js";

/** Figures move from one year to the next by more than chance alone explains. research/ranges.py found how much. */
const FROM_YEAR_TO_YEAR = 0.015;

/** A figure from answerFrom, with a range that is meant to hold for the people of another year, too. */
export const widened = (step) =>
  step.people > 0
    ? { ...step, low: Math.max(0, step.low - FROM_YEAR_TO_YEAR), high: Math.min(1, step.high + FROM_YEAR_TO_YEAR) }
    : step;

/**
 * Adds up the regions that are in. One whose numbers don't fit those of all the others stays out.
 *
 * :param regions: what each region answered: { id, name, desks, ok, people, noise, counts }, or without the last two
 *   if it can't be used
 * :return: { question, layout, counts, regions }. A region that doesn't fit has { ok: false, reason: "apart",
 *   people: 0 } in there. It keeps its own `counts`, but they are not in the sum
 */
export function together(question, layout, regions) {
  const out = misfits(
    layout,
    regions.filter(({ ok }) => ok),
  );
  const compared = regions.map((region) =>
    out.has(region) ? { ...region, ok: false, reason: "apart", people: 0 } : region,
  );
  const counts = new Array(layout.size).fill(0);
  for (const region of compared)
    if (region.ok)
      region.counts.forEach((people, cell) => {
        counts[cell] += people;
      });
  return { question, layout, counts, regions: compared };
}

/**
 * How it went for people like the visitor, in a table from `together`.
 *
 * :param about: what the visitor said, such as { now: "0", disability: "yes" }
 * :return: { everyone, steps, chosen, about, regions: { answered, asked, compared, leftOut }, desks }.
 *   `compared` is false while too few regions are in to see whether one of them is wrong. A region that is out
 *   because it doesn't fit says where, for these people first of all: `apart`, see whereApart
 */
export function answerOf({ layout, counts, regions }, about = {}) {
  const answered = regions.filter(({ ok }) => ok);
  const noise = Math.hypot(...answered.map((region) => region.noise)); // each region has its own, and they add up like this
  const { everyone, steps, chosen } = answerFrom(layout, counts, about, noise);
  // Where the page starts, all regions fit by now. A group that is too small for that is offered only if they do there, too.
  const shown = steps.filter(({ people, match }) => people >= ENOUGH_PEOPLE || fitIn(layout, answered, match));
  const groups = [everyone, ...shown].map(({ match }) => match);
  const leftOut = regions
    .filter(({ ok }) => !ok)
    .map((region) => {
      const { counts: said, ...told } = region;
      return region.reason === "apart" ? { ...told, apart: whereApart(layout, region, answered, groups) } : told;
    });
  return {
    everyone: widened(everyone),
    steps: shown.map(widened),
    chosen: chosen === "everyone" ? chosen : shown.indexOf(steps[chosen]),
    about,
    regions: { answered: answered.length, asked: regions.length, compared: canCompare(answered.length), leftOut },
    desks: answered.reduce((sum, { desks }) => sum + desks, 0),
  };
}
