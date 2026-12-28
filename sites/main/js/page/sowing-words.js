// What the page says next to the advice on kneeling about what can be sown then (sowing.js).

import { moment, t, together } from "../../ui/translate.js";
import { kneelingFrom } from "../months.js";
import { MONTHS } from "../sow-clock.js";
import { fromMe, smooth } from "./wording.js";

export const NAMES = Array.from({ length: 12 }, (_, i) =>
  moment(new Date(Date.UTC(2026, i, 15)), { month: "long", timeZone: "UTC" }),
);
export const nameOf = (month) => NAMES[month - 1];

/**
 * The question, as the visitor would ask it. ../errands.js has to understand these words, too.
 *
 * :param month: the name of the month of the operation, or an element in which they choose it
 * :param whose: "mum", or null for the visitor's own knee (see whose.js)
 */
export const sowingQuestion = (month, whose = null) => [
  fromMe(t`My operation is in ${month}.`, whose),
  whose
    ? smooth(t`What could my ${t(whose)} sow once kneeling is allowed again?`)
    : t`What could I sow once I may kneel again?`,
];

/** Whether Sow Clock's list has something for the month in which somebody may kneel again, after an operation in `month`. */
export const isInTime = (advice, month) => MONTHS.includes(kneelingFrom(advice, month));

export const sayDays = ([from, to]) => (from === to ? t`${from} days` : t`${from} to ${to} days`);

/** In which month there is a first harvest, or between which two. */
export function sayReady([first, last]) {
  if (first === last) return t`ready in ${nameOf(first)}`;
  return last === (first % 12) + 1
    ? t`ready in ${nameOf(first)} or ${nameOf(last)}`
    : t`ready between ${nameOf(first)} and ${nameOf(last)}`;
}

/** What of the bed is ours: the months, but not the list. And one name that somebody would look for in vain on Sow Clock's page. */
export const sumOf = (plants, month) =>
  together(
    t`The months of the harvest are our own sum, for seeds sown in the middle of ${nameOf(month)}.`,
    t`We don't run Sow Clock and haven't checked its list.`,
    plants.some(({ id }) => id === "zucchini") && t`Courgettes are called “Zucchini” there.`,
  );
