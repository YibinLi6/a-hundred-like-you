// Finds what somebody could take for a fact in a text: prices, percentages, dates, opening hours, lengths of
// time, sizes, how many are left, phone numbers. check.js reads the AI's words with it, and facts.js what the tools
// returned, so both are read in the same way. A number may be written in digits or in words.

import { BARE_LINK, LINK, PHONE } from "../../shared/guard/contacts.js";
import { A_FEW, A_HALF } from "../../shared/guard/languages.js";
import { DIGITS, END, END_OF_DIGITS, inDigits, NUMBER, oneOf, RANGE, START as WORD_START, valueOf, valuesOf } from "../../shared/guard/numbers.js";
import { findTimes, valuesIn } from "../../shared/guard/numerals.js";
import { findStatistics } from "../../shared/guard/statistics.js";

// In "MUG-2044" the digits belong to a name.
const START = `(?<!\\p{L}\\p{N}*-)${WORD_START}`;
const LANGUAGES = ["en", "es", "fr", "de", "it", "pt", "pl", "ro", "tr"];
/** The names of months or weekdays: [name, 0 to 11 or 0 to 6]. The browser knows them in every language. */
const namesOf = (part, count, dayOf) => LANGUAGES.flatMap((code) => ["long", ...(code === "en" ? ["short"] : [])].flatMap((style) => {
  const format = new Intl.DateTimeFormat(code, { [part]: style, ...(part === "month" && { day: "numeric" }), timeZone: "UTC" });
  return Array.from({ length: count }, (_, i) => [format.formatToParts(dayOf(i)).find(({ type }) => type === part).value.toLowerCase().replace(/\.$/, ""), i]);
}));
const MONTHS = new Map([...namesOf("month", 12, (i) => Date.UTC(2023, i, 15)), ["sept", 8]]);
export const WEEKDAYS = new Map([...namesOf("weekday", 7, (i) => Date.UTC(2023, 0, 1 + i)), ["tues", 2], ["thur", 4], ["thurs", 4]]); // 1 January 2023 was a Sunday
const LONG_DAYS = [...WEEKDAYS.keys()].filter((name) => name.length > 5); // "sun" and "sat" are words like any other
const [MONTH, WEEKDAY] = [oneOf([...MONTHS.keys()]), oneOf(LONG_DAYS)];

const DAY = "\\p{Nd}{1,2}(?:st|nd|rd|th|er|\\.|º)?";
const CLOCK = "(?<h>\\p{Nd}{1,2})(?:[:.](?<m>\\p{Nd}{2}))?";
const AT = oneOf(["at", "until", "till", "by", "before", "after", "from", "um", "bis", "ab", "a las", "hasta las", "jusqu['’]à", "à", "alle", "fino alle", "às", "até às", "saat"]);
const NOT_COUNTED = `(?=\\s*(?:[.,;!?)\\n]|$)|\\s+(?:on|every|each|today|tonight|tomorrow|sharp|and|or|uhr)${END})`; // "at 7." but not "at 7 places"

// How many minutes or months each unit has. A month has no fixed number of days.
const TIME = { minute: ["min", 1], hour: ["min", 60], day: ["min", 1440], week: ["min", 10080], fortnight: ["min", 20160], month: ["month", 1], year: ["month", 12], decade: ["month", 120], night: ["night", 1] };
const HOURS = {
  minute: ["min(?:ute)?s?", "minut[oei]s?", "minuten?", String.raw`minut\p{L}*`, "dakika", "分[钟鐘]"],
  hour: ["hours?", "hrs?", "horas?", "heures?", "stunden?", "or[ae]", String.raw`godzin\p{L}*`, "saat", "小[时時]"],
  day: ["werktagen?", "werktage", "arbeitstagen?", "arbeitstage"],
};
const BETWEEN = /(?<=\p{N}\s+)(?:working|business|full|more|extra|further|calendar|jours ouvrés|días laborables)(?=\s)/giu; // "3 working days"
// What each measure is in metres, kilograms or litres.
const SIZES = {
  mm: ["m", 0.001], cm: ["m", 0.01], m: ["m", 1], km: ["m", 1000], inch: ["m", 0.0254], foot: ["m", 0.3048], yard: ["m", 0.9144], mile: ["m", 1609.344],
  g: ["kg", 0.001], kg: ["kg", 1], oz: ["kg", 0.02834952], lb: ["kg", 0.45359237], ml: ["l", 0.001], cl: ["l", 0.01], l: ["l", 1], pint: ["l", 0.568261],
};
const MEASURES = {
  mm: ["mm", "millimet(?:re|er)s?"], cm: ["cm", "cent[ií]m[eéè]t(?:re|er|ro)s?", "zentimetern?"], m: ["m", "m[eéè]t(?:re|er|ro)s?", "metern?", "metri"], km: ["km", "kms", "[kq]uil[oó]m[eéè]t(?:re|er|ro)s?", "kilomet(?:re|er)s?", "kilometern?", "chilometri"],
  inch: ["inch(?:es)?"], foot: ["foot", "feet", "ft"], yard: ["yards?"], mile: ["miles?", "millas?", "meilen?"], g: ["g", "grams?", "grammes?", "gramm", "gramos?"], kg: ["kg", "kgs", "kilos?", "kilogram(?:me|m)?s?"],
  oz: ["oz", "ounces?"], lb: ["lbs?"], ml: ["ml", "millilit(?:re|er)s?"], cl: ["cl", "centilit(?:re|er)s?"], l: ["l", "lit(?:re|er|ro)s?", "litern?"], pint: ["pints?"],
};
/** A unit's base and how much of it there is in one: "week" is ["min", 10080]. */
export const UNITS = { ...TIME, ...SIZES };

const SIGN = "[£$€¥₺₽₹]|(?:gbp|eur|usd|chf|pln|ron)";
const COINS = "p|pence|cents?|céntimos?|centimes?|centesimi|cêntimos?|groszy";
const MONEY = `${SIGN}|zł|lei|pounds?|quid|dollars?|euros?|pfund|livres?|libras?|sterline|złot\\p{L}*|lir\\p{L}*|元|块`;
const PRICED = "(?<=(?:^|\\s)(?:costs?|charges?|pay|priced at|price is|kostet|kosten|coûte|cuesta|costa)\\s+(?:only\\s+|just\\s+|about\\s+|nur\\s+)?)"; // "it costs 9"
const LEFT = "(?:left|remaining|in stock|still free|spare|übrig|frei|verfügbar|auf lager|disponib\\p{L}*|vorrätig|restantes?|kaldı)";
const STARS = "(?:stars?|sternen?|sterne|étoiles?|estrellas?|stelle|estrelas?|gwiazd\\p{L}*|stele|yıldız)";
const SMALL = 10; // up to here a number alone is everyday talk: "one of the two"

const make = (source) => new RegExp(source, "gu");
// "1." in a list, the address of a link, and "step 12".
const IN_MARKS = [/^[ \t]*(?:[-*]\s+)?\p{Nd}+[.)](?=\s)/gmu, /\]\([^)\s]*\)/gu, make(`(?<=${START}(?:steps?|options?|pages?|questions?)\\s+)\\p{Nd}+`)];

const minutesOf = (hour, minute = 0, half = "") => {
  const [h, m] = [Number(hour), Number(minute)];
  if (h > 24 || m > 59) return null;
  return { at: ((/^p/.test(half) ? (h % 12) + 12 : /^a/.test(half) ? h % 12 : h) * 60 + m) % 1440, isSure: Boolean(half) || h > 12 || /^0/.test(hour) };
};
const clock = (...times) => (times.every(Boolean) ? { kind: "clock", times } : null);
const day = ({ d, d2, m, y, w }) => {
  const month = MONTHS.get(m), year = y ? Number(y) : null;
  return { kind: "date", dates: [d, d2].filter(Boolean).map((one) => ({ day: Number.parseInt(one, 10), month, year })), weekday: WEEKDAYS.get(w) };
};
const inNumbers = ({ a, b, y }) => { // 16/01/2027, or 01/16/2027 in America
  const year = Number(y.length === 2 ? `20${y}` : y), [first, second] = [Number(a), Number(b)];
  return { kind: "date", dates: [{ day: first, month: second - 1, year, orElse: { day: second, month: first - 1, year } }] };
};
const IN_NUMBERS = /(?<!\d)(?<a>\d{1,2})(?<sign>[/.-])(?<b>\d{1,2})\k<sign>(?<y>\d{4}|\d{2})(?!\d)/gu;
const ISO = /(?<!\d)(?<y>\d{4})-(?<mo>\d{2})-(?<d>\d{2})(?:[T ](?<h>\d{2}):(?<mi>\d{2})(?::\d{2}(?:\.\d+)?)?(?<zone>Z|[+-]\d{2}:?\d{2})?)?(?!\d)/gu;
const iso = ({ y, mo, d, h, mi, zone }) => {
  const date = { day: Number(d), month: Number(mo) - 1, year: Number(y) };
  return { kind: "date", dates: [date], times: h ? [minutesOf(h, mi)] : [], zone: zone && `${y}-${mo}-${d}T${h}:${mi}${zone}` };
};

// These are looked for in the text as it is. All others get it with its numbers in digits.
const WRITTEN = [[LINK, () => ({ kind: "link" })], [BARE_LINK, () => ({ kind: "link" })], [ISO, iso], [IN_NUMBERS, inNumbers], [PHONE, () => ({ kind: "phone" })]];
// In this order: what one of them has found, the next ones don't see.
const FINDERS = [
  [make(`${START}(?:(?<w>${WEEKDAY})[,.]?\\s+(?:the\\s+|den\\s+|dem\\s+)?)?(?<d>${DAY})(?:\\s*(?:[-–]|to|and|bis|und|et|y|e)\\s*(?<d2>${DAY}))?\\s+(?:(?:of|de|di)\\s+|d['’])?(?<m>${MONTH})${END}(?:,?\\s+(?:de\\s+)?(?<y>\\p{Nd}{4})(?!\\p{Nd}))?`), day],
  [make(`${START}(?:(?<w>${WEEKDAY})[,.]?\\s+)?(?<m>${MONTH})\\s+(?:the\\s+)?(?<d>${DAY})(?![\\p{Nd}:]|[.,]\\p{Nd})(?:,?\\s+(?<y>\\p{Nd}{4})(?!\\p{Nd}))?`), day],
  [make("(?<!\\p{Nd})(?<m>\\p{Nd}{1,2})\\s*月\\s*(?<d>\\p{Nd}{1,2})\\s*[日号號]"), ({ m, d }) => ({ kind: "date", dates: [{ day: Number(d), month: Number(m) - 1, year: null }] })],
  [make("(?<=(?:on|from|until|by|before|after) the )(?<d>\\p{Nd}{1,2})(?:st|nd|rd|th)(?!\\p{L})(?!\\s+(?:floor|century|time|one))"), ({ d }) => ({ kind: "date", dates: [{ day: Number(d), month: null, year: null }] })],
  [make(`${START}${WEEKDAY}s?${END}`), (_, [name]) => ({ kind: "weekday", weekday: WEEKDAYS.get(name) ?? WEEKDAYS.get(name.replace(/s$/, "")) })],
  [make(`${START}half\\s+past\\s+(?<h>\\p{Nd}{1,2}|one)${END}`), ({ h }) => clock(minutesOf(valueOf(h), 30))],
  [make(`${START}quarter\\s+(?<way>past|to)\\s+(?<h>\\p{Nd}{1,2}|one)${END}`), ({ way, h }) => clock(minutesOf((valueOf(h) + (way === "to" ? 11 : 0)) % 12, way === "to" ? 45 : 15))],
  [make(`${START}halb\\s+(?<h>\\p{Nd}{1,2}|eins)${END}`), ({ h }) => clock(minutesOf((valueOf(h) + 11) % 12, 30))],
  [make(`${START}${CLOCK}\\s?(?<half>[ap])(?:\\.\\s?m\\.|m)(?!\\p{L})`), ({ h, m, half }) => clock(minutesOf(h, m, half))],
  [make(`(?<!\\p{Nd}[:.]?)(?<h>\\p{Nd}{1,2})[:h](?<m>\\p{Nd}{2})(?![\\p{Nd}\\p{L}])`), ({ h, m }) => clock(minutesOf(h, m))],
  [make(`${START}${CLOCK}\\s?(?:o['’]clock|uhr|h(?!\\p{L})|点)`), ({ h, m }) => clock(minutesOf(h, m))],
  [make(`${START}(?:noon|midday|midnight)${END}`), (_, [word]) => clock({ at: word === "midnight" ? 0 : 720, isSure: true })],
  [make("(?<!\\p{Nd})24/7(?!\\p{Nd})"), () => clock({ at: "always" })],
  [make(`(?<=${START}(?:from|between|open)\\s+)(?<h>\\p{Nd}{1,2}|one)(?:[.:](?<m>[0-5]\\p{Nd}))?\\s*(?:to|and|until|till|[-–])\\s*(?<h2>\\p{Nd}{1,2}|one)(?:[.:](?<m2>[0-5]\\p{Nd}))?${NOT_COUNTED}`), ({ h, m, h2, m2 }) => clock(minutesOf(valueOf(h), m), minutesOf(valueOf(h2), m2))],
  [make(`(?<=${START}${AT}\\s+)(?<h>\\p{Nd}{1,2})(?:\\.(?<m>[0-5]\\p{Nd}))?${NOT_COUNTED}`), ({ h, m }) => { const time = clock(minutesOf(h, m)); return time && { ...time, value: Number(h) }; }],
  [make(`${START}(?<a>${DIGITS})(?:\\s*-?\\s*${STARS}${END}|\\s*(?:out\\s+of|/|von|sur|su)\\s*5(?![.,]?\\p{Nd}))`), ({ a }) => ({ kind: "rating", values: [valueOf(a)] })],
  [make(`${START}(?<a>${RANGE})\\s?(?:${COINS})${END}`), ({ a }) => ({ kind: "money", values: valuesOf(a).map((value) => value / 100) })],
  [make(`(?:(?<![\\p{L}\\p{N}])(?:${SIGN})\\s?(?<a>${DIGITS})(?:\\s*(?:[-–]|to|and|bis|und)\\s*(?:${SIGN})?\\s?(?<b>${DIGITS}))?|${START}(?<c>${RANGE})\\s?-?(?:${MONEY})(?![\\p{L}\\p{N}])|${PRICED}(?<e>${DIGITS}))${END_OF_DIGITS}`),
    ({ a, b, c, e }) => ({ kind: "money", values: c ? valuesOf(c) : [a ?? e, b].filter(Boolean).map(valueOf) })],
  ...Object.entries(MEASURES).map(([unit, names]) => [make(`${START}(?<a>${RANGE})(?<half>\\s+${oneOf(A_HALF)})?[\\s-]*${oneOf(names)}${END}`), ({ a, half }) => ({ kind: "size", unit, values: valuesOf(a).map((value) => value + (half ? 0.5 : 0)) })]),
  [make(`${START}(?<half>half)\\s+an?\\s+hour${END}`), () => ({ kind: "time", unit: "minute", values: [30] })],
  [make(`${START}an?\\s+hour\\s+and\\s+a\\s+half${END}`), () => ({ kind: "time", unit: "minute", values: [90] })],
  [make(`(?<=${START}(?:takes?|in|within|after|about|lasts?|for|under)\\s+)(?:an?|1|one)\\s+hour${END}`), () => ({ kind: "time", unit: "hour", values: [1] })],
  ...Object.entries(HOURS).map(([unit, names]) => [make(`${START}${oneOf(A_FEW)}\\s+${oneOf(names)}(?!\\p{L})`), () => ({ kind: "time", unit, values: ["few"] })]),
  ...Object.entries(HOURS).map(([unit, names]) => [make(`${START}(?<a>${RANGE})(?<half>\\s+${oneOf(A_HALF)})?[\\s-]*${oneOf(names)}(?!\\p{L})`), ({ a, half }) => ({ kind: "time", unit, values: valuesOf(a).map((value) => value + (half ? 0.5 : 0)) })]),
];
const COUNTED = make(`${START}(?<a>${NUMBER})(?=(?:\\s+[\\p{L}'’-]+){0,3}?\\s+${LEFT}${END}|\\s+available${END})`);
const ANY = make(`${START}${DIGITS}(?:st|nd|rd|th)?${END_OF_DIGITS}`);

/**
 * The figures of a text, in order: [{ start, end, kind, … }].
 *
 * kind   "money", "percent", "size", "time" (how long), "count" (how many are left), "rating" and "number" have
 *        values, "size" and "time" a unit as well. "clock" has times, "date" has dates, "weekday" a weekday from 0,
 *        "share" a key, "phone" and "link" the text
 * isTalk a number up to ten that stands alone. Nobody has to have said it
 */
export function figuresIn(text) {
  const { text: read, place } = inDigits(text), found = [];
  const add = (figure) => { if (!found.some(({ start, end }) => figure.start < end && start < figure.end)) found.push(figure); };
  const each = (pattern, kindOf) => {
    for (const match of read.matchAll(pattern)) {
      const figure = kindOf(match.groups ?? {}, match), at = place(match.index, match.index + match[0].length);
      // "May" and "March" are months only with a capital letter.
      if (figure && !(figure.kind === "date" && /(?<!\p{L})(?:may|march)(?!\p{L})/u.test(text.slice(at.start, at.end)))) add({ ...at, text: text.slice(at.start, at.end), ...figure });
    }
  };
  for (const [pattern, kindOf] of WRITTEN) for (const { 0: said, index, groups } of text.matchAll(pattern)) add({ start: index, end: index + said.length, text: said, ...kindOf(groups) });
  for (const pattern of IN_MARKS) each(pattern, () => ({ kind: "number", values: [], isTalk: true }));
  for (const [pattern, kindOf] of FINDERS) each(pattern, kindOf);
  const parts = (list, figure) => list.forEach((one) => add({ start: one.start, end: one.end, text: text.slice(one.start, one.end), ...figure(one) }));
  const statistics = findStatistics(text);
  parts(statistics.filter(({ kind }) => kind === "percent"), ({ start, end }) => ({ kind: "percent", values: [...valuesIn(text.slice(start, end))] }));
  parts(findTimes(text.replace(BETWEEN, (word) => " ".repeat(word.length))), ({ unit, values }) => ({ kind: "time", unit, values }));
  parts(statistics.filter(({ kind }) => kind === "share" || kind === "odds"), ({ start, end, key }) => ({ kind: "share", key, values: [...valuesIn(text.slice(start, end))] }));
  each(COUNTED, ({ a }) => ({ kind: "count", values: [valueOf(a)] }));
  each(ANY, (_, [number]) => { const value = valueOf(number.replace(/(?:st|nd|rd|th)$/, "")); return { kind: "number", values: [value], isTalk: value <= SMALL && Number.isInteger(value) }; });
  return found.sort((one, other) => one.start - other.start);
}
