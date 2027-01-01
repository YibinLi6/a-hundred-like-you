// How often is the number for "people like you" another than everyone's? Every patient in the records who answered a
// goal is taken as a visitor who says on the page what the records hold about them, and the page's own functions
// count what that visitor would see. Writes research/results/like-you.json and docs/WHY-PEOPLE-LIKE-YOU.md.
//
//   node research/like-you.mjs     needs the files from NHS England ("npm run data"), takes seconds

import { writeFile } from "node:fs/promises";
import { ENOUGH_PEOPLE, ofHundred } from "../kit/lib/answer.js";
import { leavesOut } from "../kit/lib/catalogue.js";
import { layoutOf, levelsOf } from "../kit/lib/layout.js";
import { tally } from "../kit/lib/tally.js";
import { describeGroup } from "../shared/count/groups.js";
import { answerOf, together } from "../shared/count/regions.js";
import { inRoot, isStarted, readJson, writeJson } from "../tools/files.mjs";
import { deskOf, firstOperations, sources } from "../tools/records.mjs";
import { REGIONS } from "../tools/regions.mjs";

export const RESULTS = inRoot("research", "results", "like-you.json");
export const DOCUMENT = inRoot("docs", "WHY-PEOPLE-LIKE-YOU.md");

/** "At least so many people": only groups this large are named as examples. */
const EXAMPLE = 1000;
/** "So many of 100 or more away from everyone's number." */
const AWAY = [5, 10, 20];
const JOINTS = ["knee", "hip"];

/** The question's table, added up from the nine regions as the page does it. */
function tableOf(catalogue, question, sheets, desks) {
  const layout = layoutOf(catalogue, question),
    codeOf = deskOf(catalogue);
  const regions = REGIONS.map(({ id, name }) => {
    const own = new Set(desks.filter(({ region }) => region === id).map(({ code }) => code));
    const counts = tally(
      catalogue,
      question,
      sheets
        .filter(({ joint }) => joint === question.joint)
        .map((sheet) => ({
          ...sheet,
          rows: sheet.rows.filter((row) => own.has(codeOf(row, sheet)) && !leavesOut(question, codeOf(row, sheet))),
        })),
    );
    return { id, name, desks: own.size, ok: true, people: sum(counts), noise: 0, counts };
  });
  return together(question, layout, regions);
}

const sum = (numbers) => numbers.reduce((total, number) => total + number, 0);

/** Every way in which the records can describe a person: one bin of each trait, "?" for what they left blank. */
const kindsOf = ({ traits }) =>
  traits.reduce(
    (kinds, { name, bins }) => kinds.flatMap((kind) => bins.map((bin) => ({ ...kind, [name]: bin }))),
    [{}],
  );

const only = (about, keep) => Object.fromEntries(Object.entries(about).filter(([trait]) => keep(trait)));

/**
 * What each kind of visitor sees, with how many people of that kind there are.
 *
 * :param says: which of their answers they give on the page
 * :return: [{ people, difference, isOutside, isEveryone, isWider, match, group, of100, everyone }]
 */
function visitors(table, says = () => true) {
  const seen = new Map();
  return kindsOf(table.layout).flatMap((kind) => {
    const people = sum(levelsOf(table.layout, table.counts, kind));
    if (people === 0) return [];
    const about = only(kind, (trait) => kind[trait] !== "?" && says(trait));
    const key = JSON.stringify(about);
    if (!seen.has(key)) seen.set(key, answerOf(table, about));
    const { everyone, steps, chosen } = seen.get(key);
    const step = chosen === "everyone" ? everyone : steps[chosen];
    const all = ofHundred(everyone.share),
      of100 = ofHundred(step.share);
    return {
      people,
      difference: of100 - all,
      // As "Why 12 and not 30?" looks at it: everyone's number against the range as it is printed.
      isOutside: all < Math.floor(step.low * 100) || all > Math.ceil(step.high * 100),
      isEveryone: chosen === "everyone",
      isWider: Object.keys(step.match).length < Object.keys(about).length,
      match: step.match,
      group: step.people,
      of100,
      everyone: all,
    };
  });
}

/** The distance that half of the people don't exceed. */
function medianOf(some) {
  const sorted = [...some].sort((one, other) => Math.abs(one.difference) - Math.abs(other.difference));
  const half = sum(sorted.map(({ people }) => people)) / 2;
  let before = 0;
  return Math.abs(sorted.find(({ people }) => (before += people) >= half).difference);
}

/** All counts are people, or for several goals together: answers of people to a goal. */
function summaryOf(some) {
  const count = (fits) => sum(some.filter(fits).map(({ people }) => people));
  return {
    people: count(() => true),
    away: Object.fromEntries(
      AWAY.map((least) => [
        least,
        {
          all: count(({ difference }) => Math.abs(difference) >= least),
          higher: count(({ difference }) => difference >= least),
          lower: count(({ difference }) => difference <= -least),
        },
      ]),
    ),
    higher: count(({ difference }) => difference > 0),
    same: count(({ difference }) => difference === 0),
    lower: count(({ difference }) => difference < 0),
    median: medianOf(some),
    /** The average distance, to one place. */
    mean:
      Math.round((10 * sum(some.map(({ people, difference }) => people * Math.abs(difference)))) / count(() => true)) /
      10,
    /** Of those 10 or more away: everyone's number is outside the range that the page prints for their group. */
    tenAndOutside: count(({ difference, isOutside }) => Math.abs(difference) >= 10 && isOutside),
    /** Too few are like them in all they said, so the page counts a wider group. */
    widerGroup: count(({ isWider }) => isWider),
    /** Too few are like them in anything they said, so the page has no number for people like them and shows everyone's. */
    noNumber: count(({ isEveryone, isWider }) => isEveryone && isWider),
    /** They left every question of the goal blank, so there is nothing to be like. */
    saidNothing: count(({ isEveryone, isWider }) => isEveryone && !isWider),
  };
}

/** The groups of at least 1,000 people that the page starts with, each once. */
function examplesOf(catalogue, question, seen) {
  const groups = new Map();
  for (const { isEveryone, group, match, of100, everyone, difference } of seen) {
    if (isEveryone || group < EXAMPLE) continue;
    groups.set(JSON.stringify(match), {
      question: question.id,
      match,
      who: describeGroup(question, { match }),
      did: question.can,
      people: group,
      of100,
      everyone,
      difference,
    });
  }
  return [...groups.values()];
}

const furthest = (one, other) => Math.abs(other.difference) - Math.abs(one.difference) || other.people - one.people;
const nearest = (one, other) => Math.abs(one.difference) - Math.abs(other.difference) || other.people - one.people;

/** Everything, counted from the records. */
export async function count() {
  const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
  const desks = await readJson(inRoot("data", "desks.json"));
  const sheets = await firstOperations(catalogue);
  const { years } = await sources();

  const questions = catalogue.questions
    .filter(({ kind }) => kind === "goal")
    .map((question) => {
      const table = tableOf(catalogue, question, sheets, desks);
      return {
        question,
        leftOut: table.regions.filter(({ ok }) => !ok).map(({ id }) => id),
        all: visitors(table),
        withoutDisability: visitors(table, (trait) => trait !== "disability"),
        onlyBefore: visitors(table, (trait) => trait === "now"),
        allButBefore: visitors(table, (trait) => trait !== "now"),
      };
    });

  const scopes = { all: questions, ...Object.fromEntries(JOINTS.map((joint) => [joint, ofJoint(questions, joint)])) };
  const summaries = (line) =>
    Object.fromEntries(
      Object.entries(scopes).map(([scope, some]) => [scope, summaryOf(some.flatMap((one) => one[line]))]),
    );
  // What the answer about before does by itself, and what all the others do without it. Only goals that ask it can say.
  const asksBefore = questions.filter(({ question }) => question.traits.includes("now"));
  const examples = questions.flatMap(({ question, all }) => examplesOf(catalogue, question, all));

  return {
    years,
    enoughPeople: ENOUGH_PEOPLE,
    exampleAtLeast: EXAMPLE,
    regionsLeftOut: questions.flatMap(({ question, leftOut }) => leftOut.map((id) => `${question.id} ${id}`)),
    answers: summaries("all"),
    answersWithoutDisability: summaries("withoutDisability"),
    goalsThatAskBefore: asksBefore.length,
    thoseGoals: Object.fromEntries(
      ["all", "onlyBefore", "allButBefore"].map((line) => [line, summaryOf(asksBefore.flatMap((one) => one[line]))]),
    ),
    largestHigher: examples
      .filter(({ difference }) => difference > 0)
      .sort(furthest)
      .slice(0, 5),
    largestLower: examples
      .filter(({ difference }) => difference < 0)
      .sort(furthest)
      .slice(0, 5),
    smallest: [...examples].sort(nearest).slice(0, 10),
    questions: questions.map(({ question, all, withoutDisability }) => {
      const own = examples.filter(({ question: id }) => id === question.id);
      return {
        id: question.id,
        joint: question.joint,
        name: question.name,
        traits: question.traits,
        everyone: all[0].everyone,
        ...summaryOf(all),
        withoutDisability: summaryOf(withoutDisability),
        largest: [...own].sort(furthest)[0] ?? null,
        smallest: [...own].sort(nearest)[0] ?? null,
      };
    }),
  };
}

const ofJoint = (questions, joint) => questions.filter(({ question }) => question.joint === joint);

/** "41" of 100 answers, for a part of all of them. */
const of100 = (part, { people }) => Math.round((100 * part) / people);
const inThousands = (number) => number.toLocaleString("en-GB");
const say = (example) =>
  `of 100 ${example.who}, ${example.of100} ${example.did} afterwards, and of everyone ${example.everyone} (a group of ${inThousands(example.people)})`;

/** The document, from the results alone. */
export function documentOf(results) {
  const { answers, answersWithoutDisability, thoseGoals, goalsThatAskBefore, questions } = results;
  const { onlyBefore, allButBefore } = thoseGoals;
  const { all, knee, hip } = answers;
  const ten = (summary) => of100(summary.away[10].all, summary),
    twenty = (summary) => of100(summary.away[20].all, summary);
  const outside =
    all.tenAndOutside === all.away[10].all ? "every one of them" : `${inThousands(all.tenAndOutside)} of them`;
  const [higher] = results.largestHigher,
    [lower] = results.largestLower,
    [same] = results.smallest;
  const withSex = questions.filter(({ traits }) => traits.includes("sex")).map(({ id }) => id);
  const row = (one) =>
    `| ${one.joint === "knee" ? "Knee" : "Hip"}: ${one.name} | ${one.everyone} | ${ten(one)} | ${of100(one.away[10].higher, one)} | ${of100(one.away[10].lower, one)} | ${of100(one.away[20].all, one)} | ${one.median} | ${ten(one.withoutDisability)} |`;
  return `# Why "people like you"?

**Take one patient and one goal that they answered. In ${ten(all)} of 100 such cases the number for people like that patient is 10 or more away from everyone's** (knee ${ten(knee)}, hip ${ten(hip)}). In ${of100(all.away[10].higher, all)} it is that much higher and in ${of100(all.away[10].lower, all)} that much lower. In ${of100(all.away[5].all, all)} it is 5 or more away, in ${twenty(all)} it is 20 or more. The median distance is ${all.median} (knee ${knee.median}, hip ${hip.median}).

The largest differences in a group of at least ${inThousands(results.exampleAtLeast)}: ${say(lower)}. The other way round, ${say(higher)}. The closest: ${say(same)}.

| Goal | Everyone, of 100 | 10 or more away | higher | lower | 20 or more | median | 10 or more, disability not said |
| --- | --- | --- | --- | --- | --- | --- | --- |
${questions.map(row).join("\n")}

All columns but the second and the median say for how many of 100 patients who answered that goal.

## How it was counted

- Every first operation in the three years of records that the page uses (${results.years[0]} to ${results.years.at(-1)}) with an answer to the goal after it. A patient answers many goals and counts once for each.
- Each patient is a visitor who says on the page what their records hold: how it was before, and whatever else that goal asks. A blank in the records is a skipped question. The group, the share, the range and the rounding are the page's own functions (\`shared/count/\`).
- The page does not ask the same of every goal. Sex is asked for ${withSex.length} of ${questions.length} goals (\`${withSex.join("`, `")}\`). The others ask some of disability, anxious or low, other conditions and how long it has been a problem.
- A group needs ${results.enoughPeople} people to be the one that the page starts with. In ${inThousands(all.widerGroup)} of ${inThousands(all.people)} cases too few are alike in everything said, so the page counts a wider group. In ${inThousands(all.noNumber)} of those too few are alike in anything said: the page shows no number for people like them, only everyone's.
- Without the question about disability, ${ten(answersWithoutDisability.all)} of 100 are 10 or more away (knee ${ten(answersWithoutDisability.knee)}, hip ${ten(answersWithoutDisability.hip)}).
- Is it chance? Of the ${inThousands(all.away[10].all)} cases that are 10 or more away, everyone's number is outside the range that the page prints for the group in ${outside}.

## What it does not say

- The difference comes more from how well people could do it before than from anything else that the page asks, but not from that alone. In the ${goalsThatAskBefore} goals that ask it, the average distance is ${onlyBefore.mean} points with that answer alone and ${allButBefore.mean} with everything else and not that one. 20 or more away: ${twenty(onlyBefore)} of 100 against ${twenty(allButBefore)}. 10 or more: ${ten(onlyBefore)} against ${ten(allButBefore)}.
- Everyone's number is not wrong. It is only not about people who started where you did.
- It says nothing about whether the operation was right for anybody. Nobody here was left without one, and it is not a forecast for one person.
- The records hold only people who answered both times. [Trust and limits](TRUST-AND-LIMITS.md) says what else is missing.

## Repeat it

\`\`\`
npm run data
node research/like-you.mjs
\`\`\`

This writes this page and [research/results/like-you.json](../research/results/like-you.json), which has more, such as every goal's largest and smallest example. A test counts it all again and compares.
`;
}

async function main() {
  const results = await count();
  await writeJson(RESULTS, results);
  await writeFile(DOCUMENT, documentOf(results));
  console.log(documentOf(results));
}

if (isStarted(import.meta)) await main();
