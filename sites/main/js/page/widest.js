// How wide words are in our large type, in em. The visitor's own words stand in it, and nobody knows how
// long a word can get in their language. A stylesheet that knows the widest one can choose letters that never
// tear it in two.

import { t } from "../../ui/translate.js";

const pen = document.createElement("canvas").getContext("2d");
// Lines can end at these, and between any two signs of a language that is written without spaces.
const GAPS = /[\s\-/\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]+/u;

/** How wide one line is. Its letters stand closer together than in the font, each by `close` em (letter-spacing). */
export function widthOf(line, close = 0) {
  pen.font = "640 100px Jost";
  return pen.measureText(line).width / 100 - close * line.length;
}

/** How wide the widest word of a text is, or 1 for very short ones. */
export const widestWord = (text, close = 0) =>
  Math.max(
    1,
    ...String(text)
      .split(GAPS)
      .map((word) => widthOf(word, close)),
  );

/** The same for a quote, with its marks. */
export const widestIn = (quote) => widestWord(t`“${quote}”`);
