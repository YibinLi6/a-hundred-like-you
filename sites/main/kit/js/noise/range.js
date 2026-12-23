// How wide the likely range gets with noise. The kit works it out. This file only makes up a group of
// people for it, of whom one half could do it.

import { answerFrom, layoutOf } from "../kit.js";

// Five answers, of which two count, and no traits: the group is one square for each answer.
const QUESTION = { levels: ["0", "1", "2", "3", "4"], counted: ["3", "4"], traits: [] };
const LAYOUT = layoutOf({}, QUESTION);

/** The likely range, as the kit would show it: { low, high }, two shares. */
export function rangeFor(people, noise) {
  return answerFrom(LAYOUT, [people / 2, 0, 0, 0, people / 2], {}, noise).everyone;
}

/** With how many people the range would be just as wide without noise. */
export function worth(people, noise) {
  const { low, high } = rangeFor(people, noise);
  let left = people;
  while (left > 1 && width(rangeFor(left, 0)) < high - low) left -= 1;
  return left;
}

const width = ({ low, high }) => high - low;
