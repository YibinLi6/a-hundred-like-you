// What an AI may work out by itself: "Two mugs are £29", "with delivery £18.45", "10% less", "three hours from nine is
// noon". Only those figures count that the answer says itself, or that belong to a thing it names. With all of them
// together nearly every number would come out somehow.

import { UNITS } from "./figures.js";

const NEARLY = 0.1; // how far "about" may be off
const NEARLY_COUNTED = 0.03; // the same for what the AI has worked out
const NEARLY_NOW = 15; // the same for a time of day, in minutes
const MOST = 3; // so many things are in one sum

const isSame = (one, other) => Math.abs(one - other) < 1e-6 * Math.max(1, Math.abs(other));
const placesOf = (value) => (String(value).split(".")[1] ?? "").length;
/** Whether a figure is a known one, or rounds to it: 4.76 is "4.8", and with "about", 14.50 is "15". */
export function fits(said, known, isAbout = false, nearly = NEARLY) {
  const off = Math.abs(said - known);
  return isSame(said, known) || (isAbout && off <= nearly * Math.abs(known)) || (off < 0.1 && placesOf(said) > 0 && isSame(said, Number(known.toFixed(placesOf(said)))));
}

/** "Mugs" and "mug", "children" and "child". */
export function isSameWord(one, other) {
  const [short, long] = one.length < other.length ? [one, other] : [other, one];
  return short.length > 2 && long.startsWith(short) && long.length - short.length <= (short.length > 4 ? 3 : 2);
}
const isIn = (words, name) => words.some((word) => isSameWord(word, name));

/**
 * The facts whose thing is named there. With "the large lemon cake", the small one isn't meant: all its words are those
 * of the large one, too. But "Pottery with the materials" means both the fee and the materials.
 */
export function namedBy(words, facts, isThing = false) {
  const [first] = facts, common = facts.length > 1 ? first.names.filter((name) => facts.every(({ names }) => names.includes(name))) : []; // a word that all of them have names none
  const all = facts.map((fact) => {
    const names = fact.names.filter((name) => !common.includes(name)), hits = names.filter((name) => isIn(words, name));
    return { fact, isNamed: hits.length > 0 || (fact.kind === "money" && !names.length), thing: hits.filter((name) => !fact.own.includes(name)) };
  });
  return all.filter(({ isNamed, thing }) => isNamed && (!isThing || thing.length) && !all.some((other) => other.thing.length > thing.length && thing.every((name) => other.thing.includes(name)))).map(({ fact }) => fact);
}

/** All that comes out when up to three of these amounts are added, each once or as often as a number there says. */
function sumsOf(amounts, times) {
  let all = [{ sum: 0, more: MOST }];
  for (const amount of new Set(amounts)) all = all.flatMap(({ sum, more }) => [{ sum, more }, ...(more ? [1, ...times].map((often) => ({ sum: sum + often * amount, more: more - 1 })) : [])]);
  return all.filter(({ more }) => more < MOST).map(({ sum }) => sum);
}

const ofKind = (list, ...kinds) => list.filter(({ kind }) => kinds.includes(kind));
const valuesOf = (list) => [...new Set(list.flatMap(({ values }) => values))].filter((value) => value > 0);
const TIMES = ["number", "any", "count", "time", "size"];

const HALF = /^(?:half|halb\p{L}*|halfte|moitie|mitad|meta|mezz[oa])$/u, TWICE = /^(?:twice|double|doppelt\p{L}*|doble|doppio|zweimal)$/u; // as wordsOf() writes them
const says = ({ words }, pattern) => words.some((word) => pattern.test(word));

/** Prices: a sum, a part of one, what is left of the visitor's budget, or a price for each. */
function isPrice(value, figure, { facts, said, theirs, words }) {
  const all = ofKind(facts, "money"), prices = valuesOf([...namedBy(words, all), ...ofKind(said, "money")]), own = valuesOf(ofKind(said, "money"));
  const times = [...valuesOf(ofKind([...said, ...theirs], ...TIMES)).filter((often) => often !== 1), ...(says(figure, TWICE) ? [2] : [])], sums = sumsOf(prices, times);
  const parts = [...valuesOf([...ofKind(said, "percent", "share"), ...namedBy(words, ofKind(facts, "percent"))]), ...(says(figure, HALF) ? [50] : [])];
  const each = [...times, ...valuesOf(ofKind(facts, "number", "count").filter((fact) => fact.own.some((name) => isIn(words, name))))];
  const named = all.filter(({ names }) => names.some((name) => isIn(words, name))); // "£5 cheaper on a Sunday": both prices of one thing
  return [
    ...sums,
    ...sums.flatMap((sum) => parts.flatMap((part) => [part, 100 - part, 100 + part].map((one) => (sum * one) / 100))),
    ...prices.flatMap((one) => prices.map((other) => Math.abs(one - other))),
    ...named.flatMap((one) => named.filter(({ beside }) => beside && beside === one.beside).map((other) => Math.abs(one.values[0] - other.values[0]))),
    ...sums.flatMap((sum) => [...own, ...(figure.isToThem ? valuesOf(ofKind(theirs, "money")) : [])].map((other) => Math.abs(sum - other))),
    ...own.flatMap((sum) => each.map((often) => sum / often)),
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
  const all = [...said, ...theirs], near = (wanted) => [...namedBy(words, ofKind(facts, wanted)), ...ofKind(all, wanted)];
  if (kind === "percent") { // "It was £40 and is £30 now, so 25% less"
    const prices = valuesOf(near("money"));
    return values.every((value) => prices.some((one) => prices.some((other) => other > one && fits(value, Math.round(100 * (1 - one / other)), isAbout, NEARLY_COUNTED))));
  }
  // "All 12 places are free, so nine are left after the three of you."
  const here = valuesOf(ofKind(said.filter(({ sentence }) => sentence === figure.sentence), "number", "count", "time")), isRest = (value) => here.some((one) => here.some((other) => one - other === value));
  if (kind === "count" || kind === "number") { // 12 places, of which 9 are booked
    const counts = namedBy(words, ofKind(facts, "number", "count"));
    return values.length > 0 && values.every((value) => value > 0 && (isRest(value) || counts.some((one) => counts.some((other) => one.beside && one.beside === other.beside && one.values[0] - other.values[0] === value))));
  }
  if (!["time", "clock", "date"].includes(kind)) return false;
  const minutesOf = (list) => list.filter(({ unit, values: [value] }) => unit && value !== "few" && UNITS[unit][0] === "min").flatMap((fact) => fact.values.map((value) => value * UNITS[fact.unit][1]));
  const spans = minutesOf(near("time")), clocks = near("clock").flatMap(({ times }) => times.map(({ at }) => at)).filter(Number.isFinite);
  if (kind === "clock") {
    const results = clocks.flatMap((at) => [...(isAbout ? [at] : []), ...spans.flatMap((span) => [at + span, at - span])]);
    const isNear = (one, other) => Math.abs((((one - other) % DAY) + 1.5 * DAY) % DAY - DAY / 2) <= (isAbout ? NEARLY_NOW : 0);
    return figure.times.every(({ at, isSure }) => results.some((result) => isNear(result, at) || (!isSure && isNear(result, at + DAY / 2))));
  }
  const known = [...new Set(ofKind(facts, "date").map(({ dates: [{ day, month, year }] }) => (year && month !== null ? dayNumber(year, month, day) : null)).filter(Boolean))];
  const daysIn = (list) => list.flatMap(({ dates, weekday }) => dates.map((date) => daysOf(date, dates.length > 1 ? undefined : weekday, known)));
  const written = daysIn(ofKind(all, "date")), from = [...written, ...daysIn(ofKind(facts, "date").filter(({ names }) => names.includes("today"))), ...daysIn(namedBy(words, ofKind(facts, "date")))];
  if (kind === "time") {
    const [base, factor] = UNITS[figure.unit], often = valuesOf(ofKind(all, "number", "any", "count"));
    const between = from.flatMap((some, i) => from.slice(i + 1).flatMap((others) => some.flatMap((one) => others.map((other) => Math.abs(one - other))))), isBetween = (value) => between.some((days) => Math.abs((value * factor) / DAY - days) <= (factor > DAY ? 1 : 0)); // "three weeks from tomorrow"
    const results = [...sumsOf(spans, often), ...clocks.flatMap((one) => clocks.map((other) => Math.abs(one - other)))].filter(Boolean);
    return base === "min" && values.every((value) => isRest(value) || (factor >= DAY && isBetween(value)) || results.some((result) => fits(value, result / factor, isAbout, NEARLY_COUNTED)));
  }
  // "Free until 7 days before", and "the day after" one that somebody has written
  const steps = new Set(minutesOf(ofKind([...facts, ...said], "time")).map((minutes) => minutes / DAY)), isFrom = (days, by) => (at) => days.flat().some((start) => by(Math.abs(at - start)));
  return daysIn([figure]).every((days) => days.some(isFrom(written, (off) => off === 1)) || days.some(isFrom(from, (off) => steps.has(off))));
}
