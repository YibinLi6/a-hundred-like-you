// Whether a desk's own figures are in order, and what everybody can tell from them. own.js makes them.

import { FEW, FEWEST_PEOPLE } from "./answer.js";
import { isId } from "./fields.js";
import { PlainError } from "./plain-error.js";

/** The number of people is rounded to the nearest five. */
export const ROUNDED_TO = 5;
const ROUNDING = Math.floor(ROUNDED_TO / 2);
/** A figure that the noise can move by more than this many of a hundred helps nobody. */
export const MOST_OFF = 20;

/**
 * How far a blurred share can be from the exact one, in people out of a hundred: 95 of 100 are no further off. It comes
 * from the two numbers that everybody can read, so it tells nothing more, and everybody can work it out again.
 */
export const giveOrTake = ({ people, of100 }, noise) =>
  Math.ceil((1.96 * noise * Math.sqrt((100 - of100) ** 2 + of100 ** 2)) / people);

/**
 * Makes sure that own.json holds figures, or says that there are none. If the region agreed on noise, they have to carry
 * just as much, and each has to say how far it can be off. Otherwise somebody will take it for an exact one.
 *
 * :param own: what is in own.json
 * :param agreed: the noise of the region, which desk.json names, too
 */
export function checkFigures({ noise = 0, figures, heldBack = {} }, agreed = 0) {
  if (figures === null) return;
  const isShare = (value) => Number.isInteger(value) && value >= 0 && value <= 100;
  const isExact = ({ of100, before }) => isShare(of100) && (before === undefined || isShare(before));
  const isBlurred = ({ people, of100, before, giveOrTake: off }) =>
    isShare(of100) && before === undefined && off === giveOrTake({ people, of100 }, noise) && off <= MOST_OFF;
  const isHeldBack = ({ few }, id) =>
    noise === 0 && (few === "counted" || few === "others") && !Object.hasOwn(figures, id);
  const areAll = (entries, isRight) =>
    typeof entries === "object" &&
    entries !== null &&
    !Array.isArray(entries) &&
    Object.entries(entries).every(
      ([id, entry]) =>
        isId(id) && Number.isSafeInteger(entry?.people) && entry.people >= FEWEST_PEOPLE && isRight(entry, id),
    );
  if (typeof noise === "number" && noise !== agreed) {
    const say = (amount) => (amount === 0 ? "no noise" : `noise of ${amount}`);
    throw new PlainError(
      `own.json says that its figures carry ${say(noise)}, but ${say(agreed)} was agreed. Do not use them. Ask for a new file.`,
    );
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
export const fewerThan = (noise = 0) =>
  noise === 0 ? FEWEST_PEOPLE : Math.ceil((mostWithout(noise) + 5 * noise) / 10) * 10;

/**
 * How far the noise can move what the desks' own figures say together from the total of the region. The first part is
 * chance: six times the noise in all cells of the total and in both numbers of each desk. The second one is there because
 * nobody can be less than nobody, and few people are shown only if they look like more. At worst, only the draws that
 * add somebody are left. On average that is .4 times the noise for each number.
 */
export const roomForNoise = (noise, cells, desks) => noise * (6 * Math.sqrt(cells + 2 * desks) + 0.8 * desks);

/** How few and how many of these people can have given an answer that counts. */
export function countedBehind(figures, questionId, noise = 0) {
  const { least, most } = peopleBehind(figures, questionId, noise),
    { of100, few } = figures?.[questionId] ?? {};
  if (few) return few === "counted" ? { least: 0, most: FEW } : { least: least - FEW, most };
  if (of100 === undefined) return { least: 0, most };
  // ofHundred rounds to the nearest one, but 0 stands for all below 1, and 100 for all above 99.
  const lowest = of100 === 100 ? 0.99 : Math.max(0, of100 - 0.5) / 100,
    highest = of100 === 0 ? 0.01 : Math.min(100, of100 + 0.5) / 100;
  return { least: Math.ceil(least * lowest), most: Math.floor(most * highest) };
}
