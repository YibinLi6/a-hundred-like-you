// What the tools returned, as a list of facts. Texts in it are read like the AI's own words, with figures.js. A bare
// number gets its meaning from its name: { "height_cm": 28 } is a size, { "price": 14.5 } is money, and where the name
// says nothing, the number may stand for anything.

import { figuresIn, UNITS, WEEKDAYS } from "./figures.js";

const words = (name) => String(name).replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const among = (...list) => new Set(list.flatMap((some) => some.split(" ")));

const MONEY = among("price prices cost costs fee fees charge deposit fare rent gbp eur usd pounds euros dollars pence cents preis preise prix precio prezzo preço cena");
const IN_COINS = among("pence cents minor amount total subtotal"); // 1450 may be 14.50
const PERCENT = among("percent percentage pct discount vat");
const COUNT = among("left stock available availability places seats spaces spots quantity qty remaining capacity");
const LABEL = among("id sku code ref reference ean isbn index zip postcode version");
const HOUR = among("open opens opening close closes closing start starts end ends from to until till hours time times");
const UNIT = new Map(Object.entries({
  minute: "minute minutes mins min", hour: "hour hours hrs hr", day: "day days", night: "night nights", week: "week weeks", month: "month months", year: "year years",
  mm: "mm", cm: "cm", m: "m metres meters", km: "km kilometres kilometers", inch: "inch inches", foot: "ft feet", mile: "mile miles mi", g: "g grams", kg: "kg", lb: "lb lbs", oz: "oz", ml: "ml", cl: "cl", l: "l litres liters",
}).flatMap(([unit, names]) => names.split(" ").map((name) => [name, unit])));

/** What a bare number under these names is: { kind, unit }. The last name counts most. */
function meaning(path) {
  for (const name of [...path].reverse()) {
    const said = words(name), has = (list) => said.some((word) => list.has(word));
    if (has(MONEY)) return { kind: "money" };
    const unit = said.map((word) => UNIT.get(word)).findLast(Boolean);
    if (unit) return { kind: UNITS[unit][0] === "min" || UNITS[unit][0] === "month" || unit === "night" ? "time" : "size", unit };
    for (const [kind, list] of Object.entries({ percent: PERCENT, label: LABEL, count: COUNT })) if (has(list)) return { kind };
  }
  return { kind: "number" };
}

const parsed = (text) => { try { return /^\s*[[{]/.test(text) ? JSON.parse(text) : null; } catch { return null; } };
export const weekdayOf = ({ day, month, year }) => new Date(Date.UTC(year, month, day)).getUTCDay();
const LONGEST_NAME = 60; // a longer text is no name
const DAYS = new RegExp(`(?<!\\p{L})(${[...WEEKDAYS.keys()].join("|")})s?(?:\\s*(?:[-–]|to|bis|until)\\s*(${[...WEEKDAYS.keys()].join("|")}))?(?!\\p{L})`, "giu");

/**
 * All facts in what the tools returned.
 *
 * :param value: an object, a list, a number or a text, as deep as it is. A text that holds JSON is opened
 * :return: figures as in figures.js. One of kind "number" may be anything, "label" is a code or a name, "length" how
 *   long a list is. An amount of money has names: the words that stand beside it, such as "speckled mug"
 */
export function factsIn(value, path = [], names = []) {
  if (typeof value === "number") return numberFacts(value, path, names);
  if (typeof value === "string") {
    const inside = parsed(value);
    return inside ? factsIn(inside, path, names) : textFacts(value, path, names);
  }
  if (Array.isArray(value)) return [{ kind: "length", values: [value.length] }, ...value.flatMap((one) => factsIn(one, path, names))];
  if (!value || typeof value !== "object") return [];
  const beside = Object.values(value).filter((one) => typeof one === "string" && one.length < LONGEST_NAME).flatMap(words);
  return Object.entries(value).flatMap(([name, one]) => [...textFacts(name.replaceAll("_", " "), []), ...factsIn(one, [...path, name], beside.length ? beside : names)]);
}

function numberFacts(value, path, beside = []) {
  const last = words(path.at(-1) ?? ""), said = meaning(path);
  const isMoney = said.kind === "money", names = [...beside, ...path.flatMap(words)].filter((word) => word.length > 2 && !MONEY.has(word));
  const isInCoins = Number.isInteger(value) && value >= 100 && (isMoney || last.some((word) => IN_COINS.has(word)));
  const isHour = value >= 0 && value <= 24 && last.some((word) => HOUR.has(word));
  return [
    { ...said, values: [value], names },
    ...(isInCoins ? [{ kind: "money", values: [value / 100], names }] : []),
    ...(isHour ? [{ kind: "clock", times: [{ at: Math.round(value * 60) % 1440, isSure: value > 12 }] }] : []),
  ];
}

function textFacts(text, path, names = []) {
  const facts = figuresIn(text), isAboutHours = path.some((name) => words(name).some((word) => HOUR.has(word)));
  const days = [...text.matchAll(DAYS)].flatMap(([, from, to]) => {
    const [first, last] = [WEEKDAYS.get(from.toLowerCase()), WEEKDAYS.get((to ?? from).toLowerCase())];
    return Array.from({ length: ((last - first + 7) % 7) + 1 }, (_, i) => ({ kind: "weekday", weekday: (first + i) % 7 }));
  });
  return [...days, ...facts.flatMap((fact) => {
    if (fact.kind === "date") return dateFacts(fact);
    if (fact.kind === "money") return [{ ...fact, names }];
    if (fact.kind !== "number" || !fact.values.length) return [fact];
    // "Mon-Fri 9-5.30" are hours as well.
    const [, hour, minute] = (isAboutHours || days.length > 0) && /^(\d{1,2})(?:\.([0-5]\d))?$/.exec(fact.text) || [];
    return [...numberFacts(fact.values[0], path, names), ...(hour <= 24 ? [{ kind: "clock", times: [{ at: (hour * 60 + Number(minute ?? 0)) % 1440, isSure: hour > 12 }] }] : [])];
  })];
}

/** A date has a weekday and a year, and sometimes a time. "Z" is the time in London in winter, so it may be another one here. */
function dateFacts({ dates, times = [], zone }) {
  const all = dates.flatMap((date) => (date.orElse ? [date, date.orElse] : [date])), here = zone ? new Date(zone) : null;
  return [
    ...all.map((date) => ({ kind: "date", dates: [date] })),
    ...all.filter(({ month, year }) => year && month !== null).map((date) => ({ kind: "weekday", weekday: weekdayOf(date) })),
    ...all.filter(({ year }) => year).map(({ year }) => ({ kind: "number", values: [year] })),
    ...[...times, ...(here ? [{ at: here.getHours() * 60 + here.getMinutes() }] : [])].filter(Boolean).map((time) => ({ kind: "clock", times: [{ ...time, isSure: true }] })),
  ];
}
