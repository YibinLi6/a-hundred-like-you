// What noise costs and what it gives, measured on our own data. We publish our desks without noise,
// because the records behind them are public anyway. These numbers are for the kit's README.

import { answerFrom, FEWEST_PEOPLE } from "../kit/lib/answer.js";
import { sha256, toBytes } from "../kit/lib/bytes.js";
import { layoutOf } from "../kit/lib/layout.js";
import { noiseShare } from "../kit/lib/noise.js";

const AMOUNTS = [5, 10, 20];
/** Stands for one round of publishing. All draws of noise for the facts belong to it. */
export const EDITION = { epoch: "facts", roster: "facts" };
/** The delta that goes with every epsilon here: the chance for which epsilon makes no promise. */
export const LEFT_OVER = 1e-5;
/** Groups by size. The page never shows one with fewer than 30 people. */
const SIZES = [
  [30, 99],
  [100, 299],
  [300, 999],
  [1000, 2999],
  [3000, Infinity],
];

export async function noiseFacts(catalogue, desks, counts) {
  const facts = [],
    tables = tablesOfOne(catalogue),
    secrets = await fixedSecrets(desks);
  for (const amount of AMOUNTS) {
    const guess = (id, moved, how) => {
      const value = Math.round(chanceToGuess(moved) * 100);
      facts.push({ id: `noise-${amount}-${id}`, value, text: `${value} of 100`, how });
    };
    const once = distance(amount, tables);
    guess(
      "guess",
      once,
      `How often someone who knows the answers of everyone in a region is right about whether one person took part, using all ${tables} tables that person is in. A coin gets 50 of 100`,
    );
    guess(
      "guess-two",
      distance(amount, 2 * tables),
      "The same for a person with two operations and other answers the second time, or with one operation in two editions",
    );
    guess(
      "guess-two-alike",
      distance(amount, tables, 2),
      "The same for a person with two operations and the same answers both times, or with one operation in four editions",
    );
    const epsilon = Number(epsilonAt(LEFT_OVER, once).toFixed(1));
    facts.push({
      id: `noise-${amount}-epsilon`,
      value: epsilon,
      text: String(epsilon),
      how: `The epsilon of differential privacy at a delta of ${LEFT_OVER.toFixed(5)}, for a person with one operation in one edition`,
    });
    for (const { least, most, middle, worst } of measure(
      catalogue,
      counts,
      await regionTotals(catalogue, desks, counts, amount, secrets),
    )) {
      const size = most === Infinity ? `${least}-or-more` : `${least}-to-${most}`;
      const how = `How far noise of ${amount} people per cell and region moves "of 100" for all of England, over every question and group of ${size.replaceAll("-", " ")} people`;
      facts.push({
        id: `noise-${amount}-off-${size}`,
        value: middle,
        text: String(middle),
        how: `${how}: the middle case`,
      });
      facts.push({
        id: `noise-${amount}-off-most-${size}`,
        value: worst,
        text: String(worst),
        how: `${how}: 95 of 100 cases are at most this far off`,
      });
    }
  }
  return facts;
}

/** How many tables one person can be in: as many as there are questions about one operation. */
export const tablesOfOne = ({ questions }) =>
  Math.max(...["knee", "hip"].map((joint) => questions.filter((question) => question.joint === joint).length));

/**
 * How far one person moves the published numbers, measured in the noise they carry. Taking part or
 * not moves some cells, usually one in each table, by `people` each. Everything below treats the
 * noise as a bell curve. tests/tools/noise-facts.test.mjs works it out from the exact chances.
 */
export const distance = (amount, cells, people = 1) => (Math.sqrt(cells) * people) / amount;

/** How often the best guess about whether that person took part is right. */
export const chanceToGuess = (moved) => normal(moved / 2);

/** Differential privacy's measure for the same thing: the smallest epsilon that goes with this delta. */
export function epsilonAt(delta, moved) {
  const deltaAt = (epsilon) =>
    normal(moved / 2 - epsilon / moved) - Math.exp(epsilon) * normal(-moved / 2 - epsilon / moved);
  let [low, high] = [0, 40];
  while (high - low > 1e-6) {
    const middle = (low + high) / 2;
    if (deltaAt(middle) > delta) low = middle;
    else high = middle;
  }
  return high;
}

/** The share of a bell curve below x. Added up from the far left, so that tiny shares come out right, too. */
function normal(x) {
  const [left, steps] = [-12, 4000];
  if (x <= left) return 0;
  const width = (x - left) / steps;
  let area = 0;
  for (let i = 0; i < steps; i += 1) area += Math.exp(-((left + (i + 0.5) * width) ** 2) / 2) * width;
  return area / Math.sqrt(2 * Math.PI);
}

/** Every region's total for every question, as it would be with this noise: question id > region > cells. */
export async function regionTotals(catalogue, desks, counts, amount, secrets) {
  const regions = Map.groupBy(desks, ({ region }) => region);
  return new Map(
    await Promise.all(
      catalogue.questions.map(async (question) => {
        const { size } = layoutOf(catalogue, question);
        const total = async ([region, all]) => [
          region,
          addUp(
            await Promise.all(
              all.map(async ({ code }) => {
                const exact = counts.get(question.id).get(code);
                if (amount === 0) return exact;
                const share = await noiseShare(amount, all.length, secrets.get(code), EDITION, question.id, size);
                return Array.from(exact, (people, cell) => people + share[cell]);
              }),
            ),
          ),
        ];
        return [question.id, new Map(await Promise.all([...regions].map(total)))];
      }),
    ),
  );
}

const addUp = (tables) => Array.from(tables[0], (_, cell) => tables.reduce((sum, table) => sum + table[cell], 0));

function measure(catalogue, counts, totals) {
  const off = SIZES.map(() => []);
  for (const question of catalogue.questions) {
    const layout = layoutOf(catalogue, question);
    const exact = addUp([...counts.get(question.id).values()]),
      noisy = addUp([...totals.get(question.id).values()]);
    for (const about of combinations(layout.traits)) {
      const before = lastStep(answerFrom(layout, exact, about));
      const after = lastStep(answerFrom(layout, noisy, about));
      if (before.people < FEWEST_PEOPLE || after.traits.length !== before.traits.length) continue;
      off[SIZES.findIndex(([least, most]) => before.people >= least && before.people <= most)].push(
        Math.abs(after.share - before.share) * 100,
      );
    }
  }
  return SIZES.map(([least, most], i) => ({ least, most, middle: placeIn(off[i], 0.5), worst: placeIn(off[i], 0.95) }));
}

/** The number at this place of a sorted list, to one decimal place: at .5 the middle one, and at .95 the one that 95 of 100 don't exceed. */
export const placeIn = (numbers, part) =>
  Number([...numbers].sort((a, b) => a - b)[Math.floor((numbers.length - 1) * part)].toFixed(1));

const lastStep = ({ everyone, steps }) => steps.at(-1) ?? everyone;

/** Everyone, and each group a visitor can end up in. */
function combinations(traits) {
  return traits.reduce(
    (all, { name, bins }) =>
      all.flatMap((about) => [about, ...bins.filter((bin) => bin !== "?").map((bin) => ({ ...about, [name]: bin }))]),
    [{}],
  );
}

/** The secret that each desk's noise is drawn from. They are made from the codes, so that the facts come out the same every time. Not for real desks. */
export async function fixedSecrets(desks) {
  return new Map(
    await Promise.all(
      desks.map(async ({ code }) => {
        const hash = await sha256(toBytes(`noise for the facts, ${code}`));
        return [code, Uint8Array.from(hash.match(/../g), (pair) => parseInt(pair, 16))];
      }),
    ),
  );
}
