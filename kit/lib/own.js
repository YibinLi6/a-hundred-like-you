// What a desk says on its own, in the open: for each question the share of all its people, never by
// trait.
//
// The numbers are rounded, which blurs small changes from one edition to the next. It does not make
// them a secret: at a small desk the count behind a share can still be worked out. A desk that wants
// to give nothing away publishes with --without-own.

import { FEWEST_PEOPLE, ofHundred } from "./answer.js";
import { isAnswerBefore, leavesOut } from "./catalogue.js";
import { binsOf, layoutOf, levelsOf } from "./layout.js";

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

/** How few and how many people can be behind a desk's own figure. `figures` is null if it gives none. */
export function peopleBehind(figures, questionId) {
  if (figures === null) return { least: 0, most: Infinity };
  const figure = figures[questionId];
  if (!figure) return { least: 0, most: FEWEST_PEOPLE - 1 };
  const rounding = Math.floor(ROUNDED_TO / 2);
  return { least: figure.people - rounding, most: figure.people + rounding };
}

const total = (numbers) => numbers.reduce((sum, number) => sum + number, 0);
