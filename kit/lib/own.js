// What a desk can say on its own, in the open: for each question the share of all its people, never by
// trait. It does so only if it is asked to, with --own-figures. A share that is about a few people only
// is held back.
//
// The numbers are rounded, which blurs small changes from one edition to the next. It does not make
// them a secret. The exact counts behind them can nearly be worked out, and next to the exact totals
// of the region they say something about the other desks, too: also about what they hold back.

import { FEW, FEWEST_PEOPLE, ofHundred } from "./answer.js";
import { isAnswerBefore, leavesOut } from "./catalogue.js";
import { isId } from "./fields.js";
import { binsOf, layoutOf, levelsOf } from "./layout.js";
import { PlainError } from "./plain-error.js";

/** The number of people is rounded to the nearest five. */
const ROUNDED_TO = 5;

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
    const levels = levelsOf(layout, counts);
    const people = total(levels);
    if (people < FEWEST_PEOPLE) continue;
    const can = total(layout.counted.map((level) => levels[level]));
    const before = peopleBefore(catalogue, question, layout, counts);
    const rounded = Math.round(people / ROUNDED_TO) * ROUNDED_TO;
    if (!isOpen({ can, people })) {
      heldBack[question.id] = { people: rounded, few: can <= FEW ? "counted" : "others" };
      continue;
    }
    figures[question.id] = {
      people: rounded,
      of100: ofHundred(can / people),
      ...(before && isOpen(before) ? { before: ofHundred(before.can / before.people) } : {}),
    };
  }
  return { figures, heldBack };
}

/** How many of the people who said how it was before treatment could already do it: { can, people }, or null if that is not known. */
export function peopleBefore(catalogue, question, layout, counts) {
  const trait = layout.traits.find(({ name }) => isAnswerBefore(catalogue.traits[name]));
  if (!trait || !question.counted.every((level) => trait.bins.includes(level))) return null;
  const inBins = binsOf(layout, counts, trait.name);
  const people = total(inBins.filter((_, i) => trait.bins[i] !== "?"));
  if (people < FEWEST_PEOPLE) return null;
  return { can: total(question.counted.map((level) => inBins[trait.bins.indexOf(level)])), people };
}

/** Makes sure that own.json holds figures, or says that there are none. */
export function checkFigures(figures, heldBack = {}) {
  const isShare = (value) => Number.isInteger(value) && value >= 0 && value <= 100;
  const isFigure = ({ of100, before }) => isShare(of100) && (before === undefined || isShare(before));
  const isHeldBack = ({ few }, id) => (few === "counted" || few === "others") && !Object.hasOwn(figures, id);
  const areAll = (entries, isRight) => typeof entries === "object" && entries !== null && Object.entries(entries)
    .every(([id, entry]) => isId(id) && Number.isSafeInteger(entry?.people) && entry.people >= FEWEST_PEOPLE && isRight(entry, id));
  if (figures === null || (areAll(figures, isFigure) && areAll(heldBack, isHeldBack))) return;
  throw new PlainError("own.json holds something else than figures. Do not use this file. Ask for a new one.");
}

/**
 * How few and how many people can be behind a desk's own figure. `figures` holds what the desk holds back,
 * too: without that, a missing figure means that fewer than 30 people answered. It is null if the desk gives none.
 */
export function peopleBehind(figures, questionId) {
  if (figures === null) return { least: 0, most: Infinity };
  if (!Object.hasOwn(figures, questionId)) return { least: 0, most: FEWEST_PEOPLE - 1 };
  const { people } = figures[questionId], rounding = Math.floor(ROUNDED_TO / 2);
  return { least: people - rounding, most: people + rounding };
}

/** How few and how many of these people can have given an answer that counts. */
export function countedBehind(figures, questionId) {
  const { least, most } = peopleBehind(figures, questionId), { of100, few } = figures?.[questionId] ?? {};
  if (few) return few === "counted" ? { least: 0, most: FEW } : { least: least - FEW, most };
  if (of100 === undefined) return { least: 0, most };
  // ofHundred rounds to the nearest one, but 0 stands for all below 1, and 100 for all above 99.
  const lowest = of100 === 100 ? .99 : Math.max(0, of100 - .5) / 100, highest = of100 === 0 ? .01 : Math.min(100, of100 + .5) / 100;
  return { least: Math.ceil(least * lowest), most: Math.floor(most * highest) };
}

const total = (numbers) => numbers.reduce((sum, number) => sum + number, 0);
