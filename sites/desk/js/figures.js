// Says in words how one thing went here. The figure never stands without what is usual, and a blurred
// one never without how far it can be off.

import { rangeOf, sayShare } from "../count/say-chance.js";
import { inEnglish } from "../ui/translate.js";
import { BLURRED, RECORDS_ONLY } from "./sentences.js";

const questionOf = ({ catalogue }, id) => catalogue.questions.find((question) => question.id === id);

/** "Kneel down and get up again, after a new knee" */
export function labelOf(desk, id) {
  const { name, joint } = questionOf(desk, id);
  return `${name}, after a new ${joint}`;
}

const goalOf = ({ id, joint }) => id.slice(joint.length + 1);

/** The same on a small button next to what is said about another question: "After a new hip", or "Do my own shopping". */
export function shortOf(question, beside) {
  if (goalOf(question) === goalOf(beside)) return `After a new ${question.joint}`;
  return question.joint === beside.joint ? question.name : undefined;
}

export const isLeftOut = (desk, id) =>
  !desk.figures[id] && (questionOf(desk, id).leaveOut ?? []).some((start) => desk.code.startsWith(start));

/** Why there is no figure from here, or null if there is one. */
export function whyNone(desk, id) {
  const { name } = questionOf(desk, id);
  if (desk.figures[id]) return null;
  return isLeftOut(desk, id)
    ? `The answers to "${name}" from here are not used, because something seems to have gone wrong when they were recorded.`
    : `The records hold too few answers to "${name}" from here to say something fair.`;
}

/**
 * "28 of 100 people operated on here could kneel down and get up again with little or no difficulty,
 * about six months after a new knee. 26 to 31 would be usual for people who were much the same
 * before the operation."
 *
 * :param desk: with `usual`, what usual.json in its folder holds
 */
export function sayFigure(desk, id) {
  const question = questionOf(desk, id),
    own = desk.figures[id],
    beside = desk.usual.figures[id];
  if (!own)
    return `${whyNone(desk, id)} ${isLeftOut(desk, id) ? `${RECORDS_ONLY} ` : ""}The page shows how it was across England.`;
  const { range, label } = beside ? rangeOf(question, beside) : {},
    off = own.giveOrTake;
  return `${sayShare(own.of100)} of 100 people operated on here${off ? `, give or take ${off},` : ""} ${question.can}, about six months after a new ${question.joint}. ${off ? `${BLURRED} ` : ""}${beside ? `${inEnglish(range)} ${inEnglish(label)}.` : "For this hospital we can't say what would be usual."}`;
}
