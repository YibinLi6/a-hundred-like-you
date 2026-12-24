// What a desk can say on its own, in the open: for each question the share of all its people, never by
// trait. It does so only if it is asked to, with --own-figures.
//
// The numbers are rounded, which blurs small changes from one edition to the next. It does not make
// them a secret. The exact counts behind them can nearly be worked out, and next to the exact totals
// of the region they say something about the other desks, too.

import { FEWEST_PEOPLE, ofHundred } from "./answer.js";
import { isAnswerBefore, leavesOut } from "./catalogue.js";
import { isId } from "./fields.js";
import { binsOf, layoutOf, levelsOf } from "./layout.js";
import { PlainError } from "./plain-error.js";

/** The number of people is rounded to the nearest five. */
const ROUNDED_TO = 5;

/**
 * All of a desk's own figures: { people, of100, before }. Questions that fewer than 30 people
 * answered here are left out. `before` is the share of these same people who could do it before
 * treatment, and is there only if the question's traits hold that answer.
 */
export function ownFigures(catalogue, countsOf, code) {
  const figures = {};
  for (const question of catalogue.questions) {
    if (leavesOut(question, code)) continue;
    const layout = layoutOf(catalogue, question);
    const counts = countsOf(question.id);
    const levels = levelsOf(layout, counts);
    const people = total(levels);
    if (people < FEWEST_PEOPLE) continue;
    const can = total(layout.counted.map((level) => levels[level]));
    const before = shareBefore(catalogue, question, layout, counts);
    figures[question.id] = {
      people: Math.round(people / ROUNDED_TO) * ROUNDED_TO,
      of100: ofHundred(can / people),
      ...(before === null ? {} : { before: ofHundred(before) }),
    };
  }
  return figures;
}

/** The share of people who could already do it before treatment, or null if that is not known. */
export function shareBefore(catalogue, question, layout, counts) {
  const trait = layout.traits.find(({ name }) => isAnswerBefore(catalogue.traits[name]));
  if (!trait || !question.counted.every((level) => trait.bins.includes(level))) return null;
  const people = binsOf(layout, counts, trait.name);
  const known = total(people.filter((_, i) => trait.bins[i] !== "?"));
  if (known < FEWEST_PEOPLE) return null;
  return total(question.counted.map((level) => people[trait.bins.indexOf(level)])) / known;
}

/** Makes sure that own.json holds figures, or says that there are none. */
export function checkFigures(figures) {
  const isShare = (value) => Number.isInteger(value) && value >= 0 && value <= 100;
  const isFigure = ([id, figure]) => isId(id) && Number.isSafeInteger(figure?.people) && figure.people >= FEWEST_PEOPLE
    && isShare(figure.of100) && (figure.before === undefined || isShare(figure.before));
  if (figures === null || (typeof figures === "object" && Object.entries(figures).every(isFigure))) return;
  throw new PlainError("own.json holds something else than figures. Do not use this file. Ask for a new one.");
}

/** How few and how many people can be behind a desk's own figure. `figures` is null if it gives none. */
export function peopleBehind(figures, questionId) {
  if (figures === null) return { least: 0, most: Infinity };
  if (!Object.hasOwn(figures, questionId)) return { least: 0, most: FEWEST_PEOPLE - 1 };
  const { people } = figures[questionId], rounding = Math.floor(ROUNDED_TO / 2);
  return { least: people - rounding, most: people + rounding };
}

/** How few and how many of these people can have given an answer that counts. */
export function countedBehind(figures, questionId) {
  const { least, most } = peopleBehind(figures, questionId), of100 = figures?.[questionId]?.of100;
  if (of100 === undefined) return { least: 0, most };
  // ofHundred rounds to the nearest one, but 0 stands for all below 1, and 100 for all above 99.
  const lowest = of100 === 100 ? .99 : Math.max(0, of100 - .5) / 100, highest = of100 === 0 ? .01 : Math.min(100, of100 + .5) / 100;
  return { least: Math.ceil(least * lowest), most: Math.floor(most * highest) };
}

const total = (numbers) => numbers.reduce((sum, number) => sum + number, 0);
