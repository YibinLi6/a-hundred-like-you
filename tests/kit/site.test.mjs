// The kit's command "site": a website with an agent of its own, made from a table. It runs on all three of
// the kit's examples, says plainly what is wrong with a table, and puts no record and no small group into
// the folder.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { replyFor } from "../../kit/site/count.js";
import { quiet } from "../programs.mjs";

const KIT = fileURLToPath(new URL("../../kit/", import.meta.url));
const example = (...name) => path.join(KIT, "examples", ...name);
const home = mkdtempSync(path.join(tmpdir(), "site-"));
after(() => rmSync(home, { recursive: true, force: true }));

const ADDRESS = "https://x.example.org";
const site = (out, more) =>
  spawnSync(
    process.execPath,
    [
      path.join(KIT, "desk.mjs"),
      "site",
      ...["--source", "Made up for a test", "--address", ADDRESS, "--out", out],
      ...more,
    ],
    { env: quiet(), encoding: "utf8" },
  );

function made(name, more) {
  const out = path.join(home, name);
  const { status, stderr, stdout } = site(out, ["--name", name, ...more]);
  assert.equal(status, 0, stdout + stderr);
  const figures = JSON.parse(readFileSync(path.join(out, "figures.json"), "utf8"));
  return { out, figures };
}

const textsIn = (folder) =>
  readdirSync(folder, { recursive: true })
    .map((name) => path.join(folder, name))
    .filter((file) => statSync(file).isFile())
    .map((file) => [path.relative(folder, file), readFileSync(file, "latin1")]);

const VEINS = [
  ...["--catalogue", example("veins", "catalogue.json")],
  ...["--answers", example("veins", "fina-prom-eng-apr-10-mar-11-pre-post-ta12.csv")],
];

test("it makes a website from each of the kit's three examples", () => {
  const eyes = made("Eyes", [
    ...["--catalogue", example("eyes", "catalogue.json")],
    ...["north", "south", "west"].flatMap((name) => ["--answers", example("eyes", `made-up-${name}.csv`)]),
  ]);
  const knees = made("New knees", [
    ...["--catalogue", example("knees-us", "catalogue.json")],
    ...["--answers", example("knees-us", "made-up-south.csv"), "--words", example("knees-us", "words-south.json")],
    "--records-are-public",
  ]);
  const veins = made("Varicose veins", [...VEINS, "--records-are-public"]);
  for (const { out, figures } of [eyes, knees, veins]) {
    const slug = figures.name.toLowerCase().replaceAll(" ", "_");
    for (const file of ["index.html", "page.js", "site-actions.js", "agent-manifest.json", `${slug}.network.json`])
      assert.ok(existsSync(path.join(out, file)), `${figures.name}: ${file}`);
    assert.ok(existsSync(path.join(out, "runtime", "engine.js")));
    assert.ok(figures.questions.length > 0);
    assert.doesNotMatch(readFileSync(path.join(out, "index.html"), "utf8"), /\{\{/);
  }
  // A "can" that says when it was does not say it twice.
  assert.match(replyFor(knees.figures, { question: "chair" }), /about a year after surgery\. Counted from/);
  assert.match(replyFor(eyes.figures, { question: "read" }), /could read a newspaper .* after treatment\./);
});

test("without --records-are-public nothing about a group is in the folder, and never a record", () => {
  const { out, figures } = made("Legs", VEINS);
  assert.equal(figures.groups, false);
  assert.deepEqual(figures.traits, {});
  for (const question of figures.questions) {
    assert.deepEqual(question.traits, []);
    assert.deepEqual(Object.keys(question.figures), [""]);
    assert.equal(question.figures[""].about, true, "a rounded number of people");
  }
  const everybody = replyFor(figures, { question: "leisure", now: "4" });
  assert.match(everybody, /^79 of 100 people .* Counted from about /);
  assert.doesNotMatch(everybody, /Everyone who answered|could do none of it/);
});

/** A table of 200 people with a column of its own in every row, and one group of only 12. */
const CATALOGUE = {
  id: "test",
  version: 1,
  traits: {
    now: { bins: ["1", "2", "?"] },
    home: { bins: ["alone", "not", "?"], column: "Home", map: { alone: ["a"], not: ["n"] } },
  },
  questions: [
    {
      id: "walk",
      name: "Walk",
      can: "could walk",
      before: "Before",
      after: "After",
      levels: ["1", "2"],
      counted: ["1"],
      answers: { 1: "well", 2: "badly" },
      was: { 1: "walked well", 2: "walked badly" },
      traits: ["now", "home"],
    },
  ],
};
const rows = Array.from({ length: 200 }, (_, i) => [
  `SECRET-${i}`,
  i < 12 ? "2" : "1",
  i % 3 ? "1" : "2",
  i < 12 || i % 2 ? "a" : "n",
]);
const table = (list) => [["Patient", "Before", "After", "Home"], ...list].map((row) => row.join(",")).join("\n");

function small(name, list = rows) {
  const catalogue = path.join(home, `${name}.json`),
    answers = path.join(home, `${name}.csv`);
  writeFileSync(catalogue, JSON.stringify(CATALOGUE));
  writeFileSync(answers, table(list));
  return ["--catalogue", catalogue, "--answers", answers];
}

test("no record and no group of fewer than 30 people is in the folder", () => {
  const { out, figures } = made("Small", [...small("small"), "--records-are-public"]);
  const [walk] = figures.questions;
  for (const [group, { people }] of Object.entries(walk.figures)) assert.ok(people >= 30, `${group}: ${people}`);
  // 12 people walked badly before, so no figure is for them, alone or with their home.
  assert.deepEqual(
    Object.keys(walk.figures).filter((group) => group.includes("now=2")),
    [],
  );
  const reply = replyFor(figures, { question: "walk", now: "2", home: "alone" });
  assert.match(reply, /Too few were like that in every way/);
  assert.doesNotMatch(reply, /Everyone who answered/, "the figure is everybody's already");
  const asBefore = replyFor(figures, { question: "walk", now: "1" });
  assert.match(asBefore, /people who walked well before treatment could walk afterwards\. Everyone who answered/);
  for (const [file, text] of textsIn(out)) assert.doesNotMatch(text, /SECRET-\d|Patient,Before/, file);
});

test("what is wrong with a table is said in one plain sentence, and nothing is made", () => {
  const refused = (name, more, words) => {
    const out = path.join(home, name);
    const { status, stderr } = site(out, ["--name", name, ...more]);
    assert.equal(status, 1, name);
    assert.match(stderr, words, name);
    assert.ok(!stderr.includes("\n    at "), `${name}: no stack`);
    assert.ok(!existsSync(out), name);
  };
  const missing = small("missing");
  writeFileSync(missing[3], "Patient,Before,Home\nx,1,a\n");
  refused("missing", missing, /After/);
  const odd = rows.map((row, i) => (i % 4 ? row : [row[0], row[1], "7", row[3]]));
  refused("unknown", small("unknown", odd), /"7"/);
  refused("few", small("few", rows.slice(0, 20)), /Fewer than 30 people/);
  refused("nothing", ["--catalogue", small("nothing")[1], "--answers", path.join(home, "none.csv")], /not there/);
});

test("it replaces only a folder that it made, and never one with the answers in it", () => {
  const theirs = path.join(home, "theirs");
  mkdirSync(theirs);
  writeFileSync(path.join(theirs, "letter.txt"), "mine");
  const args = small("theirs");
  assert.match(site(theirs, ["--name", "x", ...args]).stderr, /did not make it/);
  assert.equal(readFileSync(path.join(theirs, "letter.txt"), "utf8"), "mine");
  const inside = path.join(theirs, "answers.csv");
  writeFileSync(inside, table(rows));
  assert.match(site(theirs, ["--name", "x", args[0], args[1], "--answers", inside]).stderr, /goes online/);
});
