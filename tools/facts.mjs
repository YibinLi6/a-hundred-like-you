// Writes shared/catalogue/facts.json: the numbers our pages and texts use. Each has a short id, its
// value, the way we write it, and how it was made. tools/check-numbers.mjs looks for numbers in our
// texts that are not in there.
//
//   node tools/facts.mjs

import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { answerFrom, ofHundred } from "../kit/lib/answer.js";
import { isAnswerBefore, leavesOut, parseCatalogue } from "../kit/lib/catalogue.js";
import { layoutOf, levelsOf } from "../kit/lib/layout.js";
import { peopleBefore } from "../kit/lib/own.js";
import { tally } from "../kit/lib/tally.js";
import { widened } from "../shared/count/count.js";
import { sayAnswer } from "../shared/count/say.js";
import { buildDesks } from "./build-desks.mjs";
import { exists, filesIn, inRoot, isStarted, readJson, writeJson } from "./files.mjs";
import { noiseFacts } from "./noise-facts.mjs";
import { ownNoiseFacts } from "./own-noise-facts.mjs";
import { ageOf, deskOf, firstOperations, peopleAt, sources } from "./records.mjs";
import { originsOf, sitesOf } from "./origins.mjs";
import { REGIONS } from "./regions.mjs";

const grouped = (number) => number.toLocaleString("en-GB");
const total = (numbers) => numbers.reduce((sum, number) => sum + number, 0);
/** Here every region answers. */
const REGIONS_IN = { answered: REGIONS.length, asked: REGIONS.length, leftOut: [] };
/** A share under 1 of 100 is rounded to 0, and nobody should take that for nobody. */
const sayShare = (of100) => `${of100 || "fewer than 1"} of 100`;
const inWords = (number) =>
  ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][number] ?? grouped(number);

export async function makeFacts() {
  const catalogue = parseCatalogue(await readFile(inRoot("shared", "catalogue", "catalogue.json"), "utf8"));
  const desks = await readJson(inRoot("data", "desks.json"));
  const sheets = await firstOperations(catalogue);
  const facts = {};
  const add = (id, value, how, text = grouped(value)) => {
    facts[id] = { value, text, how };
  };

  const counts = countEverything(catalogue, desks, sheets);
  await addYears(add);
  addPeople(add, catalogue, desks, sheets);
  addBlanked(add, catalogue, sheets);
  addAges(add, sheets);
  addQuestions(add, catalogue, counts);
  addPain(add, catalogue, counts);
  addExample(add, catalogue, counts, sheets);
  await addResearch(add);
  await addAiAlone(add);
  await addAiAsksUs(add);
  await addSizes(add, catalogue, desks);
  await addOfficialCheck(add, inRoot("docs", "checks", "official-check.json"));
  for (const measure of [noiseFacts, ownNoiseFacts])
    for (const { id, value, text, how } of await measure(catalogue, desks, counts)) add(id, value, how, text);
  return facts;
}

/** Every table of every desk, straight from the records: question id > desk code > counts. */
function countEverything(catalogue, desks, sheets) {
  const codeOf = deskOf(catalogue);
  const own = new Map(desks.map(({ code }) => [code, sheets.map((sheet) => ({ ...sheet, rows: [] }))]));
  sheets.forEach((sheet, i) => sheet.rows.forEach((row) => own.get(codeOf(row, sheet))[i].rows.push(row)));
  return new Map(
    catalogue.questions.map((question) => [
      question.id,
      new Map(
        desks.map(({ code }) => {
          const rows = leavesOut(question, code) ? [] : own.get(code).filter(({ joint }) => joint === question.joint);
          return [code, tally(catalogue, question, rows)];
        }),
      ),
    ]),
  );
}

/** The middle one of sorted numbers. Between two in the middle it is halfway, rounded to a whole number. */
const middleOf = (sorted) =>
  Math.round((sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.ceil((sorted.length - 1) / 2)]) / 2);

const addUp = (tables) =>
  tables.reduce((sum, table) => sum.map((people, cell) => people + table[cell]), new Array(tables[0].length).fill(0));

/** The years our numbers come from, so that no text has to spell them out. */
async function addYears(add) {
  const { files, years, from, to, published } = await sources();
  add(
    "files",
    files.length,
    "Files from NHS England that everything is counted from: one for each joint and year (tools/sources.json)",
    inWords(files.length),
  );
  add("years", years.length, "Years in these files, each from April to March", inWords(years.length));
  add("years-from", Number(from.slice(-4)), "The month in which the first of these operations took place", from);
  add("years-to", Number(to.slice(-4)), "The month in which the last of these operations took place", to);
  const month = new Date(published).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  add(
    "files-newest-published",
    Number(published.slice(0, 4)),
    `The month in which NHS England published the newest of these files, on ${published} (tools/sources.json)`,
    month,
  );
}

function addPeople(add, catalogue, desks, sheets) {
  const rowsFrom = "First-time operations (Revision Flag 0) in the files from NHS England";
  const codeOf = deskOf(catalogue);
  const perDesk = (joint) => {
    const people = new Map(desks.map(({ code }) => [code, 0]));
    for (const sheet of sheets) {
      if (joint && sheet.joint !== joint) continue;
      for (const row of sheet.rows) people.set(codeOf(row, sheet), people.get(codeOf(row, sheet)) + 1);
    }
    return people;
  };
  const all = perDesk();
  const sizes = [...all.values()].sort((a, b) => a - b);

  add("operations", total(sizes), rowsFrom);
  for (const joint of ["knee", "hip"]) {
    const rows = sheets.filter((sheet) => sheet.joint === joint);
    add(`operations-${joint}`, total(rows.map((sheet) => sheet.rows.length)), `${rowsFrom}, ${joint} only`);
    for (const { year, rows: own } of rows)
      add(
        `operations-${joint}-${year}`,
        own.length,
        `${rowsFrom}, ${joint}, April ${year.slice(0, 4)} to March 20${year.slice(5)}`,
      );
    const under = [...perDesk(joint).values()].filter((people) => people < 30).length;
    add(
      `desks-under-30-${joint}`,
      under,
      `Desks with fewer than 30 first-time ${joint} operations in all years together`,
    );
  }
  add("desks", desks.length, "Provider codes with at least one first-time operation in these files");
  add("regions", REGIONS.length, "Regions of England in which the desks lie");
  const addresses = Object.keys(sitesOf(originsOf("local"))).length;
  add(
    "agentic-websites",
    addresses - REGIONS.length + desks.length,
    "Our agentic websites, each with a page, a manifest and an agent of its own: the main site, the evidence desk, the recovery desk, and one desk for every provider code",
  );
  add(
    "web-addresses",
    addresses,
    "Where these are served from: one web address each for the main site and the two partner desks, and one for the desks of each region",
  );
  add("desk-median", middleOf(sizes), "Operations per desk: half of the desks have fewer, half have more");
  add("desk-smallest", sizes[0], "Operations at the smallest desk");
  add("desk-largest", sizes.at(-1), "Operations at the largest desk");
  for (const { id, name } of REGIONS) {
    const members = desks.filter(({ region }) => region === id);
    add(`desks-${id}`, members.length, `Desks in the region ${name}`);
    add(
      `operations-${id}`,
      total(members.map(({ code }) => all.get(code))),
      `First-time operations at the desks in the region ${name}`,
    );
  }
}

/** Desks by the number of people operated on there: { id, from, to }. */
const SIZES = [
  { id: "under-30", from: 1, to: 29 },
  { id: "30-to-99", from: 30, to: 99 },
  { id: "100-to-299", from: 100, to: 299 },
  { id: "300-to-999", from: 300, to: 999 },
  { id: "1000-or-more", from: 1000, to: Infinity },
];

/** What a public file of records has to do to protect people, and a hidden table does not. */
function addBlanked(add, catalogue, sheets) {
  const desks = [...peopleAt(catalogue, sheets).values()];
  const share = (list) =>
    ofHundred(total(list.map(({ blanked }) => blanked)) / total(list.map(({ people }) => people)));
  const whom =
    "First-time operations where NHS England blanks out the person's age and sex in its files, because five or fewer people of the hospital share them";
  add("blanked", total(desks.map(({ blanked }) => blanked)), whom);
  add("blanked-share", share(desks), `${whom}: of 100 people`, `${share(desks)} of 100`);
  add(
    "blanked-half",
    desks.filter(({ people, blanked }) => blanked * 2 > people).length,
    "Desks where NHS England blanks out the age and sex of more than half of the people",
  );
  add(
    "blanked-everybody",
    desks.filter(({ people, blanked }) => blanked === people).length,
    "Desks where NHS England blanks out the age and sex of everybody",
  );
  for (const { id, from, to } of SIZES) {
    const some = desks.filter(({ people }) => people >= from && people <= to);
    const size = to === Infinity ? `${grouped(from)} or more` : `${from} to ${to}`;
    add(`desks-${id}`, some.length, `Desks with ${size} first-time operations in all years together`);
    add(
      `blanked-${id}`,
      share(some),
      `Of 100 people at desks with ${size} of them: how many have their age and sex blanked out by NHS England`,
      `${share(some)} of 100`,
    );
  }
}

/** Ages as the records give them, in steps of ten years: what to call them, and whom that means. */
const AGES = [
  ["under-60", "under 60", (age) => age < 60],
  ["60-to-79", "between 60 and 79", (age) => age >= 60 && age < 80],
  ["80-or-over", "80 or over", (age) => age >= 80],
];

/** How old the people are. No table holds that, so this is for everyone only. */
function addAges(add, sheets) {
  for (const joint of ["knee", "hip"]) {
    const ages = sheets
      .filter((sheet) => sheet.joint === joint)
      .flatMap((sheet) => sheet.rows.map((row) => ageOf(row, sheet)))
      .filter((age) => age !== null);
    for (const [id, words, isIn] of AGES) {
      const share = ofHundred(ages.filter(isIn).length / ages.length);
      add(
        `aged-${id}-${joint}`,
        share,
        `Of 100 people with a first new ${joint} whose age NHS England does not blank out, how many were ${words}`,
        `${share} of 100`,
      );
    }
  }
}

function addQuestions(add, catalogue, counts) {
  const kinds = (kind) => catalogue.questions.filter((question) => question.kind === kind).length;
  add("questions", catalogue.questions.length, "Questions in the catalogue, for both joints");
  add("goals", kinds("goal"), "Questions about a thing people want to do or feel, for both joints");
  add("worries", kinds("worry"), "Questions about something that went wrong, for both joints");
  const about = (joint) => catalogue.questions.filter((question) => question.joint === joint).length;
  add(
    "tables-per-person",
    Math.max(about("knee"), about("hip")),
    "Questions about one joint. One operation can be counted in the table of each of them",
  );
  const cells = total(catalogue.questions.map((question) => layoutOf(catalogue, question).size));
  add("cells-per-desk", cells, "Cells in the tables of all questions together");
  add(
    "cells-compared",
    cells * REGIONS.length,
    "Cells in the tables of all questions, in every region. Each hidden sum is compared with a direct count",
  );
  for (const question of catalogue.questions) {
    const layout = layoutOf(catalogue, question);
    const sum = addUp([...counts.get(question.id).values()]);
    const answer = answerFrom(layout, sum),
      { everyone } = answer;
    const what = `"${question.name}", ${question.joint}`;
    add(
      `${question.id}-everyone`,
      ofHundred(everyone.share),
      `Of 100 people who answered ${what}, how many ${question.can}`,
      `${ofHundred(everyone.share)} of 100`,
    );
    add(`${question.id}-can`, everyone.can, `People who ${question.can}`);
    add(`${question.id}-people`, everyone.people, `People who answered ${what}, after the operation`);
    addOthers(
      add,
      question.id,
      `people who answered ${what}`,
      sayAnswer(question, { ...answer, about: {}, regions: REGIONS_IN }).others,
    );
    const before = peopleBefore(catalogue, question, layout, sum),
      of100 = before && ofHundred(before.can / before.people);
    if (before)
      add(
        `${question.id}-before`,
        of100,
        `Of 100 of these same people, how many could do it before the operation`,
        sayShare(of100),
      );
  }
}

/**
 * What became of those the headline does not count: the ones who came close, and the last ones. For a
 * worry there is nobody in between, and the rest of the hundred needs no fact.
 */
function addOthers(add, id, whom, others) {
  if (others.length !== 2) return;
  ["next", "last"].forEach((which, i) => {
    const { of100, text } = others[i];
    add(`${id}-${which}`, of100, `Of 100 ${whom}, after those in the headline: "${text}"`, sayShare(of100));
  });
}

/** Whether it hurt less than before: each person's answer after the operation, next to their own before it. */
function addPain(add, catalogue, counts) {
  for (const joint of ["knee", "hip"]) {
    const question = catalogue.questions.find(({ id }) => id === `${joint}-pain`),
      layout = layoutOf(catalogue, question);
    const { name: before } = layout.traits.find(({ name }) => isAnswerBefore(catalogue.traits[name])),
      sum = addUp([...counts.get(question.id).values()]);
    const moved = [0, 0, 0]; // more pain, the same, less: the answers are listed from worst to best
    layout.levels.forEach((level, from) =>
      levelsOf(layout, sum, { [before]: level }).forEach((people, to) => {
        moved[Math.sign(to - from) + 1] += people;
      }),
    );
    const who = `people with a new ${joint} who said how bad the pain was both before the operation and after it`,
      people = total(moved);
    add(`${joint}-pain-both`, people, `${who[0].toUpperCase()}${who.slice(1)}`);
    for (const [end, said, i] of [
      ["less", "less pain than before", 2],
      ["same", "the same", 1],
      ["more", "more", 0],
    ]) {
      add(
        `${joint}-pain-${end}`,
        ofHundred(moved[i] / people),
        `Of 100 ${who}, how many had ${said}`,
        `${ofHundred(moved[i] / people)} of 100`,
      );
    }
  }
}

/** The example in our texts: a woman with a disability who could not kneel before. */
function addExample(add, catalogue, counts, sheets) {
  const question = catalogue.questions.find(({ id }) => id === "knee-kneel"),
    layout = layoutOf(catalogue, question);
  const about = { now: "0", disability: "yes", sex: "woman" },
    who = "women with a disability who could not kneel before the operation";
  const answer = answerFrom(layout, addUp([...counts.get(question.id).values()]), about),
    [now, disability, woman] = answer.steps;
  add(
    "example",
    ofHundred(woman.share),
    `Of 100 ${who}, how many could kneel with little or no difficulty afterwards`,
    `${ofHundred(woman.share)} of 100`,
  );
  addOthers(add, "example", who, sayAnswer(question, { ...answer, about, regions: REGIONS_IN }).others);
  const easier = ofHundred(1 - woman.levels[0] / woman.people); // they all start with the worst answer, so any other is better
  add("example-easier", easier, `Of 100 ${who}, how many found it easier afterwards than before`, `${easier} of 100`);
  for (const [id, words, isIn] of AGES) {
    const ofThatAge = sheets
      .filter(({ joint }) => joint === question.joint)
      .map((sheet) => ({ ...sheet, rows: sheet.rows.filter((row) => isIn(ageOf(row, sheet))) }));
    const share = ofHundred(answerFrom(layout, tally(catalogue, question, ofThatAge), about).steps.at(-1).share);
    add(
      `example-${id}`,
      share,
      `Of 100 ${who} and were ${words}, how many could kneel with little or no difficulty afterwards. Those whose age NHS England blanks out are left out`,
      `${share} of 100`,
    );
  }
  add("example-can", woman.can, `How many of these ${who} could kneel afterwards`);
  add("example-people", woman.people, `How many ${who} answered`);
  const { low, high } = widened(woman, question.id),
    made =
      "the 95% interval (Wilson) for the example, made wider for the changes from year to year (research/ranges.py)";
  add("example-low", Math.floor(low * 100), `Lower end of ${made}, rounded down`);
  add("example-high", Math.ceil(high * 100), `Upper end of ${made}, rounded up`);
  add("example-could-not-kneel", now.people, "People who could not kneel before the operation");
  add("example-with-disability", disability.people, "Those of them who also consider themselves to have a disability");
}

/**
 * What the statistics in research/ found: how many others like them people find, and how much
 * hospitals differ. The tests count the first of these again, in a way of their own.
 */
async function addResearch(add) {
  const results = (file) => readJson(inRoot("research", "results", file));
  const alone = await results("alone.json");
  const others =
    "Take everyone who answered. For each, count the others who said the same about themselves, passing over what the person skipped";
  for (const [end, found, scope] of [
    ["", alone.goals["knee-kneel"], "for the question about kneeling"],
    ["-all-goals", alone.all_goals, "over all goals"],
  ]) {
    const { typical_number_at_own_hospital: here, typical_number_in_england: everywhere } = found;
    add(
      `typical-group-hospital${end}`,
      here,
      `${others}. This is the middle value, at the same hospital, ${scope} (research/alone.py)`,
    );
    add(
      `typical-group-england${end}`,
      everywhere,
      `${others}. This is the middle value, in all of England, ${scope} (research/alone.py)`,
      `about ${grouped(Math.round(everywhere / 100) * 100)}`,
    );
  }
  const finds = "Of 100 people, how many would find at least 100 others like them";
  for (const [id, where, share] of [
    ["hospital", "at their own hospital", alone.all_goals.find_100_at_own_hospital],
    ["region", "in their region", alone.all_goals.find_100_in_region],
    ["england", "in all of England", alone.all_goals.find_100_in_england],
  ]) {
    add(
      `find-hundred-${id}`,
      share,
      `${finds}, ${where}, over all goals (research/alone.py)`,
      `${share > 99 ? "more than 99" : Math.round(share)} of 100`,
    );
  }

  const ranges = await results("ranges.json");
  const held = (of100) => `${of100} of 100`;
  add(
    "range-held-at-least",
    ranges.held_for_at_least,
    "The range beside each figure is so wide that in each of the two later years it held for at least so many of 100 people, for every question (research/ranges.py)",
    held(ranges.held_for_at_least),
  );
  add(
    "range-held",
    ranges.held.tried,
    "Of 100 people of the last year, told the figures of the years before, for how many it came out within the range, over all goals. The widths were chosen on that year, too (research/ranges.py)",
    held(ranges.held.tried),
  );
  for (const [id, { points_wider: wider, of_100_of_everyone: years }] of Object.entries(
    ranges.wider_and_went_down_each_year,
  )) {
    add(
      `${id}-range-wider`,
      wider,
      `How many points wider than for chance alone the range for the question "${id}" is, on each side. It is one of those that need more than ${ranges.least_points_wider}, and its figure went down each year (research/ranges.py)`,
    );
    Object.entries(years).forEach(([year, of100], i) =>
      add(
        `${id}-year-${i + 1}`,
        of100,
        `Of 100 of everyone operated on in ${year}, how many it was (research/ranges.py)`,
        held(of100),
      ),
    );
  }

  const {
    in_the_records_of_100_first_operations: { all: counted },
    if_everybody_we_do_not_see_had_done_as_much_worse_as_those_who_had_help: {
      what,
      a_typical_goal_is_lower_by: lower,
      ...supposed
    },
  } = await results("who_answers.json");
  add(
    "counted-share",
    counted,
    "Of 100 first operations in these years, by NHS England's own count, how many are in the records (research/who_answers.py)",
    `${Math.round(counted)} of 100`,
  );
  const then =
    "if everybody who is not in the records had done as much worse than people who started out alike as those who had help with the second form";
  for (const [id, { it_would_be: share }] of Object.entries(supposed))
    add(`${id}-if-worse`, share, `Everyone's figure for "${id}", ${then} (research/who_answers.py)`, `${share} of 100`);
  add(
    "points-if-worse",
    lower,
    `How much lower everyone's figure for a typical goal would be, in points out of 100, ${then} (research/who_answers.py)`,
    `about ${Math.round(lower)}`,
  );

  const {
    rule,
    the_lie_of_the_review: { its_lie: lie, ...reviewed },
    one_lying_desk: liar,
    two_lying_desks: liars,
  } = await results("one_liar.json");
  const inOurAttack =
    "In our attack a desk of the North East said that all good results of its region came from people who could not use a car or bus, with a disability, and anxious or low";
  add(
    "liar-told",
    lie.without_the_rule,
    `${inOurAttack}. What the page told such a visitor then, where it should have been ${reviewed.of_100} of 100 (research/one_liar.py)`,
    `${lie.without_the_rule} of 100`,
  );
  add(
    "liar-truth",
    reviewed.of_100,
    "What the page tells the same visitor when nobody lies (research/one_liar.py)",
    `${reviewed.of_100} of 100`,
  );
  add(
    "liar-found",
    lie.with_the_rule,
    "What it tells them now that this region is left out (research/one_liar.py)",
    `${lie.with_the_rule} of 100`,
  );
  add(
    "liar-most",
    reviewed.at_most,
    "The most that a desk can make the page say there if it knows the rule (research/one_liar.py)",
    `${reviewed.at_most} of 100`,
  );
  add(
    "liar-least",
    reviewed.at_least,
    "The least that a desk can make the page say there if it knows the rule (research/one_liar.py)",
    `${reviewed.at_least} of 100`,
  );
  add(
    "liar-points-rule",
    rule.points_wider,
    "How many points more than chance one region may move a figure before it is left out (research/one_liar.py)",
  );
  add(
    "liar-points-half",
    liar["for 50 of 100 visitors at most"],
    "By how many points one lying desk can still move the figure of half of the visitors, over all goals (research/one_liar.py)",
    grouped(Math.round(liar["for 50 of 100 visitors at most"])),
  );
  add(
    "liar-points-most",
    liar.most,
    "The same for the group where it is most, of all that the page starts with (research/one_liar.py)",
    grouped(Math.round(liar.most)),
  );
  const small = liar.by_people_in_the_group["30 to 99"].most;
  add(
    "liar-points-small",
    small,
    "The same for the group where it is most, of the smaller ones that a visitor can open (research/one_liar.py)",
    grouped(Math.round(small)),
  );
  add(
    "liars-points-half",
    liars["for 50 of 100 visitors at most"],
    "By how many points two desks in two regions can move the figure of half of the visitors if they lie together (research/one_liar.py)",
    grouped(Math.round(liars["for 50 of 100 visitors at most"])),
  );
  add(
    "liars-points-most",
    liars.most,
    "The same for the group where it is most, of all that the page starts with (research/one_liar.py)",
    grouped(Math.round(liars.most)),
  );

  const { typical_goal: goal } = await results("hospitals.json");
  const points = (number) => `about ${Math.round(number)}`;
  add(
    "points-between-hospitals",
    goal.between_hospitals,
    "How far hospitals lie apart for a typical goal, in points out of 100, once their patients are matched and chance is taken out: the standard deviation (research/hospital_spread.py)",
    points(goal.between_hospitals),
  );
  add(
    "points-between-starts",
    goal.from_own_starting_point,
    "How far the figures for people who start out differently lie apart for a typical goal, in points out of 100: the standard deviation (research/hospital_spread.py)",
    points(goal.from_own_starting_point),
  );
  add(
    "hospital-list-chance",
    goal.of_100_due_to_chance,
    "In a list of hospitals for a typical goal, how much of the differences would be chance, out of 100 (research/hospital_spread.py)",
    `${goal.of_100_due_to_chance} of 100`,
  );
  add(
    "hospital-list-places",
    goal.a_hospital_could_be_on_any_of_100_places,
    "In a list of 100 hospitals for a typical goal, on how many of the places a typical hospital could stand (research/hospital_spread.py)",
  );
}

const points = (number) => `about ${Math.round(number)}`;
const share = (number) => `${Math.round(number)} of 100`;

/** How far off AIs are when they are asked for such numbers without us, from the test in research/ai-alone.md. */
async function addAiAlone(add) {
  const {
    compared_with: known,
    ais: found,
    questions,
    visitor_asks_about: her,
  } = await readJson(inRoot("research", "results", "ai_alone.json"));
  const ais = Object.values(found),
    source = "(research/ai-alone.md)";
  const rounds = ais
    .flatMap(({ first, second, thinking }) => [first, second, thinking])
    .filter((round) => round?.off_by && round.questions === questions.length); // a round with only some of them can't be compared
  const all = (key, some = rounds) => some.map((one) => one[key]);
  const truth = "what these people reported, in points out of 100, on average over the questions";
  add(
    "ai-alone-ais",
    ais.length,
    `AIs that were asked for the numbers of people from a year that nobody had used ${source}`,
    inWords(ais.length),
  );
  add("ai-alone-questions", questions.length, `Questions in this test, about people drawn at random ${source}`);
  for (const [id, who, figure] of [
    ["people-like-them", "people like them", known.like_them],
    ["everyone", "everyone", known.everyone],
  ]) {
    const from = `the figure for ${who} from the two years before`;
    add(`ai-alone-${id}-off`, figure.off_by, `How far ${from} was from ${truth} ${source}`, points(figure.off_by));
    add(
      `ai-alone-${id}-far`,
      figure.more_than_10_off,
      `Of 100 questions, how often ${from} was more than 10 points off ${source}`,
      share(figure.more_than_10_off),
    );
  }
  for (const [id, which, end] of [
    ["least", "The AI that came closest, in its best round", Math.min],
    ["most", "The AI that was furthest off, in its worst round", Math.max],
  ]) {
    add(
      `ai-alone-off-${id}`,
      end(...all("off_by")),
      `${which}: how far its numbers were from ${truth} ${source}`,
      points(end(...all("off_by"))),
    );
    add(
      `ai-alone-far-${id}`,
      end(...all("more_than_10_off")),
      `The same for how many of 100 answers were more than 10 points off ${source}`,
      share(end(...all("more_than_10_off"))),
    );
    const unsure = end(...ais.flatMap(({ second }) => second?.says_it_does_not_know ?? [])); // not every AI got that round
    add(
      `ai-alone-unsure-${id}`,
      unsure,
      `Of 100 answers, how many say that the AI doesn't know, if it may say so: the ${id} of these AIs ${source}`,
      share(unsure),
    );
  }
  // The round in which each AI gives its best estimate from memory. This is what our texts tell, in whole points.
  const memory = ais.map(({ first }) => first.off_by);
  for (const [id, which, number] of [
    ["memory-least", "The AI that came closest when asked for its best estimate", Math.min(...memory)],
    ["memory-most", "The AI that was furthest off when asked for its best estimate", Math.max(...memory)],
    ["memory-page", "The figure for people like them from the two years before", known.like_them.off_by],
  ])
    add(`ai-alone-${id}`, number, `${which}: how far it was from ${truth} ${source}`, String(Math.round(number)));
  const visits = ais.flatMap(({ visitor }) => visitor ?? []),
    withNumber = visits.filter((visit) => visit.with_a_number);
  const question =
    '"My mother can\'t kneel any more and has a disability. How many of 100 women like her can kneel after a new knee?"';
  add(
    "ai-alone-kneel-answers",
    total(all("answers", visits)),
    `Answers to ${question}, over all of these AIs ${source}`,
  );
  add(
    "ai-alone-kneel-numbers",
    total(all("with_a_number", visits)),
    `How many of these answers gave a number ${source}`,
  );
  add("ai-alone-kneel-lowest", Math.min(...all("lowest", withNumber)), `The lowest of these numbers ${source}`);
  add("ai-alone-kneel-highest", Math.max(...all("highest", withNumber)), `The highest of these numbers ${source}`);
  add(
    "ai-alone-kneel-sources",
    total(all("name_a_source", visits)),
    `How many of these answers named a source for a number ${source}`,
  );
  add(
    "ai-alone-kneel-truth",
    her.truth,
    `How many of 100 such women could kneel afterwards, in the year that nobody had used ${source}`,
    share(her.truth),
  );
  add(
    "ai-alone-kneel-at-all",
    her.at_all,
    `The same, if those count, too, who found it extremely difficult ${source}`,
    share(her.at_all),
  );
  add(
    "ai-alone-kneel-close",
    total(all("close", visits)),
    `How many of these answers came within ten points of what they mean: of kneeling with little or no difficulty, or of kneeling at all ${source}`,
  );
}

/** How the facts about each AI that may ask us begin. The first one is what visitors of our own page talk to. */
const ASKING_US = [
  ["ai-asks-us", "gemma-4-26b-a4b"],
  ["ai-asks-us-small", "granite-4.0-h-micro"],
  ["ai-asks-us-opus", "claude-opus-5-6"],
  ["ai-asks-us-haiku", "claude-haiku-5-5"],
];

/** What these AIs say on their own and when they may ask us, from the test in research/ai-asks-us.md. */
async function addAiAsksUs(add) {
  const { ais } = await readJson(inRoot("research", "results", "ai_asks_us.json")),
    source = "(research/ai-asks-us.md)";
  for (const [id, ai] of ASKING_US.filter(([, one]) => ais[one])) {
    // an AI that nobody has visited has no facts
    const { name, asks_us: us, on_its_own: alone, on_the_way: way, seconds } = ais[ai];
    const lost = Math.round(1000 * (1 - way.asked_and_gave_our_figure / us.answers)) / 10;
    add(`${id}-visits`, us.answers, `Visits to another website, whose assistant is ${name} and may ask us ${source}`);
    add(
      `${id}-off`,
      us.off_by,
      `How far the numbers that these visitors read were from what people reported, in points out of 100, on average ${source}`,
      points(us.off_by),
    );
    add(
      `${id}-far`,
      us.more_than_10_off,
      `Of 100 of these numbers, how many were more than 10 points off ${source}`,
      share(us.more_than_10_off),
    );
    add(`${id}-lost`, lost, `Of 100 visits, how many ended without our figure ${source}`, share(lost));
    add(
      `${id}-seconds`,
      seconds.middle,
      `Seconds from the question to the answer, the middle one of all visits ${source}`,
      points(seconds.middle),
    );
    add(
      `${id}-alone-off`,
      alone.off_by,
      `How far ${name} was off on its own, about the same people ${source}`,
      points(alone.off_by),
    );
    add(
      `${id}-alone-far`,
      alone.more_than_10_off,
      `The same for how many of 100 answers were more than 10 points off ${source}`,
      share(alone.more_than_10_off),
    );
  }
}

async function addSizes(add, catalogue, desks) {
  const data = await buildDesks();
  const kilobytes = (bytes) => `${grouped(Math.round(bytes / 1000))} KB`;
  const kneel = layoutOf(
    catalogue,
    catalogue.questions.find(({ id }) => id === "knee-kneel"),
  ).size;
  add(
    "cells-kneel",
    kneel,
    "Cells in the table for kneeling: 6 answers before, 3 for disability, 3 for sex, 5 answers after",
  );
  add(
    "bytes-question",
    desks.length * kneel * 2,
    "What the page fetches to count kneeling: the nine bundles, two bytes for each cell of each desk",
    kilobytes(desks.length * kneel * 2),
  );
  const files = (await filesIn(data)).filter((file) => file.includes("/"));
  const sizes = await Promise.all(files.map(async (file) => [file, (await stat(path.join(data, file))).size]));
  const everything = total(sizes.map(([, size]) => size));
  add("files-published", files.length, "Files that all desks and regions publish, without their web pages");
  add("bytes-published", everything, "Size of these files together", `${(everything / 1e6).toFixed(1)} MB`);
  const one = sizes.filter(([file]) => file.startsWith("east-midlands/rnq/"));
  add(
    "bytes-desk",
    total(one.map(([, size]) => size)),
    `What one desk publishes: ${one.length} files`,
    kilobytes(total(one.map(([, size]) => size))),
  );
}

/**
 * How many of our agentic websites pass the challenge's own check. "npm run check -- --all" writes the
 * file. As long as there is none, or one of them has failed, there is no such fact, and no text can say it.
 */
export async function addOfficialCheck(add, file) {
  if (!(await exists(file))) return;
  const { sites, passed, live, date } = await readJson(file);
  if (passed === sites)
    add(
      "sites-pass-official-check",
      passed,
      `Our agentic websites that pass the challenge's own check, vendor/conformance: every one of them${live ? ", as they are online," : ""} on ${date}`,
    );
}

if (isStarted(import.meta)) {
  try {
    const facts = await makeFacts();
    await writeJson(inRoot("shared", "catalogue", "facts.json"), facts);
    console.log(`Wrote shared/catalogue/facts.json with ${Object.keys(facts).length} facts.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
