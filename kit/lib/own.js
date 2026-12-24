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
import { isId } from "./fields.js";
import { binsOf, layoutOf, levelsOf } from "./layout.js";
import { PlainError } from "./plain-error.js";

/** The number of people is rounded to the nearest five. */
const ROUNDED_TO = 5, ROUNDING = Math.floor(ROUNDED_TO / 2);
/** A figure that the noise can move by more than this many of a hundred helps nobody. */
export const MOST_OFF = 20;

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
  const figures = {}, heldBack = {};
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
    const { can, people: all } = everybodyIn(layoutOf(catalogue, question), countsOf(question.id)), [more, moreOthers] = await drawsOf(question.id);
    const counted = Math.max(0, can + more), people = counted + Math.max(0, all - can + moreOthers);
    if (people < FEWEST_PEOPLE) continue;
    const figure = { people: rounded(people), of100: ofHundred(counted / people) }, off = giveOrTake(figure, noise);
    if (off <= MOST_OFF) figures[question.id] = { ...figure, giveOrTake: off };
  }
  return figures;
}

/**
 * How far a blurred share can be from the exact one, in people out of a hundred: 95 of 100 are no further off. It comes
 * from the two numbers that everybody can read, so it tells nothing more, and everybody can work it out again.
 */
export const giveOrTake = ({ people, of100 }, noise) => Math.ceil((1.96 * noise * Math.sqrt((100 - of100) ** 2 + of100 ** 2)) / people);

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

/**
 * Makes sure that own.json holds figures, or says that there are none. Its figures are blurred if desk.json names
 * noise, and then each has to say how far it can be off, or somebody will take it for an exact one.
 *
 * :param own: what is in own.json
 * :param agreed: the noise in desk.json
 */
export function checkFigures({ noise = 0, figures, heldBack = {} }, agreed = 0) {
  if (figures === null) return;
  const isShare = (value) => Number.isInteger(value) && value >= 0 && value <= 100;
  const isExact = ({ of100, before }) => isShare(of100) && (before === undefined || isShare(before));
  const isBlurred = ({ people, of100, before, giveOrTake: off }) => isShare(of100) && before === undefined && off === giveOrTake({ people, of100 }, noise);
  const isHeldBack = ({ few }, id) => noise === 0 && (few === "counted" || few === "others") && !Object.hasOwn(figures, id);
  const areAll = (entries, isRight) => typeof entries === "object" && entries !== null && Object.entries(entries)
    .every(([id, entry]) => isId(id) && Number.isSafeInteger(entry?.people) && entry.people >= FEWEST_PEOPLE && isRight(entry, id));
  if (typeof noise === "number" && noise !== agreed) {
    const say = (amount) => (amount === 0 ? "no noise" : `noise of ${amount}`);
    throw new PlainError(`own.json says that its figures carry ${say(noise)}, but desk.json names ${say(agreed)}. Do not use them. Figures with less noise than agreed can undo the noise in the total.`);
  }
  if (noise === agreed && areAll(figures, noise > 0 ? isBlurred : isExact) && areAll(heldBack, isHeldBack)) return;
  throw new PlainError("own.json holds something else than figures. Do not use this file. Ask for a new one.");
}

/**
 * How few and how many people can be behind a desk's own figure. `figures` holds what the desk holds back,
 * too: without that, a missing figure means that fewer than 30 people answered, or with noise that the noise could
 * move it too far. It is null if the desk gives none. A blurred figure can be further off, see roomForNoise.
 */
export function peopleBehind(figures, questionId, noise = 0) {
  if (figures === null) return { least: 0, most: Infinity };
  if (!Object.hasOwn(figures, questionId)) return { least: 0, most: mostWithout(noise) };
  const { people } = figures[questionId];
  return { least: people - ROUNDING, most: people + ROUNDING };
}

/** So many people can be behind a missing figure, as they look once they are blurred. */
const mostWithout = (noise) => Math.max(FEWEST_PEOPLE - 1, Math.ceil((196 * noise) / MOST_OFF) + ROUNDING);

/**
 * Where a desk gives figures, but not for a question, fewer people than this answered it: 30 without noise. With noise it
 * takes more to give one, and a group can be larger than it looks.
 */
export const fewerThan = (noise = 0) => (noise === 0 ? FEWEST_PEOPLE : Math.ceil((mostWithout(noise) + 5 * noise) / 10) * 10);

/**
 * How far the noise can move what the desks' own figures say together from the total of the region. The first part is
 * chance: six times the noise in all cells of the total and in both numbers of each desk. The second one is there because
 * nobody can be less than nobody, and few people are shown only if they look like more. At worst, only the draws that
 * add somebody are left. On average that is .4 times the noise for each number.
 */
export const roomForNoise = (noise, cells, desks) => noise * (6 * Math.sqrt(cells + 2 * desks) + .8 * desks);

/** How few and how many of these people can have given an answer that counts. */
export function countedBehind(figures, questionId, noise = 0) {
  const { least, most } = peopleBehind(figures, questionId, noise), { of100, few } = figures?.[questionId] ?? {};
  if (few) return few === "counted" ? { least: 0, most: FEW } : { least: least - FEW, most };
  if (of100 === undefined) return { least: 0, most };
  // ofHundred rounds to the nearest one, but 0 stands for all below 1, and 100 for all above 99.
  const lowest = of100 === 100 ? .99 : Math.max(0, of100 - .5) / 100, highest = of100 === 0 ? .01 : Math.min(100, of100 + .5) / 100;
  return { least: Math.ceil(least * lowest), most: Math.floor(most * highest) };
}

const total = (numbers) => numbers.reduce((sum, number) => sum + number, 0);
