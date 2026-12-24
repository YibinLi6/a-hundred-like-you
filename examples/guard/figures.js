// Finds what somebody could take for a fact in a text: prices, percentages, dates, opening hours, lengths of
// time, sizes, how many are left, phone numbers. check.js reads the AI's words with it, and facts.js what the tools
// returned, so both are read in the same way. A number may be written in digits or in words.

import { A_FEW, A_HALF } from "../../shared/guard/languages.js";
import { DIGITS, END, END_OF_DIGITS, inDigits, oneOf, RANGE, START, valueOf, valuesOf } from "../../shared/guard/numbers.js";
import { findTimes, valuesIn } from "../../shared/guard/numerals.js";
import { findStatistics } from "../../shared/guard/statistics.js";
import { A_WEEKDAY, DATES, DATES_IN_NUMBERS, DATES_WITHOUT_MONTH } from "./dates.js";
import { AFTER_AT, LENGTHS, LENGTHS_IN_WORDS, NOON, NOT_COUNTED, TIMES_OF_DAY } from "./times.js";

const make = (source) => new RegExp(source, "gu");

// In "Room-12" the digits belong to a name, and in "10am-5pm" they don't.
const NAME = /(?<![\p{L}\p{N}-])\p{L}[\p{L}\p{N}]*-[\p{L}\p{N}-]*/gu;
const HAS_NUMBER = new RegExp(`\\p{N}|${START}(?:one|eins|eine?[rs]?|un[aeo]?|neuf|sei|once)${END}`, "u"); // most names of things have none

// How many minutes each unit has. A night at a guesthouse is no day.
const TIME = { minute: ["min", 1], hour: ["min", 60], day: ["min", 1440], week: ["min", 10080], fortnight: ["min", 20160], month: ["min", 43830], year: ["min", 525960], decade: ["min", 5259600], night: ["night", 1] };
const HOURS = {
  minute: ["min(?:ute)?s?", "minut[oei]s?", "minuten?", String.raw`minut\p{L}*`, "dakika", "分[钟鐘]"],
  hour: ["hours?", "hrs?", "horas?", "heures?", "stunden?", "or[ae]", String.raw`godzin\p{L}*`, "saat", "小[时時]"],
  day: ["werktagen?", "werktage", "arbeitstagen?", "arbeitstage"],
};
const BETWEEN = /(?<=\p{N}\s+)(?:working|business|full|more|extra|further|calendar|jours ouvrés|días laborables)(?=\s)/giu; // "3 working days"
// What each measure is in metres, square metres, kilograms or litres.
const SIZES = {
  mm: ["m", 0.001], cm: ["m", 0.01], m: ["m", 1], km: ["m", 1000], inch: ["m", 0.0254], foot: ["m", 0.3048], yard: ["m", 0.9144], mile: ["m", 1609.344], sqm: ["sqm", 1], sqft: ["sqm", 0.092903],
  g: ["kg", 0.001], kg: ["kg", 1], oz: ["kg", 0.02834952], lb: ["kg", 0.45359237], ml: ["l", 0.001], cl: ["l", 0.01], l: ["l", 1], pint: ["l", 0.568261],
};
const MEASURES = {
  sqm: ["m[²2]", "sqm", "sq\\.?\\s?m", "square\\s+met(?:re|er)s?", "qm", "quadratmetern?", "m[èe]tres?\\s+carrés?", "metros?\\s+cuadrados?", "mq", "metr[oi]\\s+quadr(?:at)?[oi]"], sqft: ["ft[²2]", "sq\\.?\\s?ft", "square\\s+f(?:ee|oo)t"],
  mm: ["mm", "millimet(?:re|er)s?"], cm: ["cm", "cent[ií]m[eéè]t(?:re|er|ro)s?", "zentimetern?", "centimetri"], m: ["m", "m[eéè]t(?:re|er|ro)s?", "metern?", "metri"], km: ["km", "kms", "[kq]uil[oó]m[eéè]t(?:re|er|ro)s?", "kilomet(?:re|er)s?", "kilometern?", "chilometr[oi]"],
  inch: ["inch(?:es)?"], foot: ["foot", "feet", "ft"], yard: ["yards?"], mile: ["miles?", "millas?", "meilen?"], g: ["g", "grams?", "grammes?", "gramm", "gramos?", "gramm[oi]"], kg: ["kg", "kgs", "kilos?", "kilogram(?:me|m)?s?", "chil[oi]"],
  oz: ["oz", "ounces?"], lb: ["lbs?"], ml: ["ml", "millilit(?:re|er)s?"], cl: ["cl", "centilit(?:re|er)s?"], l: ["l", "lit(?:re|er|ro)s?", "litern?", "litri"], pint: ["pints?"],
};
/** A unit's base and how much of it there is in one: "week" is ["min", 10080]. */
export const UNITS = { ...TIME, ...SIZES };

const SIGN = "[£$€¥₺₽₹]|(?:gbp|eur|usd|chf|pln|ron)";
const COINS = "p|pence|c[eê]nts?|céntimos?|centimes?|centesimi|cêntimos?|groszy";
/** After digits, "cent" is no hundred as in French, and "12'25" is a price in Spain. */
const clear = (text) => text.replace(/(?<=\p{Nd}\s?)c(?=ents?(?!\p{L}))e/giu, "cê").replace(/(?<=\p{Nd})['’](?=\p{Nd}{2}(?!\p{Nd}))/gu, ",");
const MONEY = `${SIGN}|zł|lei|pounds?|quid|dollars?|euros?|pfund|livres?|libras?|sterline|złot\\p{L}*|lir\\p{L}*|元|块`;
const PRICED = "(?<=(?:^|\\s)(?:costs?|charges?|pay|priced at|price is|kostet|kosten|coûte|cuesta|costa)\\s+(?:only\\s+|just\\s+|about\\s+|nur\\s+)?)"; // "it costs 9"
const A_SERVICE = "(?:delivery|shipping|postage|parking|entry|admission|returns?|cancellation|wi-?fi)";
const FREE = `free of charge|for free|(?:at )?no (?:extra |additional )?(?:cost|charge)|free (?=${A_SERVICE}${END})|(?<=${A_SERVICE}\\s+(?:is|are)\\s+(?:\\p{L}+\\s+)?)free|(?:kostenlos|kostenfrei|versandkostenfrei|gratuit)\\p{L}*|umsonst|gratis|(?<=(?:est|sont)\\s+)offerte?s?|sans frais|sin (?:coste|costo|cargo|gastos)|senza (?:costi|spese)`;
const LEFT = "(?:left|remaining|in stock|still free|spare|übrig|frei|verfügbar|auf lager|vorrätig|disponib\\p{L}*|restant\\p{L}*|libres?|en stock|en existencias|in magazzino|liber[ei]|rimast[ei]|kaldı)";
const STILL = "(?:il (?:nous )?(?:en )?reste|quedan?|restano|resta|rimangono|rimane|ci sono ancora)";
const ONLY = "(?:only|just|nur noch|(?:il (?:n['’]en |nous |nous en |en |ne nous |ne )?reste(?:nt)?|plus)(?: plus)? qu(?:e\\s|['’])|sol[oa](?:mente)? (?:nos )?quedan?|(?:resta|restano|rimane|rimangono) solo)"; // after these, "un" is a number
const STARS = "(?:stars?|sternen?|sterne|étoiles?|estrellas?|stelle|estrelas?|gwiazd\\p{L}*|stele|yıldız)";
const SMALL = 10; // up to here a number alone is everyday talk: "one of the two"

// "1." in a list, the address of a link, "step 12", "100% sure" and "mille grazie".
const IN_MARKS = [/1000(?=\s+(?:gracias|grazie|mercis?|dank|thanks)(?!\p{L}))|(?<=(?:grazie|merci)\s+)1000(?!\p{Nd})/gu, /100\s?%(?=\s+(?:sure|certain)(?!\p{L}))/gu, /^[ \t]*(?:[-*]\s+)?\p{Nd}+[.)](?=\s)/gmu, /\]\([^)\s]*\)/gu, make(`(?<=${START}(?:steps?|options?|pages?|questions?)\\s+)\\p{Nd}+`)];

const LINK = /(?:https?:\/\/|www\.)[^\s<>()[\]]*[^\s<>()[\].,;:!?'"*_]|[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/giu;
// "kilnyard.shop/mugs". The ending has small letters, or a missing space would make an address: "It is open.It is …".
const BARE_LINK = /(?<![\p{L}\p{N}@./-])(?:[\p{L}\p{N}-]{2,}\.)+(?:com|org|net|info|eu|io|co|app|shop|store|example|uk|ie|us|ca|au|de|at|ch|fr|be|es|it|pt|nl|pl|ro|tr)(?![\p{L}\p{N}-])(?:\/(?:[^\s<>()[\]]*[^\s<>()[\].,;:!?'"*_])?)?/gu;
const PHONE = /(?<![\p{L}\p{N}])(?:(?:\+\d{1,3}|0)[\d\s()./-]{6,16}\d|\(?\d{3}\)?[\s.-](?:\d{3}[\s.-]\d{3,4}|\d{2}[\s.-]\d{2}[\s.-]\d{2}|\d{6,7})|555-\d{4})(?![\p{L}\p{N}])/gu;
// "KY-4471" and "WELCOME10", but not "A4" or "GBP14.50".
const CODE = /(?<![\p{L}\p{N}-])(?!(?:GBP|EUR|USD|CHF|PLN|RON)\d)(?=(?:-?[A-Z\d]){5})(?=[A-Z\d-]*\d)(?=[A-Z\d-]*[A-Z]{2})[A-Z][A-Z\d]*(?:-[A-Z\d]+)*(?![\p{L}\p{N}])/gu;
const NAMES = "(?:\\p{Lu}[\\p{L}'’-]+\\s+){1,3}", A_STREET = "Street|St|Road|Rd|Lane|Ln|Avenue|Ave|Square|Place|Drive|Close|Court|Way|Row|Hill|Gardens|Terrace|Crescent|Quay|Yard|Walk|Mews|Parade";
// "12 Mill Lane", "Hauptstraße 12", "12, rue des Lilas", "calle Mayor 12"
const ADDRESSES = [
  `(?<![\\p{L}\\p{N}.,-])(?<n>\\p{Nd}{1,4})[a-z]?,?\\s+(?<street>${NAMES})(?:${A_STREET})(?!\\p{L})`, `(?<street>\\p{Lu}[\\p{L}-]*(?:straße|strasse|str\\.|weg|platz|gasse|allee))\\s+(?<n>\\p{Nd}{1,4})(?!\\p{N})`,
  `(?<![\\p{L}\\p{N}.,-])(?<n>\\p{Nd}{1,4}),?\\s+(?:rue|avenue|boulevard|place|quai|chemin|allée|impasse)\\s+(?:d(?:e|es|u)\\s+(?:la\\s+)?|de\\s+l['’]|d['’])?(?<street>\\p{Lu}[\\p{L}'’-]+)`,
  `(?<!\\p{L})(?:[Cc]alle|[Aa]venida|[Pp]laza|[Pp]aseo|[Vv]ia(?:le)?|[Pp]iazza|[Cc]orso)\\s+(?:de(?:l|\\s+la)?\\s+|del(?:la|le)?\\s+)?(?<street>\\p{Lu}[\\p{L}'’-]+(?:\\s+\\p{Lu}[\\p{L}'’-]+){0,2}),?\\s+(?<n>\\p{Nd}{1,4})(?!\\p{N})`,
].map(make);

const ofKind = (kind) => () => ({ kind });
// These are looked for in the text as it is. All others get it in small letters, with its numbers in digits.
const LINKS = [[LINK, ofKind("link")], [BARE_LINK, ofKind("link")]];
const WRITTEN = [
  ...DATES_IN_NUMBERS, [PHONE, ofKind("phone")], [CODE, ofKind("code")],
  ...ADDRESSES.map((pattern) => [pattern, ({ n, street }) => ({ kind: "address", values: [Number(n)], street: street.trim() })]),
];
const withHalf = ({ a, half }) => valuesOf(a).map((value) => value + (half ? 0.5 : 0)); // "two and a half litres"
// In this order: what one of them has found, the next ones don't see.
const FINDERS = [
  ...DATES,
  ...TIMES_OF_DAY,
  ...DATES_WITHOUT_MONTH,
  [make(`${START}(?<a>${DIGITS})(?:\\s*-?\\s*${STARS}${END}|\\s*(?:out\\s+of|/|von|sur|su|sobre|de)\\s*5(?![.,]?\\p{Nd}))`), ({ a }) => ({ kind: "rating", values: [valueOf(a)] })],
  [make(`${START}(?<a>${RANGE})\\s?(?:${COINS})${END}`), ({ a }) => ({ kind: "money", values: valuesOf(a).map((value) => value / 100) })],
  // "14 Euro 50", "14€50", "14 euros con 50", "14 con 50", "un euro e mezzo"
  [make(`${START}(?<a>\\p{Nd}+)\\s?(?:€|euros?|pounds?|franken|francs?)\\s?(?:(?:con|e|y|et|und|and)\\s+)?(?<b>\\p{Nd}{2})(?:\\s?(?:${COINS})${END}|${NOT_COUNTED})`), ({ a, b }) => ({ kind: "money", values: [Number(a) + b / 100] })],
  [make(`${START}(?<a>\\p{Nd}+)\\s+con\\s+(?<b>\\p{Nd}{2})(?!\\p{Nd}|[.,]\\p{Nd}|\\s?(?:%|${MONEY}))`), ({ a, b }) => ({ kind: "money", values: [Number(a) + b / 100] })],
  [make(`${START}(?<a>${RANGE})\\s?(?:${MONEY})\\s+${oneOf(A_HALF)}${END}`), ({ a }) => ({ kind: "money", values: valuesOf(a).map((value) => value + 0.5) })],
  [make(`(?:(?<![\\p{L}\\p{N}])(?:${SIGN})\\s?(?<a>${DIGITS})(?:\\s*(?:[-–]|to|and|bis|und|et|a|y|e)\\s*(?:${SIGN})?\\s?(?<b>${DIGITS}))?|${START}(?<c>${RANGE}|${DIGITS}\\s+(?:und|et)\\s+${DIGITS})\\s?-?(?:${MONEY})(?![\\p{L}\\p{N}])|${PRICED}(?<d>${DIGITS}))${END_OF_DIGITS}`),
    ({ a, b, c, d }) => ({ kind: "money", values: c ? c.split(/\s(?:und|et)\s/).flatMap(valuesOf) : [a ?? d, b].filter(Boolean).map(valueOf) })],
  [make(`${START}(?<a>\\p{Nd})\\s?m\\s?(?:e\\s+)?(?<b>\\p{Nd}{2})(?!\\p{Nd}|\\s?${oneOf(["cm", "m", "mm"])})`), ({ a, b }) => ({ kind: "size", unit: "cm", values: [a * 100 + Number(b)] })], // "1 m 60"
  ...Object.entries(MEASURES).map(([unit, names]) => [make(`${START}(?<a>${RANGE})(?<half>\\s+${oneOf(A_HALF)})?[\\s-]*${oneOf(names)}(?![\\p{L}\\p{N}²])`), (found) => ({ kind: "size", unit, values: withHalf(found) })]),
  ...LENGTHS,
  ...Object.entries(HOURS).map(([unit, names]) => [make(`${START}(?<a>${RANGE})(?<half>\\s+${oneOf(A_HALF)})?[\\s-]*${oneOf(names)}(?!\\p{L})`), (found) => ({ kind: "time", unit, values: withHalf(found) })]),
];
const FINDERS_IN_WORDS = [
  A_WEEKDAY,
  NOON,
  ...LENGTHS_IN_WORDS,
  [make(`${START}(?:${FREE})(?!\\p{L})`), () => ({ kind: "money", values: [0] })],
  [make(`${START}(?:half[- ]price|zum halben preis|à moitié prix|a mitad de precio|a metà prezzo)${END}`), () => ({ kind: "percent", values: [50] })],
  ...Object.entries(HOURS).map(([unit, names]) => [make(`${START}${oneOf(A_FEW)}\\s+${oneOf(names)}(?!\\p{L})`), () => ({ kind: "time", unit, values: ["few"] })]),
];
const COUNTED = [
  make(`${START}(?<a>${DIGITS})(?=(?:\\s+[\\p{L}'’-]+){0,3}?\\s+${LEFT}${END}|\\s+available${END})`),
  make(`(?<=${START}${STILL}\\s+)(?<a>${DIGITS})(?!\\p{L})`),
  make(`(?<=${START}${ONLY}\\s*)(?<a>une?|un[ao]|ein(?:e[rs]?|s)?)(?!\\p{L}|\\s+(?:peu|poco|po['’]|paar|bisschen))`),
  make(`(?<=${START}(?!only|just)${ONLY}\\s*)(?<a>${DIGITS})(?!\\p{L})`),
];
const ANY = make(`${START}${DIGITS}(?:st|nd|rd|th)?${END_OF_DIGITS}`);

// A shop with 200 things gives the same names 200 times, and all of it again with the next question.
const known = new Map(), MOST_KNOWN = 5000;

/**
 * The figures of a text, in order: [{ start, end, kind, … }].
 *
 * kind   "money", "percent", "size", "time" (how long), "count" (how many are left), "rating" and "number" have
 *        values, "size" and "time" a unit as well. "clock" has times, "date" has dates, "weekday" a weekday from 0,
 *        "share" a key, "address" a street, "phone", "link" and "code" the text
 * or     what the same words can mean as well: "from 7" may be a time or an age
 * isTalk a number up to ten that stands alone. Nobody has to have said it
 */
export function figuresIn(text) {
  if (known.size > MOST_KNOWN) known.clear();
  if (!known.has(text)) known.set(text, inLines(text));
  return known.get(text);
}

/** No figure goes on in the next line: "£24" and then "- 1 bowl" is no "£24 - 1". */
function inLines(text) {
  let at = 0;
  return text.split("\n").flatMap((line) => {
    const from = at;
    at += line.length + 1;
    return find(line).map((figure) => ({ ...figure, start: from + figure.start, end: from + figure.end }));
  });
}

function find(text) {
  const { text: all, place } = inDigits(clear(text)), read = all.replace(NAME, (name) => name.replace(/\p{Nd}/gu, "_")), found = [];
  const add = (figure) => { if (!found.some(({ start, end }) => figure.start < end && start < figure.end)) found.push(figure); };
  const each = (pattern, kindOf) => {
    for (const match of read.matchAll(pattern)) {
      const figure = kindOf(match.groups ?? {}, match), at = place(match.index, match.index + match[0].length);
      // "May" and "March" are months only with a capital letter.
      if (figure && !(figure.kind === "date" && /(?<!\p{L})(?:may|march)(?!\p{L})/u.test(text.slice(at.start, at.end)))) add({ ...at, text: text.slice(at.start, at.end), ...figure });
    }
  };
  const asWritten = (list) => {
    for (const [pattern, kindOf] of list) {
      for (const { 0: said, index, groups } of text.matchAll(pattern)) {
        const figure = kindOf(groups ?? {});
        if (figure) add({ start: index, end: index + said.length, text: said, ...figure });
      }
    }
  };
  const isTalk = (value) => value <= SMALL && Number.isInteger(value);
  asWritten(LINKS);
  if (HAS_NUMBER.test(all)) {
    asWritten(WRITTEN);
    for (const pattern of IN_MARKS) each(pattern, () => ({ kind: "number", values: [], isTalk: true }));
    for (const [pattern, kindOf] of FINDERS) each(pattern, kindOf);
  }
  for (const [pattern, kindOf] of FINDERS_IN_WORDS) each(pattern, kindOf);
  const parts = (list, figure) => list.forEach((one) => add({ start: one.start, end: one.end, text: text.slice(one.start, one.end), ...figure(one) }));
  const statistics = findStatistics(text);
  parts(statistics.filter(({ kind }) => kind === "percent"), ({ start, end }) => ({ kind: "percent", values: [...valuesIn(text.slice(start, end))] }));
  parts(findTimes(text.replace(BETWEEN, (word) => " ".repeat(word.length))), ({ unit, values }) => ({ kind: "time", unit, values }));
  parts(statistics.filter(({ kind }) => kind === "share" || kind === "odds"), ({ start, end, key }) => ({ kind: "share", key, values: [...valuesIn(text.slice(start, end))] }));
  for (const pattern of COUNTED) each(pattern, ({ a }) => ({ kind: "count", values: [valueOf(a) ?? 1] }));
  each(AFTER_AT[0], (groups) => { const figure = AFTER_AT[1](groups); return figure && { ...figure, isTalk: isTalk((figure.or ?? figure).values[0]) }; }); // "at 45" is no time
  each(ANY, (_, [number]) => { const value = valueOf(number.replace(/(?:st|nd|rd|th)$/, "")); return { kind: "number", values: [value], isTalk: isTalk(value) }; });
  return found.sort((one, other) => one.start - other.start).reduce((all, figure) => (isOneWith(all.at(-1), figure, text) ? [...all.slice(0, -1), together(all.at(-1), figure, text)] : [...all, figure]), []);
}

/** "2 hours 10 minutes" is one length of time. */
const isOneWith = (before, { kind, unit, start }, text) => before?.kind === "time" && kind === "time" && !before.or && UNITS[before.unit][0] === UNITS[unit][0] && UNITS[before.unit][1] > UNITS[unit][1] && /^\s*(?:and|und|et|y|e|i)?\s*$/.test(text.slice(before.end, start));
const together = (one, { unit, values, end }, text) => ({ ...one, end, text: text.slice(one.start, end), unit, values: [(one.values[0] * UNITS[one.unit][1]) / UNITS[unit][1] + values[0]] });
