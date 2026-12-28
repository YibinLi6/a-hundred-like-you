// What a desk can say on its own, in the open: for each question the share of all its people, never by
// trait. It does so only if it is asked to, with --own-figures.
//
// Without noise, a share that is about a few people only is held back. The numbers are rounded, which
// blurs small changes from one edition to the next. It does not make them a secret. The exact counts
// behind them can nearly be worked out, and next to the exact totals of the region they say something
// about the other desks, too: also about what they hold back.
//
// In a region with noise a desk can speak as well, but exact figures would undo the noise. So its own
// ones are blurred, with noise of their own that is as large as the one agreed for the totals.

import { FEW, FEWEST_PEOPLE, ofHundred } from "./answer.js";
import { isAnswerBefore, leavesOut } from "./catalogue.js";
import { binsOf, layoutOf, levelsOf } from "./layout.js";
import { giveOrTake, MOST_OFF, ROUNDED_TO } from "./own-check.js";

/**
 * All of a desk's own figures. Questions that fewer than 30 people answered here are left out.
 *
 * :param arePublic: whether anybody can read these answers one by one anyway. If so, nothing is held back.
 * :return: { figures, heldBack }. A figure is { people, of100, before }. `before` is the share of these
 *   same people who could do it before treatment. It is there only if the question's traits hold that answer,
 *   and if it is about more than a few people itself. Where `of100` is about a few only, there is no figure.
 *   Then `heldBack` has { people, few }, few being the side they are on: "counted" or "others".
 */
export function ownFigures(catalogue, countsOf, code, { arePublic = false } = {}) {
  const figures = {},
    heldBack = {};
  const isOpen = ({ can, people }) => arePublic || Math.min(can, people - can) > FEW;
  for (const question of catalogue.questions) {
    if (leavesOut(question, code)) continue;
    const layout = layoutOf(catalogue, question);
    const counts = countsOf(question.id);
    const { can, people } = everybodyIn(layout, counts);
    if (people < FEWEST_PEOPLE) continue;
    const before = peopleBefore(catalogue, question, layout, counts);
    if (!isOpen({ can, people })) {
      heldBack[question.id] = { people: rounded(people), few: can <= FEW ? "counted" : "others" };
      continue;
    }
    figures[question.id] = {
      people: rounded(people),
      of100: ofHundred(can / people),
      ...(before && isOpen(before) ? { before: ofHundred(before.can / before.people) } : {}),
    };
  }
  return { figures, heldBack };
}

/**
 * A desk's own figures in a region with noise. Two numbers stand behind each: those who gave an answer that counts,
 * and all others. Both are blurred first, and whatever happens then uses the blurred ones only. So nobody can tell
 * anything from what is left out: figures from fewer than 30 people, and those that the noise can move too far.
 *
 * There is no share before treatment, because it would be one more number that everybody is in. And no figure is held
 * back for being about a few people. The noise hides them, and that limit would pick the few who look like more than
 * they are: a rare complication would seem to be several times as frequent.
 *
 * :param noise: the standard deviation of both numbers, in people: the one agreed for the region's total
 * :param drawsOf: gives the two draws for a question's id, as ownNoise makes them
 * :return: the figures, each { people, of100, giveOrTake }
 */
export async function blurredFigures(catalogue, countsOf, code, noise, drawsOf) {
  const figures = {};
  for (const question of catalogue.questions) {
    if (leavesOut(question, code)) continue;
    const { can, people: all } = everybodyIn(layoutOf(catalogue, question), countsOf(question.id)),
      [more, moreOthers] = await drawsOf(question.id);
    const counted = Math.max(0, can + more),
      people = counted + Math.max(0, all - can + moreOthers);
    if (people < FEWEST_PEOPLE) continue;
    const figure = { people: rounded(people), of100: ofHundred(counted / people) },
      off = giveOrTake(figure, noise);
    if (off <= MOST_OFF) figures[question.id] = { ...figure, giveOrTake: off };
  }
  return figures;
}

/** Everybody who answered a question here, and how many of them gave an answer that counts. */
function everybodyIn(layout, counts) {
  const levels = levelsOf(layout, counts);
  return { can: total(layout.counted.map((level) => levels[level])), people: total(levels) };
}

const rounded = (people) => Math.round(people / ROUNDED_TO) * ROUNDED_TO;

/** How many of the people who said how it was before treatment could already do it: { can, people }, or null if that is not known. */
export function peopleBefore(catalogue, question, layout, counts) {
  const trait = layout.traits.find(({ name }) => isAnswerBefore(catalogue.traits[name]));
  if (!trait || !question.counted.every((level) => trait.bins.includes(level))) return null;
  const inBins = binsOf(layout, counts, trait.name);
  const people = total(inBins.filter((_, i) => trait.bins[i] !== "?"));
  if (people < FEWEST_PEOPLE) return null;
  return { can: total(question.counted.map((level) => inBins[trait.bins.indexOf(level)])), people };
}

const total = (numbers) => numbers.reduce((sum, number) => sum + number, 0);
