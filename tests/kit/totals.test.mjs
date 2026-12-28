// What a region's totals can give away, and whether `bundle` says so before they go online: a few
// people who stand alone with their answers, and another edition with mostly the same people in it.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { parseCatalogue } from "../../kit/lib/catalogue.js";
import { layoutOf } from "../../kit/lib/layout.js";
import { openRegion } from "../../kit/lib/open.js";
import { areMostlyTheSame, withFewPeople } from "../../kit/lib/totals.js";
import { numbersFrom } from "../numbers.mjs";
import { Clinics, CLINICS } from "./clinics.mjs";

const CATALOGUE = parseCatalogue(
  JSON.stringify({
    traits: {
      now: { bins: ["0", "1", "2", "3", "?"] },
      tired: { column: "tired", bins: ["yes", "no", "?"], map: { yes: ["1"], no: ["0"] } },
    },
    questions: ["walk", "sleep"].map((id) => ({
      id,
      before: "before",
      after: "after",
      levels: ["0", "1", "2", "3"],
      counted: ["3"],
      traits: ["now", "tired"],
    })),
  }),
);

/** The totals of so many made-up people. Another `start` makes other people of the same kind. */
function totalsOf(people, start) {
  const random = numbersFrom(start);
  return CATALOGUE.questions.map((question) => {
    const layout = layoutOf(CATALOGUE, question),
      counts = new Array(layout.size).fill(0);
    for (let i = 0; i < people; i += 1) counts[Math.floor(random() * random() * layout.size)] += 1; // some answers are rare
    return { question, layout, counts };
  });
}
const together = (one, other) =>
  one.map((total, i) => ({ ...total, counts: total.counts.map((people, cell) => people + other[i].counts[cell]) }));

test("two editions are told apart by their people", () => {
  for (let start = 1; start <= 50; start += 1) {
    const last = totalsOf(900, start),
      newcomers = totalsOf(100, start + 1000);
    assert.equal(areMostlyTheSame(last, totalsOf(900, start + 2000)), false, `other people, ${start}`);
    assert.equal(
      areMostlyTheSame(last, totalsOf(3000, start + 3000)),
      false,
      `other people and more of them, ${start}`,
    );
    assert.equal(areMostlyTheSame(last, together(last, newcomers)), true, `a desk joined, ${start}`);
    assert.equal(areMostlyTheSame(together(last, newcomers), last), true, `a desk left, ${start}`);
  }
});

test("a single corrected answer is noticed, and an edition that is the same in every cell gives nothing away", () => {
  const last = totalsOf(900, 1),
    corrected = structuredClone(last);
  corrected[0].counts[0] -= 1;
  corrected[0].counts[1] += 1;
  assert.equal(areMostlyTheSame(last, corrected), true);
  assert.equal(areMostlyTheSame(last, structuredClone(last)), false);
});

test("only totals with the same question and the same cells are compared", () => {
  const last = totalsOf(900, 1),
    now = together(last, totalsOf(100, 2));
  const renamed = now.map((total) => ({ ...total, question: { ...total.question, id: `${total.question.id}-2` } }));
  const turned = now.map((total) => ({
    ...total,
    layout: { ...total.layout, levels: total.layout.levels.toReversed() },
  }));
  const nobody = now.map((total) => ({ ...total, counts: total.counts.map(() => 0) }));
  for (const [one, other] of [
    [last, renamed],
    [last, turned],
    [last, nobody],
    [nobody, now],
  ])
    assert.equal(areMostlyTheSame(one, other), false);
  assert.equal(areMostlyTheSame(last, [renamed[0], now[1]]), true, "one question that is the same is enough");
  assert.equal(areMostlyTheSame([nobody[0], last[1]], now), true, "and one that nobody had answered is no hindrance");
});

const small = (...counts) => [{ ...totalsOf(0, 1)[0], counts }];

test("newcomers who answer just like the others don't hide that these are the same", () => {
  assert.equal(areMostlyTheSame(small(...Array(30).fill(50)), small(...Array(29).fill(60), 61)), true);
});

test("a table with only a few cells is compared as well, but only a likeness that is no chance counts", () => {
  assert.equal(
    areMostlyTheSame(small(...Array(7).fill(50)), small(...Array(6).fill(50), 51)),
    false,
    "seven cells are too few",
  );
  assert.equal(areMostlyTheSame(small(...Array(8).fill(50)), small(...Array(7).fill(50), 51)), true);
  // One question with 20 cells, as a region would count it whose answers are not public.
  const random = numbersFrom(7),
    people = (many) => {
      const counts = new Array(20).fill(0);
      for (let i = 0; i < many; i += 1) counts[Math.floor(random() * random() * 20)] += 1;
      return counts;
    };
  const found = { others: 0, joined: 0, corrected: 0 };
  for (let i = 0; i < 1000; i += 1) {
    const last = people(600),
      newcomers = people(150),
      corrected = last.with(0, last[0] - 1).with(1, last[1] + 1);
    if (areMostlyTheSame(small(...last), small(...people(600)))) found.others += 1;
    if (areMostlyTheSame(small(...last), small(...last.map((many, cell) => many + newcomers[cell])))) found.joined += 1;
    if (areMostlyTheSame(small(...last), small(...corrected))) found.corrected += 1;
  }
  assert.ok(found.others <= 5, `other people are taken for the same ones ${found.others} times in 1000`);
  assert.ok(found.joined >= 950, `a desk that joined is noticed only ${found.joined} times in 1000`);
  assert.equal(found.corrected, 1000);
});

test("a group counts as small from one person to five", () => {
  const total = (...counts) => ({ counts });
  assert.deepEqual(withFewPeople([total(0, 6), total(0, 5), total(1, 100), total(0, 0)]), [total(0, 5), total(1, 100)]);
  assert.deepEqual(
    withFewPeople([total(0, 8), total(0, 7), total(0, 0)], 8),
    [total(0, 7)],
    "or up to the number below the one that a region chose",
  );
});

let clinics;
before(() => {
  clinics = new Clinics().publishAll();
});
after(() => clinics.remove());

/**
 * Another edition, in which every clinic has new keys.
 *
 * :param files: the answers of each clinic, such as { north: "north/answers.csv" }
 * :return: the arguments for "bundle". Everything before that has worked
 */
function edition(name, files, { noise } = {}) {
  const names = Object.keys(files),
    home = (clinic) => `${name}/${clinic}`;
  for (const clinic of names)
    clinics.must("keys", "--code", clinic.toUpperCase(), "--name", `${clinic} clinic`, "--out", home(clinic));
  clinics.must(
    "roster",
    "--region",
    "eyes",
    "--name",
    "Eye clinics",
    "--catalogue",
    "catalogue.json",
    "--edition",
    name,
    "--out",
    `${name}.json`,
    ...(noise ? ["--noise", noise] : []),
    ...names.map((clinic) => `${home(clinic)}/desk.public.json`),
  );
  for (const clinic of names)
    clinics.must(
      ...clinics.publishing(clinic, {
        private: `${home(clinic)}/desk.private.json`,
        roster: `${name}.json`,
        answers: files[clinic],
        site: `${name}-site`,
      }),
    );
  return clinics.bundling({ roster: `${name}.json`, site: `${name}-site` });
}
const SAME = Object.fromEntries(CLINICS.map((clinic) => [clinic, `${clinic}/answers.csv`]));
const rowsOf = (file) => clinics.read(file).toString().trim().split("\n");

test("bundle names the totals in which a few people stand alone", () => {
  const out = clinics.must(...clinics.bundling());
  assert.match(
    out,
    /^In 2 of 3 totals, some combinations of answers were given by only 1 to 5 people: "read" and "steps"\.\nSomebody who knows such a person/m,
  );
  assert.match(
    out,
    /^There was no last edition to compare this one with\. Were these people ever counted before\?/m,
    "this one, packed once more, is not the one before it",
  );
});

test("a region can have a rule of its own for how small a group may be", () => {
  const named = (smallest) =>
    clinics
      .must(...clinics.bundling(), "--smallest", smallest)
      .match(/^In (\d) of 3 totals, .* given by only (.*): /m)
      ?.slice(1);
  assert.deepEqual(named("1000"), ["3", "1 to 999 people"]);
  assert.deepEqual(named("6"), ["2", "1 to 5 people"], "the same as without it");
  assert.equal(named("2")?.[1], "1 person");
  for (const wrong of ["1", "0", "2.5", "six", ""]) {
    const { status, problem } = clinics.run(...clinics.bundling(), "--smallest", wrong);
    assert.equal(status, 1, wrong);
    assert.match(problem, /^--smallest is a whole number of people from 2 on, not /);
  }
});

/** What "bundle" says when it stops, because these are mostly the people of the last edition. */
function stopped(args) {
  const { status, out, problem } = clinics.run(...args);
  assert.deepEqual([status, out], [1, ""]);
  assert.match(
    problem,
    /^Nothing is packed\. More than half of the answers .*\nLet the last edition stand, and give nobody the folder .* use noise, such as --noise 10\n.* run this again with --accept-same$/ms,
  );
  assert.match(
    clinics.must(...args, "--accept-same"),
    /: packed \d desks .*^More than half of the answers seem to be the same ones as in the last edition/ms,
    "whoever knows better can go on, and hears it all the same",
  );
  return problem;
}

test("bundle stops when a clinic joins or leaves and the others publish the same answers again", async () => {
  const [headings, ...rows] = rowsOf("west/answers.csv"),
    east = rows.slice(0, 90).map((row) => row.replace("WEST", "EAST"));
  clinics.write("east.csv", [headings, ...east].join("\n"));
  const joined = stopped([...edition("joined", { ...SAME, east: "east.csv" }), "--last", "site"]);
  assert.match(
    joined,
    /More than half of the answers seem to be the same ones as in the last edition, \d{4}-\d\d-\d\d\.\nAnyone who has both can take one total away from the other, and only what changed is left\.\nNew in the list: east clinic \(EAST\)\. So what is left is the table of this one desk\.$/m,
  );

  // That is no guess. Here is what is left, next to a count straight from the file.
  const [last, now] = await Promise.all(
    ["site", "joined-site"].map(async (site) =>
      (await openRegion(async (file) => new Uint8Array(clinics.read(site, file)))).total("infection"),
    ),
  );
  const counted = east.filter((row) => row.includes("first eye")),
    infected = counted.filter((row) => row.endsWith(",Yes")).length;
  assert.deepEqual(
    now.counts.map((people, cell) => people - last.counts[cell]),
    [infected, counted.length - infected],
  );

  const left = stopped([...edition("left", SAME), "--last", "joined-site"]);
  assert.match(
    left,
    /the last edition, joined\.\n.*\nNot in the list any more: east clinic \(EAST\)\. So what is left is the table of this one desk\.$/m,
  );
  const { west, ...two } = SAME,
    both = stopped([...edition("both", { ...two, east: "east.csv" }), "--last", "site"]);
  assert.match(
    both,
    /\nNew in the list: east clinic \(EAST\)\. Not in the list any more: west clinic \(WEST\)\.$/m,
    "two tables are left, and nobody can tell them apart",
  );
});

test("bundle finds the last edition in the folder that it packs, and notices a correction", () => {
  const [headings, first, ...rows] = rowsOf("north/answers.csv");
  clinics.write("corrected.csv", [headings, first.replace(/,No$/, ",Yes"), ...rows].join("\n"));
  assert.notEqual(rowsOf("corrected.csv")[1], first);
  clinics.must(...edition("wrong", SAME));
  const args = edition("right", { ...SAME, north: "corrected.csv" }).with(-1, "wrong-site");
  for (const clinic of CLINICS) clinics.copy(`right-site/${clinic}`, `wrong-site/${clinic}`);
  const refused = () => {
    const { status, problem } = clinics.run(...args);
    assert.equal(status, 1);
    assert.match(
      problem,
      /the last edition, wrong\.\n.*\nThe desks are the same ones, so that is whatever they put right\. It may be one person's answers\.$/m,
    );
  };
  refused();
  refused(); // a second try has not forgotten the last edition
  stopped(args);
});

test("bundle says nothing about other people's answers, or behind noise", () => {
  // Each clinic publishes half of its answers in one edition, and the other half in the next.
  const half = (which) =>
    Object.fromEntries(
      CLINICS.map((clinic) => {
        const [headings, ...rows] = rowsOf(`${clinic}/answers.csv`),
          file = `${clinic}/half-${which}.csv`;
        clinics.write(file, [headings, ...rows.filter((_, i) => i % 2 === which)].join("\n"));
        return [clinic, file];
      }),
    );
  clinics.must(...edition("one-half", half(0)));
  assert.doesNotMatch(clinics.must(...edition("other-half", half(1)), "--last", "one-half-site"), /last edition/); // not even that there is none
  assert.doesNotMatch(
    clinics.must(...edition("noisy", SAME, { noise: "5" }), "--last", "site"),
    /last edition|1 to 5 people/,
  );
});

test("bundle refuses a last edition that is none", () => {
  const cases = {
    site: /^site holds this same edition\. Give the one before it, or leave out --last\./,
    nowhere: /^There is no folder nowhere\./,
    north: /^north has no region\.json/,
  };
  for (const [last, message] of Object.entries(cases)) {
    const { status, problem } = clinics.run(...clinics.bundling(), "--last", last);
    assert.equal(status, 1);
    assert.match(problem, message);
  }
  assert.match(clinics.must("verify", "site"), /in order/, "and the region is still there");
});
