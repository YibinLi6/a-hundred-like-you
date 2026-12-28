// Texts out of other people's files, before anybody gets to see them.
//
// A sign that nobody can see makes two different things look the same, and a control sign can wipe
// lines off a terminal. So a name must not have any, and messages show them by their number.

import { PlainError } from "./plain-error.js";

/** Signs that take up no room, such as a zero-width space, and those that steer a terminal. */
const INVISIBLE = /[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}]/gu;
/** A space that looks like any other one, but is another sign. */
const ODD_SPACE = /[^\P{Zs} ]/gu;

/** A longer name could push the rest of a list out of sight. */
export const LONGEST_NAME = 100;
/** A message shows no more than this of a value. */
const LONGEST_SHOWN = 60;

/** Whether a text has nothing in it that nobody would see. */
export const isClean = (value) => typeof value === "string" && value.search(INVISIBLE) < 0;

/** A name or a short text without invisible signs, and with plain spaces, one at a time. */
export const cleanName = (text) => text.replace(/\s+/g, " ").replace(INVISIBLE, "").replace(/ +/g, " ").trim();

/** Whether a name is just what it looks like. */
export const isName = (value) =>
  typeof value === "string" && value !== "" && value.length <= LONGEST_NAME && cleanName(value) === value;

/**
 * What somebody typed as a name, the way people will see it.
 *
 * :param whose: whose name it is, for the message, such as "a desk"
 */
export function nameFrom(text, whose) {
  const name = cleanName(text);
  if (isName(name)) return name;
  throw new PlainError(
    `${shown(text)} can't be the name of ${whose}. Use between 1 and ${LONGEST_NAME} signs that people can see.`,
  );
}

/** A number the way people read it, such as "49,151". */
export const inEnglish = (number) => number.toLocaleString("en-GB");

/** A number of things, such as "1 table" or "3 tables". */
export const howMany = (number, thing) => `${number} ${thing}${number === 1 ? "" : "s"}`;

const AND = new Intl.ListFormat("en-GB");
/** With more names than this, a list has only the first few. */
const MOST_TO_LIST = 12;

/** Names in a sentence, such as "a, b and c". */
export const listed = (names) =>
  AND.format(names.length > MOST_TO_LIST ? [...names.slice(0, 3), `${names.length - 3} more`] : names);

const byNumber = (sign) => `\\u{${sign.codePointAt(0).toString(16)}}`;

/** A line for a terminal. A control sign in it could wipe out other lines, or make up new ones. */
export const printable = (line) => line.replace(/\p{Cc}/gu, byNumber);

/** A value for a message: short, and with the number of every sign that would not show. */
export function shown(value) {
  const isLong = typeof value === "string" && value.length > LONGEST_SHOWN;
  const text = JSON.stringify(isLong ? `${value.slice(0, LONGEST_SHOWN)}...` : value) ?? "nothing";
  return (typeof value === "string" ? text : text.slice(0, LONGEST_SHOWN))
    .replace(INVISIBLE, byNumber)
    .replace(ODD_SPACE, byNumber);
}
