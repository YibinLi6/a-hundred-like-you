// Times of day and lengths of time as people say them in English, German, French, Spanish and Italian: "half past nine",
// "halb zehn", "neuf heures et demie", "las nueve y media", "le nove e mezza". figures.js looks for them in a text in
// small letters that has its numbers in digits.

import { DIGITS, END, oneOf, START, valueOf } from "../../shared/guard/numbers.js";

const make = (source) => new RegExp(source, "gu");

const HOUR = "\\p{Nd}{1,2}|one|eins|une|una|neuf|sei|once"; // these stay words, because they may mean something else
const hourOf = (word) => ({ eins: 1, once: 11 })[word] ?? valueOf(word);
const CLOCK = "(?<h>\\p{Nd}{1,2})(?:[:.h](?<m>[0-5]\\p{Nd}))?";
const PARTS = new Map([[30, "half halbe demi demie media medio mezza mezzo"], [15, "quarter viertel quart cuarto quarto"]].flatMap(([minutes, names]) => names.split(" ").map((name) => [name, minutes])));
const PART = `(?:an?\\s+|une?\\s+|eine?\\s+|le\\s+)?(?<part>${oneOf([...PARTS.keys()])}|[0-5]?\\p{Nd})`;
const minutesIn = (part) => PARTS.get(part) ?? Number(part);

const MORNING = oneOf(["in the morning", "morgens", "vormittags", "am morgen", "am vormittag", "früh", "du matin", "de la mañana", "de la madrugada", "del mattino", "della mattina", "di mattina"]);
const LATER = oneOf(["in the afternoon", "in the evening", "at night", "mittags", "nachmittags", "abends", "nachts", "am nachmittag", "am abend", "de l['’]après-midi", "du soir", "de la tarde", "de la noche", "del pomeriggio", "della sera", "di sera"]);
const OF_DAY = `\\s+(?:(?<am>${MORNING})|(?<pm>${LATER}))`;
const O_CLOCK = "(?:o['’]clock|uhr|heures?|hs?|horas?|ore|点)";

const AT = oneOf(["at", "um", "gegen", "las", "a la", "hasta la", "alle", "all['’]", "dalle", "delle", "sulle", "(?:e|tra|fra|dopo|verso|entro|per|sono) le", "ore", "às", "até às", "saat"]); // not "à": "à deux" are two people
const FROM = oneOf(["from", "until", "till", "by", "before", "after", "bis", "ab", "vor", "nach"]); // "from 7" may be an age as well
// "At 7." and "at 7 on Monday", but not "at 7 places".
export const NOT_COUNTED = `(?=\\s*(?:[.,;:!?)](?!\\p{Nd})|$)|\\s+(?:${"on every each today tonight tomorrow this that in sharp and or uhr am im heute und oder bis jeden mit für pro je et ou le ce au à en demain pour(?!\\s+cent) par avec del de el los hoy mañana y o hasta cada para con di il oggi domani e a fino ogni per(?!\\s+cento)".split(" ").join("|")})${END})`;

/** A time of day. "7" may be in the evening, but "19", "07" and "7 pm" are sure. */
export const minutesOf = (hour, minute = 0, half = "") => {
  const [h, m] = [Number(hour), Number(minute)];
  if (h > 24 || m > 59 || (h > 12 && /^a/.test(half))) return null;
  return { at: ((/^p/.test(half) ? (h % 12) + 12 : /^a/.test(half) ? h % 12 : h) * 60 + m + 1440) % 1440, isSure: Boolean(half) || h > 12 || /^0/.test(hour) };
};
export const clock = (...times) => (times.every(Boolean) ? { kind: "clock", times } : null);
export const either = (one, other) => (one ? { ...one, or: other } : other);
const lasts = (minutes) => ({ kind: "time", unit: "minute", values: [minutes] });
const halfOf = ({ am, pm }) => (am ? "a" : pm ? "p" : "");
/** So many minutes after an hour, or before it: "a quarter to ten". */
const around = (word, minutes, isBefore, half) => {
  const hour = hourOf(word);
  if (hour === null || hour > 24) return null;
  return isBefore ? minutesOf(hour === 0 ? 23 : hour - 1 || (half ? 0 : 12), 60 - minutes, half) : minutesOf(hour < 10 && /^0/.test(word) ? word : hour, minutes, half);
};

// In both lists: what one of them has found, the next ones don't see.
export const TIMES_OF_DAY = [
  // "A quarter to ten", "Viertel vor zehn", "20 minutes past 8", "zehn nach neun"
  [make(`${START}(?:an?\\s+)?(?:(?<part>quarter|viertel)\\s+(?<way>past|after|to|before|nach|vor)|(?<m>[0-5]?\\p{Nd})\\s+(?:(?:minutes?|minuten)\\s+(?<way2>past|after|to|before|nach|vor)|(?<way3>past|nach|vor)))\\s+(?<h>${HOUR})(?:\\s+${O_CLOCK})?(?:${OF_DAY})?${END}`),
    ({ part, m, way, way2, way3, h, ...day }) => clock(around(h, minutesIn(part ?? m), /to|before|vor/.test(way ?? way2 ?? way3), halfOf(day)))],
  [make(`${START}(?<m>5|10|20|25)\\s+to\\s+(?<h>\\p{Nd}{1,2})(?![.,:]?\\p{Nd}|\\s*[%£$€]|\\s+\\p{L}+s${END})`),
    ({ m, h }) => (Number(m) > Number(h) ? either(clock(around(h, m, true)), clock(minutesOf(m), minutesOf(h)) ?? undefined) : null)],
  [make(`${START}(?:half\\s+past|(?<=at\\s+)half|(?<halb>halb))\\s+(?<h>${HOUR})(?:\\s+uhr)?(?:${OF_DAY})?${END}`), ({ halb, h, ...day }) => clock(around(h, 30, Boolean(halb), halfOf(day)))],
  // "Neuf heures et demie" may be a time or a length, "las nueve y media" is a time.
  [make(`${START}(?<h>${HOUR})\\s*(?:heures?|h)\\s+(?:(?<less>moins)\\s+|et\\s+)?${PART}(?:${OF_DAY})?${END}`),
    ({ h, less, part, ...day }) => either(clock(around(h, minutesIn(part), Boolean(less), halfOf(day))), less ? undefined : lasts(hourOf(h) * 60 + minutesIn(part)))],
  [make(`(?<=${START}(?:las?|le|d?alle|sulle|delle|(?:al)?l['’])\\s*)(?<h>${HOUR})\\s+(?:(?<less>menos|meno)|y|e)\\s+${PART}(?:${OF_DAY})?${END}`), ({ h, less, part, ...day }) => clock(around(h, minutesIn(part), Boolean(less), halfOf(day)))],
  [make(`${START}${CLOCK}\\s?(?<half>[ap])(?:\\.\\s?m\\.|m)(?!\\p{L})`), ({ h, m, half }) => clock(minutesOf(h, m, half))],
  // "9 bis 17 Uhr", "de 9 à 18 heures", "de 9 a 18 h". "2 à 3 heures" may be a length.
  [make(`(?<!\\p{Nd}[:.,]?)${CLOCK}\\s*(?:uhr|h)?\\s*(?:[-–]|bis|und|to|and|until|till|à|et|a|y)\\s*(?:las\\s+)?(?<h2>\\p{Nd}{1,2})(?:[:.](?<m2>[0-5]\\p{Nd}))?\\s*(?:(?<sure>uhr|o['’]clock)|heures|hs?|horas)${END}`),
    ({ h, m, h2, m2, sure }) => either(clock(minutesOf(h, m), minutesOf(h2, m2)), sure || m || m2 ? undefined : { kind: "time", unit: "hour", values: [Number(h), Number(h2)] })],
  [make(`${START}(?:${CLOCK}|(?<=(?:at|um|la|l['’])\\s*)(?<word>one|eins|una))(?:\\s*${O_CLOCK}(?:\\s+(?<m2>[0-5]\\p{Nd}))?)?${OF_DAY}${END}`), ({ h, word, m, m2, ...day }) => clock(minutesOf(h ?? 1, m ?? m2, halfOf(day)))],
  [make(`(?<!\\p{Nd}[:.]?)(?<h>\\p{Nd}{1,2}):(?<m>\\p{Nd}{2})(?![\\p{Nd}\\p{L}])`), ({ h, m }) => clock(minutesOf(h, m))],
  [make(`${START}${CLOCK}\\s?(?:o['’]clock|uhr|点)(?:\\s+(?<m2>[0-5]\\p{Nd})(?!\\p{Nd}|[.,]\\p{Nd}|\\s*[€%]|\\s+\\p{L}))?`), ({ h, m, m2 }) => clock(minutesOf(h, m ?? m2))],
  [make(`(?<!\\p{Nd}[:.]?)(?<h>\\p{Nd}{1,2})\\s?h\\s?(?<m>[0-5]\\p{Nd})(?![\\p{Nd}\\p{L}])`), ({ h, m }) => either(clock(minutesOf(h, m)), lasts(h * 60 + Number(m)))],
  [make(`${START}(?<h>\\p{Nd}{1,2})\\.(?<m>[0-5]\\p{Nd})\\s?h(?!\\p{L})`), ({ h, m }) => clock(minutesOf(h, m))],
  [make(`${START}(?<a>${DIGITS})\\s?h(?!\\p{L})`), ({ a }) => either(/^\d+$/.test(a) ? clock(minutesOf(a)) : null, { kind: "time", unit: "hour", values: [valueOf(a)] })],
  [make(`${START}(?<h>\\p{Nd}{1,2}|une|neuf)\\s+(?:heures?|horas?)(?!\\p{L}|\\s+y\\s|\\s+et\\s)`), ({ h }) => either(clock(minutesOf(valueOf(h))), { kind: "time", unit: "hour", values: [valueOf(h)] })],
  [make("(?<!\\p{Nd})24/7(?!\\p{Nd})"), () => clock({ at: "always" })],
  // "From 9 to 5", "dalle 9 alle 18", "tra le 9 e le 18". "De 9 a 14" may count something else.
  [make(`(?<=${START}(?:from|between|open|dalle|dalle ore|(?:tra|fra) le|(?:de|entre) las|(?<maybe>von|zwischen|de|des|entre))\\s+)(?<h>\\p{Nd}{1,2}|one)(?:[.:](?<m>[0-5]\\p{Nd}))?\\s*(?:to|and|until|till|bis|und|a|à|y|e|alle|e le|(?:a|y|hasta) las|alle ore|[-–])\\s*(?<h2>\\p{Nd}{1,2}|one)(?:[.:](?<m2>[0-5]\\p{Nd}))?${NOT_COUNTED}`),
    ({ maybe, h, m, h2, m2 }) => either(clock(minutesOf(valueOf(h), m), minutesOf(valueOf(h2), m2)), maybe ? { kind: "number", values: [valueOf(h), valueOf(h2)] } : undefined)],
  [make(`(?<=${START}${AT}\\s*)(?<h>${HOUR})(?:\\.(?<m>[0-5]\\p{Nd}))?${NOT_COUNTED}`), ({ h, m }) => clock(minutesOf(/^\d/.test(h) ? h : hourOf(h), m))],
  [make(`(?<=${START}${FROM}\\s+)(?<h>\\p{Nd}{1,2})(?:\\.(?<m>[0-5]\\p{Nd}))?${NOT_COUNTED}`), ({ h, m }) => either(clock(minutesOf(h, m)), { kind: "number", values: [Number(h)] })],
];

const AN = "(?:an?|eine|une|una|un)", HOURS = "(?:hours?|stunden?|heures?|horas?|or[ae])";
export const LENGTHS = [
  // "An hour and a half", "due ore e un quarto", "una hora y veinte", "one hour and 20 minutes"
  [make(`${START}(?<a>${AN}|one|\\p{Nd}{1,2})(?:\\s+|['’])${HOURS}\\s+(?:and|und|et|y|e)\\s+${PART}(?:\\s+min\\p{L}*)?${END}`), ({ a, part }) => lasts((valueOf(a) ?? 1) * 60 + minutesIn(part))],
  [make(`${START}(?<a>${AN}|one|\\p{Nd}{1,2})(?:\\s+|['’])${HOURS}\\s+(?<m>[0-5]?\\p{Nd})\\s+min\\p{L}*`), ({ a, m }) => lasts((valueOf(a) ?? 1) * 60 + Number(m))],
  // "Zweistündig", "90-minütige"
  [make(`${START}(?<a>\\p{Nd}+|\\p{L}+?)-?(?<unit>minütig|stündig|tägig|wöchig|monatig)\\p{L}*`), ({ a, unit }) => {
    const value = valueOf(a);
    return value === null ? null : { kind: "time", unit: { minütig: "minute", stündig: "hour", tägig: "day", wöchig: "week", monatig: "month" }[unit], values: [value] };
  }],
  // In France "quinze jours" are two weeks, and "huit jours" are one.
  [make(`${START}(?<a>8|15)\\s+(?:jours|días|giorni)(?!\\s+(?:ouvr|labor|lavor)|\\p{L})`), ({ a }) => either({ kind: "time", unit: "day", values: [Number(a)] }, { kind: "time", unit: "day", values: [a - 1] })],
];

/** Those that can stand in a text without a number. */
export const LENGTHS_IN_WORDS = [
  [make(`${START}(?:(?:3|three)\\s+(?:quarters\\s+of\\s+an\\s+hour|quarts\\s+d['’]heure|cuartos\\s+de\\s+hora|quarti\\s+d['’]ora)|(?:eine\\s+)?dreiviertelstunde)${END}`), () => lasts(45)],
  [make(`${START}(?:${AN}\\s+)?(?:quarter\\s+of\\s+an\\s+hour|viertelstunde|quart\\s+d['’]heure|cuarto\\s+de\\s+hora|quarto\\s+d['’]ora)${END}`), () => lasts(15)],
  [make(`${START}(?:half\\s+an?\\s+hour|(?:eine\\s+)?halbe\\s+stunde|(?:une\\s+)?demi-heure|(?:una\\s+)?media\\s+hora|(?:una\\s+)?mezz['’]?ora|halbstündig\\p{L}*)${END}`), () => lasts(30)],
  // "Within an hour", but not "£12 an hour"
  [make(`(?<![\\p{Nd}£$€]\\s?|(?:euros?|pounds)\\s)${START}(?:(?:an|1|one)\\s+hour|(?:1|eine)\\s+stunde|una\\s+hora|un['’]ora)${END}`), () => lasts(60)],
];
/** "À midi" may only mean lunch. */
export const NOON = [make(`(?:${START}(?<noon>noon|midday)|(?<=${START}(?:jusqu['’]à|avant|après|dès|hasta(?: el)?|desde(?: el)?|antes del?|fino a|entro|prima di)\\s+)(?<noon2>midi|mediodía|mezzogiorno)|${START}(?:midnight|mitternacht|minuit|medianoche|mezzanotte))(?:\\s+(?:(?<less>moins|menos|meno)|et|y|e)\\s+${PART})?${END}`),
  ({ noon, noon2, less, part }) => { const at = (noon ?? noon2 ? 720 : 1440) + (part ? minutesIn(part) : 0) * (less ? -1 : 1); return clock({ at: at % 1440, isSure: true }); }];

/** "Um elf öffnen wir": the last to be tried, for what no other pattern has taken. */
export const AFTER_AT = [
  make(`(?<=${START}${AT}\\s*)(?<h>\\p{Nd}{1,2}|once)(?:\\.(?<m>[0-5]\\p{Nd}))?(?![\\p{Nd}\\p{L}]|[.,]\\p{Nd})`), ({ h, m }) => either(clock(minutesOf(hourOf(h), m)), { kind: "number", values: [hourOf(h)] })];
