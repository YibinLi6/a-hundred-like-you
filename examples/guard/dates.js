// Dates and weekdays: "Saturday 16 January", "16/01/2027", "vom 15. bis zum 18. Januar", "du 15 au 18", "on the 16th".

import { END, oneOf, START } from "../../shared/guard/numbers.js";
import { clock, either, minutesOf, NOT_COUNTED } from "./times.js";

const make = (source) => new RegExp(source, "gu");

const LANGUAGES = ["en", "es", "fr", "de", "it", "pt", "pl", "ro", "tr"];
/** The names of months or weekdays: [name, 0 to 11 or 0 to 6]. The browser knows them in every language. */
const namesOf = (part, count, short, dayOf) => LANGUAGES.flatMap((code) => ["long", ...(short.includes(code) ? ["short"] : [])].flatMap((style) => {
  const format = new Intl.DateTimeFormat(code, { [part]: style, ...(part === "month" && { day: "numeric" }), timeZone: "UTC" });
  return Array.from({ length: count }, (_, i) => [format.formatToParts(dayOf(i)).find(({ type }) => type === part).value.toLowerCase().replace(/\.$/, ""), i]);
}));
// "1 set" is no 1 September.
const MONTHS = new Map([...namesOf("month", 12, ["en", "es", "fr", "de", "it"], (i) => Date.UTC(2023, i, 15)), ["sept", 8]].filter(([name]) => name !== "set"));
export const WEEKDAYS = new Map([...namesOf("weekday", 7, ["en"], (i) => Date.UTC(2023, 0, 1 + i)), ["tues", 2], ["thur", 4], ["thurs", 4], ["sonnabend", 6]]); // 1 January 2023 was a Sunday
const LONG_DAYS = [...WEEKDAYS.keys()].filter((name) => name.length > 4); // "sun" and "sat" are words like any other
const [MONTH, WEEKDAY] = [oneOf([...MONTHS.keys()]), oneOf(LONG_DAYS)];

const DAY = "\\p{Nd}{1,2}(?:st|nd|rd|th|er|\\.|º)?", DAY_LAST = "\\p{Nd}{1,2}(?:st|nd|rd|th)?"; // "8. Januar", "January 8."
const OF_WEEKDAY = `(?<w>${WEEKDAY})[,.]?\\s+(?:(?:the|den|dem|el|le|il|día)\\s+)?`;
const TO = "\\s*(?:[-–]|to(?:\\s+the)?|and(?:\\s+the)?|or|bis(?:\\s+zum)?|und|oder|au|et(?:\\s+le)?|ou|al|y(?:\\s+el)?|e(?:\\s+il)?|o|a)\\s*";

const numberIn = (day) => Number.parseInt(day, 10);
const date = ({ w, m, y, ...days }) => {
  const [month, year] = [MONTHS.get(m) ?? null, y ? Number(y) : null];
  return { kind: "date", dates: Object.values(days).filter(Boolean).map((one) => ({ day: numberIn(one), month, year })), weekday: WEEKDAYS.get(w) };
};
/** "Le 2" may be a date, or the second in a list. */
const dateOrNumber = (found) => either(date(found), { kind: "number", values: Object.values(found).filter(Boolean).map(numberIn) });
const inNumbers = ({ a, b, y }) => { // 16/01/2027, or 01/16/2027 in America
  const year = y ? Number(y.length === 2 ? `20${y}` : y) : null, [first, second] = [Number(a), Number(b)];
  return Math.min(first, second) > 12 || Math.max(first, second) > 31 ? null : { kind: "date", dates: [{ day: first, month: second - 1, year, orElse: { day: second, month: first - 1, year } }] };
};
const iso = ({ y, mo, d, h, mi, zone }) => ({
  kind: "date", dates: [{ day: Number(d), month: Number(mo) - 1, year: Number(y) }], times: h ? [minutesOf(h, mi)] : [], zone: zone && `${y}-${mo}-${d}T${h}:${mi}${zone}`,
});

/** Dates in numbers. These are looked for in the text as it is. */
export const DATES_IN_NUMBERS = [
  [/(?<!\d)(?<y>\d{4})-(?<mo>\d{2})-(?<d>\d{2})(?:[T ](?<h>\d{2}):(?<mi>\d{2})(?::\d{2}(?:\.\d+)?)?(?<zone>Z|[+-]\d{2}:?\d{2})?)?(?!\d)/gu, iso],
  [/(?<!\d)(?<a>\d{1,2})(?<sign>[/.-])(?<b>\d{1,2})\k<sign>(?<y>\d{4}|\d{2})(?!\d)/gu, inNumbers],
  [/(?<=(?<!\p{L})(?:am|vom|zum|bis|ab|den|dem|der|und)\s)(?<a>\d{1,2})\.\s?(?<b>0?[1-9]|1[0-2])\.(?!\s?\d)/giu, inNumbers], // "am 16.1."
  // "Viernes 16/4" and "on 16/01"
  [new RegExp(`(?<![\\d/])(?:(?<=(?<!\\p{L})(?:on|le|du|au|el|del|al|il|dal|${WEEKDAY}),?\\s)(?<a>\\d{1,2})/(?<b>\\d{1,2})|(?<a2>\\d\\d)/(?<b2>0\\d)|(?<a3>0\\d)/(?<b3>\\d\\d))(?![\\d/])`, "giu"), ({ a, b, a2, b2, a3, b3 }) => inNumbers({ a: a ?? a2 ?? a3, b: b ?? b2 ?? b3 })],
];

// In this order: what one of them has found, the next ones don't see. These get the text in small letters, with digits.
export const DATES = [
  [make(`${START}(?:${OF_WEEKDAY})?(?:(?:(?<d>${DAY}),\\s+)?(?<d2>${DAY})${TO}(?<d3>${DAY})|(?<d4>${DAY}))\\s+(?:(?:of|de|di)\\s+|d['’])?(?<m>${MONTH})${END}(?:[,.]?\\s+(?:de\\s+)?(?<y>\\p{Nd}{4})(?!\\p{Nd}))?`), date],
  [make(`${START}(?<m>${MONTH})\\s+(?<d>${DAY_LAST})\\s*(?:[-–]|to|and|or)\\s*(?<d2>${DAY_LAST})(?!:?\\p{Nd}|[.,]\\p{Nd}|\\s+\\p{L}+s${END})`), (found) => (numberIn(found.d) < numberIn(found.d2) ? date(found) : null)],
  [make(`${START}(?:${OF_WEEKDAY})?(?<m>${MONTH})\\s+(?:the\\s+)?(?<d>${DAY_LAST})(?!:?\\p{Nd}|[.,]\\p{Nd})(?:,?\\s+(?<y>\\p{Nd}{4})(?!\\p{Nd}))?`), date],
  [make("(?<!\\p{Nd})(?<m>\\p{Nd}{1,2})\\s*月\\s*(?<d>\\p{Nd}{1,2})\\s*[日号號]"), ({ m, d }) => ({ kind: "date", dates: [{ day: Number(d), month: Number(m) - 1, year: null }] })],
  [make(`${START}${OF_WEEKDAY}(?<d>\\p{Nd}{1,2})(?:(?:st|nd|rd|th)(?!\\p{L})|\\.(?!\\s*\\p{Nd}))`), date],
  [make(`(?<=${START}the )(?<d>\\p{Nd}{1,2})(?:st|nd|rd|th)(?:\\s*(?:[-–]|to|and|or)\\s*(?:the\\s+)?(?<d2>\\p{Nd}{1,2})(?:st|nd|rd|th))?(?!\\p{L})(?!\\s+(?:floor|century|time|one|birthday|anniversary|place|edition|hole|row|street|avenue))`), date],
  // "Am 16. sind wir da", "bis zum 18.", and not "am 2. Tag"
  [make(`(?<=${START}(?:am|vom|zum|dem|den|ab|bis)\\s+)(?<d>\\p{Nd}{1,2})\\.(?:\\s*(?:bis(?:\\s+zum)?|und|oder|[-–])\\s*(?<d2>\\p{Nd}{1,2})\\.)?(?!\\s*\\p{Nd}|\\s+(?:tag|mal|stock|platz|jahr|abend|termin|versuch|geburtstag))`), dateOrNumber],
];
/** These come after the times of day: "Saturday 10 to 4" is no 10th. */
export const DATES_WITHOUT_MONTH = [
  [make(`${START}${OF_WEEKDAY}(?<d>\\p{Nd}{1,2})(?!\\p{Nd}|\\s?[-–:.,/]\\s?\\p{Nd}|\\s?(?:[%€£$]|euros?|uhr|h)${END})`), (found) => either(date(found), clock(minutesOf(found.d)) ?? undefined)],
  [make(`(?<=${START}(?:(?:le|du|au|el|del|al|il|dal|día|giorno)\\s+|(?:[ad]?al)?l['’]|dell['’]))(?<d>\\p{Nd}{1,2})(?:er|º)?(?:\\s+(?:au|al|et(?:\\s+le)?|y(?:\\s+el)?|e(?:\\s+il)?|ou|o)\\s+(?<d2>\\p{Nd}{1,2}))?${NOT_COUNTED}`), dateOrNumber],
];
/** "On Mondays", "am Samstagabend" */
export const A_WEEKDAY = [make(`${START}(?<w>${WEEKDAY})(?:s|abends?|morgens?|vormittags?|nachmittags?|mittags?)?${END}`), ({ w }) => ({ kind: "weekday", weekday: WEEKDAYS.get(w) })];
