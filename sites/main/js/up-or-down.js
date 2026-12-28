// Which way somebody means on the stairs. With a new knee people were asked about the way down, with a new hip about the
// way up. Whoever writes only of the other way still gets that question, the closest there is, and has to be told. The
// page does it under what it heard, and the bridge in its reply to another site.
//
// In English and in the other languages of the page, on folded text (quotes.js).

const TO_STAIRS = "(?:stairs?|staircase|steps|flight)\\b",
  A_ESCALERAS = "(?:escaleras?|escalon(?:es)?|peldanos?|pisos?|plantas?)\\b",
  LEVELS = "(?:[得了到去]{1,2}|[一二三四五六七八九十两兩几幾\\d]+[层層级級个個]?)?(?:楼|樓|台阶|台階|臺階)";

/** The stairs up, and not "up and down the stairs". The English ones serve the bridge alone, too. */
export const UP = {
  en: new RegExp(`(?<!\\bdown (?:and|or) )\\b(?:climb\\w*|up) (?:(?!down)\\w+ ){0,3}${TO_STAIRS}|\\bupstairs\\b`, "g"),
  es: new RegExp(`\\bsub(?:ir\\w*|iendo\\w*|[oea]|imos) (?:\\w+ ){0,4}${A_ESCALERAS}|\\bescaleras arriba\\b`, "g"),
  zh: new RegExp(`(?:(?<![晚早马馬以])上|爬|登)${LEVELS}|[楼樓]梯?上[去来來]?`, "g"),
};
/** The stairs down, in the same way. */
export const DOWN = {
  en: new RegExp(`(?<!\\bup (?:and|or) )\\bdown (?:(?!up)\\w+ ){0,3}${TO_STAIRS}|\\bdownstairs\\b`, "g"),
  es: new RegExp(`\\bbaj(?:ar\\w*|ando\\w*|[oea]|amos) (?:\\w+ ){0,4}${A_ESCALERAS}|\\bescaleras abajo\\b`, "g"),
  zh: new RegExp(`下${LEVELS}|[楼樓]梯?下[去来來]?`, "g"),
};
// "Climb the stairs and come down again" is about both.
const ALSO_UP =
    /(?<!\b(?:get|gets|getting|stand|standing|give|giving|end|pick) )\bup\b|\bclimb|\bsub(?:ir|iendo|o\b|e\b)|\barriba\b|上下/,
  ALSO_DOWN =
    /(?<!\b(?:sit|sits|sitting|lie|lies|lying|fall|falling|kneel|kneeling|bend|bending|slow|slowing) )\bdown\b|\bbaj(?:ar|ando|o\b|e\b|a\b)|\babajo\b|上下/;

const has = (text, ways) => Object.values(ways).some((way) => text.search(way) >= 0);

/**
 * Whether somebody writes of the stairs only in the way that people with this joint were not asked about.
 *
 * :param text: their words, folded
 * :param joint: "knee" or "hip"
 */
export function isOtherWay(text, joint) {
  const [asked, other, also] = joint === "knee" ? [DOWN, UP, ALSO_DOWN] : [UP, DOWN, ALSO_UP];
  return has(text, other) && !has(text, asked) && !also.test(text);
}
