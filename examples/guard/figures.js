// Finds the figures in a text: "£14.50", "10%", "28 cm", "9.30 am", "16 January". The AI's answer is read with it, and
// so are the texts in what your tools returned. A number may be written in digits or in words. The words are English,
// German, French, Spanish and Italian. What this file can't read for certain, it leaves alone.

import { DIGITS, END, inDigits, oneOf, START, valueOf } from "../../shared/guard/numbers.js";

/** The source of a pattern for any of these words. */
export const words = (list) => oneOf(list.split(/,\s+/));
const N = `(?<n>${DIGITS})`;

const SIGN = words("£, €, \\$, gbp, eur, usd, chf");
const MONEY = words("£, €, \\$, gbp, eur, usd, chf, pounds?, quid, euros?, dollars?, francs?, franken");
const COINS = words("p, pence, ¢, ¢ents?, centimes?, céntimos?, centesimi");
const PERCENT = words("%, percent, per cent, prozent, pour cent, por ciento, per cento");

// What each unit measures, how large it is, and its names.
export const UNITS = [
  ["time", 1, "min, mins, minutes?, minuten, minutos?, minut[oi]"],
  ["time", 60, "h, hrs?, hours?, std, stunden?, heures?, horas?, or[ae]"],
  [
    "time",
    1440,
    "days?, nights?, tage?n?, werktage?n?, nacht, nächten?, jours?, nuits?, d[ií]as?, noches?, giorn[oi], nott[ei]",
  ],
  ["time", 10080, "weeks?, wochen?, semaines?, semanas?, settiman[ae]"],
  ["time", 43800, "months?, monate?n?, mois, meses, mes[ei]?"],
  ["time", 525600, "years?, jahre?n?, ans, années?, años?, ann[oi]"],
  ["time", 1 / 60, "secs?, seconds, sekunden, secondes, segundos"],
  ["time", 1 / 60000, "ms"],
  ["length", 0.1, "mm"],
  ["length", 1, "cm, centimet(?:re|er)s?, zentimetern?, centimètres?, centímetros?, centimetri"],
  ["length", 2.54, "inch, inches"],
  ["length", 30.48, "foot, feet, ft"],
  ["length", 100, "m, met(?:re|er)s?, metern?, mètres?, metros?, metr[oi]"],
  ["length", 100000, "km, kilomet(?:re|er)s?, kilometern?, kilomètres?, kilómetros?, chilometr[oi]"],
  ["length", 160934, "miles?"],
  ["weight", 1, "g, grams?, gramm, grammes?, gramos?, gramm[oi]"],
  ["weight", 1000, "kg, kilos?, kilograms?, kilogramm, chil[oi]"],
  ["volume", 1, "ml"],
  ["volume", 10, "cl"],
  ["volume", 1000, "l, lit(?:re|er)s?, litern?, litros?, litr[oi]"],
  [
    "area",
    1,
    "m2, sqm, qm, mq, square met(?:re|er)s?, quadratmetern?, mètres carrés, metros cuadrados, metri quadrati",
  ],
].map(([measures, size, names]) => ({ measures, size, names: words(names) }));
const [MINUTES, HOURS] = UNITS;
const OTHER_UNITS = UNITS.filter((unit) => unit !== HOURS)
  .map(({ names }) => names)
  .join("|");

/** The names of the months in the five languages, as the browser knows them: Map { "march" > 2 }. */
const MONTHS = new Map(
  ["en", "de", "fr", "es", "it"].flatMap((language) =>
    ["long", "short"].flatMap((month) => {
      const format = new Intl.DateTimeFormat(language, { day: "numeric", month, timeZone: "UTC" });
      const nameOf = (i) => format.formatToParts(Date.UTC(2027, i, 15)).find(({ type }) => type === "month").value;
      return Array.from({ length: 12 }, (_, i) => [nameOf(i).toLowerCase().replace(".", ""), i]);
    }),
  ),
);
MONTHS.delete("set"); // Italian for September, and English for a set

const DAY = "(?<d>\\d{1,2})",
  NTH = "(?:st|nd|rd|th|er|º|\\.)?";
const MONTH = `(?<month>${oneOf([...MONTHS.keys()])})`;
const YEAR = "(?<y>\\d{4})";
const HOUR = "(?<!\\d[.,])(?<h>\\d{1,2})";
const MIN = "(?<min>[0-5]\\d)";

const A_PART = words(
  "half, a half, quarter, halb, viertel, demie?, quart, le quart, media, medio, cuarto, mezz[ao], un quarto",
);
const TO_IT = words("and, past, to, und, vor, nach, et, moins, y, menos, e, meno");
const UNTIL = words("–, to, and, until, bis, und, au, et, al, y, e");
const POINT = words("point, komma, virgule, con, coma, virgola");
const LEFT = words("left, remaining, in stock, übrig, auf lager, restante?s?, en stock, in magazzino, rimast[ei]");
const STILL = words("nur noch, il reste, il ne reste que, quedan, solo quedan, restano, ci sono ancora");
const THANKS = words("gracias, grazie, mercis?, dank");
const ENDINGS = words("com, org, net, info, eu, shop, example, uk, de, at, ch, fr, es, it");
// The rest of a web address: up to a space or a bracket, without the last full stop.
const REST = "[^\\s<>()[\\]]*[^\\s<>()[\\].,;:!?'\"*_]";

const asPatterns = (list) => list.map(([kind, source, unit]) => ({ kind, pattern: new RegExp(source, "gu"), unit }));
// In this order: what one of them has found, the next ones don't see. These get the text as it is.
const WRITTEN = asPatterns([
  ["link", `(?:https?://|www\\.)${REST}`],
  ["link", "[\\p{L}\\d._+-]+@[\\p{L}\\d-]+(?:\\.[\\p{L}\\d-]+)+"], // an e-mail address
  ["link", `(?<![\\p{L}\\d@./-])(?:[\\p{L}\\d-]+\\.)+${ENDINGS}${END}(?:/${REST})?`],
  ["date", `(?<!\\d)${YEAR}-(?<m>\\d\\d)-(?<d>\\d\\d)(?:[T ]${HOUR}:${MIN})?`],
  ["date", "(?<!\\d)(?<d>\\d{1,2})(?<sign>[./])(?<m>\\d{1,2})\\k<sign>(?<y>\\d{4}|\\d\\d)(?!\\d)"],
  ["talk", "(?<![\\d£€$.])(?<d>\\d{1,2})\\.(?<m>0?[1-9]|1[0-2])\\.(?!\\d)"], // "am 16.1.", or 16.1 at the end of a sentence
  ["talk", "(?<![\\d/.,])(?<d>\\d{1,2})(?<sign>/)(?<m>0?[1-9]|1[0-2])(?![\\d/])"], // "16/1", or 24/7
  ["phone", `${START}[+(0][\\d ()/-]{5,18}\\d${END}`], // "+44 20 7946 0958", "(01632) 960417"
  ["phone", `${START}\\d{3}(?:[ .-]\\d{3}[ .-]\\d{4}|-0\\d{3}|(?: \\d\\d){3})${END}`], // "202-555-0147", "555-0147", "955 55 01 47"
  ["code", `${START}[A-Z]{2,}-?\\d[A-Z\\d-]+${END}`], // "KY-4471", "SPRING10"
]);
// These get it in small letters and with its numbers in digits. "Talk" is left alone.
const PATTERNS = asPatterns([
  ["talk", "^\\s*\\d{1,2}[.)]\\s"], // "1. Mugs"
  ["talk", `100\\s?${PERCENT}|1000\\s+${THANKS}|${THANKS}\\s+1000`], // "mille grazie"
  ["talk", `${START}${A_PART}\\s+(?:${TO_IT}\\s+)?\\d{1,2}${END}`], // "half past 9", "halb 10"
  ["talk", `${START}\\d+(?:\\s+\\p{L}+)?\\s+(?:${TO_IT}\\s+)?${A_PART}${END}`], // "3 and a half", "10 heures et demie"
  ["talk", `${START}(?:\\d+\\s+(?:past|vor|nach)|2[05]\\s+to)\\s+(?:\\d|1[0-2])${END}`], // "20 to 9", "10 nach 9"
  ["talk", `${START}(?:an|eine|une|una|un['’])\\s?${HOURS.names}\\s+(?:${TO_IT}\\s+)?\\d+${END}`], // "an hour and 15 minutes"
  ["talk", `${START}\\d+(?:\\s?m\\s?\\d\\d|\\s+${POINT}\\s+\\d+|k)${END}`], // "1 m 60", "12 point 5", "£28k"

  ["money", `(?<!\\d\\s?)${SIGN}\\s?${N}`],
  ["date", `${START}${DAY}(?=${NTH}\\s?${UNTIL}\\s?(?:\\p{L}+\\s+)?\\d{1,2}${NTH}\\s+${MONTH}${END})`], // 12 to 16 April
  ["date", `${START}${DAY}${NTH}\\s+(?:of\\s+|de\\s+|d['’])?${MONTH}${END}(?:\\.?\\s+(?:de\\s+)?${YEAR}${END})?`],
  ["date", `${START}${MONTH}\\.?\\s+${DAY}(?:st|nd|rd|th)?(?![:.,]?\\d)(?:,?\\s+${YEAR}${END})?`],

  ["clock", `${START}${HOUR}(?:[:.]${MIN})?\\s?(?<half>[ap])\\.?m${END}`],
  ["clock", `${START}${HOUR}(?::|\\s?(?:h|heures?|uhr)\\s?)${MIN}(?!\\d)`, HOURS], // "18h30". Or it takes so long
  ["clock", `${START}${HOUR}(?:[.]${MIN})?\\s?(?:uhr|o['’]clock)${END}`],
  // "9.30" may also be a number. "9.30 €" is no time.
  ["clock", `${START}${HOUR}[.]${MIN}(?![.]?\\d|\\s?(?:${MONEY}|${PERCENT}|${OTHER_UNITS})(?!\\p{L}))`],
  [
    "measure",
    `${START}${N}\\s?${HOURS.names}\\.?\\s+(?:${TO_IT}\\s+)?(?<more>\\d{1,2})\\s?${MINUTES.names}${END}`,
    HOURS,
  ],
  ["clock", `${START}${HOUR}\\s?${HOURS.names}${END}`, HOURS], // "à 9 heures", or "3 hours"

  // "14 Euro 50", "4€80"
  ["money", `${START}${N}\\s?(?:€|euros?)\\s?(?:(?:et|und|con|y|e)\\s+)?(?<coins>\\d\\d)(?![\\d%€]|\\s?${MONEY})`],
  ["money", `${START}${N}(?:[.,][-–])?[\\s-]?${MONEY}(?!\\p{L})`],
  ["money", `${START}(?<coins>${DIGITS})\\s?${COINS}${END}`],
  ["percent", `${START}${N}\\s?${PERCENT}(?!\\p{L})`],
  ["talk", `${START}(?:112|911|999|111)${END}`], // never cross out the number for an ambulance
  ...UNITS.map((unit) => [
    "measure",
    `${START}${N}[\\s-]*(?:(?:or more|more|working|business)\\s+)?${unit.names}${END}`,
    unit,
  ]),
  ["count", `${START}${N}(?=(?:\\s+\\p{L}+){0,3}\\s+${LEFT}${END})`],
  ["count", `(?<=${START}${STILL}\\s+)${N}${END}`],
  ["number", `(?<!\\p{L}-)${START}${N}${END}`],
]);

/** A time of day in minutes. "7" may be in the evening as well, but "19", "07" and "7 pm" are sure. */
function timeOf(h, min = 0, half = "") {
  const hour = half ? (h % 12) + (half === "p" ? 12 : 0) : Number(h);
  return { at: (hour * 60 + Number(min)) % 1440, isSure: Boolean(half) || h > 12 || String(h).startsWith("0") };
}

/** The days that a date may mean. "4/3" is in March, and in America it is in April. */
function datesOf({ d, m, month, y, sign }) {
  const year = y ? Number(y.length === 2 ? `20${y}` : y) : null;
  const all = month ? [[d, MONTHS.get(month)]] : [[d, m - 1], ...(sign === "/" ? [[m, d - 1]] : [])];
  return all
    .map(([day, at]) => ({ day: Number(day), month: at, year }))
    .filter((one) => one.day > 0 && one.day < 32 && one.month >= 0 && one.month < 12);
}

const SMALL = 10; // up to here, a number alone is everyday talk: "one of the two"
const isThisYear = (value) => Math.abs(value - new Date().getFullYear()) < 2; // or the last one, or the next one

/** What a pattern has found, or null when it was nothing. */
function meaningOf(kind, unit, { n, coins, more, h, min, half, ...date }, written) {
  if (kind === "phone") return written.replace(/\D/g, "").length > 6 ? {} : null;
  if (kind === "code" || kind === "link") return {};
  if (kind === "talk" && date.d) return { dates: datesOf(date), isTalk: true };
  if (kind === "date" && written.includes("may")) return null; // "children under 16 may come"
  if (kind === "date") return datesOf(date).length ? { dates: datesOf(date), time: h ? timeOf(h, min) : null } : null;
  if (kind === "clock" && h > 24) return null;
  if (kind === "clock")
    return { time: timeOf(h, min, half), unit, value: unit ? Number(h) + (min ?? 0) / 60 : Number(written) };
  const value = (n ? valueOf(n) : 0) + (coins ? valueOf(coins) / 100 : 0) + (more ?? 0) / 60;
  const isSmall = value <= SMALL && Number.isInteger(value),
    isOne = value === 1 && Boolean(unit); // "One night costs £80"
  return { value, unit, isTalk: kind === "talk" || isOne || (kind === "number" && (isSmall || isThisYear(value))) };
}

// What inDigits() would read wrongly. The new text is as long as the old one, so that all places stay the same.
const MENDED = [
  [/(?<=\d\s?)[cC](?=ents?(?!\p{L}))|(?<=\p{L} )C(?=ent(?!\p{L}))/gu, "¢"], // "80 cents", "fünfzig Cent": in French, they are hundreds
  [/(?<=\d) (?=\d{1,2}(?!\d))/g, "|"], // "16 January 2027 19:30"
  [/(?<=\d\s?)-(?=\s?\d)/g, "–"], // "100-300" are two numbers, and so is "140x190"
  [/(?<=\d\s?)x(?=\s?\d)/g, "×"],
  [/(?<=\d)['’](?=\d\d(?!\d))/g, ","], // "12'25 €"
  [/(?<=\d )Sept(?!\p{L})|Sept(?= \d)/gu, "Sep."], // in French, "sept" is seven
];

function figuresOf(line) {
  const found = [];
  const find = (patterns, text, place) => {
    for (const { kind, pattern, unit } of patterns) {
      for (const { 0: all, index, groups = {} } of text.matchAll(pattern)) {
        const { start, end } = place(index, index + all.length),
          written = line.slice(start, end);
        const isTaken = found.some((one) => start < one.end && one.start < end);
        const meaning = isTaken ? null : meaningOf(kind, unit, groups, written);
        if (meaning) found.push({ start, end, text: written, kind, ...meaning });
      }
    }
  };
  find(WRITTEN, line, (start, end) => ({ start, end }));
  const { text, place } = inDigits(MENDED.reduce((mended, [what, by]) => mended.replace(what, by), line));
  if (/\d/.test(text)) find(PATTERNS, text, place);
  return found.sort((one, other) => one.start - other.start);
}

/**
 * The figures of a text, in order: [{ start, end, text, kind, … }].
 *
 * kind   "money", "percent", "measure", "count" and "number" have a value, and a measure has a unit. A "clock" has a time,
 *        a "date" has dates. The others are "phone", "link" and "code"
 * isTalk nobody has to have said it
 */
export function figuresIn(text) {
  let from = 0;
  return text.split("\n").flatMap((line) => {
    const at = from;
    from += line.length + 1;
    return figuresOf(line).map((figure) => ({ ...figure, start: at + figure.start, end: at + figure.end }));
  });
}
