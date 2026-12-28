// What an AI may work out by itself: "Two mugs are £29", "£18.45 with delivery", "10% less", "that's at 2 pm".

// With enough sums, any price can be reached. So only the best named prices are tried, and the nearest numbers.
const MOST_PRICES = 6,
  MOST_COUNTS = 5;
const LARGEST_COUNT = 31; // "2 nights at £80", but not "2027 at £80"
const MOST_PAIRED = 150; // of a list with 2000 prices, all pairs would take seconds
const DAY = 1440; // minutes
const LONGEST_STAY = 14; // days

const unique = (list) => [...new Set(list)];
const ofKind = (list, ...kinds) => list.filter(({ kind }) => kinds.includes(kind));
const valuesOf = (list) => list.map(({ value }) => value);
const pairs = (list) =>
  list.slice(0, MOST_PAIRED).flatMap((one, i) => list.slice(i + 1, MOST_PAIRED).map((other) => [one, other]));
const apart = ([one, other]) => Math.abs(one - other);

/** The pairs of facts about the same thing: 12 places, and 9 of them booked. */
function together(facts) {
  const things = new Map();
  for (const fact of facts) if (fact.beside) things.set(fact.beside, [...(things.get(fact.beside) ?? []), fact]);
  return [...things.values()].flatMap(pairs);
}

/** Whether a figure is a known one, or rounds to it: 4.76 is "4.8". With "about", 14.50 is "15". */
export function fits(said, known, isAbout = false, places = (String(said).split(".")[1] ?? "").length) {
  const off = Math.abs(said - known);
  if (isAbout && off <= Math.max(0.1 * known, 0.5)) return true;
  return off < 1e-6 * Math.max(1, said) || (places > 0 && off <= 0.5 / 10 ** places);
}

/** Whether a time of day is a known one. "At 7" may be in the evening. */
export function isSameTime(said, known, isAbout) {
  const round = said.isSure && known.isSure ? DAY : DAY / 2,
    off = Math.abs(said.at - known.at) % round;
  return Math.min(off, round - off) <= (isAbout ? 15 : 0);
}

/** Whether a measure is a known one: 90 minutes are 1.5 hours, 28 cm nearly 11 inches, and 14 days "quinze jours". */
export function isSameMeasure({ value, unit, isAbout }, known) {
  const converted = (known.value * known.unit.size) / unit.size,
    isCalendar = Math.min(known.unit.size, unit.size) >= DAY;
  const isNear = Math.abs(value - converted) < (isCalendar ? 0.1 : 0.02) * converted,
    isOther = known.unit !== unit || value === 15;
  return known.unit.measures === unit.measures && (fits(value, converted, isAbout) || (isNear && isOther));
}

/** The facts that are named in these words, the best named ones first: with "speckled" and "mugs" the speckled mug. */
function named(facts, spoken) {
  const stemOf = (word) => word.replace(/s$/, "").slice(0, 5),
    stems = new Set(spoken.map(stemOf));
  const isSpoken = (name) => stems.has(stemOf(name));
  const scoreOf = ({ names }) => names.filter(isSpoken).length / Math.sqrt(names.length || 1);
  return facts
    .map((fact) => ({ fact, score: scoreOf(fact) }))
    .filter(({ score }) => score > 0 || new Set(valuesOf(facts)).size <= MOST_PRICES)
    .sort((one, other) => other.score - one.score)
    .map(({ fact }) => fact);
}

/**
 * What some prices come to. The numbers that stand near the figure count the things, the people or the nights. The
 * others are numbers that may be prices or not. They can be added to a price, but not to each other.
 */
function sumsOf(prices, others, { start }, { facts, said, theirs, figures }) {
  const near = [...figures].sort((one, other) => apart([one.start, start]) - apart([other.start, start]));
  const numbers = [...near, ...theirs].filter(({ kind, value }) => value > 1 && kind !== "money" && kind !== "percent");
  const counts = unique([2, ...valuesOf(numbers), 12]); // two of us, and the months of a year
  const times = counts.filter((value) => value <= LARGEST_COUNT && Number.isInteger(value)).slice(0, MOST_COUNTS);
  const packs = valuesOf(ofKind(facts, "any", "count", "measure")).filter((value) => value > 1);
  const each = [1, ...times].flatMap((often) => prices.map((price) => ({ price, sum: price * often })));
  const twos = pairs(each)
    .filter(([one, other]) => one.price !== other.price)
    .map(([one, other]) => one.sum + other.sum);
  const parts = valuesOf(facts)
    .filter((value) => value > 0 && value < 1)
    .map((value) => 100 * value); // 0.1 is 10%
  const percents = unique([...valuesOf(ofKind([...said, ...facts], "percent")), ...parts]).slice(0, MOST_COUNTS);
  return [
    ...each.flatMap(({ sum }) => [sum, ...times.map((often) => sum * often)]), // two mugs, or three nights for two people
    ...prices.flatMap((price) => [...counts, ...packs].map((often) => price / often)), // "£3 each", or for one of the pack
    ...pairs(prices).map(apart), // "£3 less than the vase"
    ...twos, // with delivery, or two mugs and three vases
    ...each.flatMap(({ sum }) =>
      percents.flatMap((part) => [part, 100 - part, 100 + part].map((share) => (sum * share) / 100)),
    ),
    ...others.flatMap((other) =>
      [0, ...prices].flatMap((price) => [1, ...times].map((often) => price + other * often)),
    ),
  ];
}

function money(figure, known) {
  const priced = ofKind(known.facts, "money").filter(({ value }) => value > 0),
    all = [...priced, ...ofKind(known.facts, "any")];
  const found = named(priced.length ? priced : all, known.spoken),
    others = all.filter((fact) => !found.includes(fact));
  const cited = valuesOf(ofKind(known.said, "money"));
  const first = (list) =>
    unique(list)
      .filter((price) => price > 0)
      .slice(0, MOST_PRICES);
  return [1, 100].some((pence) => {
    // a tool that has 1450 may mean £14.50
    const inPounds = (list) => valuesOf(list).map((price) => price / pence);
    const sums = sumsOf(first([...cited, ...inPounds(found)]), first(inPounds(others)), figure, known);
    return sums.some((sum) => fits(figure.value, sum, figure.isAbout, 2)); // to the penny: £14.50 is not £14.46
  });
}

/** "20% off": the old price and the new one. Or 87 of 120 seats. */
function percent({ value, isAbout }, { facts }) {
  const shares = together(ofKind(facts, "money", "any", "count"))
    .map(valuesOf)
    .map((two) => (100 * Math.min(...two)) / Math.max(...two));
  return shares
    .flatMap((share) => [share, 100 - share])
    .some((share) => fits(value, share, isAbout) || value === Math.round(share));
}

/** "3 are left": 12 places, and 9 of them booked. Or 22 lessons: twice a week for eleven weeks. */
function number({ value, isAbout }, { facts, said, theirs }) {
  const any = ofKind(facts, "any", "count"),
    isCount = (one) => one.value > 1 && !["money", "percent"].includes(one.kind);
  const small = (list) => list.filter(isCount);
  return (
    together(any)
      .map(valuesOf)
      .some((two) => fits(value, apart(two), isAbout) || two[0] * two[1] === value) ||
    pairs(valuesOf(small(said))).some(([one, other]) => one * other === value) ||
    any.some((fact) => small([...said, ...theirs]).some((one) => fact.value - one.value === value))
  );
}

const isSize = ({ unit, time, value }) => unit && (!time || value <= 5); // "1:30" may be a length of time, "10:00" is none
const sizesIn = (list, what) =>
  unique(list.filter(isSize).flatMap(({ value, unit }) => (unit.measures === what ? value * unit.size : [])));
const minutesIn = (list) => sizesIn(list, "time");
const timesIn = (list) => unique(ofKind(list, "clock").map(({ time }) => time.at));

/** "You are done at 3 pm": a known time and a known length. */
function clock(figure, others) {
  const { time, unit, isAbout } = figure,
    { facts, said, theirs } = others;
  const all = [...said, ...theirs, ...facts],
    spans = minutesIn(all).filter((span) => span < DAY);
  const known = timesIn(all).flatMap((at) => spans.flatMap((span) => [at + span, at - span]));
  // { start: "18:30", lasts: 90 }
  const lasting = together([...ofKind(facts, "clock"), ...ofKind(facts, "any")]).flatMap(([start, length]) =>
    start.time && length.value ? start.time.at + length.value : [],
  );
  return (
    [...known, ...lasting].some((at) => isSameTime(time, { at, isSure: true }, isAbout)) ||
    (unit && measure(figure, others))
  );
}

const dayOf = ({ day, month, year }) => Date.UTC(year, month, day) / 864e5;

/** All days that were named, as numbers. A date without a year may be in any year that was named, or in this one. */
function calendarOf(list) {
  const dates = ofKind(list, "date").flatMap((one) => one.dates),
    found = unique(dates.flatMap(({ year }) => year ?? []));
  const years = found.length ? found : [new Date().getFullYear()];
  const daysOf = (date) => (date.year ? [date.year] : years).map((year) => dayOf({ ...date, year }));
  return { daysOf, days: unique(dates.flatMap(daysOf)) };
}

/** "28 cm, which is 11 inches". Or from ten until noon, or from Friday to Monday, or 45 minutes and then 30 more. */
function measure(figure, { facts, said, theirs }) {
  const { value, unit, isAbout } = figure,
    all = [...said, ...theirs, ...facts];
  const between = [...pairs(timesIn(all)).map(apart), ...pairs(calendarOf(all).days).map((two) => apart(two) * DAY)];
  const twos = pairs(sizesIn(all, unit.measures)).flatMap((two) => [apart(two), two[0] + two[1]]);
  const lengths = [...(unit.measures === "time" ? between : []), ...twos];
  const counts = [1, ...valuesOf(ofKind([...said, ...theirs], "number", "any"))]; // 8 balls of 50 g
  const several = [...facts, ...said]
    .filter(isSize)
    .flatMap((one) => counts.map((n) => ({ ...one, value: n * one.value })));
  return (
    several.some((one) => isSameMeasure(figure, one)) || lengths.some((size) => fits(value, size / unit.size, isAbout))
  );
}

/** "Three days later", or a day of your stay. */
function date({ dates }, { facts, said, theirs }) {
  const all = [...said, ...theirs, ...facts],
    { daysOf, days } = calendarOf(all);
  const steps = minutesIn(all).map((minutes) => minutes / DAY);
  const stays = together(ofKind(facts, "date"))
    .map((two) => two.flatMap((one) => one.dates).flatMap(daysOf))
    .map((stay) => [Math.min(...stay), Math.max(...stay)])
    .filter((stay) => apart(stay) <= LONGEST_STAY);
  // Nobody says the year. So from 24 December to 14 January may be 21 days, or 344.
  // And five days from the 15th may end on the 19th.
  const isStep = (days) => [days, days + 1, 365 - days, 366 - days].some((one) => steps.includes(one));
  return dates
    .flatMap(daysOf)
    .some((day) => days.some((at) => isStep(apart([day, at]))) || stays.some(([from, to]) => day > from && day < to));
}

/** "Three nights are £240" at £80 a night: that is true, whoever chose the three. */
function isExample({ kind, value }, { facts, said }) {
  const sums = valuesOf(ofKind(said, "money")),
    prices = valuesOf(ofKind(facts, "money", "any")).filter((price) => price > 0);
  return (
    kind !== "money" &&
    kind !== "percent" &&
    value > 1 &&
    prices.some((price) => sums.some((sum) => [1, 100].some((pence) => fits(sum, (price * value) / pence))))
  );
}

const WAYS = { money, percent, number, count: number, clock, measure, date };
/**
 * Whether a figure is the result of others.
 *
 * :param known: { facts, figures, said, theirs, spoken }: what the tools returned, all figures of the answer, those that
 *   have a source, what the visitor wrote, and the words of both
 */
export const isWorkedOut = (figure, known) => Boolean(WAYS[figure.kind]?.(figure, known)) || isExample(figure, known);
