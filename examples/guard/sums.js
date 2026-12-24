// What an AI may work out by itself: "Two mugs are £29", "with delivery £18.45", "10% less", "three hours from nine is
// noon". Only those figures count that the answer says itself, or that belong to a thing it names. With all of them
// together nearly every number would come out somehow.

import { UNITS } from "./figures.js";

const NEARLY = 0.1; // how far "about" may be off
const NEARLY_COUNTED = 0.03; // the same for what the AI has worked out
const NEARLY_NOW = 15; // the same for a time of day, in minutes
const FEW = 5, MOST = 8; // so many amounts are tried in sums
const FEW_TIMES = 5, MOST_TIMES = 31; // so many numbers of people or nights are tried, and none is larger

const isSame = (one, other) => Math.abs(one - other) < 1e-6 * Math.max(1, Math.abs(other));
const placesOf = (value) => (String(value).split(".")[1] ?? "").length;
/** Whether a figure is a known one, or rounds to it: 4.76 is "4.8", and with "about", 14.50 is "15" and 5.30 is "5". */
export function fits(said, known, isAbout = false, nearly = NEARLY) {
  const off = Math.abs(said - known);
  return isSame(said, known) || (isAbout && off <= Math.max(nearly * Math.abs(known), Number.isInteger(said) && known > 2 ? 0.5 : 0)) || (off < 0.1 && placesOf(said) > 0 && isSame(said, Number(known.toFixed(placesOf(said)))));
}

/** "Mugs" and "mug", "children" and "child". */
export function isSameWord(one, other) {
  const [short, long] = one.length < other.length ? [one, other] : [other, one];
  return short.length > 2 && long.startsWith(short) && long.length - short.length <= (short.length > 4 ? 3 : 2);
}
const isIn = (words, name) => words.some((word) => isSameWord(word, name));

/**
 * The facts whose thing is named there, the best named ones first. With "the large lemon cake", the small one isn't meant: all its words are those
 * of the large one, too. But "Pottery with the materials" means both the fee and the materials.
 */
export function namedBy(words, facts, isThing = false) {
  const [first] = facts, common = facts.length > 1 ? first.names.filter((name) => facts.every(({ names }) => names.includes(name))) : []; // a word that all of them have names none
  const all = facts.map((fact) => {
    const names = fact.names.filter((name) => !common.includes(name)), hits = names.filter((name) => isIn(words, name));
    return { fact, hits, score: hits.length / Math.sqrt(names.length || 1), isNamed: hits.length > 0 || (fact.kind === "money" && !names.length), thing: hits.filter((name) => !fact.own.includes(name)) };
  });
  return all.filter(({ isNamed, hits, thing }) => isNamed && (!isThing || thing.length) && !all.some((other) => other.thing.length > thing.length && hits.every((name) => other.hits.includes(name))))
    .sort((one, other) => other.score - one.score).map(({ fact }) => fact);
}

const kept = new WeakMap(); // A long answer asks the same for each of its figures.
/** The facts of these kinds whose thing is named there. */
function namedOf(words, facts, ...kinds) {
  const all = kept.get(words) ?? new Map(), kind = kinds.join(" ");
  if (!all.has(kind)) all.set(kind, namedBy(words, ofKind(facts, ...kinds)));
  kept.set(words, all);
  return all.get(kind);
}

/** All that comes out when up to three of these amounts are added, each once or as often as it can be paid. Of many amounts only two are added. */
function sumsOf(amounts, timesOf) {
  const most = amounts.length > FEW ? 2 : 3;
  let sums = [{ sum: 0, more: most }];
  for (const amount of amounts) sums = sums.flatMap(({ sum, more }) => [{ sum, more }, ...(more ? [1, ...timesOf(amount)].map((often) => ({ sum: sum + often * amount, more: more - 1 })) : [])]);
  return [...new Set(sums.filter(({ more }) => more < most).map(({ sum }) => sum))];
}

const ofKind = (list, ...kinds) => list.filter(({ kind }) => kinds.includes(kind));
const valuesOf = (list) => [...new Set(list.flatMap(({ values }) => values))].filter((value) => value > 0);

// As wordsOf() writes them.
const HALF = /^(?:half|halb\p{L}*|halfte|moitie|mitad|meta|mez[oa])$/u, TWICE = /^(?:twice|double|dopelt\p{L}*|doble|dopio|zweimal)$/u;
const REST = /^(?:rest\p{L}*|remain\p{L}*|balance|other|missing|short|ubrig\p{L}*|fehlen|solde|manqu\p{L}*|falta\p{L}*|saldo|manca\p{L}*)$/u;
const TOTAL = /^(?:total\p{L}*|sum|sume|gesamt\p{L}*)$/u;
const MONTHLY = /^(?:month\p{L}*|monat\p{L}*|mois|mensuel\p{L}*|mes|mensual\p{L}*|mese|mensil\p{L}*)$/u;
const BEFORE = /^(?:before|earli?e?r?|early|ahead|vor|vorher|fruher|eher|avant|tot|antes|prima)$/u, AFTER = /^(?:after|later|lasts?|takes?|ends?|finish\p{L}*|nach\p{L}*|spater|dauer\p{L}*|apres|tard|dure\p{L}*|despues|tarde|dura|dopo|tardi)$/u;
const FOR_EACH = /^(?:person\p{L}*|people|pas+[ea]nger\p{L}*|guests?|adults?|child\p{L}*|nights?|days?|hours?|each|kopf|erwachsene\p{L}*|kinder|nacht\p{L}*|tage?|pro|adult[eoi]s?|enfants?|nuits?|jours?|nin[oa]s?|noches?|dias?|bambin[oi]|not[ei]|giorn[oi])$/u;
const says = ({ words }, pattern) => words.some((word) => pattern.test(word));

const COUNTABLE = ["hour", "day", "night", "week", "month", "m", "kg", "l", "foot", "yard", "lb"]; // "three hours at £14", but not "14 for a 9-year-old"
/** Numbers of things, people, nights or metres. */
const countsIn = (list) => valuesOf(list.filter(({ kind, unit }) => ["number", "any", "count"].includes(kind) || (unit && COUNTABLE.includes(unit)))).filter((one) => one > 1 && one <= MOST_TIMES);
/** Whether two facts belong to two things of one list, such as two products. */
export const areOfTwo = (one, other) => one.rows.some(({ list, place }) => other.rows.some((row) => row.list === list && row.place !== place));

/** What some lines of a bill come to: "the rooms alone are £455". The bill is { total, lines: [{ price, … }, …] }. */
function linesOf(total, all) {
  const lists = Object.values(total.beside ?? {}).filter(Array.isArray), most = new Map();
  for (const { rows, values } of all) for (const { list, place } of rows) if (lists.includes(list)) most.set(place, Math.max(most.get(place) ?? 0, ...values)); // "2 nights at £160: £320"
  return most.size > MOST ? [] : [...most.values()].reduce((sums, line) => [...sums, ...sums.map((sum) => sum + line)], [0]);
}

/** Prices: a sum, a part of one, what is left of the visitor's budget, or a price for each. */
function isPrice(value, figure, { facts, said, theirs, words }) {
  const all = ofKind(facts, "money"), here = namedOf(words, facts, "money"), own = valuesOf(ofKind(said, "money"));
  // "Tourist tax for the two of you: £4.80" is a price for each person and night. All pay it, so nobody has to name it.
  const isForEach = (fact) => fact.own.some((name) => FOR_EACH.test(name)), rates = valuesOf(all.filter(isForEach));
  const totals = namedBy(words, all.filter((fact) => fact.own.some((name) => TOTAL.test(name)))), prices = [...new Set([...own, ...valuesOf(totals), ...(rates.length > 2 ? [] : rates), ...valuesOf(here)])].slice(0, MOST);
  const counts = countsIn([...said.filter(({ sentence }) => sentence === figure.sentence), ...theirs, ...said]); // the nearest first
  const times = [...new Set([...(says(figure, TWICE) ? [2] : []), ...counts])].slice(0, FEW_TIMES), often = [...new Set([...times, ...countsIn(ofKind(facts, "number", "time").filter(isForEach)).slice(0, FEW_TIMES)])];
  const oftenTwice = [...new Set([...often, ...often.flatMap((one) => often.map((other) => one * other))])];
  const sums = sumsOf(prices, (price) => (rates.includes(price) ? oftenTwice : times));
  const parts = [...valuesOf([...ofKind(said, "percent", "share"), ...namedOf(words, facts, "percent")]), ...(says(figure, HALF) ? [50] : [])];
  const inNames = ofKind(facts, "number", "count").filter((fact) => fact.own.some((name) => isIn(words, name))); // "£14.20 a class", when a tool has 10 classes
  const named = all.filter(({ names }) => names.some((name) => isIn(words, name))); // "£5 cheaper on a Sunday": both prices of one thing
  const minus = (some, others) => some.flatMap((one) => others.map((other) => Math.abs(one - other)));
  return [
    ...sums,
    ...totals.flatMap((total) => linesOf(total, all)),
    ...sums.flatMap((sum) => times.map((one) => sum * one)), // two bikes and two helmets, all of it for two days
    ...rates.flatMap((rate) => oftenTwice.map((one) => rate * one)),
    ...sums.flatMap((sum) => parts.flatMap((part) => [part, 100 - part, 100 + part].map((one) => (sum * one) / 100))),
    ...minus(prices, prices),
    ...named.flatMap((one) => minus(one.values, valuesOf(named.filter(({ beside }) => beside && beside === one.beside)))),
    ...(figure.isToThem ? minus(sums, valuesOf(ofKind(theirs, "money"))) : []),
    ...(says(figure, REST) ? minus(own, [...valuesOf(all), ...sums]) : []),
    ...prices.flatMap((price) => [...valuesOf(ofKind(said, "number", "count")), ...times, ...(says(figure, MONTHLY) ? [12] : [])].map((one) => price / one)),
    ...here.flatMap((price) => valuesOf(inNames.filter((one) => !areOfTwo(price, one))).map((one) => price.values[0] / one)),
  ].some((result) => fits(value, result, figure.isAbout, NEARLY_COUNTED));
}

const DAY = 1440; // minutes
const dayNumber = (year, month, day) => Date.UTC(year, month, day) / 864e5;
/** The days that a date can mean, as numbers. "The 28th" and "15 January" are near one that the tools gave. */
function daysOf({ day, month, year }, weekday, known) {
  const isIt = (at) => { const date = new Date(at * 864e5); return date.getUTCDate() === day && (weekday === undefined || date.getUTCDay() === weekday); };
  return [...new Set(known.flatMap((at) => {
    const near = new Date(at * 864e5), [y, m] = [near.getUTCFullYear(), near.getUTCMonth()];
    const all = month === null ? [m - 1, m, m + 1].map((one) => dayNumber(y, one, day)) : (year ? [year] : [y - 1, y, y + 1]).map((one) => dayNumber(one, month, day));
    return all.filter(isIt).sort((one, other) => Math.abs(one - at) - Math.abs(other - at)).slice(0, 1);
  }))];
}

/**
 * Whether a figure is the result of others.
 *
 * :param facts: what the tools returned, from facts.js
 * :param said: the other figures of the answer that have a source
 * :param theirs: the figures of the visitor
 * :param words: the words among which a thing has to be named
 */
export function isWorkedOut(figure, { facts, said, theirs, words }) {
  const { kind, isAbout, values = [] } = figure;
  if (values.includes("few")) return false;
  if (kind === "money") return values.every((value) => value > 0 && isPrice(value, figure, { facts, said, theirs, words }));
  const all = [...said, ...theirs], near = (wanted) => [...namedOf(words, facts, wanted), ...ofKind(all, wanted)];
  if (kind === "percent") { // "It was £40 and is £30 now, so 25% less"
    const prices = valuesOf(near("money"));
    return values.every((value) => prices.some((one) => prices.some((other) => other > one && fits(value, Math.round(100 * (1 - one / other)), isAbout, NEARLY_COUNTED))));
  }
  // "All 12 places are free, so nine are left after the three of you."
  const here = valuesOf(ofKind(said.filter(({ sentence }) => sentence === figure.sentence), "number", "count", "time")), isRest = (value) => here.some((one) => here.some((other) => one - other === value));
  if (kind === "count" || kind === "number") { // 12 places, of which 9 are booked
    const counts = namedOf(words, facts, "number", "count");
    return values.length > 0 && values.every((value) => value > 0 && (isRest(value) || counts.some((one) => counts.some((other) => one.beside && one.beside === other.beside && one.values[0] - other.values[0] === value))));
  }
  if (!["time", "clock", "date"].includes(kind)) return false;
  const minutesOf = (list) => list.filter(({ unit, values: [value] }) => unit && value !== "few" && UNITS[unit][0] === "min").flatMap((fact) => fact.values.map((value) => value * UNITS[fact.unit][1]));
  const clocksIn = (list) => list.flatMap(({ times }) => times.map(({ at }) => at)).filter(Number.isFinite);
  const spans = minutesOf(near("time")), clocks = clocksIn(near("clock"));
  if (kind === "clock") {
    const [isBefore, isAfter] = [says(figure, BEFORE), says(figure, AFTER)], shifted = (at, by) => by.flatMap((span) => [...(isBefore && !isAfter ? [] : [at + span]), ...(isAfter && !isBefore ? [] : [at - span])]);
    const results = [...clocks.flatMap((at) => [...(isAbout ? [at] : []), ...shifted(at, spans)]), ...clocksIn(ofKind(facts, "clock")).flatMap((at) => shifted(at, minutesOf(ofKind(said, "time"))))];
    const isNear = (one, other) => Math.abs((((one - other) % DAY) + 1.5 * DAY) % DAY - DAY / 2) <= (isAbout ? NEARLY_NOW : 0);
    return figure.times.every(({ at, isSure }) => results.some((result) => isNear(result, at) || (!isSure && isNear(result, at + DAY / 2))));
  }
  const known = [...new Set(ofKind(facts, "date").map(({ dates: [{ day, month, year }] }) => (year && month !== null ? dayNumber(year, month, day) : null)).filter(Boolean))];
  const daysIn = (list) => list.flatMap(({ dates, weekday }) => dates.map((date) => daysOf(date, dates.length > 1 ? undefined : weekday, known)));
  const written = daysIn(ofKind(all, "date")), from = [...written, ...daysIn(ofKind(facts, "date").filter(({ names }) => names.includes("today"))), ...daysIn(namedOf(words, facts, "date"))];
  if (kind === "time") {
    const [base, factor] = UNITS[figure.unit], often = valuesOf(ofKind(all, "number", "any", "count"));
    const between = from.flatMap((some, i) => from.slice(i + 1).flatMap((others) => some.flatMap((one) => others.map((other) => Math.abs(one - other))))), isBetween = (value) => between.some((days) => Math.abs((value * factor) / DAY - days) <= (factor > DAY ? 1 : 0)); // "three weeks from tomorrow"
    const results = [...sumsOf(spans, () => often), ...clocks.flatMap((one) => clocks.map((other) => Math.abs(one - other)))].filter(Boolean);
    return base === "min" && values.every((value) => isRest(value) || (factor >= DAY && isBetween(value)) || results.some((result) => fits(value, result / factor, isAbout, NEARLY_COUNTED)));
  }
  // "Free until 7 days before", and "the day after" one that somebody has written
  const steps = new Set(minutesOf(ofKind([...facts, ...said], "time")).map((minutes) => minutes / DAY)), isFrom = (days, by) => (at) => days.flat().some((start) => by(Math.abs(at - start)));
  return daysIn([figure]).every((days) => days.some(isFrom(written, (off) => off === 1)) || days.some(isFrom(from, (off) => steps.has(off))));
}
