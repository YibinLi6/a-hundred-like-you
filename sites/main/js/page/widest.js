// The visitor's own words stand in large type, and nobody knows how long a word can get in their
// language. A stylesheet that knows the widest one can choose letters that never tear it in two.

const pen = document.createElement("canvas").getContext("2d");
// Lines can end at these, and between any two signs of a language that is written without spaces.
const GAPS = /[\s\-/\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]+/u;

/** How wide the widest word of a quote is in our large type, in em. */
export function widestIn(quote) {
  pen.font = "640 100px Jost";
  return Math.max(100, ...`\u201c${quote}\u201d`.split(GAPS).map((word) => pen.measureText(word).width)) / 100;
}
