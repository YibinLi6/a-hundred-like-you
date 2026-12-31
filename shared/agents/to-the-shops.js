// "I want to walk to the shops" is one wish: to do the shopping by themselves. Heard as two, it brings a second scene and
// more questions that nobody asked for. It is two where they say how far they want to get, or walk for its own sake, too.
// All text here is folded, in any of our ten languages.

import { long } from "./phrases.js";

const HOW_FAR = long(
  new RegExp(
    [
      "\\b(?:miles?|minutes?|mins|yards?|blocks?|half an hour|an hour|minutos?|cuadras|minuten?|minuti|minut[ey]?|dakika\\w*|(?:kilo)?met(?:re|er|ro|ri|row|ros)s?|km|chilometr\\w*|quilometros?)\\b",
      "(?<!\\bas )\\bfar\\b|\\b(?:and back|long way|in one go|ida y vuelta|aller retour|hin und zuruck|andata e ritorno|ida e volta|lejos|loin|weit|lontano|longe|daleko|departe|uzak\\w*)\\b",
      "\\b(?:without|sin|sans|ohne|senza|sem|bez|fara) (?:\\w+ ){0,2}(?:stop{1,2}ing|stop|resting|rest|break|sitting|parar(?:me)?|descansar|arreter|pause|fermar\\w*|parar|odpoczynku|oprire|pauza)\\b",
      "公里|分[钟鐘]|[远遠]|[\\d一二三四五六七八九十百几幾两兩] ?[米里]|一口[气氣]",
    ].join("|"),
  ),
);
// What makes two wishes of it, or gives the walk a sense of its own: "walk and shop", "walk go shop", "walk the dog to the shop".
const APART =
  /\b(?:and|or|then|go|get|do (?:my|the|our|some)|y|o|et|ou|puis|und|oder|e|poi|i|oraz|lub|si|sau|ve|veya|dog|perr[oa]|chien|hund|cane|cao|cachorr[oa]|pies|psem|cainele|kopegimi?)\b|[和跟或还還狗]/;
const AND_ELSEWHERE = /\bwalk(?:ing)? (?:\w+ ){1,6}(?:and|or) (?:in|on|along|up|round|around|over|through|by)\b/; // "walk to the shops and in the hills"

/**
 * Whether all that a clause says about walking is the way to the shops.
 *
 * :param walks: finds the first word for walking in a text, as exec() does
 * :param shops: the same for the shopping
 * :param message: all they wrote
 */
export function isTheWayToTheShops(clause, { walks, shops }, message) {
  const walk = walks(clause),
    shop = shops(clause);
  if (!walk || !shop || HOW_FAR.test(message) || AND_ELSEWHERE.test(message)) return false;
  const [first, last] = walk.index < shop.index ? [walk, shop] : [shop, walk],
    end = first.index + first[0].length;
  const between = clause.slice(end, last.index).trim();
  return (
    last.index >= end &&
    between.split(" ").length <= 4 &&
    !APART.test(between) &&
    !walks(`${clause.slice(0, first.index)} ${clause.slice(last.index + last[0].length)}`)
  );
}
