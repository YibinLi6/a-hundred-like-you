// What an AI may work out by itself: "Two mugs are £29", "£18.45 with delivery", "10% less", "that's at 2 pm".

// With enough sums, any price can be reached. So the likeliest come first, and only this many are tried.
const MOST_SUMS = 500, MOST_PRICES = 10, MOST_COUNTS = 5;
const LARGEST_COUNT = 31; // "2 nights at £80", but not "2027 at £80"
const DAY = 1440; // minutes
const LONGEST_STAY = 14; // days

const unique = (list) => [...new Set(list)];
const ofKind = (list, ...kinds) => list.filter(({ kind }) => kinds.includes(kind));
const valuesOf = (list) => list.map(({ value }) => value);
const pairs = (list) => list.flatMap((one, i) => list.slice(i + 1).map((other) => [one, other]));
const apart = ([one, other]) => Math.abs(one - other);

/** The pairs of facts about the same thing: 12 places, and 9 of them booked. */
function together(facts) {
  const things = new Map();
  for (const fact of facts) if (fact.beside) things.set(fact.beside, [...(things.get(fact.beside) ?? []), fact]);
  return [...things.values()].flatMap(pairs);
}

/** Whether a figure is a known one, or rounds to it: 4.76 is "4.8". With "about", 14.50 is "15". */
export function fits(said, known, isAbout = false) {
  const places = (String(said).split(".")[1] ?? "").length, off = Math.abs(said - known);
  if (isAbout && off <= Math.max(0.1 * known, 0.5)) return true;
  return off < 1e-6 * Math.max(1, said) || (places > 0 && off <= 0.5 / 10 ** places);
}

/** Whether a time of day is a known one. "At 7" may be in the evening. */
export function isSameTime(said, known, isAbout) {
  const round = said.isSure && known.isSure ? DAY : DAY / 2, off = Math.abs(said.at - known.at) % round;
  return Math.min(off, round - off) <= (isAbout ? 15 : 0);
}

/** Whether a measure is a known one: 90 minutes are 1.5 hours, and 28 cm are nearly 11 inches. */
export function isSameMeasure({ value, unit, isAbout }, known) {
  const converted = (known.value * known.unit.size) / unit.size, isNear = Math.abs(value - converted) < 0.02 * converted;
  return known.unit.measures === unit.measures && (fits(value, converted, isAbout) || (isNear && known.unit !== unit));
}

/** The facts that are named in these words, the best named ones first: with "speckled" and "mugs" the speckled mug. */
function named(facts, spoken) {
  const stemOf = (word) => word.replace(/s$/, "").slice(0, 5), stems = new Set(spoken.map(stemOf));
  const isSpoken = (name) => stems.has(stemOf(name));
  const scoreOf = ({ names }) => names.filter(isSpoken).length / Math.sqrt(names.length || 1);
  return facts.map((fact) => ({ fact, score: scoreOf(fact) }))
    .filter(({ score }) => score > 0 || facts.length < MOST_COUNTS)
    .sort((one, other) => other.score - one.score).map(({ fact }) => fact);
}

/**
 * What some prices come to. The numbers that stand near the figure count the things, the people or the nights. The
 * others are numbers that may be prices or not. They can be added to a price, but not to each other.
 */
function* sumsOf(prices, others, { start }, { facts, said, theirs }) {
  const near = [...said].sort((one, other) => apart([one.start, start]) - apart([other.start, start]));
  const numbers = [...near, ...theirs].filter(({ kind, value }) => value > 1 && kind !== "money" && kind !== "percent");
  const counts = unique([2, ...valuesOf(numbers), 12]); // two of us, and the months of a year
  const times = counts.filter((value) => value <= LARGEST_COUNT && Number.isInteger(value)).slice(0, MOST_COUNTS);
  const each = [1, ...times].flatMap((often) => prices.map((price) => ({ price, sum: price * often })));
  const twos = pairs(each).filter(([one, other]) => one.price !== other.price).map(([one, other]) => one.sum + other.sum);
  const shares = valuesOf(facts).filter((value) => value > 0 && value < 1).map((value) => 100 * value); // 0.1 is 10%
  const percents = unique([...valuesOf(ofKind([...said, ...facts], "percent")), ...shares]).slice(0, MOST_COUNTS);
  const cited = valuesOf(ofKind(said, "money")), budgets = valuesOf(ofKind(theirs, "money"));

  yield* each.map(({ sum }) => sum); // two mugs
  yield* prices.flatMap((price) => counts.map((often) => price / often)); // "£3 each"
  yield* pairs(prices).flatMap((two) => [two[0] + two[1], apart(two)]); // with delivery, or "£3 less than the vase"
  yield* each.flatMap(({ sum }) => budgets.map((budget) => apart([sum, budget]))); // "£5 under your £20"
  yield* percents.flatMap((part) => each.flatMap(({ sum }) => [part, 100 - part, 100 + part].map((share) => (sum * share) / 100)));
  yield* each.flatMap(({ price, sum }) => prices.filter((other) => other !== price).map((other) => sum + other)); // two and one
  yield* each.flatMap(({ sum }) => times.map((often) => sum * often)); // three nights for two people
  yield* twos; // two mugs and three vases
  yield* twos.flatMap((two) => [...cited, ...budgets].map((other) => apart([two, other]))); // "£5 more for free delivery"
  yield* others.flatMap((other) => [0, ...prices].flatMap((price) => [1, ...times].map((often) => price + other * often)));
  for (const { sum } of each) yield* twos.map((two) => sum + two);
}

function money(figure, known) {
  const priced = ofKind(known.facts, "money").filter(({ value }) => value > 0), all = [...priced, ...ofKind(known.facts, "any")];
  const found = named(priced.length ? priced : all, known.spoken), others = all.filter((fact) => !found.includes(fact));
  const cited = valuesOf(ofKind(known.said, "money"));
  return [1, 100].some((pence) => { // a tool that has 1450 may mean £14.50
    const first = (list) => unique(list).filter((price) => price > 0).slice(0, MOST_PRICES);
    const inPounds = (list) => valuesOf(list).map((price) => price / pence);
    let tried = 0;
    for (const sum of sumsOf(first([...cited, ...inPounds(found)]), first(inPounds(others)), figure, known)) {
      if (fits(figure.value, sum, figure.isAbout)) return true;
      if ((tried += 1) === MOST_SUMS) return false;
    }
    return false;
  });
}

/** "20% off": the old price and the new one. */
function percent({ value, isAbout }, { facts }) {
  const less = (two) => Math.round(100 * (1 - Math.min(...two) / Math.max(...two)));
  return together(ofKind(facts, "money", "any")).some((two) => fits(value, less(valuesOf(two)), isAbout));
}

/** "3 are left": 12 places, and 9 of them booked. */
function number({ value, isAbout }, { facts }) {
  return together(ofKind(facts, "any")).some((two) => fits(value, apart(valuesOf(two)), isAbout));
}

const minutesIn = (list) => list.flatMap(({ value, unit }) => (unit?.measures === "time" ? value * unit.size : []));
const timesIn = (list) => ofKind(list, "clock").map(({ time }) => time.at);

/** "You are done at 3 pm": a known time and a known length. */
function clock({ time, isAbout }, { facts, said, theirs }) {
  const all = [...facts, ...said, ...theirs], spans = minutesIn(all).filter((span) => span < DAY);
  const known = timesIn(all).flatMap((at) => spans.flatMap((span) => [at + span, at - span]));
  // { start: "18:30", lasts: 90 }
  const lasting = together([...ofKind(facts, "clock"), ...ofKind(facts, "any")])
    .flatMap(([start, length]) => (start.time && length.value ? start.time.at + length.value : []));
  return [...known, ...lasting].some((at) => isSameTime(time, { at, isSure: true }, isAbout));
}

const dayOf = ({ day, month, year }) => Date.UTC(year, month, day) / 864e5;

/** All days that were named, as numbers. A date without a year may be in any year that was named, or in this one. */
function calendarOf(list) {
  const dates = ofKind(list, "date").flatMap((one) => one.dates), found = unique(dates.flatMap(({ year }) => year ?? []));
  const years = found.length ? found : [new Date().getFullYear()];
  const daysOf = (date) => (date.year ? [date.year] : years).map((year) => dayOf({ ...date, year }));
  return { daysOf, days: unique(dates.flatMap(daysOf)) };
}

/** "28 cm, which is 11 inches". Or from ten until noon, or from Friday to Monday, or 45 minutes and then 30 more. */
function measure(figure, { facts, said, theirs }) {
  const { value, unit, isAbout } = figure, all = [...facts, ...said, ...theirs];
  const lengths = [...pairs(timesIn(all)).map(apart), ...pairs(calendarOf(all).days).map((two) => apart(two) * DAY),
    ...pairs(minutesIn(all)).flatMap((two) => [apart(two), two[0] + two[1]])];
  const counts = [1, ...valuesOf(ofKind([...said, ...theirs], "number", "any"))]; // 8 balls of 50 g
  const several = [...facts, ...said].flatMap((one) => (one.unit ? counts.map((often) => ({ ...one, value: one.value * often })) : []));
  return several.some((one) => isSameMeasure(figure, one))
    || (unit.measures === "time" && lengths.some((minutes) => fits(value, minutes / unit.size, isAbout)));
}

/** "Three days later", or a day of your stay. */
function date({ dates }, { facts, said, theirs }) {
  const all = [...facts, ...said, ...theirs], { daysOf, days } = calendarOf(all);
  const steps = minutesIn(all).map((minutes) => minutes / DAY);
  const stays = together(ofKind(facts, "date")).map((two) => two.flatMap((one) => one.dates).flatMap(daysOf))
    .map((stay) => [Math.min(...stay), Math.max(...stay)]).filter((stay) => apart(stay) <= LONGEST_STAY);
  return dates.flatMap(daysOf).some((day) => days.some((at) => steps.includes(apart([day, at])))
    || stays.some(([from, to]) => day > from && day < to));
}

const WAYS = { money, percent, number, count: number, clock, measure, date };
/**
 * Whether a figure is the result of others.
 *
 * :param known: { facts, said, theirs, spoken }: what the tools returned, the other figures of the answer that have a
 *   source, what the visitor wrote, and all words of both
 */
export const isWorkedOut = (figure, known) => Boolean(WAYS[figure.kind]?.(figure, known));
