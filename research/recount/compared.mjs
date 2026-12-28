// What the page's own code says in "Why 12 and not 30?": every row for every question, and for everything that a visitor
// can tap or skip. compared.py starts this and counts the same groups of people again, from NHS England's files.
//
//   node research/recount/compared.mjs <out.json> [--without london] [--only knee-kneel,hip-socks]
//
// It reads the desks' tables as the page does, but without a browser. In the file that it writes stand:
//
//   rows     [question, who is in it, how many people, how many of them could, the figure, how often the page can show it].
//            The three numbers are null where the page says "Fewer than 100 people"
//   several  the same for groups with two to four things in common, drawn by lot, and in the place of the last number what
//            the guide says about them
//   ladders  [question, what the visitor has said, the figures from everyone down to people like them]

import { writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { ofHundred } from "../../kit/lib/answer.js";
import { AGES } from "../../shared/count/ages.js";
import { Count } from "../../shared/count/count.js";
import { World } from "../../tests/count/world.mjs";
import { catalogue, load } from "../../tests/visit/helpers/world.mjs";

const options = { without: { type: "string" }, only: { type: "string" } };
const {
  positionals: [out],
  values: { without, only },
} = parseArgs({ allowPositionals: true, options });
const { Visit } = await load("sites/main/js/visit.js"),
  { referencesIn } = await load("shared/guard/references.js");
const DRAWS = 60; // for each question. Those that come twice or have only one thing in common don't count
const AGE = "age",
  WHY = "why";

const world = await World.open();
if (without)
  for (const { id } of catalogue.questions) world.break(`http://${without}.test/bundles/${id}.bin`, "missing");
const count = await Count.open({ base: "http://main.test/", fetch: world.fetch, patience: 3000 });

const binsOf = (trait) => catalogue.traits[trait].bins.filter((bin) => bin !== "?");
/** Everything that a visitor can say to the questions about themselves, and each of them can be skipped. */
const visitors = (traits) =>
  traits.reduce(
    (all, trait) => all.flatMap((one) => [one, ...binsOf(trait).map((bin) => ({ ...one, [trait]: bin }))]),
    [{}],
  );
const inNumbers = (step) =>
  step?.people ? [step.people, step.can, ofHundred(step.can / step.people)] : [null, null, null];

/** A visit with the figure for one question on the page. */
async function visitOf(id, taps) {
  const visit = new Visit({ catalogue, count, partners: null }),
    question = visit.questions.get(id);
  visit.setJoint(question.joint);
  visit.add(id);
  for (const { name } of visit.toAsk()) {
    const value = taps[name.split(":")[0]]; // "now:knee-kneel"
    if (value) visit.tap(name, value);
    else visit.skip(name);
  }
  await visit.answer(id);
  await visit.compared();
  return { visit, question };
}

const shown = new Map(); // a row as text > how often it can be shown
function note(id, match, step) {
  const row = JSON.stringify([id, Object.fromEntries(Object.entries(match).sort()), ...inNumbers(step)]);
  shown.set(row, (shown.get(row) ?? 0) + 1);
}

const ladders = [];
/** Notes every row that somebody can see who has said this about themselves. */
async function look(id, traits, taps) {
  const { visit, question } = await visitOf(id, taps),
    { answer, step: start } = visit.shown(id);
  // The page begins with the narrowest group of at least 100 people, and offers all wider ones, too
  for (const step of start === "everyone" ? [start] : [...Array(start + 1).keys()].reverse()) {
    if (step !== start) visit.choose(id, step);
    const mine = answer.steps[step];
    for (const by of [WHY, ...traits])
      for (const ofAll of [false, true]) {
        const rows = visit.comparison.rows(question, { by, ofAll });
        for (const { match, step: group } of rows) note(id, match, group);
        const isFirst = by === WHY && !ofAll && step === start && mine; // what somebody sees at once
        if (isFirst) ladders.push([id, taps, rows.map(({ step: group }) => inNumbers(group)[2])]);
      }
    if (!visit.comparison.canCount(question, AGE)) continue; // the ages can't leave a region out
    const match = mine?.match ?? {},
      { ages } = await count.ages(id, match);
    for (const one of ages) note(id, { ...match, [AGE]: one.id }, one);
  }
}

let state = 20261224; // the same lot in every run
const draw = (most) => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return Math.floor((state / 2 ** 32) * most);
};

/** A sentence with the figures where its references stand. */
const inFigures = (said, numbers) =>
  referencesIn(said).reduce((text, { ref }) => text.replace(`[${ref}]`, numbers[ref]), said);

const several = [];
/** Asks about groups such as "women over 80 with a disability", and notes what is counted and what is said. */
async function lookAtSeveral(id, traits) {
  const { visit, question } = await visitOf(id, {}),
    seen = new Set();
  const values = {
    ...Object.fromEntries(traits.map((trait) => [trait, binsOf(trait)])),
    [AGE]: AGES.map((one) => one.id),
  };
  for (let i = 0; i < DRAWS; i += 1) {
    const facts = Object.keys(values).filter(() => draw(2));
    if (facts.length < 2) continue;
    const match = Object.fromEntries(facts.map((fact) => [fact, values[fact][draw(values[fact].length)]]));
    if (seen.has(JSON.stringify(match))) continue;
    seen.add(JSON.stringify(match));
    const { comparison } = visit,
      said = await comparison.tell(question, { by: facts[0], value: match[facts[0]], match });
    const { step } = comparison
      .rows(question, { by: WHY, match })
      .find((row) => Object.keys(row.match).length === facts.length);
    several.push([id, match, ...inNumbers(step), inFigures(comparison.withTheTaps(said), visit.numbers())]);
  }
}

for (const { id, traits } of catalogue.questions.filter((one) => !only || only.split(",").includes(one.id))) {
  for (const taps of visitors(traits)) await look(id, traits, taps);
  if (traits.length && !without) await lookAtSeveral(id, traits);
}
await writeFile(
  out,
  JSON.stringify({ rows: [...shown].map(([row, times]) => [...JSON.parse(row), times]), several, ladders }),
);
process.exit(0); // the page's code still waits for regions that don't answer
