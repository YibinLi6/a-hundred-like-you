// How much better one can guess about people who are in a total, because they are in it.
//
//   node review/attacks/england/guess.mjs
//
// hidden-column.mjs counts only those for whom the hidden answer is certain. This one guesses for everybody
// else, too. For each person it looks for a chance of a "yes" so that the chances add up to the published total
// in every group of every question. Not all of that is harm: answers belong together, and somebody who can hardly
// walk is more often anxious anywhere. So first it learns from the totals of the eight other regions, in which
// these people are not. What their own region's total makes better is what it gives away about them.
//
// At the end the same for the North East with noise in its totals, as the kit adds it. There the attacker weighs
// what a total says against how much noise is in it.

import { positionOf } from "../../../kit/lib/csv.js";
import { noiseShare } from "../../../kit/lib/noise.js";
import {
  catalogue,
  cellsOf,
  codesIn,
  inWords,
  leavesOut,
  reader,
  recordsOf,
  regions,
  SMALLEST,
  sum,
  total,
} from "./built.mjs";

const SECRET = process.argv[2] ?? "anxious",
  DRAWS = 10;
const ELSEWHERE = 25,
  ROUNDS = 150; // how often all groups are gone through, for the other regions and for the own one
const SURE = 8; // the largest weight of a group. e to the power of 8 makes a chance of 1 in 3,000
const START = -0.5; // before anything is known: a little less than half of the people say yes

const questionsOn = (joint) =>
  catalogue.questions.filter((question) => question.joint === joint && question.traits.includes(SECRET));
const othersOf = ({ traits }) => traits.filter((name) => name !== SECRET);

/** The people of a region with one operation: { really, groups }, what they said and in which group of each question they are. */
function peopleOf(region, joint) {
  const questions = questionsOn(joint);
  return recordsOf(joint, codesIn(region)).flatMap((sheet) => {
    const code = sheet.columns.get(catalogue.rows.deskColumn),
      secret = reader(SECRET, questions[0], sheet);
    const reads = questions.map((question) => ({
      question,
      after: positionOf(sheet, question.after),
      known: othersOf(question).map((name) => reader(name, question, sheet)),
    }));
    return sheet.rows.map((row) => {
      const asked = reads.filter(
        ({ question, after }) => !leavesOut(question, row[code]) && question.levels.includes(row[after]),
      );
      return {
        really: secret(row),
        groups: asked.map(({ question, after, known }) =>
          [question.id, ...known.map((read) => read(row)), row[after]].join(" "),
        ),
      };
    });
  });
}

/** How many people of each group said yes, as well as a region's total can tell: a map from groups to numbers. */
async function yesIn(region, joint, people, noise = 0) {
  const members = new Map(),
    yes = new Map(),
    codes = codesIn(region);
  for (const { groups } of people) for (const group of groups) members.set(group, (members.get(group) ?? 0) + 1);
  for (const question of questionsOn(joint)) {
    const counts = total(region, question.id),
      said = new Map();
    for (const _ of noise ? codes : []) {
      // each desk adds its share
      const secret = crypto.getRandomValues(new Uint8Array(32)),
        edition = { epoch: "attack", roster: "attack" };
      (await noiseShare(noise, codes.length, secret, edition, question.id, counts.length)).forEach((number, cell) => {
        counts[cell] += number;
      });
    }
    cellsOf(question).forEach((bins, cell) => {
      const group = [question.id, ...othersOf(question).map((name) => bins[name]), bins.after].join(" ");
      said.set(group, { ...said.get(group), [bins[SECRET]]: counts[cell] });
    });
    // The public file says how many people are in a group. So those who said something else tell about the yes, too,
    // with twice the noise. The best guess takes two parts of the one and one part of the other.
    for (const [group, { yes: these, no, "?": nothing }] of said)
      yes.set(group, (2 * these + (members.get(group) ?? 0) - no - nothing) / 3);
  }
  return yes;
}

const chance = (weight) => 1 / (1 + Math.exp(-weight));
const weightOf = ({ groups }, weights) => START + sum(groups.map((group) => weights.get(group) ?? 0));

/** One weight for each group, so that the chances of its people add up to the total. It starts with the weights `known`. */
function fit(people, yes, rounds, known = new Map()) {
  const members = new Map(),
    weights = new Map(known),
    of = Float64Array.from(people, (person) => weightOf(person, known));
  people.forEach(({ groups }, person) =>
    groups.forEach((group) => {
      if (!members.has(group)) members.set(group, []);
      members.get(group).push(person);
    }),
  );
  for (let round = 0; round < rounds; round += 1) {
    for (const [group, some] of members) {
      let expected = 0,
        spread = 0;
      for (const person of some) {
        const p = chance(of[person]);
        expected += p;
        spread += p * (1 - p);
      }
      const before = weights.get(group) ?? 0,
        step = Math.max(-1, Math.min(1, (yes.get(group) - expected) / Math.max(spread, 0.05)));
      const now = Math.max(-SURE, Math.min(SURE, before + step));
      weights.set(group, now);
      for (const person of some) of[person] += now - before;
    }
  }
  return weights;
}

const answered = (people) => people.filter(({ really }) => really !== "?");
const rightWith = (people, weights) =>
  answered(people).filter((person) => (person.really === "yes") === weightOf(person, weights) > 0).length;

/** Takes a symmetric matrix apart, a list of rows, so that `solve` can work with it (Cholesky). */
function takeApart(matrix) {
  for (let column = 0; column < matrix.length; column += 1) {
    for (let row = column; row < matrix.length; row += 1) {
      let rest = matrix[row][column];
      for (let k = 0; k < column; k += 1) rest -= matrix[row][k] * matrix[column][k];
      matrix[row][column] = row === column ? Math.sqrt(Math.max(rest, 1e-9)) : rest / matrix[column][column];
    }
  }
  return matrix;
}

function solve(lower, right) {
  const answer = Float64Array.from(right);
  for (let row = 0; row < answer.length; row += 1) {
    for (let k = 0; k < row; k += 1) answer[row] -= lower[row][k] * answer[k];
    answer[row] /= lower[row][row];
  }
  for (let row = answer.length - 1; row >= 0; row -= 1) {
    for (let k = row + 1; k < answer.length; k += 1) answer[row] -= lower[k][row] * answer[k];
    answer[row] /= lower[row][row];
  }
  return answer;
}

/** How many guesses are right with noise in the totals, on average. The chances from elsewhere are moved as far as the totals can be trusted. */
async function rightWithNoise(joint, people, elsewhere, noise) {
  const names = [...new Set(people.flatMap(({ groups }) => groups))],
    place = new Map(names.map((name, i) => [name, i]));
  const chances = people.map((person) => chance(weightOf(person, elsewhere))),
    spread = chances.map((p) => p * (1 - p));
  const matrix = names.map(() => new Float64Array(names.length)),
    expected = new Float64Array(names.length);
  matrix.forEach((row, i) => {
    row[i] = (noise ** 2 * 2) / 3 + 1e-6;
  });
  people.forEach(({ groups }, person) =>
    groups.forEach((one) => {
      expected[place.get(one)] += chances[person];
      for (const other of groups) matrix[place.get(one)][place.get(other)] += spread[person];
    }),
  );
  const lower = takeApart(matrix),
    draws = noise ? DRAWS : 1;
  let right = 0;
  for (let draw = 0; draw < draws; draw += 1) {
    const yes = await yesIn(SMALLEST, joint, people, noise),
      pull = solve(
        lower,
        names.map((name, i) => yes.get(name) - expected[i]),
      );
    const saysYes = ({ groups }, person) =>
      chances[person] + spread[person] * sum(groups.map((group) => pull[place.get(group)])) > 0.5;
    right +=
      people.filter((person, i) => person.really !== "?" && (person.really === "yes") === saysYes(person, i)).length /
      draws;
  }
  return right;
}

const rows = [],
  smallest = [];
for (const joint of ["hip", "knee"]) {
  const all = new Map();
  for (const region of regions) {
    const people = peopleOf(region, joint);
    all.set(region, { people, yes: await yesIn(region, joint, people) });
  }
  for (const [region, { people, yes }] of all) {
    const others = [...all].filter(([one]) => one !== region).map(([, one]) => one),
      sums = new Map();
    for (const one of others) for (const [group, number] of one.yes) sums.set(group, (sums.get(group) ?? 0) + number);
    const elsewhere = fit(
      others.flatMap((one) => one.people),
      sums,
      ELSEWHERE,
    );
    if (region === SMALLEST) smallest.push({ joint, people, elsewhere });
    rows.push({
      region,
      joint,
      people: answered(people).length,
      "always no": answered(people).filter(({ really }) => really === "no").length,
      "from elsewhere": rightWith(people, elsewhere),
      "and their own total": rightWith(people, fit(people, yes, ROUNDS, elsewhere)),
    });
  }
}
console.table(rows);
for (const [what, some] of [
  ["All nine regions", rows],
  ["The North East", rows.filter(({ region }) => region === SMALLEST)],
]) {
  const all = sum(some.map(({ people }) => people)),
    of100 = (name) => ((100 * sum(some.map((row) => row[name]))) / all).toFixed(0);
  console.log(
    `${what}, ${inWords(all)} people. Of 100 guesses, ${of100("always no")} are right if one always says no, ${of100("from elsewhere")} with the totals of the eight other regions, and ${of100("and their own total")} with the total that these people are in.`,
  );
}

console.log(`\nThe North East again, with noise in its totals, on average of ${DRAWS} draws:`);
const table = [];
for (const noise of [0, 1, 2, 5, 10, 20]) {
  let right = 0;
  for (const { joint, people, elsewhere } of smallest) right += await rightWithNoise(joint, people, elsewhere, noise);
  table.push({
    noise,
    "right of 100": ((100 * right) / sum(smallest.map(({ people }) => answered(people).length))).toFixed(1),
  });
}
console.table(table);
