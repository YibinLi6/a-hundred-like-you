// The question that the page offers next to the advice on kneeling (sowing.js), and when the guide can ask it.

import { t } from "../../ui/translate.js";
import { kneelingFrom } from "../months.js";
import { fromMe, smooth } from "./wording.js";

/**
 * What the guide is asked, as if the visitor had typed it. ../errands.js has to understand these words.
 *
 * :param month: the name of the month of the operation, or an element in which they choose it
 * :param whose: "mum", or null for the visitor's own knee (see whose.js)
 */
export const sowingQuestion = (month, whose = null) => [
  fromMe(t`My operation is in ${month}.`, whose),
  whose ? smooth(t`What could my ${t(whose)} sow once kneeling is allowed again?`) : t`What could I sow once I may kneel again?`,
];

/**
 * Whether that website knows what can be sown once somebody may kneel again. Its list is about the time around
 * the last spring frost.
 *
 * :param site: its entry in ../../neighbours.json
 * :param advice: the card of the recovery desk on kneeling
 * :param month: that of the operation, from 1 to 12
 */
export const isInTime = ({ errands }, advice, month) => errands.some(({ afterKneeling, months }) => afterKneeling && months.includes(kneelingFrom(advice, month)));
