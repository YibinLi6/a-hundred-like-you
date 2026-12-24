// Finds what somebody could take for a fact in a text: prices, percentages, dates, opening hours, lengths of
// time, sizes, how many are left, phone numbers. check.js reads the AI's words with it, and facts.js what the tools
// returned, so both are read in the same way. A number may be written in digits or in words.

import { A_FEW, A_HALF } from "../../shared/guard/languages.js";
import { DIGITS, END, END_OF_DIGITS, inDigits, NUMBER, oneOf, RANGE, START, valueOf, valuesOf } from "../../shared/guard/numbers.js";
import { findTimes, valuesIn } from "../../shared/guard/numerals.js";
import { findStatistics } from "../../shared/guard/statistics.js";

// In "Room-12" the digits belong to a name, and in "10am-5pm" they don't.
const NAME = /(?<![\p{L}\p{N}-])\p{L}[\p{L}\p{N}]*-[\p{L}\p{N}-]*/gu;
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
const AT = oneOf(["at", "um", "a las", "hasta las", "jusqu['’]à", "à", "alle", "fino alle", "às", "até às", "saat"]);
const FROM = oneOf(["from", "until", "till", "by", "before", "after", "bis", "ab"]); // "from 7" may be an age as well
const NOT_COUNTED = `(?=\\s*(?:[.,;!?)\\n]|$)|\\s+(?:on|every|each|today|tonight|tomorrow|this|that|in the|sharp|and|or|uhr)${END})`; // "at 7." but not "at 7 places"

// How many minutes each unit has. A night at a guesthouse is no day.
const TIME = { minute: ["min", 1], hour: ["min", 60], day: ["min", 1440], week: ["min", 10080], fortnight: ["min", 20160], month: ["min", 43830], year: ["min", 525960], decade: ["min", 5259600], night: ["night", 1] };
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
const A_SERVICE = "(?:delivery|shipping|postage|parking|entry|admission|returns?|cancellation|wi-?fi)";
const LEFT = "(?:left|remaining|in stock|still free|spare|übrig|frei|verfügbar|auf lager|disponib\\p{L}*|vorrätig|restantes?|kaldı)";
const STARS = "(?:stars?|sternen?|sterne|étoiles?|estrellas?|stelle|estrelas?|gwiazd\\p{L}*|stele|yıldız)";
const SMALL = 10; // up to here a number alone is everyday talk: "one of the two"

const make = (source) => new RegExp(source, "gu");
// "1." in a list, the address of a link, "step 12", and "100% sure".
const IN_MARKS = [/100\s?%(?=\s+(?:sure|certain)(?!\p{L}))/gu, /^[ \t]*(?:[-*]\s+)?\p{Nd}+[.)](?=\s)/gmu, /\]\([^)\s]*\)/gu, make(`(?<=${START}(?:steps?|options?|pages?|questions?)\\s+)\\p{Nd}+`)];

const minutesOf = (hour, minute = 0, half = "") => {
  const [h, m] = [Number(hour), Number(minute)];
  if (h > 24 || m > 59) return null;
  return { at: ((/^p/.test(half) ? (h % 12) + 12 : /^a/.test(half) ? h % 12 : h) * 60 + m) % 1440, isSure: Boolean(half) || h > 12 || /^0/.test(hour) };
};
const clock = (...times) => (times.every(Boolean) ? { kind: "clock", times } : null);
const either = (one, other) => (one ? { ...one, or: other } : other);
const day = ({ d, d2, m, y, w }) => {
  const month = MONTHS.get(m) ?? null, year = y ? Number(y) : null;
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

const LINK = /(?:https?:\/\/|www\.)[^\s<>()[\]]+|[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/giu;
// "kilnyard.shop/mugs". The ending has small letters, or a missing space would make an address: "It is open.It is …".
const BARE_LINK = /(?<![\p{L}\p{N}@./-])(?:[\p{L}\p{N}-]{2,}\.)+(?:com|org|net|info|eu|io|co|app|shop|store|example|uk|ie|us|ca|au|de|at|ch|fr|be|es|it|pt|nl|pl|ro|tr)(?![\p{L}\p{N}-])(?:\/[^\s<>()[\]]*)?/gu;
const PHONE = /(?<![\p{L}\p{N}])(?:(?:\+\d{1,3}|0)[\d\s()./-]{6,16}\d|\(?\d{3}\)?[\s.-](?:\d{3}[\s.-]\d{3,4}|\d{2}[\s.-]\d{2}[\s.-]\d{2}|\d{6,7})|555-\d{4})(?![\p{L}\p{N}])/gu;
// "KY-4471" and "WELCOME10", but not "A4" or "GBP14.50".
const CODE = /(?<![\p{L}\p{N}-])(?!(?:GBP|EUR|USD|CHF|PLN|RON)\d)(?=(?:-?[A-Z\d]){5})(?=[A-Z\d-]*\d)(?=[A-Z\d-]*[A-Z]{2})[A-Z][A-Z\d]*(?:-[A-Z\d]+)*(?![\p{L}\p{N}])/gu;
const A_STREET = "Street|St|Road|Rd|Lane|Ln|Avenue|Ave|Square|Place|Drive|Close|Court|Way|Row|Hill|Gardens|Terrace|Crescent|Quay|Yard|Walk|Mews|Parade";
const ADDRESS = new RegExp(`(?<![\\p{L}\\p{N}.,-])(?<n>\\d{1,4})[a-z]?,?\\s+(?<street>(?:\\p{Lu}[\\p{L}'’-]+\\s+){1,3})(?:${A_STREET})(?!\\p{L})|(?<street2>\\p{Lu}[\\p{L}-]*(?:straße|strasse|str\\.|weg|platz|gasse|allee))\\s+(?<n2>\\d{1,4})(?!\\p{N})`, "gu");

// These are looked for in the text as it is. All others get it with its numbers in digits.
const WRITTEN = [
  [LINK, () => ({ kind: "link" })], [BARE_LINK, () => ({ kind: "link" })], [ISO, iso], [IN_NUMBERS, inNumbers], [PHONE, () => ({ kind: "phone" })], [CODE, () => ({ kind: "code" })],
  [ADDRESS, ({ n, n2, street, street2 }) => ({ kind: "address", values: [Number(n ?? n2)], street: (street ?? street2).trim() })],
];
// In this order: what one of them has found, the next ones don't see.
const FINDERS = [
  [make(`${START}(?:(?<w>${WEEKDAY})[,.]?\\s+(?:the\\s+|den\\s+|dem\\s+)?)?(?<d>${DAY})(?:\\s*(?:[-–]|to|and|bis|und|et|y|e)\\s*(?<d2>${DAY}))?\\s+(?:(?:of|de|di)\\s+|d['’])?(?<m>${MONTH})${END}(?:,?\\s+(?:de\\s+)?(?<y>\\p{Nd}{4})(?!\\p{Nd}))?`), day],
  [make(`${START}(?<m>${MONTH})\\s+(?<d>${DAY})\\s*(?:[-–]|to|and|or)\\s*(?<d2>${DAY})(?!:?\\p{Nd}|[.,]\\p{Nd}|\\s+\\p{L}+s${END})`), (found) => (Number.parseInt(found.d, 10) < Number.parseInt(found.d2, 10) ? day(found) : null)],
  [make(`${START}(?:(?<w>${WEEKDAY})[,.]?\\s+)?(?<m>${MONTH})\\s+(?:the\\s+)?(?<d>${DAY})(?!:?\\p{Nd}|[.,]\\p{Nd})(?:,?\\s+(?<y>\\p{Nd}{4})(?!\\p{Nd}))?`), day],
  [make("(?<!\\p{Nd})(?<m>\\p{Nd}{1,2})\\s*月\\s*(?<d>\\p{Nd}{1,2})\\s*[日号號]"), ({ m, d }) => ({ kind: "date", dates: [{ day: Number(d), month: Number(m) - 1, year: null }] })],
  [make(`${START}(?<w>${WEEKDAY}),?\\s+(?:the\\s+|den\\s+|dem\\s+)?(?<d>\\p{Nd}{1,2})(?:(?:st|nd|rd|th)(?!\\p{L})|\\.(?!\\s*\\p{Nd}))`), day],
  [make(`(?<=${START}the )(?<d>\\p{Nd}{1,2})(?:st|nd|rd|th)(?!\\p{L})(?!\\s+(?:floor|century|time|one|birthday|anniversary|place|edition|hole|row|street|avenue))`), ({ d }) => ({ kind: "date", dates: [{ day: Number(d), month: null, year: null }] })],
  [make(`${START}${WEEKDAY}s?${END}`), (_, [name]) => ({ kind: "weekday", weekday: WEEKDAYS.get(name) ?? WEEKDAYS.get(name.replace(/s$/, "")) })],
  [make(`${START}half\\s+past\\s+(?<h>\\p{Nd}{1,2}|one)${END}`), ({ h }) => clock(minutesOf(valueOf(h), 30))],
  [make(`${START}(?:an?\\s+)?quarter\\s+(?<way>past|to)\\s+(?<h>\\p{Nd}{1,2}|one)${END}`), ({ way, h }) => clock(minutesOf((valueOf(h) + (way === "to" ? 11 : 0)) % 12, way === "to" ? 45 : 15))],
  [make(`${START}(?<m>5|10|20|25)\\s+(?:minutes\\s+)?(?<way>past|to)\\s+(?<h>\\p{Nd}{1,2})(?![.,:]?\\p{Nd}|\\s*[%£$€]|\\s+\\p{L}+s${END})`), ({ m, way, h }) => {
    if (way === "past") return clock(minutesOf(h, m));
    return Number(m) > Number(h) ? either(clock(minutesOf((Number(h) + 11) % 12, 60 - m)), clock(minutesOf(m), minutesOf(h)) ?? undefined) : null;
  }],
  [make(`${START}halb\\s+(?<h>\\p{Nd}{1,2}|eins)${END}`), ({ h }) => clock(minutesOf((valueOf(h) + 11) % 12, 30))],
  [make(`${START}${CLOCK}\\s?(?<half>[ap])(?:\\.\\s?m\\.|m)(?!\\p{L})`), ({ h, m, half }) => clock(minutesOf(h, m, half))],
  [make(`${START}${CLOCK}\\s+(?:o['’]clock\\s+)?(?:in the\\s+(?<part>morning|afternoon|evening)|(?<night>at night))${END}`), ({ h, m, part }) => clock(minutesOf(h, m, part === "morning" ? "a" : "p"))],
  [make(`(?<!\\p{Nd}[:.]?)(?<h>\\p{Nd}{1,2}):(?<m>\\p{Nd}{2})(?![\\p{Nd}\\p{L}])`), ({ h, m }) => clock(minutesOf(h, m))],
  [make(`(?<!\\p{Nd}[:.]?)(?<h>\\p{Nd}{1,2})\\s?h\\s?(?<m>\\p{Nd}{2})(?![\\p{Nd}\\p{L}])`), ({ h, m }) => either(clock(minutesOf(h, m)), { kind: "time", unit: "minute", values: [h * 60 + Number(m)] })],
  [make(`${START}(?<a>${DIGITS})\\s?h(?!\\p{L})`), ({ a }) => either(/^\d+$/.test(a) ? clock(minutesOf(a)) : null, { kind: "time", unit: "hour", values: [valueOf(a)] })],
  [make(`${START}(?<h>\\p{Nd}{1,2})\\s+(?:heures?|horas?)(?!\\p{L})`), ({ h }) => either(clock(minutesOf(h)), { kind: "time", unit: "hour", values: [Number(h)] })],
  [make(`${START}${CLOCK}\\s?(?:o['’]clock|uhr|点)`), ({ h, m }) => clock(minutesOf(h, m))],
  [make(`${START}(?:noon|midday|midnight)${END}`), (_, [word]) => clock({ at: word === "midnight" ? 0 : 720, isSure: true })],
  [make("(?<!\\p{Nd})24/7(?!\\p{Nd})"), () => clock({ at: "always" })],
  [make(`(?<=${START}(?:from|between|open)\\s+)(?<h>\\p{Nd}{1,2}|one)(?:[.:](?<m>[0-5]\\p{Nd}))?\\s*(?:to|and|until|till|[-–])\\s*(?<h2>\\p{Nd}{1,2}|one)(?:[.:](?<m2>[0-5]\\p{Nd}))?${NOT_COUNTED}`), ({ h, m, h2, m2 }) => clock(minutesOf(valueOf(h), m), minutesOf(valueOf(h2), m2))],
  [make(`(?<=${START}${AT}\\s+)(?<h>\\p{Nd}{1,2})(?:\\.(?<m>[0-5]\\p{Nd}))?${NOT_COUNTED}`), ({ h, m }) => clock(minutesOf(h, m))],
  [make(`(?<=${START}${FROM}\\s+)(?<h>\\p{Nd}{1,2})(?:\\.(?<m>[0-5]\\p{Nd}))?${NOT_COUNTED}`), ({ h, m }) => either(clock(minutesOf(h, m)), { kind: "number", values: [Number(h)] })],
  [make(`${START}(?<a>${DIGITS})(?:\\s*-?\\s*${STARS}${END}|\\s*(?:out\\s+of|/|von|sur|su)\\s*5(?![.,]?\\p{Nd}))`), ({ a }) => ({ kind: "rating", values: [valueOf(a)] })],
  [make(`${START}(?:free of charge|for free|(?:at )?no (?:extra |additional )?(?:cost|charge)|free (?=${A_SERVICE}${END})|(?<=${A_SERVICE}\\s+(?:is|are)\\s+(?:\\p{L}+\\s+)?)free|kostenlos|gratis|gratuit\\p{L}*|gratuito)(?!\\p{L})`), () => ({ kind: "money", values: [0] })],
  [make(`${START}(?<a>${RANGE})\\s?(?:${COINS})${END}`), ({ a }) => ({ kind: "money", values: valuesOf(a).map((value) => value / 100) })],
  [make(`(?:(?<![\\p{L}\\p{N}])(?:${SIGN})\\s?(?<a>${DIGITS})(?:\\s*(?:[-–]|to|and|bis|und)\\s*(?:${SIGN})?\\s?(?<b>${DIGITS}))?|${START}(?<c>${RANGE})\\s?-?(?:${MONEY})(?![\\p{L}\\p{N}])|${PRICED}(?<e>${DIGITS}))${END_OF_DIGITS}`),
    ({ a, b, c, e }) => ({ kind: "money", values: c ? valuesOf(c) : [a ?? e, b].filter(Boolean).map(valueOf) })],
  ...Object.entries(MEASURES).map(([unit, names]) => [make(`${START}(?<a>${RANGE})(?<half>\\s+${oneOf(A_HALF)})?[\\s-]*${oneOf(names)}${END}`), ({ a, half }) => ({ kind: "size", unit, values: valuesOf(a).map((value) => value + (half ? 0.5 : 0)) })]),
  [make(`${START}(?<half>half)\\s+an?\\s+hour${END}`), () => ({ kind: "time", unit: "minute", values: [30] })],
  [make(`${START}(?:an?|1|one)\\s+hour\\s+and\\s+a\\s+(?<part>half|quarter)${END}`), ({ part }) => ({ kind: "time", unit: "minute", values: [part === "half" ? 90 : 75] })],
  [make(`${START}(?:an?|1|one)\\s+hour\\s+(?:and\\s+)?(?<m>\\p{Nd}{1,2})\\s+min(?:ute)?s?${END}`), ({ m }) => ({ kind: "time", unit: "minute", values: [60 + Number(m)] })],
  [make(`(?<=${START}(?:takes?|in|within|after|about|lasts?|for|under)\\s+)(?:an?|1|one)\\s+hour${END}`), () => ({ kind: "time", unit: "hour", values: [1] })],
  ...Object.entries(HOURS).map(([unit, names]) => [make(`${START}${oneOf(A_FEW)}\\s+${oneOf(names)}(?!\\p{L})`), () => ({ kind: "time", unit, values: ["few"] })]),
  ...Object.entries(HOURS).map(([unit, names]) => [make(`${START}(?<a>${RANGE})(?<half>\\s+${oneOf(A_HALF)})?[\\s-]*${oneOf(names)}(?!\\p{L})`), ({ a, half }) => ({ kind: "time", unit, values: valuesOf(a).map((value) => value + (half ? 0.5 : 0)) })]),
];
const COUNTED = make(`${START}(?<a>${NUMBER})(?=(?:\\s+[\\p{L}'’-]+){0,3}?\\s+${LEFT}${END}|\\s+available${END})`);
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
  const { text: all, place } = inDigits(text), read = all.replace(NAME, (name) => name.replace(/\p{Nd}/gu, "_")), found = [];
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
  return found.sort((one, other) => one.start - other.start).reduce((all, figure) => (isOneWith(all.at(-1), figure, text) ? [...all.slice(0, -1), together(all.at(-1), figure, text)] : [...all, figure]), []);
}

/** "2 hours 10 minutes" is one length of time. */
const isOneWith = (before, { kind, unit, start }, text) => before?.kind === "time" && kind === "time" && !before.or && UNITS[before.unit][0] === UNITS[unit][0] && UNITS[before.unit][1] > UNITS[unit][1] && /^\s*(?:and|und|et|y|e|i)?\s*$/.test(text.slice(before.end, start));
const together = (one, { unit, values, end }, text) => ({ ...one, end, text: text.slice(one.start, end), unit, values: [(one.values[0] * UNITS[one.unit][1]) / UNITS[unit][1] + values[0]] });
