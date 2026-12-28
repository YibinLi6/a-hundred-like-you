// What "bundle" says about a region's totals before they go online: whom they could give away.

import { ofHundred } from "../lib/answer.js";
import { guessesRight } from "../lib/noise.js";
import { openRegion } from "../lib/open.js";
import { PlainError } from "../lib/plain-error.js";
import { listed } from "../lib/text.js";
import { areMostlyTheSame, withFewPeople, withOneAnswer } from "../lib/totals.js";
import { aboutDesks, changedDesks, labelOf } from "./again.mjs";
import { regionsAt } from "./places.mjs";

const withTotals = async ({ region, catalogue, total }) => ({
  region,
  totals: await Promise.all(catalogue.questions.map(({ id }) => total(id))),
});

/**
 * The edition before this one. Without --last it may still be in the folder that this one goes to.
 *
 * :return: a list of { region, totals }. A place can hold several regions, and only the one with the
 *   same people will look like this one
 */
export async function readLast({ last, site }, { epoch }) {
  try {
    const opened = await Promise.all(
      (await regionsAt(last ?? site)).map(({ read, options }) => openRegion(read, options)),
    );
    const others = opened.filter(({ region }) => region.epoch !== epoch);
    if (others.length === 0)
      throw new PlainError(`${last} holds this same edition. Give the one before it, or leave out --last.`);
    return await Promise.all(others.map(withTotals));
  } catch (error) {
    if (last) throw error;
    return []; // nothing there yet, or nothing that could still be read
  }
}

/**
 * What to know about the totals of a region before they go online.
 *
 * :param read: reads the files of the region that is being packed
 * :param earlier: what readLast found
 * :param enough: how many people a group has to have, by the rule of this region
 * :return: { again, about }. `again` says that these are mostly the people of the last edition, or is
 *   null. `about` is a text on everything else, or "" if there is nothing to say. Noise is there to
 *   blur just these things, so with noise it says how well that works
 */
export async function lookAtTotals(read, earlier, enough) {
  const { region, totals } = await withTotals(await openRegion(read));
  if (region.noise > 0)
    return {
      again: null,
      about: aboutNoise(
        region.noise,
        totals.map(({ question }) => question),
      ),
    };
  const same = earlier.filter((other) => other.region.noise === 0 && areMostlyTheSame(other.totals, totals));
  const few = withFewPeople(totals, enough),
    alike = withOneAnswer(totals, enough);
  const isOne = totals.length === 1;
  const inTotals = (some) => (isOne ? "In the total" : `In ${some.length} of ${totals.length} totals`);
  const named = (some) => (isOne ? "" : `: ${listed(some.map(({ question }) => `"${question.id}"`))}`);
  const notes = [
    ...(few.length === 0
      ? []
      : [
          `${inTotals(few)}, some combinations of answers were given by only ${enough === 2 ? "1 person" : `1 to ${enough - 1} people`}${named(few)}.
Somebody who knows such a person well could find the rest of their answers there. Fewer traits, more
desks or noise make that rarer.`,
        ]),
    ...(alike.length === 0
      ? []
      : [
          `${inTotals(alike)}, everybody in some groups of ${enough} people or more gave the same answer${named(alike)}.
Whoever knows that somebody belongs to such a group, by their other answers, knows this one as well. It
does not help that the group is large. Fewer traits, more desks or noise make it rarer.`,
        ]),
  ];
  return {
    again: same.map((other) => aboutSame(other.region, region)).join("\n\n") || null,
    about:
      notes.length === 0
        ? ""
        : `
If these answers are not public anyway, think about this before you put the folder online. README.md
says more, under "Starting a group, leaving it, joining it".

${notes.join("\n\n")}
`,
  };
}

const aboutSame = (
  last,
  now,
) => `More than half of the answers seem to be the same ones as in the last edition, ${labelOf(last)}.
Anyone who has both can take one total away from the other, and only what changed is left.
${whatIsLeft(changedDesks(last, now))}`;

/** How many of the questions one person can answer at most: all those about one operation. So many tables of a region they are in. */
export const mostAnswers = (questions) =>
  Math.max(...[...Map.groupBy(questions, ({ joint }) => joint).values()].map(({ length }) => length));

/** A little noise hides next to nobody, and the total does not look any different then. */
function aboutNoise(noise, questions) {
  const most = mostAnswers(questions),
    guess = (tables) => `${ofHundred(guessesRight(noise, tables))} of 100 times`;
  return `
If these answers are not public anyway, think about this before you put the folder online. README.md
says more, under "Noise, for data that is not public".

With this noise, somebody who knows everybody else's answers still guesses right ${guess(most)}
whether one person took part, if that person answered ${most === 1 ? "the question" : `all ${most} questions`}, and ${guess(2 * most)} at
a desk that gives figures of its own. Tossing a coin is right 50 of 100 times.
`;
}

function whatIsLeft({ joined, gone }) {
  const changed = joined.length + gone.length;
  if (changed === 0)
    return "The desks are the same ones, so that is whatever they put right. It may be one person's answers.";
  return `${aboutDesks({ joined, gone })}${changed === 1 ? " So what is left is the table of this one desk." : ""}`;
}
