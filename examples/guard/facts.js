// What your tools returned, as a list of facts: every number, date, time of day and text in it, however deep it lies.

import { DIGITS, valueOf } from "../../shared/guard/numbers.js";
import { figuresIn, UNITS, words } from "./figures.js";

/** The words of a text or a name, to compare them: "heightCm" has two, and "Plätze" is "platze" here. */
export function wordsOf(text) {
  const plain = text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2");
  return plain.toLowerCase().match(/\p{L}+|\d+/gu) ?? [];
}

// What a number is, by a word in its name. A number whose name has none of them may be a price, a size or anything.
const isAny = (list) => new RegExp(`^${words(list)}$`, "u");
const PRICE =
  isAny(`price, prices, cost, costs, fee, fees, charge, fare, tax, deposit, gbp, eur, usd, pence, cents?, preis,
  preise, kosten, gebuhr, kurtaxe, prix, tarif, frais, taxe, precio, tarifa, coste, tasa, prezzo, costo, tariffa, tassa`);
const PERCENT = isAny("percent, percentage, pct, prozent");
// What is a number of things, or of stars, is no price. It may be anything else.
const COUNT =
  isAny(`left, stock, available, places, seats, capacity, booked, quantity, qty, count, copies, pages, people, guests, rooms,
  id, rating, stars, reviews, bestand, plaetze, platze, anzahl, belegt, personen, seiten, sterne, bewertung, bewertungen, restant,
  nombre, personnes, avis, plazas, existencias, cantidad, personas, opiniones, posti, disponibili, quantita, persone, recensioni`);
const UNIT =
  isAny(`ms, seconds, min, mins, minutes, hrs, hours, days, nights, weeks, months, years, mm, cm, m, km, inches, feet, miles,
  metres, g, grams, kg, kilos, ml, cl, l, litres, sqm, minuten, std, stunden, tage, werktage, wochen, monate, heures, jours, nuits,
  semaines, metros, minutos, horas, dias, noches, semanas, metri, minuti, giorni, notti, settimane`);
const IS_NUMBER = new RegExp(`^\\s*${DIGITS}\\s*$`, "u");

/** What a number with this name may be: a list of { kind, unit }. */
function meaningsOf(name) {
  // What stands before "per" counts: { "minutes_per_class": 90 } is a length, and { "perKm": 1.2 } is none.
  const [before] = wordsOf(name)
      .join(" ")
      .split(/ ?\b(?:per|pro|je|par|por)\b/),
    all = before.split(" ");
  const has = (kind) => all.some((word) => kind.test(word)),
    units = all.filter((word) => UNIT.test(word));
  // A "min" alone is no minute: { "min": 6, "max": 12 }. And { "s": 3, "m": 0, "l": 5 } are sizes of a shirt.
  const isUnit = units.length === 1 && (all.length > 1 || units[0].length > 3) && !/\d/.test(name);
  if (has(PERCENT)) return [{ kind: "percent" }];
  if (has(PRICE) && !isUnit) return [{ kind: "money" }];
  if (has(COUNT) && !(isUnit && units[0].length > 1)) return [{ kind: "count" }];
  if (has(PRICE) || !isUnit) return [{ kind: "any" }];
  const measure = { kind: "measure", unit: UNITS.find((one) => new RegExp(`^${one.names}$`, "u").test(units[0])) };
  // "min" may be the least, and one letter a size: { "min_order": 25, "stock_m": 3 }
  return units[0] === "min" || units[0].length === 1 ? [measure, { kind: "any" }] : [measure];
}

/** What a figure in a text of the tools says. "2027-01-16T19:30" has a date and a time, and the numbers 16 and 2027. */
function factsOf({ kind, value, unit, time, dates = [] }) {
  const parts = [...dates.flatMap(({ day, year }) => [day, year]), time && Math.floor(time.at / 60)].filter(Boolean);
  return [
    ...(dates.length ? [{ kind: "date", dates }] : []),
    ...(time ? [{ kind: "clock", time }] : []),
    ...parts.map((part) => ({ kind: "part", value: part })),
    ...(unit ? [{ kind: "measure", value, unit, time }] : []),
    ...(value !== undefined && !unit && !time
      ? [{ kind: ["money", "percent"].includes(kind) ? kind : "any", value }]
      : []),
  ];
}

/** What is in a text that holds JSON, or null. */
function opened(text) {
  try {
    return /^\s*[[{]/.test(text) ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}
const LONGEST_NAME = 5; // a text with more words is no name

/**
 * All facts in what a tool returned.
 *
 * :param value: an object, a list, a number or a text. A text that holds JSON is opened
 * :return: a list of { kind, … }. Kinds are "money", "percent", "measure", "clock" and "date" as in figures.js, "text",
 *   "part" for a part of a date and the length of a list, "count" for a number that is no price, and "any" for one that
 *   may be anything. Each fact has the names that belong to it, such as "speckled" and "mug", and the object beside
 *   which it stands
 */
export function factsIn(value, name = "", names = [], beside = null) {
  const own = [...new Set([...names, ...wordsOf(name)])].filter((word) => word.length > 2);
  const as = (facts) => facts.map((fact) => ({ ...fact, names: own, beside }));
  const numbers = (known) => meaningsOf(name).map((meaning) => ({ ...meaning, value: known }));
  if (typeof value === "number") return as([...numbers(value), { kind: "text", text: String(value) }]);
  if (typeof value === "string") {
    const inside = opened(value);
    if (inside) return factsIn(inside, name, names, beside);
    const facts = IS_NUMBER.test(value) ? numbers(valueOf(value)) : figuresIn(value).flatMap(factsOf);
    return as([{ kind: "text", text: value.toLowerCase() }, ...facts]);
  }
  if (Array.isArray(value)) {
    // What stands in one text belongs together, too: "14 of 20 booked".
    return [
      ...as([{ kind: "part", value: value.length }]),
      ...value.flatMap((one) => factsIn(one, name, names, beside ?? [one])),
    ];
  }
  if (!value || typeof value !== "object") return [];
  if (value.requestId && value.result !== undefined) return factsIn(value.result); // the toolkit's own wrapping
  const texts = Object.values(value)
    .filter((one) => typeof one === "string")
    .map(wordsOf);
  const here = [...own, ...texts.filter((all) => all.length <= LONGEST_NAME).flat()];
  const price = meaningsOf(name)[0].kind === "money" ? " price" : ""; // what lies in a price is one: { "fee": { "standard": 142 } }
  return Object.entries(value).flatMap(([key, one]) => [
    ...(/\d/.test(key) ? factsIn(key.replaceAll("_", " "), "", here, value) : []), // a name can hold a fact: { "30 minutes": 28 }
    ...(key.match(/\d+/g) ?? []).map((part) => ({ kind: "any", value: Number(part), names: [] })),
    ...factsIn(one, key + price, here, value),
  ]);
}
