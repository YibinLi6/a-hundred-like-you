// A table that was added up has squares with very few people in them. No page of ours prints those numbers. This alone
// protects nobody: whoever adds up the tables has them (docs/TRUST-AND-LIMITS.md).

import { number } from "./dom.js";

/** From so many people on, a square shows its number. */
const SHOWN_FROM = 8;

export const isFew = (people) => people > 0 && people < SHOWN_FROM;

/** What a square shows: "1,204", or a dot. */
export const inSquare = (people) => (isFew(people) ? "·" : number(people));

/** The same in a sentence and for a screen reader: "1,204", or "fewer than 8". */
export const inWords = (people) => (isFew(people) ? `fewer than ${SHOWN_FROM}` : number(people));
