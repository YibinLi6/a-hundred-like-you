// What "bundle" says about a region's totals before they go online: whom they could give away.

import { ofHundred } from "../lib/answer.js";
import { guessesRight } from "../lib/noise.js";
import { openRegion } from "../lib/open.js";
import { PlainError } from "../lib/plain-error.js";
import { listed } from "../lib/text.js";
import { areMostlyTheSame, withFewPeople, withOneAnswer } from "../lib/totals.js";
import { regionsAt } from "./places.mjs";

const withTotals = async ({ region, catalogue, total }) => ({ region, totals: await Promise.all(catalogue.questions.map(({ id }) => total(id))) });

/**
 * The edition before this one. Without --last it may still be in the folder that this one goes to.
 *
 * :return: a list of { region, totals }. A place can hold several regions, and only the one with the
 *   same people will look like this one
 */
export async function readLast({ last, site }, { epoch }) {
  try {
    const opened = await Promise.all((await regionsAt(last ?? site)).map(({ read, options }) => openRegion(read, options)));
    const others = opened.filter(({ region }) => region.epoch !== epoch);
    if (others.length === 0) throw new PlainError(`${last} holds this same edition. Give the one before it, or leave out --last.`);
    return await Promise.all(others.map(withTotals));
  } catch (error) {
    if (last) throw error;
    return []; // nothing there yet, or nothing that could still be read
  }
}

/**
 * :param read: reads the files of the region that was just packed
 * :param earlier: what readLast found
 * :param enough: how many people a group has to have, by the rule of this region
 * :return: a text, or "" if there is nothing to say. Noise is there to blur just these things, so with
 *   noise it says how well that works
 */
export async function aboutTotals(read, earlier, enough) {
  const { region, totals } = await withTotals(await openRegion(read));
  if (region.noise > 0) return aboutNoise(region.noise, totals.map(({ question }) => question));
  const few = withFewPeople(totals, enough), alike = withOneAnswer(totals, enough), same = earlier.filter((other) => other.region.noise === 0 && areMostlyTheSame(other.totals, totals));
  const named = (some) => listed(some.map(({ question }) => `"${question.id}"`));
  const notes = [
    ...(few.length === 0 ? [] : [`In ${few.length} of ${totals.length} totals, some combinations of answers were given by only ${enough === 2 ? "1 person" : `1 to ${enough - 1} people`}: ${named(few)}.
Somebody who knows such a person well could find the rest of their answers there. Fewer traits, more
desks or noise make that rarer.`]),
    ...(alike.length === 0 ? [] : [`In ${alike.length} of ${totals.length} totals, everybody in some groups of ${enough} people or more gave the same answer: ${named(alike)}.
Whoever knows that somebody belongs to such a group, by their other answers, knows this one as well. It
does not help that the group is large. Fewer traits, more desks or noise make it rarer.`]),
    ...same.map((other) => `More than half of the answers seem to be the same ones as in the last edition, ${other.region.epoch.split(".")[0]}.
Anyone who has both can take one total away from the other, and only what changed is left.
${whatIsLeft(other.region, region)}`),
  ];
  return notes.length === 0 ? "" : `
If these answers are not public anyway, think about this before you put the folder online. README.md
says more, under "Starting a group, leaving it, joining it".

${notes.join("\n\n")}
`;
}

/** A little noise hides next to nobody, and the total does not look any different then. */
function aboutNoise(noise, questions) {
  const most = Math.max(...[...Map.groupBy(questions, ({ joint }) => joint).values()].map(({ length }) => length)); // all about one operation
  return `
If these answers are not public anyway, think about this before you put the folder online. README.md
says more, under "Noise, for data that is not public".

With this noise, somebody who knows everybody else's answers still guesses right ${ofHundred(guessesRight(noise, most))} of 100 times
whether one person took part, if that person answered ${most === 1 ? "the question" : `all ${most} questions`}. Tossing a coin is right 50 of
100 times.
`;
}

function whatIsLeft(last, now) {
  const [joined, gone] = [[now, last], [last, now]].map(([one, other]) => one.desks.filter(({ code }) => other.desks.every((desk) => desk.code !== code)));
  if (joined.length + gone.length === 0) return "The desks are the same ones, so that is whatever they put right. It may be one person's answers.";
  const named = (what, desks) => (desks.length === 0 ? [] : [`${what}: ${listed(desks.map(({ name, code }) => `${name} (${code})`))}.`]);
  return [
    ...named("New in the list", joined),
    ...named("Not in the list any more", gone),
    ...(joined.length + gone.length === 1 ? ["So what is left is the table of this one desk."] : []),
  ].join(" ");
}
